import { expect, test } from './fixtures.js';

test('festive motion follows the theme, visibility and shopper preferences', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const scene = page.locator('.christmas-hero-snow');
  const lightString = page.locator('.christmas-light-string');
  const gutters = page.locator('.christmas-gutters');
  const sectionSnow = page.locator('.christmas-section-snow');
  const toggle = page.getByRole('button', { name: 'Festive animations' });
  if (testInfo.project.name === 'normal') {
    await expect(page.locator('.christmas-scene, .christmas-gutters, .christmas-pine, .festive-motion')).toHaveCount(0);
    return;
  }

  const flakes = scene.locator('.christmas-flake');
  const gutterFlakes = gutters.locator('.christmas-flake');
  await expect(sectionSnow.filter({ visible: true })).toHaveCount(0);
  await expect(gutterFlakes.filter({ visible: true })).toHaveCount(12);
  await expect(flakes.filter({ visible: true })).toHaveCount(36);
  await expect(gutterFlakes.first()).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(flakes.first()).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(lightString.locator('.christmas-light-drop')).toHaveCount(12);
  const centered = await toggle.boundingBox();
  expect(centered.x + centered.width / 2).toBeCloseTo(640, 0);
  await expect(toggle).toHaveText('');
  await expect(flakes.first()).toHaveCSS('animation-play-state', 'running');
  await expect(scene).toHaveCSS('pointer-events', 'none');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(flakes.first()).toHaveCSS('animation-play-state', 'paused');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(flakes.first()).toHaveCSS('animation-play-state', 'running');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(flakes.first()).toHaveCSS('animation-play-state', 'paused');
  await expect(gutterFlakes.first()).toHaveCSS('animation-play-state', 'running');
  await page.evaluate(() => window.scrollTo(0, 0));
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(flakes.first()).toBeHidden();
  await expect(gutters).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(flakes.filter({ visible: true })).toHaveCount(15);
  await expect(gutterFlakes.filter({ visible: true })).toHaveCount(4);
  await expect(flakes.first()).toHaveCSS('animation-play-state', 'running');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(toggle).toBeHidden();
  await expect(flakes.first()).toBeHidden();
  await expect(gutters).toBeHidden();
  await expect(page.locator('.christmas-bulb').first()).toHaveCSS('animation-name', 'none');
  await expect(lightString.locator('.festive-animation').first()).toHaveCSS('animation-name', 'none');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const route of ['/products', '/products/starfall-mini', '/offers', '/cart']) {
    await page.goto(route);
    await expect(scene).toHaveCount(0);
    await expect(gutters).toBeVisible();
    await expect(gutterFlakes.first()).toHaveCSS('animation-play-state', 'running');
    await expect(toggle).toHaveCount(0);
    await expect(sectionSnow.filter({ visible: true })).toHaveCount(3);
    await expect(sectionSnow.nth(1).locator('.christmas-flake').first()).toHaveCSS('animation-play-state', 'running');
  }
});

