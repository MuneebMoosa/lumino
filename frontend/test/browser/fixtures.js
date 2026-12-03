import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  resetCatalog: [async ({ baseURL, request }, use) => {
    const apiPort = Number(new URL(baseURL).port) + 1000;
    const response = await request.post(`http://127.0.0.1:${apiPort}/__test/reset`);
    expect(response.status()).toBe(204);
    await use();
  }, { auto: true }],
});

export async function signIn(page, baseURL) {
  const response = await page.request.post(`${baseURL}/api/v1/admin/login`, {
    headers: { Origin: baseURL, 'X-Lumino-Request': '1' },
    data: { email: 'owner@example.test', password: 'lumino-browser-fixture' },
  });
  expect(response.status()).toBe(200);
}

export { expect };
