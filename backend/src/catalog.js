import { randomUUID } from 'node:crypto';
import { orderMessage, subtotal } from '../../frontend/lib/cart.js';
import { contentSettings, offerSettings } from '../../frontend/lib/content-settings.js';
import { canBuyNow, unitPrice } from '../../frontend/lib/products.js';
import { whatsappUrl } from '../../frontend/lib/store.js';
import { Product, SiteSettings } from './models.js';

export const settingsId = 'website';
export const publicCatalogFilter = { published: true, mock: { $ne: true }, deleting: { $ne: true } };
export const productId = name => {
  const stem = name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 43).replace(/^-|-$/g, '');
  return `${stem || 'product'}-${randomUUID().slice(0, 12)}`;
};

export function productView(item, admin = false) {
  const viewMedia = ({ src, alt, key }) => ({ src, alt, ...(admin && key ? { key } : {}) });
  return {
    id: item._id, slug: item.slug, name: item.name, description: item.description, shortDescription: item.shortDescription,
    originalPrice: item.originalPrice, discountedPrice: item.discountedPrice,
    customisable: Boolean(item.customisable),
    stock: item.stock, specifications: item.specifications, images: item.images.map(viewMedia),
    video: item.video ? viewMedia(item.video) : null,
    featured: item.featured, published: item.published, mock: item.mock,
    ...(admin ? { deleting: Boolean(item.deleting) } : {}),
    available: item.published && (item.customisable || item.stock > 0),
  };
}

export async function publicSettings() {
  const data = await SiteSettings.findById(settingsId).lean() ?? {};
  return {
    theme: data.theme === 'christmas' ? 'christmas' : 'normal',
    whatsapp: { number: '', intro: '', closing: '', ...data.whatsapp },
    contact: { instagram: 'https://www.instagram.com/lumino._lights/', location: 'Kerala, India', ...data.contact },
    content: {
      normal: contentSettings('normal', data.content?.normal),
      christmas: contentSettings('christmas', data.content?.christmas),
    },
    offer: offerSettings(data.offer),
  };
}

export function reconcileCart(items, products) {
  const byId = new Map(products.map(product => [product.id, product]));
  const changes = [];
  const lines = [];
  for (const request of items) {
    const product = byId.get(request.id);
    if (!canBuyNow(product)) {
      const message = product?.customisable
        ? `${product.name} requires a quote on WhatsApp.`
        : `${product?.name ?? 'An item'} is unavailable.`;
      changes.push({ id: request.id, type: 'unavailable', message });
      continue;
    }
    const quantity = Math.min(request.quantity, product.stock);
    if (quantity !== request.quantity) changes.push({ id: product.id, type: 'quantity', message: `${product.name} has only ${quantity} in stock.` });
    if (unitPrice(product) !== request.expectedPrice) changes.push({ id: product.id, type: 'price', message: `The price of ${product.name} has changed.` });
    lines.push({ product, quantity });
  }
  return { lines, total: subtotal(lines), changes };
}

async function checkItems(items) {
  const products = await Product.find({ _id: { $in: items.map(item => item.id) }, ...publicCatalogFilter }).lean();
  return reconcileCart(items, products.map(item => productView(item)));
}

export async function checkoutView(items, delivery) {
  const result = await checkItems(items);
  if (result.changes.length || !result.lines.length) return result;
  return { ...result, ...await prepareWhatsApp(result.lines, delivery) };
}

async function prepareWhatsApp(lines, delivery) {
  const { whatsapp } = await publicSettings();
  const message = orderMessage(lines, {
    Name: delivery.name, Phone: delivery.phone, 'Delivery address': delivery.address, Note: delivery.message,
  }, whatsapp);
  return { message, whatsappUrl: whatsappUrl(message, whatsapp.number) };
}