test('both themes show the correct artwork and public pages fit desktop, tablet and mobile', async ({ page }, testInfo) => {
  const christmas = testInfo.project.name === 'christmas';
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  for (const width of [1280, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.name);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(christmas ? 'your Christmas.' : 'your space.');
    await expect.poll(() => page.locator('.hero-image').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    const heroSource = await page.locator('.hero-image').evaluate(image => image.currentSrc);
    expect(heroSource).toMatch(christmas
      ? /\/images\/hero\/hero-christmas(?:-768|-1200)?\.webp$/
      : /\/images\/hero\/hero-default\.webp$/);
    if (width <= 760) {
      const artwork = await page.locator('.hero-art').boundingBox();
      const copy = await page.locator('.hero-copy').boundingBox();
      const features = await page.getByRole('list', { name: 'Lighting features' }).boundingBox();
      expect(artwork.y).toBeGreaterThanOrEqual(copy.y + copy.height + 8);
      expect(features.y).toBeCloseTo(artwork.y + artwork.height - 40, 0);
    } else if (width <= 900) {
      const artwork = await page.locator('.hero-art').boundingBox();
      const caption = await page.locator('.hero-caption').boundingBox();
      expect(artwork.y).toBeLessThan(caption.y + caption.height);
    }
    await expect(page.getByRole('heading', { name: christmas ? 'Christmas picks' : 'Our lights', exact: true })).toBeVisible();
    await expect(page.locator('#about, .hero-logo')).toHaveCount(0);
    await expect(page.locator('.hero .eyebrow')).toHaveCount(christmas ? 1 : 0);
    await expect(page.getByRole('heading', { name: 'Questions? Chat with us.' })).toBeVisible();
    if (christmas && width === 1280) await expect(page.locator('footer').getByRole('link', { name: 'WhatsApp', exact: true })).toHaveAttribute('href', /^https:\/\/wa\.me\//);

    await expect(page.getByRole('heading', { name: 'Reviews', exact: true })).toBeVisible();
    if (width <= 760) {
      const reviews = page.getByRole('group', { name: 'Review cards' });
      expect(await reviews.evaluate(track => track.scrollWidth > track.clientWidth)).toBe(true);
    }
    if (width > 900) await expect(page.locator('.masthead')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect.poll(() => page.locator('.masthead').evaluate(header => Math.round(header.getBoundingClientRect().top))).toBe(0);
    await expect(page.locator('.masthead')).toHaveAttribute('data-scrolled', '');
    await expect(page.locator('.masthead')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

    const navigation = page.getByRole('navigation', { name: 'Main navigation' });
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    const openProducts = async () => {
      if (width <= 760) await menu.click();
      await navigation.getByRole('link', { name: 'Products' }).click();
    };
    if (width <= 760) {
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(navigation).toBeHidden();
      await menu.press('Enter');
      await expect(navigation).toBeVisible();
      await menu.press('Tab');
      await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await expect(navigation).toBeHidden();
    } else {
      await expect(menu).toBeHidden();
      await expect(navigation).toBeVisible();
    }
    await openProducts();
    if (width <= 760) await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('heading', { name: 'All products' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
    await expect(page.getByRole('img', { name: 'Design illustration of hanging Starfall Mini lights' })).toBeVisible();

    for (const name of ['Starfall Mini', 'Glowline', 'Twinkle Curtain']) {
      await page.getByRole('link', { name: `View Lumino ${name}` }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Lumino ${name}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (name === 'Starfall Mini') {
        const media = page.locator('.product-media.detail');
        await expect(media.locator('img')).toHaveCSS('object-fit', 'cover');
        await expect(media).toHaveCSS('background-color', 'rgb(23, 20, 21)');
        const [first, second] = await page.locator('.spec-grid .step').evaluateAll(cards => cards.slice(0, 2).map(card => ({
          valueTop: card.querySelector('dd').getBoundingClientRect().top,
          labelBottom: card.querySelector('dt').getBoundingClientRect().bottom,
        })));
        expect(first.valueTop).toBe(second.valueTop);
        expect(first.labelBottom).toBe(second.labelBottom);
      }
      if (name === 'Twinkle Curtain') await expect(page.locator('.stock-label')).toHaveText('Out of stock');
      await openProducts();
    }

    for (const path of ['/', '/products', '/cart']) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  }
  const missing = await page.goto('/products/missing');
  expect(missing.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('cart persists, validates stock and prepares WhatsApp checkout', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products/starfall-mini');
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click();
  await page.getByRole('link', { name: 'Cart (2)' }).click();
  await expect(page.locator('.checkout-total strong')).toHaveText('₹3,998');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.reload();
  await expect(page.locator('.checkout-total strong')).toHaveText('₹3,998');

  await page.getByRole('button', { name: 'Decrease quantity' }).click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(page.getByRole('link', { name: 'Cart (2)' })).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem('lumino-cart', JSON.stringify({ 'starfall-mini': 2, 'twinkle-curtain': 1, glowline: 20 }));
  });
  await page.reload();
  await expect(page.locator('.cart-notice').getByRole('status')).toContainText('Twinkle Curtain is unavailable');
  await expect(page.locator('.cart-notice').getByRole('status')).toContainText('Glowline was reduced to 5');
  await expect(page.getByRole('link', { name: 'Cart (7)' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Lumino Glowline' }).click();

  const hasWhatsApp = testInfo.project.name === 'christmas';
  const checkout = page.getByRole('button', { name: hasWhatsApp ? 'Continue to WhatsApp' : 'Prepare order message' });
  await checkout.click();
  await expect(page.getByText('Enter your name.', { exact: true })).toBeVisible();
  await expect(page.getByText('Enter your phone number.', { exact: true })).toBeVisible();
  await expect(page.getByText('Enter your delivery address.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeFocused();
  await page.getByLabel('Your name').fill('Anjali');
  await page.getByLabel('Delivery address').fill('Kochi');
  await page.getByLabel('Phone number').fill('123');
  await checkout.click();
  await expect(page.getByText('Enter a valid phone number with 7 to 15 digits.')).toBeVisible();
  await page.getByLabel('Phone number').fill('2025550123');
  await expect(page.getByLabel('Order message')).toHaveValue(/Name: Anjali[\s\S]*Delivery address: Kochi/);
  await expect(page.locator('.checkout').getByRole('button')).toHaveCount(1);
  if (hasWhatsApp) {
    await page.route('https://wa.me/**', route => route.fulfill({ body: 'WhatsApp request intercepted' }));
    const request = page.waitForRequest('https://wa.me/**');
    await checkout.click();
    const url = new URL((await request).url());
    expect(url.pathname).toBe('/12025550123');
    expect(url.searchParams.get('text')).toContain('Lumino Starfall Mini × 2 @ ₹1,999 = ₹3,998');
    expect(url.searchParams.get('text')).toContain('Delivery address: Kochi');
    expect(url.searchParams.get('text')).toContain('Phone: 2025550123');
  } else {
    await checkout.click();
    await expect(page.getByLabel('Order message')).toHaveValue(/Lumino Starfall Mini × 2 @ ₹1,999 = ₹3,998[\s\S]*Name: Anjali/);
    await page.getByRole('button', { name: 'Remove Lumino Starfall Mini' }).click();
    await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  }
});

test('Buy now checks out the selected product without changing the cart', async ({ page }) => {
  await page.goto('/products/glowline');
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.goto('/products/starfall-mini');
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await page.getByRole('link', { name: 'Buy now on WhatsApp' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Buy now');
  await expect(page.locator('.checkout-total strong')).toHaveText('₹3,998');
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to cart' }).click();
  await expect(page.getByRole('link', { name: 'Lumino Glowline' })).toBeVisible();
});

