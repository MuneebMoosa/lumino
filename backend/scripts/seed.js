import mongoose from 'mongoose';
import { getProducts } from '../../frontend/lib/products.js';
import { Product } from '../src/models.js';

if (process.env.NODE_ENV === 'production') throw new Error('Development seeding is disabled in production.');
if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before seeding.');
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
try {
  await Product.init();
  for (const { id, ...product } of getProducts()) {
    await Product.updateOne({ _id: id }, { $setOnInsert: { ...product, _id: id, published: false, createdAt: new Date(), updatedAt: new Date() } }, {
      upsert: true, timestamps: false,
    });
  }
  console.log('Development catalog seeded. Existing products were preserved.');
} finally {
  await mongoose.disconnect();
}
