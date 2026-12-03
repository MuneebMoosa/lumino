import { defineConfig, devices } from '@playwright/test';

const themes = ['normal', 'christmas'];
const firstPort = Number(process.env.LUMINO_TEST_PORT ?? 3100);
const production = process.env.LUMINO_BROWSER_PRODUCTION === '1';
const revalidation = production ? { REVALIDATION_SECRET: 'lumino-browser-revalidation-fixture-only' } : {};

export default defineConfig({
  testDir: './test/browser',
  timeout: 60_000,
  workers: 1,
  webServer: themes.flatMap((theme, index) => {
    const port = firstPort + index;
    const apiPort = port + 1000;
    const apiOrigin = `http://127.0.0.1:${apiPort}`;
    return [{
      command: `node ../backend/test-support/browser.js ${apiPort} ${port} ${theme}`,
      url: `${apiOrigin}/api/v1/health`,
      timeout: 120_000,
      env: revalidation,
    }, {
      command: production
        ? `node node_modules/next/dist/bin/next build && node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ${port}`
        : `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}`,
      timeout: 120_000,
      env: { ...revalidation, LUMINO_API_URL: apiOrigin, LUMINO_TEST_DIST_DIR: `.next-test-${theme}-${port}` },
    }];
  }),
  projects: themes.map((theme, index) => ({
    name: theme,
    use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${firstPort + index}` },
  })),
});

