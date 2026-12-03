import { z } from 'zod';
import { isOrderPhone } from '../../frontend/lib/order-contact.js';

const text = (max, min = 1) => z.string().trim().min(min).max(max);
const price = z.number().int().min(1).max(9999999);
const stock = z.number().int().min(0).max(999999);
const theme = z.enum(['normal', 'christmas']);
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60);
export const email = z.email().max(254).transform(value => value.toLowerCase());
const phone = text(30).refine(isOrderPhone, 'Enter a valid contact phone number with 7 to 15 digits.');

export const login = z.strictObject({ email, password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value) <= 72) });
export const productDetails = z.strictObject({
  name: text(90), description: text(400), shortDescription: text(160, 0).optional(),
  originalPrice: price, discountedPrice: price.nullable().default(null), customisable: z.boolean().default(false),
  specifications: z.array(z.tuple([text(96), text(48)])).max(12)
    .refine(rows => new Set(rows.map(([, label]) => label.toLowerCase())).size === rows.length, 'Feature labels must be unique.'),
  stock, published: z.boolean(), featured: z.boolean(),
}).refine(item => item.discountedPrice === null || item.discountedPrice < item.originalPrice, {
  path: ['discountedPrice'], message: 'The offer price must be below the regular price.',
}).refine(item => !item.customisable || item.discountedPrice === null, {
  path: ['discountedPrice'], message: 'Customisable products use a base price only.',
});
export const stockChange = z.strictObject({ stock });

const quantities = z.array(z.strictObject({ id: slug, quantity: stock.min(1), expectedPrice: price })).min(1).max(50)
  .refine(items => new Set(items.map(item => item.id)).size === items.length, 'Product quantities must be combined.');
const delivery = z.strictObject({ name: text(100), phone, address: text(400), message: text(500, 0).default('') });
export const checkout = z.strictObject({ items: quantities, delivery });
const content = z.strictObject({
  headline: text(80), caption: text(180), shopLabel: text(40), featuredLabel: text(40), featuredHeading: text(60),
});
export const settingsUpdate = z.strictObject({
  theme: theme.optional(),
  whatsapp: z.strictObject({
    number: z.string().regex(/^(?:[1-9]\d{6,14})?$/), intro: text(180, 0), closing: text(240, 0),
  }).optional(),
  contact: z.strictObject({
    instagram: z.string().max(150).regex(/^https:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/),
    location: text(100),
  }).optional(),
  content: z.strictObject({ normal: content.optional(), christmas: content.optional() }).optional(),
  offer: z.strictObject({
    offerEnabled: z.boolean(), offerText: text(100), offerLinkLabel: text(40), offerProduct: slug,
  }).optional(),
}).refine(value => Object.keys(value).length > 0);
