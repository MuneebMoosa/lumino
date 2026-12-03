import test from 'node:test';
import assert from 'node:assert/strict';
import { orderMessage, subtotal, validateCart } from '../lib/cart.js';
import { getProduct, getProducts } from '../lib/products.js';

test('saved cart retains valid items, limits stock and removes unavailable products', () => {
  const { quantities, notices } = validateCart({
    'starfall-mini': 100, glowline: 2, 'twinkle-curtain': 1, missing: 1, invalid: -1,
  }, getProducts());

  assert.deepEqual(quantities, { 'starfall-mini': 12, glowline: 2 });
  assert.equal(notices.length, 3);
  assert.match(notices[0], /reduced/);
  assert.match(notices[1], /Twinkle Curtain is unavailable/);
});

test('order draft uses effective unit price and quantity and includes optional delivery details', () => {
  const lines = [{ product: getProduct('starfall-mini'), quantity: 2 }];
  assert.equal(subtotal(lines), 3998);
  const message = orderMessage(lines, { Name: ' Anjali ', Phone: '', 'Delivery address': 'Kochi' });
  assert.match(message, /Lumino Starfall Mini × 2 @ ₹1,999 = ₹3,998/);
  assert.match(message, /Subtotal: ₹3,998/);
  assert.match(message, /Name: Anjali\nDelivery address: Kochi/);
  assert.doesNotMatch(message, /Phone/);
});

test('a saved product that switches to custom pricing is removed from the cart', () => {
  const customProduct = { ...getProduct('starfall-mini'), customisable: true };
  const { quantities, notices } = validateCart({ 'starfall-mini': 2 }, [customProduct]);
  assert.deepEqual(quantities, {});
  assert.match(notices[0], /requires a quote on WhatsApp/);
});

