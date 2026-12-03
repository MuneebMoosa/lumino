import { randomBytes } from 'node:crypto';
import MongoStore from 'connect-mongo';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { Admin, Product } from './models.js';

async function start() {
  const development = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
  const env = { ...process.env };
  if (development && !env.SESSION_SECRET) env.SESSION_SECRET = randomBytes(32).toString('hex');
  const config = readConfig(env);
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Admin.init(), Product.init()]);
  const store = MongoStore.create({ client: mongoose.connection.getClient(), collectionName: 'sessions' });
  store.on('error', () => console.error('The session store encountered an error.'));
  const app = await createApp(config, store);
  const server = app.listen(config.PORT, config.HOST, () => console.log(`Lumino API listening on port ${config.PORT}`));
  function shutdown() {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  server.once('error', error => { console.error('HTTP server failed:', error.code ?? error.name); shutdown(); });
}

start().catch(async error => {
  if (error.message.startsWith('Invalid configuration:') || error.message.startsWith('FRONTEND_URL')) {
    console.error(error.message);
  } else if (error.code === 11000) {
    console.error('Unable to start the API. Existing records violate a unique index. Use a separate development database or migrate the existing records before starting.');
  } else {
    console.error('Unable to start the API. Check MongoDB and the configured storage directory.');
  }
  await mongoose.disconnect();
  process.exitCode = 1;
});
