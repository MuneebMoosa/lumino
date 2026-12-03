import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import bcrypt from 'bcrypt';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Admin, Product, SiteSettings } from '../src/models.js';
import { getProducts } from '../../frontend/lib/products.js';

const [port, frontendPort, theme] = process.argv.slice(2);
const dbName = `lumino_browser_test_${Number(port)}_${randomBytes(8).toString('hex')}`;
const directory = await mkdtemp(join(tmpdir(), 'lumino-browser-'));
await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', { dbName, serverSelectionTimeoutMS: 5000 });
await Admin.create({ name: 'Test owner', email: 'owner@example.test', passwordHash: await bcrypt.hash('lumino-browser-fixture', 4) });

async function reset() {
  await Promise.all([Product.deleteMany({}), SiteSettings.deleteMany({})]);
  await Product.insertMany(getProducts().map(({ id, ...product }) => ({
    ...product, _id: id, mock: false, ...(id === 'glowline' ? { discountedPrice: 1199 } : {}),
  })));
  await SiteSettings.create({ _id: 'website', theme, whatsapp: { number: theme === 'christmas' ? '12025550123' : '' } });
}

await reset();
const store = MongoStore.create({ client: mongoose.connection.getClient(), dbName, autoRemove: 'disabled' });
const app = await createApp({
  NODE_ENV: 'test', TRUST_PROXY: '0', FRONTEND_URL: `http://127.0.0.1:${frontendPort}`,
  MEDIA_DIRECTORY: directory, SESSION_SECRET: randomBytes(32).toString('hex'),
  REVALIDATION_SECRET: process.env.REVALIDATION_SECRET,
}, store);
let publicReadsAvailable = true;
const server = createServer((request, response) => {
  if (request.method === 'POST' && request.url === '/__test/reset') {
    publicReadsAvailable = true;
    reset().then(() => response.writeHead(204).end(), () => response.writeHead(500).end());
    return;
  }
  if (request.method === 'POST' && request.url === '/__test/pause-public-reads') {
    publicReadsAvailable = false;
    response.writeHead(204).end();
    return;
  }
  if (!publicReadsAvailable && request.method === 'GET' && /^\/api\/v1\/(settings|products)(\/|$)/.test(request.url)) {
    response.writeHead(503, { 'Cache-Control': 'no-store' }).end();
    return;
  }
  app(request, response);
});
server.listen(Number(port), '127.0.0.1');
function shutdown() {
  server.close(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(directory, { recursive: true, force: true });
  });
  server.closeAllConnections();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
