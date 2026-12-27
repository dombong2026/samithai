import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/webui-browser',
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:8001',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'cd public && php -S 127.0.0.1:8001 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
    url: 'http://127.0.0.1:8001',
    env: { SAMITH_LEGACY_MARKETPLACE_TEST_MODE: 'false', SAMITH_WEBUI_ENABLED: 'true', SAMITH_AI_V2_ENABLED: 'false', APP_URL: 'http://127.0.0.1:8001' },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
