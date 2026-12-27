import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/ai-browser',
  timeout: 45_000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:8000', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: {...devices['Desktop Chrome']} },
    { name: 'mobile-chromium', use: {...devices['Pixel 7']} },
  ],
  webServer: {
    command: 'php artisan serve --host=127.0.0.1 --port=8000',
    url: 'http://127.0.0.1:8000',
    env: {SAMITH_AI_V2_ENABLED: 'true'},
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
