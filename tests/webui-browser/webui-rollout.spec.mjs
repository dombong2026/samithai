import { expect, test } from '@playwright/test';

test('webui rollout: premium guest showcase, bilingual responsive UI, disabled inference', async ({ page }, testInfo) => {
  const widths = [320, 390, 768, 1024, 1440];
  const examples = ['assistant', 'writer', 'developer', 'translator', 'documents', 'research'];
  const errors = [];
  const apiRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (new URL(req.url()).pathname.startsWith('/account/ai')) apiRequests.push(req.url());
  });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('h1')).toContainText('Think. Create.');
  await expect(page.getByText('Product preview · AI access not yet open')).toBeVisible();
  await expect(page.locator('[data-ai-showcase]')).toBeVisible();
  await expect(page.locator('.cap')).toHaveCount(6);
  await expect(page.locator('.platform')).toHaveCount(3);
  await expect(page.locator('.audience')).toHaveCount(4);
  await expect(page.locator('#ai-prompt,#ai-model,#ai-send,[data-ai-workspace]')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Marketplace navigation' })).toHaveCount(0);
  await expect(page.locator('a[href$="/prompts"],a[href$="/cart"],.prompt-grid,.category-grid')).toHaveCount(0);
  expect((await page.request.get('/en/prompts')).status()).toBe(404);
  expect((await page.request.get('/km/prompts')).status()).toBe(404);
  await expect(page.locator('.lang a[lang="km"]')).toHaveCSS('font-family', /Noto Sans Khmer Variable/);
  await expect.poll(() => page.evaluate(async () => (await document.fonts.load('400 16px "Noto Sans Khmer Variable"', 'ខ្មែរ')).some(face => face.status === 'loaded'))).toBe(true);
  for (const locale of ['en', 'km']) {
    if (locale === 'km') await page.locator('.lang a[lang="km"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('h1')).toContainText(locale === 'en' ? 'Think. Create.' : 'គិត។ បង្កើត។');
    await expect(page.locator('.lang a[lang="' + locale + '"]')).toHaveAttribute('aria-current', 'true');
    await page.setViewportSize({ width: 390, height: 844 });
    for (const key of examples) {
      await page.locator('.cap[data-example="' + key + '"]').click();
      await expect(page.locator('.stage-option[data-example="' + key + '"]')).toBeFocused();
      await expect(page.locator('[data-example="' + key + '"][aria-pressed="true"]')).toHaveCount(2);
      await expect(page.locator('[data-example-panel]:visible')).toHaveCount(1);
      await expect(page.locator('[data-example-panel="' + key + '"]')).toBeVisible();
      await expect(page.locator('[data-example-panel="' + key + '"]')).toContainText(locale === 'en' ? 'Prewritten sample' : 'គំរូដែលបានរៀបចំជាមុន');
    }
    await page.locator('.stage-option[data-example="assistant"]').click();
    await expect(page.locator('[data-example-panel="assistant"]')).toBeVisible();
    const faq = page.locator('.faq-list details').nth(1);
    await faq.locator('summary').click();
    await expect(faq.locator('p')).toBeVisible();
    await faq.locator('summary').click();
    await expect(faq.locator('p')).toBeHidden();
    for (const theme of ['light', 'dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) {
        await page.locator('#showcase-theme').click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
        await expect(page.locator('.signin')).toBeVisible();
        await expect(page.locator('.cap-grid')).toBeVisible();
        await expect(page.locator('.site-footer')).toBeVisible();
        await expect.poll(() => page.evaluate(() => {
          // Detect clipped header controls even if a parent conceals overflow.
          return Array.from(document.querySelectorAll('.topbar .brand,.topbar .actions a,.topbar .theme,.topbar .appearance-main-menu summary'))
            .filter(node => node.getClientRects().length)
            .every(node => {
              const rect = node.getBoundingClientRect();
              return rect.left >= -1 && rect.right <= innerWidth + 1;
            });
        })).toBe(true);
        if (width === 390 || width === 1440) {
          await page.screenshot({ path: testInfo.outputPath(`${locale}-${theme}-${width}.png`), fullPage: true });
        }
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator('.appearance-main-menu');
  await menu.locator('summary').click();
  await expect(menu.locator('nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu.locator('nav')).toBeHidden();
  await page.locator('.signin').click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('form input[name="email"]')).toBeVisible();
  await expect(page.locator('link[href*="ai-panel.css"]')).toHaveCount(1);
  expect(errors).toEqual([]);
  expect(apiRequests).toEqual([]);
});
