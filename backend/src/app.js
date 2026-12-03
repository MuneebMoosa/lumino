import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import session from 'express-session';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { checkoutView, productId, productView, publicCatalogFilter, publicSettings, settingsId } from './catalog.js';
import { cloudinaryStorage } from './cloudinary.js';
import { errorHandler, fail, validate } from './http.js';
import { createMediaStorage } from './media.js';
import { Admin, Product, SiteSettings } from './models.js';
import * as rules from './validation.js';

const sessionName = 'lumino.sid';
const sessionCall = (request, method) => new Promise((resolve, reject) => {
  request.session[method](error => error ? reject(error) : resolve());
});
const limiter = (limit, windowMs) => rateLimit({
  limit, windowMs, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Too many requests. Try again later.' },
});

async function expireStorefront(config, scope) {
  if (!config.REVALIDATION_SECRET) return;
  try {
    const url = new URL('/api/internal/revalidate', config.FRONTEND_REVALIDATION_URL || config.FRONTEND_URL);
    url.searchParams.set('scope', scope);
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
      headers: { Authorization: `Bearer ${config.REVALIDATION_SECRET}` },
    });
    if (response.status !== 204) throw new Error(`HTTP ${response.status}`);
  } catch {
    console.warn(`Saved changes, but could not expire the storefront ${scope} cache.`);
  }
}

