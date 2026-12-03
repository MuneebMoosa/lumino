import { expect, expire, signIn, test } from './fixtures.js';

test.skip(process.env.LUMINO_BROWSER_PRODUCTION !== '1', 'Requires a production build with cache invalidation.');

test('public ISR serves cached catalog pages during an API outage', async ({ request, baseURL }) => {
  const unauthorized = await request.post('/api/internal/revalidate?scope=catalog');
  expect(unauthorized.status()).toBe(401);
  expect((await expire(request, baseURL, 'unknown')).status()).toBe(400);

  const paths = ['/', '/products', '/offers', '/products/starfall-mini'];
  for (const path of paths) {
    expect((await request.get(path)).ok()).toBe(true);
    expect((await request.get(path)).headers()['x-nextjs-cache']).toBe('HIT');
  }
  const apiPort = Number(new URL(baseURL).port) + 1000;
  expect((await request.post(`http://127.0.0.1:${apiPort}/__test/pause-public-reads`)).status()).toBe(204);
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()['x-nextjs-cache']).toBe('HIT');
    expect(await response.text()).toContain(path === '/offers' ? 'Lumino Glowline' : 'Lumino Starfall Mini');
  }
});

test('product mutations expire product, listing, and featured pages immediately', async ({ page, request, baseURL }) => {
  await signIn(page, baseURL);
  const headers = { Origin: baseURL, 'X-Lumino-Request': '1' };
  const details = {
    name: 'Fresh Garden Lights', description: 'Lights for a garden', specifications: [],
    originalPrice: 2700, stock: 2, featured: true, published: true,
  };
  expect((await request.get('/products')).ok()).toBe(true);
  const created = await page.request.post('/api/v1/admin/products', { headers, data: details });
  expect(created.status()).toBe(201);
  const { id, slug } = await created.json();
  const detailPath = `/products/${slug}`;
  const adminPath = `/api/v1/admin/products/${id}`;
  expect(await (await request.get('/products')).text()).toContain(details.name);
  await page.goto(detailPath);
  await expect(page.locator('.detail-copy .price')).toHaveText('₹2,700');
  await expect(page).toHaveTitle(/Fresh Garden Lights/);
  await page.goto('/');
  await expect(page.locator('.featured').getByRole('heading', { name: details.name })).toBeVisible();

  const edited = await page.request.put(adminPath, {
    headers, data: { ...details, discountedPrice: 1871, featured: false },
  });
  expect(edited.ok()).toBe(true);
  expect(await (await request.get(detailPath)).text()).toContain('₹1,871');
  await page.reload();
  await expect(page.locator('.featured').getByRole('heading', { name: details.name })).toHaveCount(0);
  await page.goto(detailPath);
  await expect(page.locator('.detail-copy .price')).toContainText('₹1,871');
  const stock = await page.request.patch(`${adminPath}/stock`, { headers, data: { stock: 0 } });
  expect(stock.ok()).toBe(true);
  await page.reload();
  await expect(page.locator('.detail-copy .stock-label')).toHaveText('Out of stock');

  const productUpdate = { ...details, discountedPrice: 1871, featured: false };
  expect((await page.request.put(adminPath, { headers, data: { ...productUpdate, published: false } })).ok()).toBe(true);
  expect((await request.get(detailPath)).status()).toBe(404);
  expect((await page.request.put(adminPath, { headers, data: productUpdate })).ok()).toBe(true);
  expect((await request.get(detailPath)).status()).toBe(200);

  const removed = await page.request.delete(adminPath, { headers });
  expect(removed.status()).toBe(204);
  expect((await request.get(detailPath)).status()).toBe(404);
  expect(await (await request.get('/products')).text()).not.toContain(details.name);
});
