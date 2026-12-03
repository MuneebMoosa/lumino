import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { Admin } from '../src/models.js';
import { email } from '../src/validation.js';

const raw = email.safeParse(process.env.ADMIN_EMAIL?.trim());
const password = process.env.ADMIN_PASSWORD ?? '';
const name = process.env.ADMIN_NAME?.trim();
if (!process.env.MONGODB_URI || !raw.success || !name || name.length > 100 || password.length < 12 || Buffer.byteLength(password) > 72) {
  throw new Error('Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters, at most 72 UTF-8 bytes).');
}
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
try {
  await Admin.init();
  const result = await Admin.updateOne({ email: raw.data }, {
    $setOnInsert: { name, email: raw.data, passwordHash: await bcrypt.hash(password, 12), role: 'owner' },
  }, { upsert: true });
  console.log(result.upsertedCount ? 'Owner account created.' : 'An account already exists for that email.');
} finally {
  await mongoose.disconnect();
}
