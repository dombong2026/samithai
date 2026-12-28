import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import office from '../../apps/desktop/tests/office-fixtures.cjs';

test('private workspace history, streamed turn, stop, theme, Khmer and responsive UI', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('AI Browser Test');
  await page.locator('#email').fill('ai-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page).toHaveURL(/\/$/);
  // Synthetic Ollama on loopback exercises actual Laravel streaming, auth, database
  // and Chromium transport. No real model inference or production data.
  await page.goto('/account/ai');
  await expect(page.getByRole('heading',{name:'What would you like to work on?'})).toBeVisible();
  await expect(page.locator('#ai-model')).toHaveValue('test:local');
  const before=await page.locator('html').getAttribute('data-theme');
  await page.locator('#ai-theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',before==='dark'?'light':'dark');
  await page.getByRole('button',{name:'Write & create'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue(/Help me draft/);
  await page.locator('#ai-prompt').fill('Test workspace');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"] p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"] img')).toHaveCount(0);
  await expect(page.locator('#ai-stop')).toBeHidden();
  await expect(page.locator('#ai-conversation-title')).toHaveText('Test workspace');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('#ai-model')).toHaveValue('test:local');
  await page.locator('#ai-rename').click();
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  await page.locator('#ai-prompt').fill('Cancel fixture turn');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] p')).toContainText('Unfinished fixture');
  await page.locator('#ai-stop').click();
  await expect(page.locator('#ai-stop')).toBeHidden({timeout:18000});
  await expect(page.locator('#ai-chat-status')).toContainText('Generation stopped');
  await expect(page.locator('#ai-prompt')).toHaveValue('Cancel fixture turn');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
  }
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  await page.locator('#ai-menu').click();
  await page.locator('#ai-history-search').fill('missing');
  await expect(page.locator('#ai-history-list button')).toHaveCount(0);
  await page.locator('#ai-history-search').fill('private');
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const tool=page.locator('#ai-task-mode'),primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await tool.selectOption(kind);
    await primary.selectOption(first);await secondary.selectOption(second);
    await page.locator('#ai-prompt').fill(input);
    if(kind==='translator'){
      await secondary.selectOption('en');
      await expect(page.locator('#ai-send')).toBeDisabled();
      await secondary.selectOption('km');
    }
    await page.locator('#ai-send').click();
    await expect(page.locator('#ai-stop')).toBeHidden({timeout:18000});
    await expect(page.locator('[data-role="user"] p')).toHaveText(new RegExp(expected));
    await expect(page.locator('[data-role="assistant"] p')).toHaveText('Task fixture result');
    await expect(page.locator('#ai-task-mode')).toHaveValue(kind);
  }
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  // The reply must be physically visible above the composer, not merely in the DOM.
  await expect.poll(()=>page.evaluate(()=>{
    const result=document.querySelector('[data-role="assistant"]');
    const area=document.querySelector('.ai-content').getBoundingClientRect();
    const reply=result.getBoundingClientRect();
    const composer=document.querySelector('.ai-composer-wrap').getBoundingClientRect();
    return reply.bottom<=composer.top+2&&reply.top>=area.top-2&&reply.bottom<=area.bottom+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('translator-desktop-preview.png')});
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
    await expect(page.locator('#ai-task-options')).toBeVisible();
  }
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang','km');
  await expect(page.getByRole('heading',{name:'តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?'})).toBeVisible();
  await page.locator('#ai-task-mode').selectOption('translator');
  await expect(page.getByRole('heading',{name:'AI បកប្រែ'})).toBeVisible();
  await expect(page.locator('#ai-task-primary-label')).toHaveText('ភាសាដើម');
  await page.locator('#ai-theme').click();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  const khmerFontLoaded=await page.evaluate(async()=>{
    const fonts=await document.fonts.load('15px "Noto Sans Khmer Variable"','ភាសាខ្មែរ');
    return fonts.length>0&&fonts.every(font=>font.status==='loaded');
  });
  expect(khmerFontLoaded).toBe(true);
  await page.screenshot({path:test.info().outputPath('translator-khmer-mobile-preview.png')});
  await page.route('**/account/ai/models',route=>route.fulfill({status:503,json:{message:'Unavailable'}}));
  await page.locator('#ai-refresh').click();
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded document import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('test:local');
  await page.locator('#ai-task-mode').selectOption('document');
  await expect(page.getByRole('heading',{name:'AI Documents'})).toBeVisible();
  await expect(page.locator('[data-ai-tool="document"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-ai-tool="assistant"]')).toHaveAttribute('aria-pressed','false');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send');
  await expect(file).toBeVisible();
  await file.setInputFiles({name:'unsupported.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7')});
  await expect(page.locator('#ai-document-status')).toHaveAttribute('data-error','true');
  await expect(send).toBeDisabled();
  await file.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from([0xff,0xfe])});
  await expect(page.locator('#ai-document-status')).toHaveAttribute('data-error','true');
  await file.setInputFiles({name:'large.md',mimeType:'text/markdown',buffer:Buffer.from('x'.repeat(2501))});
  await expect(page.locator('#ai-document-status')).toHaveAttribute('data-error','true');
  await prompt.fill(Array(81).fill('line').join('\n'));
  await expect(send).toBeDisabled();
  await file.setInputFiles({name:'private-source.md',mimeType:'text/markdown',buffer:Buffer.from('Fixture document line one.\r\nFixture document line two.')});
  await expect(prompt).toHaveValue('Fixture document line one.\nFixture document line two.');
  await expect(page.locator('#ai-document-status')).toContainText('Text loaded');
  await expect(page.locator('#ai-document-privacy')).toContainText('hosted engine');
  await expect(page.locator('#ai-history-list button')).toHaveCount(0);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
    await expect(file).toBeVisible();
    await expect(send).toBeEnabled();
  }
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('documents-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Document fixture result [L1]');
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Reference check');
  await page.locator('[data-ai-tool="document"]').click();
  await page.locator('#ai-task-primary').selectOption('compare');
  const inputs=[{name:'private-report.csv',mimeType:'text/csv',buffer:Buffer.from('status,open')},{name:'private-report.json',mimeType:'application/json',buffer:Buffer.from('{"status":"closed"}')}];
  await file.setInputFiles([...inputs,{name:'third.txt',mimeType:'text/plain',buffer:Buffer.from('text')},{name:'fourth.txt',mimeType:'text/plain',buffer:Buffer.from('text')}]);
  await expect(page.locator('#ai-document-status')).toHaveAttribute('data-error','true');
  await expect(send).toBeDisabled();
  await file.setInputFiles([...inputs,{name:'bad.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7')}]);
  await expect(page.locator('#ai-document-status')).toHaveAttribute('data-error','true');
  await expect(prompt).toHaveValue('');
  await expect(send).toBeDisabled();
  await file.setInputFiles(inputs);
  await expect(prompt).toHaveValue('--- Source 1 ---\nstatus,open\n\n--- Source 2 ---\n{"status":"closed"}');
  await expect(prompt).not.toHaveValue(/private-report/);
  await send.click();
  await expect(page.locator('[data-role="user"] p')).toContainText('Compare the supplied source excerpts');
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Reference check');
  await page.locator('#ai-task-primary').selectOption('ask');
  await file.setInputFiles(inputs);
  const question=page.locator('#ai-document-question');
  await expect(question).toBeVisible();
  await expect(send).toBeDisabled();
  await question.fill('What changed?');
  await expect(send).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('documents-question-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="user"] p')).toContainText('User question: What changed?');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: {"status":"closed"}');
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await page.locator('#ai-task-mode').selectOption('document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


test('independent local Office extraction rejects unsafe packages and submits only reviewed text', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Office Browser Test');
  await page.locator('#email').fill('ai-office-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('test:local');
  await page.locator('[data-ai-tool="document"]').click();
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  let turns=0,external=0;
  page.on('request',request=>{if(request.url().includes('/turn'))turns++;if(request.url().includes('example.invalid'))external++;});
  const item=(name,buffer)=>({name,mimeType:'application/octet-stream',buffer});
  for(const invalid of [
    [item('broken.docx',Buffer.from('not a zip'))],
    [item('macro.docm',office.docx())],
    [item('wrong.xlsx',office.docx())],
    [item('entity.docx',office.dtd())],
    [item('oversized.docx',office.docx('<w:p><w:r><w:t>'+ 'x'.repeat(2501)+'</w:t></w:r></w:p>'))],
    [item('valid.docx',office.docx()),item('broken.pptx',Buffer.from('x'))],
  ]){
    await file.setInputFiles(invalid);
    await expect(status).toHaveAttribute('data-error','true');
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  await file.setInputFiles(office.officeFiles().map(([name,bytes])=>item(name,bytes)));
  await expect(prompt).toHaveValue(office.expected);
  await expect(status).toContainText('Text loaded');
  await expect(page.locator('#ai-document-count')).toContainText('13/80 lines');
  await page.locator('#ai-document-clear').click();
  await expect(prompt).toHaveValue('');
  await expect(send).toBeDisabled();
  await expect(page.locator('#ai-document-review')).toBeHidden();
  await file.setInputFiles(office.officeFiles().map(([name,bytes])=>item(name,bytes)));
  await expect(prompt).toHaveValue(office.expected);
  await expect(send).toBeEnabled();
  expect(turns).toBe(0);expect(external).toBe(0);
  await expect(page.locator('#ai-history-list button')).toHaveCount(0);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] p')).toContainText('Office fixture result');
});
