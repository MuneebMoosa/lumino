import mongoose from 'mongoose';

const { Schema } = mongoose;
const media = new Schema({
  src: { type: String, required: true },
  alt: String,
  key: String,
  cloudinaryId: String,
}, { _id: false });

const product = new Schema({
  _id: String,
  slug: { type: String, required: true, unique: true, immutable: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  shortDescription: String,
  originalPrice: { type: Number, required: true, min: 1 },
  discountedPrice: { type: Number, min: 1 },
  customisable: { type: Boolean, default: false },
  stock: { type: Number, required: true, min: 0 },
  specifications: { type: [[String]], default: [] },
  images: { type: [media], default: [] },
  video: media,
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
  deleting: { type: Boolean, default: false },
  mock: { type: Boolean, default: false },
}, { timestamps: true, optimisticConcurrency: true });
product.index({ published: 1, featured: 1, createdAt: 1 });

const admin = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['owner', 'admin'], default: 'owner' },
}, { timestamps: true });

const settings = new Schema({
  _id: String,
  theme: String,
  whatsapp: { number: String, intro: String, closing: String },
  contact: { instagram: String, location: String },
  content: { normal: Schema.Types.Mixed, christmas: Schema.Types.Mixed },
  offer: Schema.Types.Mixed,
}, { timestamps: true });

const snapshot = new Schema({
  id: String,
  name: String,
  quantity: Number,
  unitPrice: Number,
}, { _id: false });

export const Product = mongoose.model('Product', product);
export const Admin = mongoose.model('Admin', admin);
export const SiteSettings = mongoose.model('SiteSettings', settings);
