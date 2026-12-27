import {test,expect} from '@playwright/test';

test('new workspace supports responsive themes, locale and plain-text chat', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('AI Browser Test');
  await page.locator('#email').fill('ai-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page).toHaveURL(/\/account$/);
  // Intercept HTTP at browser boundary for deterministic UX checks. Laravel feature
  // tests exercise provider validation; this is not a physical-model inference test.
  await page.route('**/account/ai/models', route => route.fulfill({json:{models:['test:local']}}));
  let request;
  await page.route('**/account/ai/chat', route => {
    request = route.request().postDataJSON();
    return route.fulfill({json:{message:{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}}});
  });
  await page.goto('/account/ai');
  await expect(page.getByRole('heading',{name:'What would you like to work on?'})).toBeVisible();
  await expect(page.locator('#ai-model')).toHaveValue('test:local');
  const before = await page.locator('html').getAttribute('data-theme');
  await page.locator('#ai-theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',before==='dark'?'light':'dark');
  await page.getByRole('button',{name:'Write & create'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue(/Help me draft/);
  await page.locator('#ai-prompt').fill('Test workspace');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"] p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"] img')).toHaveCount(0);
  expect(request.messages).toEqual([{role:'user',content:'Test workspace'}]);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
  }
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#ai-menu').click();
  await expect(page.locator('#ai-new-chat')).toBeVisible();
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  await page.locator('a[lang="km"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang','km');
  await expect(page.getByRole('heading',{name:'តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.unroute('**/account/ai/models');
  await page.route('**/account/ai/models',route=>route.fulfill({status:503,json:{message:'Unavailable'}}));
  await page.locator('#ai-refresh').click();
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});
