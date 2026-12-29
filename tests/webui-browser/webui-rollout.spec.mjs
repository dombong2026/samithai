import { expect, test } from '@playwright/test';

test('webui rollout: standalone AI workspace, no storefront, responsive, disabled inference', async ({ page }, testInfo) => {
  const widths = [320, 390, 768, 1024, 1440];
  const errors = [];
  const apiRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (new URL(req.url()).pathname.startsWith('/account/ai')) apiRequests.push(req.url()); });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('heading', { name: 'What would you like to work on?' })).toBeVisible();
  await expect(page.getByText('AI generation is not enabled yet')).toBeVisible();
  await expect(page.locator('[data-entry-card]')).toHaveCount(5);
  await expect(page.locator('#ai-prompt')).toBeDisabled();
  await expect(page.locator('#ai-model')).toBeDisabled();
  await expect(page.locator('#ai-send')).toBeDisabled();
  await expect(page.getByRole('navigation', { name: 'Marketplace navigation' })).toHaveCount(0);
  await expect(page.locator('a[href$="/prompts"],a[href$="/cart"],.prompt-grid,.category-grid')).toHaveCount(0);
  expect((await page.request.get('/en/prompts')).status()).toBe(404);
  expect((await page.request.get('/km/prompts')).status()).toBe(404);
  await expect(page.locator('.ai-languages a[lang="km"]')).toHaveCSS('font-family', /Noto Sans Khmer Variable/);
  await expect.poll(() => page.evaluate(async () => (await document.fonts.load('400 16px "Noto Sans Khmer Variable"', 'ខ្មែរ')).some(face => face.status === 'loaded'))).toBe(true);
  await page.locator('[data-entry-card="writer"]').click();
  await expect(page.getByRole('heading', { name: 'AI Writer' })).toBeVisible();
  await expect(page.locator('#ai-prompt')).toBeDisabled();
  await page.locator('[data-entry-card="assistant"]').click();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await expect(page.locator('.ai-composer')).toBeVisible();
    // Guest actions must not be clipped behind the composer.
    await expect.poll(() => page.evaluate(() => {
      const actions=document.querySelector('.ai-entry-login-buttons').getBoundingClientRect();
      const composer=document.querySelector('.ai-composer').getBoundingClientRect();
      return actions.bottom <= composer.top && getComputedStyle(document.querySelector('.ai-content')).overflowY === 'visible';
    })).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`light-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#ai-sidebar')).toBeHidden();
  await page.locator('#ai-menu').click();
  await expect(page.locator('#ai-sidebar')).toBeVisible();
  await page.locator('#ai-menu').click();
  await page.locator('#entry-tool-toggle').click();
  await page.locator('[data-entry-tool="translator"]').click();
  await expect(page.locator('#ai-sidebar')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'AI Translator' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch light or dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await page.screenshot({ path: testInfo.outputPath(`dark-${width}.png`), fullPage: true });
  }
  await page.goto('/km');
  await expect(page.getByRole('heading', { name: 'តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?' })).toBeVisible();
  await expect.poll(() => page.evaluate(async () => (await document.fonts.load('400 16px "Noto Sans Khmer Variable"', 'ខ្មែរ')).some(face => face.status === 'loaded'))).toBe(true);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await page.screenshot({ path: testInfo.outputPath(`khmer-${width}.png`), fullPage: true });
  }
  await page.locator('.ai-entry-login-buttons a[href$="/login"]').click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('form input[name="email"]')).toBeVisible();
  await expect(page.locator('link[href*="ai-panel.css"]')).toHaveCount(1);
  expect(errors).toEqual([]);
  expect(apiRequests).toEqual([]);
});
