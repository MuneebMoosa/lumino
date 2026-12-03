import { expect, signIn, test } from './fixtures.js';

test('protected admin routes and storefront theme selection work', async ({ page, baseURL }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Admin login' })).toBeVisible();
  await signIn(page, baseURL);
  const routes = [
    ['/admin', 'Dashboard'],
    ['/admin/products', 'Products'],
    ['/admin/products/new', 'Add product'],
    ['/admin/products/starfall-mini', 'Edit Lumino Starfall Mini'],
    ['/admin/site-content', 'Site content'],
    ['/admin/account', 'Account'],
    ['/admin/store-settings', 'Store settings'],
  ];

  for (const [route, heading] of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }

  const christmas = testInfo.project.name === 'normal';
  await page.getByRole('radio', { name: christmas ? /Christmas/ : /Normal/ }).check();
  await page.getByRole('button', { name: 'Save theme and view storefront' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', christmas ? 'christmas' : 'normal');
  await expect(page.locator('.hero .eyebrow')).toHaveCount(christmas ? 1 : 0);
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true }).first()).toBeEnabled();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByText('Products').click();
  await expect(page.getByRole('heading', { name: 'All products' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', christmas ? 'christmas' : 'normal');
});

test('a product can be created, edited, and added to the cart', async ({ page, baseURL }) => {
  await signIn(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/products');
  await page.getByRole('link', { name: 'Add product' }).click();
  await page.getByLabel('Product name').fill('Balcony String Lights');
  await page.getByLabel('Price (₹)', { exact: true }).fill('1499');
  await page.getByLabel('Offer price (₹)').fill('1299');
  await page.getByLabel('Stock', { exact: true }).fill('4');
  await page.getByLabel('Description', { exact: true }).fill('Warm white lights for balconies.');
  await page.getByRole('button', { name: 'Add feature' }).click();
  const firstFeature = page.getByRole('group', { name: 'Feature 1' });
  await expect(firstFeature.getByLabel('Feature label')).toBeFocused();
  await firstFeature.getByLabel('Feature label').fill('Cable length');
  await firstFeature.getByLabel('Feature value').fill('5 metres');
  await page.getByRole('button', { name: 'Create product' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Edit Balcony String Lights');
  await expect(page.getByLabel('Stock', { exact: true })).toHaveValue('4');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.reload();
  await page.getByRole('button', { name: 'Add feature' }).click();
  const secondFeature = page.getByRole('group', { name: 'Feature 2' });
  await secondFeature.getByLabel('Feature label').fill('Light colour');
  await secondFeature.getByLabel('Feature value').fill('Warm white');
  await page.getByRole('button', { name: 'Remove feature 1' }).click();
  await page.getByRole('button', { name: 'Save product details' }).click();
  await expect(page.getByRole('status')).toHaveText('Product details saved.');

  await page.goto('/products');
  await page.getByRole('link', { name: 'View Balcony String Lights' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Balcony String Lights');
  await expect(page.locator('.spec-grid dt')).toHaveText('Light colour');
  await expect(page.locator('.spec-grid dd')).toHaveText('Warm white');
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click();
  await page.getByRole('link', { name: 'Cart (1)' }).click();
  await expect(page.locator('.cart-product')).toContainText('Balcony String Lights');
  await expect(page.locator('.checkout-total strong')).toHaveText('₹1,299');
});

test('customisable products show the base price and use WhatsApp quotes', async ({ page, baseURL }, testInfo) => {
  await signIn(page, baseURL);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/products/starfall-mini');
  await page.getByRole('checkbox', { name: 'Customisable product' }).check();
  await expect(page.getByLabel('Offer price (₹)', { exact: true })).toBeHidden();
  await page.getByLabel('Base price (₹)', { exact: true }).fill('2799');
  await page.getByRole('button', { name: 'Save product details' }).click();
  await expect(page.getByRole('status')).toHaveText('Product details saved.');

  await page.goto('/products');
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Lumino Starfall Mini' }) });
  await expect(card.locator('.price')).toHaveText('From ₹2,799');
  await expect(card.getByRole('button', { name: 'Add to cart' })).toHaveCount(0);
  const hasNumber = testInfo.project.name === 'christmas';
  const label = hasNumber ? 'Customise on WhatsApp' : 'Contact Lumino';
  const quote = card.getByRole('link', { name: label });
  if (hasNumber) {
    const href = new URL(await quote.getAttribute('href'));
    expect(href.hostname).toBe('wa.me');
    expect(href.searchParams.get('text')).toContain('Lumino Starfall Mini');
    expect(href.searchParams.get('text')).toContain('quote');
  } else {
    await expect(quote).toHaveAttribute('href', '/#contact');
  }

  await page.addInitScript(() => {
    if (location.pathname === '/cart') localStorage.setItem('lumino-cart', JSON.stringify({ 'starfall-mini': 2 }));
  });
  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(page.locator('.cart-notice')).toContainText('requires a quote on WhatsApp');
  await page.goto('/cart?buy=starfall-mini');
  await expect(page).toHaveURL(/\/products\/starfall-mini$/);
  const detail = page.locator('.detail-copy');
  await expect(detail.locator('.price')).toHaveText('From ₹2,799');
  await expect(detail).toContainText('The final price may vary');
  await expect(detail.getByRole('link', { name: label })).toBeVisible();
  await expect(detail.getByRole('link', { name: 'Buy now on WhatsApp' })).toHaveCount(0);
});

