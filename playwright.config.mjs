import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  timeout: 30_000,
  retries: 1,
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:8000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'php artisan serve --host=127.0.0.1 --port=8000',
    url: 'http://127.0.0.1:8000',
    // Isolated historical browser regression suite; does not bypass installer protection.
    env: { APP_ENV: 'ci-legacy', SAMITH_LEGACY_MARKETPLACE_TEST_MODE: 'true' },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
