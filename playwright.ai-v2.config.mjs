import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/ai-browser',
  timeout: 90_000,
  globalTimeout: 300_000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:8000', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: {...devices['Desktop Chrome']} },
    { name: 'mobile-chromium', use: {...devices['Pixel 7']} },
  ],
  webServer: process.env.SAMITH_AI_EXTERNAL_TEST_SERVER === '1' ? undefined : {
    command: 'php artisan serve --host=127.0.0.1 --port=8000 --no-reload',
    url: 'http://127.0.0.1:8000',
    env: {SAMITH_AI_V2_ENABLED:'true',SAMITH_AI_V2_SEMANTIC_ENABLED:'true',SAMITH_AI_V2_INDEX_ENABLED:'true',SAMITH_AI_V2_MODELS:'test:local',PHP_CLI_SERVER_WORKERS:'4',CACHE_STORE:'database'},
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
