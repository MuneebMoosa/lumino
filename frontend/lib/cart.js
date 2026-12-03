import { canBuyNow, money, unitPrice } from './products.js';

export const cartKey = 'lumino-cart';

export function validateCart(saved, catalog) {
  const quantities = {};
  const notices = [];

  for (const [id, quantity] of Object.entries(saved ?? {})) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) continue;
    const product = catalog.find(item => item.id === id && item.published);
    if (!canBuyNow(product)) {
      notices.push(product?.customisable
        ? `${product.name} requires a quote on WhatsApp and was removed from your cart.`
        : `${product?.name ?? 'An item'} is unavailable and was removed from your cart.`);
      continue;
    }
    quantities[id] = Math.min(quantity, product.stock);
    if (quantity > product.stock) notices.push(`${product.name} was reduced to ${product.stock} in stock.`);
  }

  return { quantities, notices };
}

export const subtotal = lines => lines.reduce((total, { product, quantity }) => total + unitPrice(product) * quantity, 0);

export function orderMessage(lines, delivery = {}, { intro = '', closing = '' } = {}) {
  const items = lines.map(({ product, quantity }) =>
    `${product.name} × ${quantity} @ ${money(unitPrice(product))} = ${money(unitPrice(product) * quantity)}`);
  return [
    intro.trim() || 'Hi Lumino! I’d like to order:', '', ...items, '', `Subtotal: ${money(subtotal(lines))}`,
    ...Object.entries(delivery).filter(([, value]) => value.trim()).map(([label, value]) => `${label}: ${value.trim()}`),
    ...(closing.trim() ? ['', closing.trim()] : []),
  ].join('\n');
}

