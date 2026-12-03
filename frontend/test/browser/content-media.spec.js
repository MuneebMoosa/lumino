import { expect, signIn, test } from './fixtures.js';

test('shared offers and separate homepage copy persist across themes', async ({ page, baseURL }, testInfo) => {
  await signIn(page, baseURL);
  const current = testInfo.project.name;
  await page.goto(`/admin/site-content/${current}`);
  const caption = page.getByLabel('Hero caption');
  await caption.press('ControlOrMeta+a');
  await caption.press('Backspace');
  await caption.fill('Decorate your space with Lumino.');
  await page.getByRole('button', { name: 'Save content' }).click();
  await expect(page.getByRole('status')).toContainText('content saved');
  await page.goto('/admin/offers');
  await page.getByLabel('Banner text').fill('Preview offer · 15% off');
  await page.getByLabel('Banner link label').fill('See offer');
  await page.getByLabel('Promoted product').selectOption('glowline');
  await page.getByRole('button', { name: 'Save offer' }).click();
  await expect(page.getByRole('status')).toContainText('Offer saved');
  await page.goto('/');
  await expect(page.locator('.season-banner')).toContainText('Preview offer · 15% off');
  await expect(page.getByRole('link', { name: 'See offer' })).toHaveAttribute('href', '/products/glowline');
  await expect(page.locator('.hero-caption')).toHaveText('Decorate your space with Lumino.');
  await expect(page.getByRole('heading', { name: 'Reviews', exact: true })).toBeVisible();

  await page.goto('/admin/store-settings');
  const other = current === 'normal' ? 'christmas' : 'normal';
  await page.getByRole('radio', { name: other === 'christmas' ? /Christmas/ : /Normal/ }).check();
  await page.getByRole('button', { name: 'Save theme and view storefront' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', other);
  await expect(page.locator('.season-banner')).toContainText('Preview offer · 15% off');
  await expect(page.locator('.hero-caption')).not.toHaveText('Decorate your space with Lumino.');
});

test('server product media persists and appears on the storefront', async ({ page, baseURL }) => {
  await signIn(page, baseURL);
  const image = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  await page.goto('/admin/products/starfall-mini');
  await expect(page.getByLabel('Main image', { exact: true })).toBeEnabled();
  await page.getByLabel('Main image', { exact: true }).setInputFiles({ name: 'main.gif', mimeType: 'image/gif', buffer: image });
  await page.getByLabel('Secondary images', { exact: true }).setInputFiles(['secondary.gif', 'last.gif'].map(name => ({ name, mimeType: 'image/gif', buffer: image })));
  const preview = page.getByRole('group', { name: 'Crop preview for main.gif' });
  await expect(preview.locator('figcaption')).toHaveText(['Full photo', 'Product card crop', 'Product page crop']);
  await expect.poll(() => preview.locator('img').evaluateAll(images => images.every(image => image.naturalWidth > 0))).toBe(true);
  await page.getByRole('button', { name: 'Move last.gif earlier' }).click();
  await expect(page.locator('.admin-file-row')).toHaveText(['main.gif', '1. last.gif', '2. secondary.gif']);
  const clip = await page.evaluate(() => new Promise(resolve => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 64;
    const stream = canvas.captureStream(10);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    recorder.ondataavailable = async ({ data }) => {
      stream.getTracks().forEach(track => track.stop());
      resolve(Array.from(new Uint8Array(await data.arrayBuffer())));
    };
    recorder.start();
    canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height);
    setTimeout(() => recorder.stop(), 250);
  }));
  await page.getByLabel('Product video', { exact: true }).setInputFiles({ name: 'portrait.webm', mimeType: 'video/webm', buffer: Buffer.from(clip) });
  let finishUpload;
  const waiting = new Promise(resolve => { finishUpload = resolve; });
  await page.route('**/api/v1/admin/products/starfall-mini/media', async route => {
    await waiting;
    await route.continue();
  }, { times: 1 });
  try {
    await page.getByRole('button', { name: 'Save media' }).click();
    await expect(page.getByRole('button', { name: 'Saving media…' })).toBeDisabled();
  } finally { finishUpload(); }
  await expect(page.getByRole('status')).toContainText('Product media saved');
  await page.goto('/products/starfall-mini');
  await expect(page.getByRole('img', { name: 'Lumino Starfall Mini · product image 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Image 2' }).click();
  await expect(page.getByRole('img', { name: 'Lumino Starfall Mini · product image 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Enlarge image' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute('alt', /image 1/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Video', exact: true }).click();
  const video = page.getByLabel('Lumino Starfall Mini video');
  await expect(video).toHaveCSS('object-fit', 'contain');
  await expect.poll(() => video.evaluate(element => [element.videoWidth, element.videoHeight])).toEqual([32, 64]);
  await page.goto('/admin/products/starfall-mini');
  for (const index of [1, 2, 3]) await page.getByRole('button', { name: new RegExp(`Remove .*product image ${index}$`) }).click();
  await page.getByRole('button', { name: 'Remove Product video' }).click();
  await page.getByRole('button', { name: 'Save media' }).click();
  await expect(page.getByRole('status')).toContainText('Product media saved');
  await page.goto('/products/starfall-mini');
  await expect(page.locator('.product-media.detail')).toContainText('Image unavailable');
});


test('edited stock controls storefront availability', async ({ page, baseURL }) => {
  await signIn(page, baseURL);
  await page.goto('/admin/products/starfall-mini');
  await page.getByLabel('Stock', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Save stock' }).click();
  await expect(page.getByRole('status')).toContainText('Stock saved');
  await page.goto('/products/starfall-mini');
  await expect(page.locator('.stock-label')).toHaveText('Out of stock');
  await page.goto('/cart?buy=starfall-mini&quantity=1');
  await expect(page.getByText(/That product is unavailable/)).toBeVisible();
});
