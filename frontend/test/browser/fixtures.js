import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  resetCatalog: [async ({ baseURL, request }, use) => {
    const apiPort = Number(new URL(baseURL).port) + 1000;
    const response = await request.post(`http://127.0.0.1:${apiPort}/__test/reset`);
    expect(response.status()).toBe(204);
    if (process.env.LUMINO_BROWSER_PRODUCTION === '1') {
      for (const scope of ['catalog', 'settings']) {
        const expired = await expire(request, baseURL, scope);
        expect(expired.status()).toBe(204);
      }
    }
    await use();
  }, { auto: true }],
});

export function expire(request, baseURL, scope) {
  return request.post(`${baseURL}/api/internal/revalidate?scope=${scope}`, {
    headers: { Authorization: 'Bearer lumino-browser-revalidation-fixture-only' },
  });
}

export async function signIn(page, baseURL) {
  const response = await page.request.post(`${baseURL}/api/v1/admin/login`, {
    headers: { Origin: baseURL, 'X-Lumino-Request': '1' },
    data: { email: 'owner@example.test', password: 'lumino-browser-fixture' },
  });
  expect(response.status()).toBe(200);
}

export { expect };
