import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import bcrypt from 'bcrypt';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { reconcileCart } from '../src/catalog.js';
import { Admin, Product } from '../src/models.js';
import { productDetails } from '../src/validation.js';

test('pricing validation and reconciliation use current stock and prices', () => {
  const details = { name: 'Lights', description: 'Warm lights', originalPrice: 1000, discountedPrice: 1100,
    stock: 2, specifications: [['Warm white', 'Colour']], published: true, featured: true };
  assert.equal(productDetails.safeParse(details).success, false);
  const product = { ...details, id: 'lights', discountedPrice: 800 };
  const result = reconcileCart([
    { id: 'lights', quantity: 4, expectedPrice: 950 }, { id: 'missing', quantity: 2, expectedPrice: 1000 },
  ], [product]);
  assert.equal(result.total, 1600);
  assert.equal(result.lines[0].quantity, 2);
  assert.deepEqual(result.changes.map(change => change.type), ['quantity', 'price', 'unavailable']);
});

test('Mongo-backed catalog, owner session, media, settings, and checkout', { skip: !process.env.TEST_MONGODB_URI }, async () => {
  const mediaDirectory = await mkdtemp(join(tmpdir(), '.lumino-media-'));
  const dbName = `lumino_test_${randomUUID().replaceAll('-', '')}`;
  const origin = 'https://lumino.example.test';
  let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName, serverSelectionTimeoutMS: 5000 });
    await Promise.all([Admin.init(), Product.init()]);
    const password = randomBytes(24).toString('base64url');
    await Admin.create({ name: 'Example owner', email: 'owner@example.test', passwordHash: await bcrypt.hash(password, 4) });
    const store = MongoStore.create({ client: mongoose.connection.getClient(), dbName, autoRemove: 'disabled' });
    const config = {
      FRONTEND_URL: origin, NODE_ENV: 'production', TRUST_PROXY: '1',
      MEDIA_DIRECTORY: mediaDirectory, SESSION_SECRET: randomBytes(32).toString('hex'),
    };
    const app = await createApp(config, store);
    server = await new Promise(resolve => {
      const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
    });
    const base = `http://127.0.0.1:${server.address().port}/api/v1`;
    let cookie;
    async function call(path, method = 'GET', body, { csrf = true, authenticated = true } = {}) {
      const headers = { 'X-Forwarded-Proto': 'https', ...(csrf ? { Origin: origin, 'X-Lumino-Request': '1' } : {}) };
      if (cookie && authenticated) headers.Cookie = cookie;
      if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
      const response = await fetch(base + path, { method, headers, body: headers['Content-Type'] ? JSON.stringify(body) : body });
      return { status: response.status, headers: response.headers, data: response.status === 204 ? null : await response.json() };
    }
    assert.equal((await call('/health')).status, 200);
    assert.equal((await call('/admin/products')).status, 401);
    assert.equal((await call('/admin/login', 'POST', { email: 'owner@example.test', password }, { csrf: false })).status, 403);
    assert.equal((await call('/admin/login', 'POST', { email: 'owner@example.test', password: 'wrong' })).status, 401);
    const login = await call('/admin/login', 'POST', { email: 'owner@example.test', password });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Secure/);
    assert.match(setCookie, /SameSite=Lax/);
    cookie = setCookie.split(';')[0];
    assert.equal((await call('/admin/me')).data.email, 'owner@example.test');
    const product = { name: 'Garden Lights', description: 'Outdoor lights', originalPrice: 2000, discountedPrice: 1600,
      stock: 4, specifications: [['5 m', 'Cable length']], published: false, featured: true };
    const created = await call('/admin/products', 'POST', product);
    assert.equal(created.status, 201);
    const id = created.data.id;
    await Product.create({ ...product, _id: 'sample-lights', slug: 'sample-lights', published: true, mock: true });
    assert.deepEqual((await call('/products')).data, []);
    assert.equal((await call(`/products/${id}`)).status, 404);
    assert.equal((await call('/products/sample-lights')).status, 404);
    const delivery = { name: 'Guest', phone: '2025550123', address: '10 Example Street, Kochi' };
    const sampleCheckout = await call('/checkout/validate', 'POST', {
      items: [{ id: 'sample-lights', quantity: 1, expectedPrice: 1600 }],
      delivery,
    });
    assert.equal(sampleCheckout.data.changes[0].type, 'unavailable');
    assert.equal((await call(`/admin/products/${id}`, 'PUT', { ...product, published: true })).status, 200);
    assert.equal((await call('/products/featured')).data[0].id, id);
    assert.equal((await call(`/admin/products/${id}/stock`, 'PATCH', { stock: -1 })).status, 400);

    const upload = file => {
      const form = new FormData();
      form.set('manifest', JSON.stringify({ images: ['file-0'], video: null }));
      form.append('files', file, 'lights.png');
      return call(`/admin/products/${id}/media`, 'PUT', form);
    };
    assert.equal((await upload(new Blob(['invalid'], { type: 'image/png' }))).status, 400);
    const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#ffddaa' } }).png().toBuffer();
    const saved = await upload(new Blob([png], { type: 'image/png' }));
    assert.equal(saved.status, 200);
    const image = await fetch(new URL(saved.data.images[0].src, base));
    assert.equal(image.headers.get('content-type'), 'image/webp');
    await image.arrayBuffer();

    assert.equal((await call('/admin/settings', 'PATCH', {
      theme: 'christmas', whatsapp: { number: '12025550123', intro: 'Example order', closing: '' },
    })).status, 200);
    assert.equal((await call('/settings')).data.theme, 'christmas');
    const changes = await call('/checkout/validate', 'POST', {
      items: [{ id, quantity: 5, expectedPrice: 1500 }, { id: 'missing', quantity: 1, expectedPrice: 1000 }], delivery,
    });
    assert.deepEqual(changes.data.changes.map(change => change.type), ['quantity', 'price', 'unavailable']);
    assert.equal(changes.data.whatsappUrl, undefined);
    const items = [{ id, quantity: 2, expectedPrice: 1600 }];
    for (const [field, value] of [['name', ' '], ['phone', '0000000000'], ['address', ' ']]) {
      const invalid = { ...delivery, [field]: value };
      assert.equal((await call('/checkout/validate', 'POST', { items, delivery: invalid })).status, 400);
    }
    const checked = await call('/checkout/validate', 'POST', { items, delivery });
    assert.equal(checked.data.total, 3200);
    assert.match(checked.data.message, /Example order/);
    assert.match(checked.data.whatsappUrl, /^https:\/\/wa.me\/12025550123\?/);
    assert.match(new URL(checked.data.whatsappUrl).searchParams.get('text'), /Delivery address: 10 Example Street, Kochi/);
    assert.equal((await call(`/products/${id}`)).data.stock, 4);
    assert.equal((await call('/admin/products', 'POST', { ...product, customisable: true })).status, 400);
    const custom = await call('/admin/products', 'POST', {
      ...product, name: 'Custom Garden Lights', customisable: true, discountedPrice: null, stock: 0, published: true,
    });
    assert.equal(custom.status, 201);
    const customId = custom.data.id;
    const listedCustom = await call(`/products/${customId}`);
    assert.equal(listedCustom.data.customisable, true);
    assert.equal(listedCustom.data.originalPrice, 2000);
    const quoteCheckout = await call('/checkout/validate', 'POST', {
      items: [...items, { id: customId, quantity: 1, expectedPrice: 2000 }], delivery,
    });
    assert.equal(quoteCheckout.data.total, 3200);
    assert.deepEqual(quoteCheckout.data.lines.map(line => line.product.id), [id]);
    assert.match(quoteCheckout.data.changes[0].message, /requires a quote on WhatsApp/);
    assert.equal(quoteCheckout.data.whatsappUrl, undefined);
    const savedImagePath = new URL(saved.data.images[0].src, base);
    assert.equal((await call(`/admin/products/${id}`, 'DELETE')).status, 204);
    assert.equal(await Product.exists({ _id: id }), null);
    assert.equal((await call(`/products/${id}`)).status, 404);
    assert.equal((await fetch(savedImagePath)).status, 404);
    const pendingId = 'test-media-cleanup';
    await Product.create({
      ...product, _id: pendingId, slug: pendingId, published: true,
      images: [{ src: 'https://res.cloudinary.com/example/image/upload/test.webp',
        key: '11111111-1111-1111-1111-111111111111.webp', cloudinaryId: 'test' }],
    });
    assert.equal((await call(`/admin/products/${pendingId}`, 'DELETE')).status, 502);
    assert.equal((await Product.findById(pendingId)).deleting, true);
    assert.equal((await call(`/products/${pendingId}`)).status, 404);
    assert.equal((await call(`/admin/products/${pendingId}/stock`, 'PATCH', { stock: 2 })).status, 409);
    await Product.updateOne({ _id: pendingId }, { $set: { images: [] } });
    assert.equal((await call(`/admin/products/${pendingId}`, 'DELETE')).status, 204);
    assert.equal(await Product.exists({ _id: pendingId }), null);
    config.REVALIDATION_SECRET = randomBytes(32).toString('hex');
    config.FRONTEND_REVALIDATION_URL = new URL(base).origin;
    const savedDespiteCacheFailure = await call('/admin/products', 'POST', { ...product, published: true });
    assert.equal(savedDespiteCacheFailure.status, 201);
    assert.ok(await Product.exists({ _id: savedDespiteCacheFailure.data.id }));
    assert.equal((await call('/admin/logout', 'POST')).status, 204);
    assert.equal((await call('/admin/me')).status, 401);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(mediaDirectory, { recursive: true, force: true });
  }
});
