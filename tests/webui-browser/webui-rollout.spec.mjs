import { expect, test } from '@playwright/test';

test('webui rollout: real layout, two themes, Khmer font and honest disabled AI state', async ({ page }, testInfo) => {
  const widths = [320, 390, 768, 1024, 1440];
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('heading', { name: 'A space for your next idea.' })).toBeVisible();
  await expect(page.getByText('AI generation is not enabled yet')).toBeVisible();
  await expect(page.locator('.webui-tool')).toHaveCount(4);
  await expect(page.locator('a[href$="/prompts"], a[href$="/cart"], a[href*="/categories/"]')).toHaveCount(0);
  expect((await page.request.get('/en/prompts')).status()).toBe(404);
  expect((await page.request.get('/km/prompts')).status()).toBe(404);
  await expect(page.locator('.webui-languages a[lang="km"]')).toHaveCSS('font-family', /Samith Khmer/);
  await expect.poll(() => page.evaluate(async () => (await document.fonts.load('400 16px "Samith Khmer"', 'ខ្មែរ')).some(face => face.status === 'loaded'))).toBe(true);
  await expect(page.locator('.webui-actions a[href$="/login"]')).toBeVisible();
  await expect(page.locator('.webui-actions a[href*="/account/ai"]')).toHaveCount(0);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.webui-tool-panel')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await page.screenshot({ path: testInfo.outputPath(`light-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const before = await page.locator('html').getAttribute('data-theme');
  await page.getByRole('button', { name: 'Switch light or dark theme' }).click();
  const after = before === 'light' ? 'dark' : 'light';
  await expect(page.locator('html')).toHaveAttribute('data-theme', after);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', after);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await page.screenshot({ path: testInfo.outputPath(`${after}-${width}.png`), fullPage: true });
  }
  await page.goto('/km');
  await expect(page.getByRole('heading', { name: 'កន្លែងសម្រាប់គំនិតថ្មីៗរបស់អ្នក។' })).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const loaded = await document.fonts.load('400 16px "Samith Khmer"', 'ខ្មែរ');
    return loaded.some(face => face.status === 'loaded');
  })).toBe(true);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    await page.screenshot({ path: testInfo.outputPath(`khmer-${width}.png`), fullPage: true });
  }
  await page.locator('.webui-actions a[href$="/login"]').click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('form input[name="email"]')).toBeVisible();
  await expect(page.locator('link[href*="webui.css"]')).toHaveCount(1);
});