export async function createApp(config, store) {
  const app = express();
  const production = config.NODE_ENV === 'production';
  const media = await createMediaStorage(config.MEDIA_DIRECTORY, cloudinaryStorage(config.CLOUDINARY_URL, config.CLOUDINARY_FOLDER));
  const dummyHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  if (config.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.use(helmet({ strictTransportSecurity: production ? undefined : false }));
  app.use(cors({ origin: config.FRONTEND_URL, credentials: true }));
  app.use(express.json({ limit: '32kb' }));

  const api = express.Router();
  app.use('/api/v1', api);
  api.use((request, response, next) => {
    response.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      if (request.get('Origin') !== config.FRONTEND_URL || request.get('X-Lumino-Request') !== '1') {
        fail(403, 'This request must come from the Lumino storefront.');
      }
    }
    next();
  });

  api.get('/health', async (_request, response) => {
    if (mongoose.connection.readyState !== 1) fail(503, 'Database is unavailable.');
    await mongoose.connection.db.admin().ping();
    response.json({ status: 'ok' });
  });
  api.get('/products', async (_request, response) => {
    const products = await Product.find(publicCatalogFilter).sort({ createdAt: 1, _id: 1 }).lean();
    response.json(products.map(product => productView(product)));
  });
  api.get('/products/featured', async (_request, response) => {
    const products = await Product.find({ ...publicCatalogFilter, featured: true }).sort({ createdAt: 1, _id: 1 }).lean();
    response.json(products.map(product => productView(product)));
  });
  api.get('/products/:slug', async (request, response) => {
    const product = await Product.findOne({ slug: validate(rules.slug, request.params.slug), ...publicCatalogFilter }).lean();
    if (!product) fail(404, 'Product not found.');
    response.json(productView(product));
  });
  api.get('/settings', async (_request, response) => response.json(await publicSettings()));
  api.get('/media/:key', (request, response, next) => {
    if (!/^[0-9a-f-]{36}\.(?:webp|mp4|webm)$/.test(request.params.key)) fail(404, 'Media not found.');
    response.sendFile(request.params.key, { root: config.MEDIA_DIRECTORY, maxAge: '1h' }, error => {
      if (error) next(error);
    });
  });
  api.post('/checkout/validate', limiter(90, 60_000), async (request, response) => {
    const { items, delivery } = validate(rules.checkout, request.body);
    response.json(await checkoutView(items, delivery));
  });

  const admin = express.Router();
  api.use('/admin', admin);
  admin.use(session({
    name: sessionName, secret: config.SESSION_SECRET, store, saveUninitialized: false, resave: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 8 * 60 * 60_000 },
  }));
  admin.post('/login', limiter(10, 15 * 60_000), async (request, response) => {
    const input = validate(rules.login, request.body);
    const account = await Admin.findOne({ email: input.email }).select('+passwordHash').lean();
    const valid = await bcrypt.compare(input.password, account?.passwordHash ?? dummyHash);
    if (!valid || !account) fail(401, 'Email or password was incorrect.');
    await sessionCall(request, 'regenerate');
    request.session.adminId = String(account._id);
    await sessionCall(request, 'save');
    response.json({ name: account.name, email: account.email, role: account.role });
  });
  admin.use(async (request, _response, next) => {
    if (!request.session.adminId) fail(401, 'Sign in to access the admin dashboard.');
    const account = await Admin.findById(request.session.adminId).lean();
    if (!account || !['owner', 'admin'].includes(account.role)) fail(403, 'Admin access is required.');
    request.admin = { name: account.name, email: account.email, role: account.role };
    next();
  });
  admin.get('/me', (request, response) => response.json(request.admin));
  admin.post('/logout', async (request, response) => {
    await sessionCall(request, 'destroy');
    response.clearCookie(sessionName, { httpOnly: true, sameSite: 'lax', secure: production }).status(204).end();
  });
  admin.get('/products', async (_request, response) => {
    const products = await Product.find().sort({ createdAt: 1, _id: 1 }).lean();
    response.json(products.map(product => productView(product, true)));
  });
  admin.post('/products', async (request, response) => {
    const details = validate(rules.productDetails, request.body);
    const id = productId(details.name);
    const product = await Product.create({ ...details, _id: id, slug: id });
    await expireStorefront(config, 'catalog');
    response.status(201).json(productView(product, true));
  });
  admin.param('id', async (request, _response, next, id) => {
    request.product = await Product.findById(validate(rules.slug, id));
    if (!request.product) fail(404, 'Product not found.');
    if (request.product.deleting && request.method !== 'DELETE') {
      fail(409, 'Deletion is pending. Retry deleting this product before editing it.');
    }
    next();
  });
  admin.put('/products/:id', async (request, response) => {
    request.product.set(validate(rules.productDetails, {
      customisable: request.product.customisable, ...request.body, stock: request.product.stock,
    }));
    await request.product.save();
    await expireStorefront(config, 'catalog');
    response.json(productView(request.product, true));
  });
  admin.patch('/products/:id/stock', async (request, response) => {
    request.product.set(validate(rules.stockChange, request.body));
    await request.product.save();
    await expireStorefront(config, 'catalog');
    response.json(productView(request.product, true));
  });
  admin.delete('/products/:id', async (request, response) => {
    const product = request.product.deleting ? request.product : await Product.findOneAndUpdate(
      { _id: request.product._id, __v: request.product.__v, deleting: { $ne: true } },
      { $set: { published: false, deleting: true }, $inc: { __v: 1 } },
      { returnDocument: 'after' },
    );
    if (!product) fail(409, 'The product changed. Reload and try again.');
    await expireStorefront(config, 'catalog');
    const removed = await media.remove([...product.images, ...(product.video ? [product.video] : [])]);
    if (!removed) fail(502, 'The product is hidden. Some media could not be deleted. Retry Delete product.');
    const result = await Product.deleteOne({ _id: product._id, __v: product.__v, deleting: true });
    if (!result.deletedCount && await Product.exists({ _id: product._id })) fail(409, 'The product changed. Reload and try again.');
    response.status(204).end();
  });
  admin.put('/products/:id/media', limiter(30, 60_000), media.upload, async (request, response) => {
    await media.save(request.product, request.body, request.files ?? []);
    await expireStorefront(config, 'catalog');
    response.json(productView(request.product, true));
  });
  admin.patch('/settings', async (request, response) => {
    const { content, ...fields } = validate(rules.settingsUpdate, request.body);
    for (const [theme, copy] of Object.entries(content ?? {})) fields[`content.${theme}`] = copy;
    await SiteSettings.updateOne({ _id: settingsId }, { $set: fields }, { upsert: true });
    const [settings] = await Promise.all([publicSettings(), expireStorefront(config, 'settings')]);
    response.json(settings);
  });
  app.use((_request, response) => response.status(404).json({ error: 'Not found.' }));
  app.use(errorHandler);
  return app;
}
