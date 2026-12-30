import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {reviewLargerTextFile} from './knowledge-file-flow.mjs';
import {reviewLargerPdf} from './pdf-review-flow.mjs';
import {reviewImage} from './image-review-flow.mjs';
import office from '../../apps/desktop/tests/office-fixtures.cjs';
import pdf from '../../apps/desktop/tests/pdf-fixtures.cjs';

async function chooseTool(page, kind) {
  if (await page.evaluate(()=>innerWidth<768) && await page.locator('#ai-menu').getAttribute('aria-expanded')==='true') await page.locator('#ai-menu').click();
  await page.locator('#ai-tool-toggle').click();
  await page.locator('[data-ai-tool="'+kind+'"]').click();
}
async function openConversationActions(page) {
  if (await page.locator('#ai-conversation-bar').getAttribute('open')===null) await page.locator('#ai-conversation-actions').click();
}

test('private workspace history, streamed turn, stop, theme, Khmer and responsive UI', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('AI Browser Test');
  await page.locator('#email').fill('ai-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page).toHaveURL(/\/en$/);
  // Synthetic Ollama on loopback exercises actual Laravel streaming, auth, database
  // and Chromium transport. No real model inference or production data.
  await page.goto('/account/ai');
  await expect(page.getByRole('heading',{name:'What would you like to work on?'})).toBeVisible();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const before=await page.locator('html').getAttribute('data-theme');
  await page.locator('#ai-theme').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',before==='dark'?'light':'dark');
  await page.getByRole('button',{name:'Write & create'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue(/Help me draft/);
  await page.locator('#ai-prompt').fill('Test workspace');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"] img')).toHaveCount(0);
  await expect(page.locator('#ai-stop')).toBeHidden();
  await expect(page.locator('#ai-conversation-title')).toHaveText('Test workspace');
  await expect(page).toHaveURL(/\/en\/c\/[a-f0-9-]{36}$/);
  const chatPath=new URL(page.url()).pathname;
  // URL, not transient browser storage, must restore the private chat.
  await page.evaluate(()=>sessionStorage.removeItem('samith-ai-v2-active'));
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await page.locator('a[lang="km"]').click();
  await expect(page).toHaveURL(new RegExp(chatPath.replace('/en/','/km/')+'
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  // All formats preserve literal text and the JSON export excludes account UUIDs.
  for(const format of ['md','json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const nextDownload=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await nextDownload;expect(exported.suggestedFilename()).toBe('samith-ai-conversation.'+format);
    const content=await readFile(await exported.path(),'utf8');
    if(format==='json'){
      expect(JSON.parse(content)).toEqual({format:'samith-ai-conversation',schema:1,title:'My private chat',messages:[
        {role:'user',content:'Test workspace'},{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}]});
    }else expect(content).toContain('```text\n<img src=x onerror=alert(1)> safe literal\n```');
  }
  await openConversationActions(page);await page.locator('#ai-export-format').selectOption('txt');await page.locator('#ai-conversation-actions').click();
  const reuse=page.locator('[data-role="assistant"] [data-reuse]');
  await page.locator('#ai-prompt').fill('Keep this draft');
  await expect(reuse).toBeDisabled();
  await page.locator('#ai-prompt').fill('');
  await reuse.click();
  await expect(page.locator('#ai-prompt')).toHaveValue('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.locator('#ai-prompt').fill('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  // On compact windows the sidebar must scroll instead of having its footer
  // overlap the search or history controls.
  await expect.poll(()=>page.evaluate(()=>{
    const history=document.querySelector('.ai-history').getBoundingClientRect();
    const footer=document.querySelector('.ai-sidebar-bottom').getBoundingClientRect();
    return history.bottom<=footer.top+1;
  })).toBe(true);
  await page.locator('#ai-search-open').click({timeout:10000});
  await expect(page.locator('#ai-search-dialog')).toBeVisible();
  await page.locator('#ai-search-query').fill('safe literal');
  const searchResponse=page.waitForResponse(r=>r.url().endsWith('/conversations/search')&&r.request().method()==='POST');
  await page.locator('#ai-search-submit').click();
  const searchData=await (await searchResponse).json();
  expect(searchData.conversations).toHaveLength(1);expect(searchData.conversations[0].title).toBe('My private chat');
  expect(searchData.conversations[0]).not.toHaveProperty('messages');
  await expect(page.locator('#ai-search-results button')).toHaveText('My private chat');
  await page.screenshot({path:test.info().outputPath('private-search-preview.png')});
  await page.locator('#ai-search-results button').click();
  await expect(page.locator('#ai-search-dialog')).toBeHidden();
  // The search result selects the same active chat asynchronously. Its old
  // message text can match before the GET finishes and the mobile sidebar closes.
  // Wait for the mutation to finish and the actual mobile nav state before reopening.
  await expect(page.locator('#ai-export')).toBeEnabled();
  if((await page.evaluate(()=>innerWidth))<768)await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');

  // Explicit private library CRUD and draft reuse; no model request or automatic turn.
  let libraryTurns=0;
  const countTurn=request=>{if(request.method()==='POST' && /\/conversations\/[^/]+\/turn$/.test(request.url()))libraryTurns++};
  page.on('request',countTurn);
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#knowledge-list-status')).toHaveText('No saved sources match.');
  const excerpt='Fixture decision <img src=x onerror=alert(1)>\nខ្មែរ';
  await page.locator('#knowledge-title').fill('Private source <img src=x>');
  await page.locator('#knowledge-body').fill(excerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-status')).toHaveText('Source saved.');
  await expect(page.locator('#knowledge-list button')).toHaveText('Private source <img src=x>');
  await expect(page.locator('#knowledge-list img')).toHaveCount(0);
  await page.locator('#knowledge-search').fill('ខ្មែរ');
  const sourceSearch=page.waitForResponse(r=>r.url().endsWith('/knowledge/search')&&r.request().method()==='POST');
  await page.locator('#knowledge-find').click();
  const sourceData=await (await sourceSearch).json();
  expect(sourceData.sources).toHaveLength(1);expect(sourceData.sources[0]).not.toHaveProperty('body');
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-title').fill('Reviewed source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-list button')).toHaveText('Reviewed source');
  await expect(page.locator('#knowledge-use')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('private-knowledge-preview.png')});
  await page.locator('#knowledge-use').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-prompt')).toHaveValue(excerpt);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-title')).toHaveValue('Reviewed source');
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(1);
  await page.locator('#knowledge-new').click();
  await page.locator('#knowledge-title').fill('Second source');
  await page.locator('#knowledge-body').fill('Second reviewed excerpt');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-add')).toBeEnabled();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-list small')).toHaveText(['L2–L3','L6']);
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  // Saving another revision must not silently change an already selected snapshot.
  await page.locator('#knowledge-title').fill('Revised second source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-use-selection')).toBeEnabled();
  const conflict=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  expect((await conflict).status()).toBe(409);
  await expect(page.locator('#knowledge-selection-notice')).toContainText('A selected source changed or was deleted.');
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  await page.locator('#knowledge-selection-list').getByRole('button',{name:'Remove Second source',exact:true}).click();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-count')).toContainText('2/3');
  await page.screenshot({path:test.info().outputPath('multi-source-knowledge-preview.png')});
  const selection=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  const selectionResponse=await selection;
  expect(selectionResponse.status()).toBe(200);
  expect(selectionResponse.request().postDataJSON().sources.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-task-primary')).toHaveValue('compare');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  let semanticCalls=0;
  const countSemantic=request=>{if(request.method()==='POST'&&request.url().endsWith('/knowledge/semantic'))semanticCalls++};
  page.on('request',countSemantic);
  await page.locator('#knowledge-search').fill('policy change');
  await expect(page.locator('#knowledge-semantic')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());
  await page.locator('#knowledge-semantic').click();
  expect(semanticCalls).toBe(0);
  page.once('dialog',d=>d.accept());
  const ranked=page.waitForResponse(r=>r.url().endsWith('/knowledge/semantic')&&r.request().method()==='POST');
  await page.locator('#knowledge-semantic').click();
  const rankedResponse=await ranked;
  expect(rankedResponse.status()).toBe(200);
  expect(rankedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const rankedData=await rankedResponse.json();
  expect(rankedData.examined).toBe(2);
  expect(rankedData.sources.map(s=>s.title)).toEqual(['Reviewed source','Revised second source']);
  expect(rankedData.sources.every(s=>!Object.hasOwn(s,'body'))).toBe(true);
  expect(rankedData).not.toHaveProperty('embeddings');
  expect(semanticCalls).toBe(1);page.off('request',countSemantic);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await page.locator('#knowledge-add').click();
  }
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await expect(page.locator('#knowledge-semantic-question')).toContainText('policy change');
  await page.screenshot({path:test.info().outputPath('semantic-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  let builds=0;const countBuild=r=>{if(r.method()==='POST'&&r.url().endsWith('/index'))builds++};page.on('request',countBuild);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-build')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());await page.locator('#knowledge-index-build').click();expect(builds).toBe(0);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    page.once('dialog',d=>d.accept());
    const build=page.waitForResponse(r=>r.url().endsWith('/index')&&r.request().method()==='POST');
    await page.locator('#knowledge-index-build').click();
    const response=await build;expect(response.status()).toBe(200);
    expect(Object.keys(response.request().postDataJSON())).toEqual(['revision']);
    const data=await response.json();expect(data.indexed.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
    await expect(page.locator('#knowledge-index-build')).toHaveText('Rebuild index');
    await expect(page.locator('#knowledge-status')).toHaveText('Search index saved.');
  }
  expect(builds).toBe(2);page.off('request',countBuild);
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-search').fill('policy change');
  page.once('dialog',d=>d.accept());
  const indexed=page.waitForResponse(r=>r.url().endsWith('/knowledge/index-search')&&r.request().method()==='POST');
  await page.locator('#knowledge-index-search').click();
  const indexedResponse=await indexed;expect(indexedResponse.status()).toBe(200);
  expect(indexedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const indexedData=await indexedResponse.json();
  expect(indexedData.examined).toBe(2);expect(indexedData.stale).toBe(0);
  expect(indexedData.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1)).toBe(true);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-part')).toHaveText('Best matching passage: 1 of 1');
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 1');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText(excerpt.trim());
  await page.locator('#knowledge-add-passage').click();
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  await page.locator('#knowledge-export-format').selectOption('json');
  const evidenceDownloadPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const evidenceDownload=await evidenceDownloadPromise;
  expect(evidenceDownload.suggestedFilename()).toBe('samith-knowledge-evidence.json');
  const evidence=JSON.parse(await readFile(await evidenceDownload.path(),'utf8'));
  expect(evidence.question).toBe('policy change');
  expect(evidence.sources[0]).toMatchObject({title:'Reviewed source',part:1,parts:1,text:excerpt.trim(),startChar:1,endChar:[...excerpt.trim()].length});
  expect(evidence.draft).toContain('passage 1/1');
  expect(JSON.stringify(evidence)).not.toContain(indexedData.sources[0].id);
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('indexed-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('#knowledge-index-remove').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('1/50');
  await expect(page.locator('#knowledge-status')).toHaveText('Search index removed.');
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-list').getByRole('button',{name:'Revised second source',exact:true}).click();
  await page.locator('#knowledge-body').fill('Edited source must invalidate index');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  await expect(page.locator('#knowledge-index-build')).toHaveText('Build index');
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#knowledge-delete')).toBeEnabled();
    page.once('dialog',d=>d.accept());
    await page.locator('#knowledge-delete').click();
    await expect(page.locator('#knowledge-status')).toHaveText('Source deleted.');
  }
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  const longExcerpt='a'.repeat(719)+'\n Khmer 😀\n'+'b'.repeat(100);
  await page.locator('#knowledge-title').fill('Passage navigation fixture');
  await page.locator('#knowledge-body').fill(longExcerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 2 of 2 · L2–L3 · characters 722–');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText('Khmer 😀\n'+'b'.repeat(100));
  await page.locator('#knowledge-passage-prev').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-export-format').selectOption('md');
  const markdownPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const markdown=await markdownPromise;
  expect(markdown.suggestedFilename()).toBe('samith-knowledge-evidence.md');
  expect(await readFile(await markdown.path(),'utf8')).toContain('passage 2/2');
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await page.locator('#knowledge-summary').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('summarize');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-report').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('report');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  page.once('dialog',d=>d.accept());await page.locator('#knowledge-delete').click();
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  await page.locator('#knowledge-close').click();
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='true' && (await page.evaluate(()=>innerWidth))<768)await page.locator('#ai-menu').click();
  expect(libraryTurns).toBe(0);page.off('request',countTurn);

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
  await expect(page).toHaveURL(/\/en$/);
  await page.locator('#ai-menu').click();
  await page.locator('#ai-history-search').fill('missing');
  await expect(page.locator('#ai-history-list button')).toHaveCount(0);
  await page.locator('#ai-history-search').fill('private');
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click({timeout:10000});
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await expect(page).toHaveURL(new RegExp(chatPath+'
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  await expect(page).toHaveURL(/\/en$/);
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
));
  await expect(page.locator('#ai-conversation-title')).toHaveText('Test workspace');
  await page.locator('a[lang="en"]').click();
  await expect(page).toHaveURL(new RegExp(chatPath+'
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  // All formats preserve literal text and the JSON export excludes account UUIDs.
  for(const format of ['md','json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const nextDownload=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await nextDownload;expect(exported.suggestedFilename()).toBe('samith-ai-conversation.'+format);
    const content=await readFile(await exported.path(),'utf8');
    if(format==='json'){
      expect(JSON.parse(content)).toEqual({format:'samith-ai-conversation',schema:1,title:'My private chat',messages:[
        {role:'user',content:'Test workspace'},{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}]});
    }else expect(content).toContain('```text\n<img src=x onerror=alert(1)> safe literal\n```');
  }
  await openConversationActions(page);await page.locator('#ai-export-format').selectOption('txt');await page.locator('#ai-conversation-actions').click();
  const reuse=page.locator('[data-role="assistant"] [data-reuse]');
  await page.locator('#ai-prompt').fill('Keep this draft');
  await expect(reuse).toBeDisabled();
  await page.locator('#ai-prompt').fill('');
  await reuse.click();
  await expect(page.locator('#ai-prompt')).toHaveValue('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.locator('#ai-prompt').fill('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  // On compact windows the sidebar must scroll instead of having its footer
  // overlap the search or history controls.
  await expect.poll(()=>page.evaluate(()=>{
    const history=document.querySelector('.ai-history').getBoundingClientRect();
    const footer=document.querySelector('.ai-sidebar-bottom').getBoundingClientRect();
    return history.bottom<=footer.top+1;
  })).toBe(true);
  await page.locator('#ai-search-open').click({timeout:10000});
  await expect(page.locator('#ai-search-dialog')).toBeVisible();
  await page.locator('#ai-search-query').fill('safe literal');
  const searchResponse=page.waitForResponse(r=>r.url().endsWith('/conversations/search')&&r.request().method()==='POST');
  await page.locator('#ai-search-submit').click();
  const searchData=await (await searchResponse).json();
  expect(searchData.conversations).toHaveLength(1);expect(searchData.conversations[0].title).toBe('My private chat');
  expect(searchData.conversations[0]).not.toHaveProperty('messages');
  await expect(page.locator('#ai-search-results button')).toHaveText('My private chat');
  await page.screenshot({path:test.info().outputPath('private-search-preview.png')});
  await page.locator('#ai-search-results button').click();
  await expect(page.locator('#ai-search-dialog')).toBeHidden();
  // The search result selects the same active chat asynchronously. Its old
  // message text can match before the GET finishes and the mobile sidebar closes.
  // Wait for the mutation to finish and the actual mobile nav state before reopening.
  await expect(page.locator('#ai-export')).toBeEnabled();
  if((await page.evaluate(()=>innerWidth))<768)await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');

  // Explicit private library CRUD and draft reuse; no model request or automatic turn.
  let libraryTurns=0;
  const countTurn=request=>{if(request.method()==='POST' && /\/conversations\/[^/]+\/turn$/.test(request.url()))libraryTurns++};
  page.on('request',countTurn);
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#knowledge-list-status')).toHaveText('No saved sources match.');
  const excerpt='Fixture decision <img src=x onerror=alert(1)>\nខ្មែរ';
  await page.locator('#knowledge-title').fill('Private source <img src=x>');
  await page.locator('#knowledge-body').fill(excerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-status')).toHaveText('Source saved.');
  await expect(page.locator('#knowledge-list button')).toHaveText('Private source <img src=x>');
  await expect(page.locator('#knowledge-list img')).toHaveCount(0);
  await page.locator('#knowledge-search').fill('ខ្មែរ');
  const sourceSearch=page.waitForResponse(r=>r.url().endsWith('/knowledge/search')&&r.request().method()==='POST');
  await page.locator('#knowledge-find').click();
  const sourceData=await (await sourceSearch).json();
  expect(sourceData.sources).toHaveLength(1);expect(sourceData.sources[0]).not.toHaveProperty('body');
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-title').fill('Reviewed source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-list button')).toHaveText('Reviewed source');
  await expect(page.locator('#knowledge-use')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('private-knowledge-preview.png')});
  await page.locator('#knowledge-use').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-prompt')).toHaveValue(excerpt);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-title')).toHaveValue('Reviewed source');
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(1);
  await page.locator('#knowledge-new').click();
  await page.locator('#knowledge-title').fill('Second source');
  await page.locator('#knowledge-body').fill('Second reviewed excerpt');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-add')).toBeEnabled();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-list small')).toHaveText(['L2–L3','L6']);
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  // Saving another revision must not silently change an already selected snapshot.
  await page.locator('#knowledge-title').fill('Revised second source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-use-selection')).toBeEnabled();
  const conflict=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  expect((await conflict).status()).toBe(409);
  await expect(page.locator('#knowledge-selection-notice')).toContainText('A selected source changed or was deleted.');
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  await page.locator('#knowledge-selection-list').getByRole('button',{name:'Remove Second source',exact:true}).click();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-count')).toContainText('2/3');
  await page.screenshot({path:test.info().outputPath('multi-source-knowledge-preview.png')});
  const selection=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  const selectionResponse=await selection;
  expect(selectionResponse.status()).toBe(200);
  expect(selectionResponse.request().postDataJSON().sources.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-task-primary')).toHaveValue('compare');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  let semanticCalls=0;
  const countSemantic=request=>{if(request.method()==='POST'&&request.url().endsWith('/knowledge/semantic'))semanticCalls++};
  page.on('request',countSemantic);
  await page.locator('#knowledge-search').fill('policy change');
  await expect(page.locator('#knowledge-semantic')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());
  await page.locator('#knowledge-semantic').click();
  expect(semanticCalls).toBe(0);
  page.once('dialog',d=>d.accept());
  const ranked=page.waitForResponse(r=>r.url().endsWith('/knowledge/semantic')&&r.request().method()==='POST');
  await page.locator('#knowledge-semantic').click();
  const rankedResponse=await ranked;
  expect(rankedResponse.status()).toBe(200);
  expect(rankedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const rankedData=await rankedResponse.json();
  expect(rankedData.examined).toBe(2);
  expect(rankedData.sources.map(s=>s.title)).toEqual(['Reviewed source','Revised second source']);
  expect(rankedData.sources.every(s=>!Object.hasOwn(s,'body'))).toBe(true);
  expect(rankedData).not.toHaveProperty('embeddings');
  expect(semanticCalls).toBe(1);page.off('request',countSemantic);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await page.locator('#knowledge-add').click();
  }
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await expect(page.locator('#knowledge-semantic-question')).toContainText('policy change');
  await page.screenshot({path:test.info().outputPath('semantic-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  let builds=0;const countBuild=r=>{if(r.method()==='POST'&&r.url().endsWith('/index'))builds++};page.on('request',countBuild);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-build')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());await page.locator('#knowledge-index-build').click();expect(builds).toBe(0);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    page.once('dialog',d=>d.accept());
    const build=page.waitForResponse(r=>r.url().endsWith('/index')&&r.request().method()==='POST');
    await page.locator('#knowledge-index-build').click();
    const response=await build;expect(response.status()).toBe(200);
    expect(Object.keys(response.request().postDataJSON())).toEqual(['revision']);
    const data=await response.json();expect(data.indexed.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
    await expect(page.locator('#knowledge-index-build')).toHaveText('Rebuild index');
    await expect(page.locator('#knowledge-status')).toHaveText('Search index saved.');
  }
  expect(builds).toBe(2);page.off('request',countBuild);
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-search').fill('policy change');
  page.once('dialog',d=>d.accept());
  const indexed=page.waitForResponse(r=>r.url().endsWith('/knowledge/index-search')&&r.request().method()==='POST');
  await page.locator('#knowledge-index-search').click();
  const indexedResponse=await indexed;expect(indexedResponse.status()).toBe(200);
  expect(indexedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const indexedData=await indexedResponse.json();
  expect(indexedData.examined).toBe(2);expect(indexedData.stale).toBe(0);
  expect(indexedData.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1)).toBe(true);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-part')).toHaveText('Best matching passage: 1 of 1');
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 1');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText(excerpt.trim());
  await page.locator('#knowledge-add-passage').click();
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  await page.locator('#knowledge-export-format').selectOption('json');
  const evidenceDownloadPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const evidenceDownload=await evidenceDownloadPromise;
  expect(evidenceDownload.suggestedFilename()).toBe('samith-knowledge-evidence.json');
  const evidence=JSON.parse(await readFile(await evidenceDownload.path(),'utf8'));
  expect(evidence.question).toBe('policy change');
  expect(evidence.sources[0]).toMatchObject({title:'Reviewed source',part:1,parts:1,text:excerpt.trim(),startChar:1,endChar:[...excerpt.trim()].length});
  expect(evidence.draft).toContain('passage 1/1');
  expect(JSON.stringify(evidence)).not.toContain(indexedData.sources[0].id);
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('indexed-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('#knowledge-index-remove').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('1/50');
  await expect(page.locator('#knowledge-status')).toHaveText('Search index removed.');
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-list').getByRole('button',{name:'Revised second source',exact:true}).click();
  await page.locator('#knowledge-body').fill('Edited source must invalidate index');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  await expect(page.locator('#knowledge-index-build')).toHaveText('Build index');
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#knowledge-delete')).toBeEnabled();
    page.once('dialog',d=>d.accept());
    await page.locator('#knowledge-delete').click();
    await expect(page.locator('#knowledge-status')).toHaveText('Source deleted.');
  }
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  const longExcerpt='a'.repeat(719)+'\n Khmer 😀\n'+'b'.repeat(100);
  await page.locator('#knowledge-title').fill('Passage navigation fixture');
  await page.locator('#knowledge-body').fill(longExcerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 2 of 2 · L2–L3 · characters 722–');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText('Khmer 😀\n'+'b'.repeat(100));
  await page.locator('#knowledge-passage-prev').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-export-format').selectOption('md');
  const markdownPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const markdown=await markdownPromise;
  expect(markdown.suggestedFilename()).toBe('samith-knowledge-evidence.md');
  expect(await readFile(await markdown.path(),'utf8')).toContain('passage 2/2');
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await page.locator('#knowledge-summary').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('summarize');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-report').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('report');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  page.once('dialog',d=>d.accept());await page.locator('#knowledge-delete').click();
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  await page.locator('#knowledge-close').click();
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='true' && (await page.evaluate(()=>innerWidth))<768)await page.locator('#ai-menu').click();
  expect(libraryTurns).toBe(0);page.off('request',countTurn);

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
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click({timeout:10000});
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
));
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await openConversationActions(page);await page.locator('#ai-rename').click();
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  // All formats preserve literal text and the JSON export excludes account UUIDs.
  for(const format of ['md','json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const nextDownload=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await nextDownload;expect(exported.suggestedFilename()).toBe('samith-ai-conversation.'+format);
    const content=await readFile(await exported.path(),'utf8');
    if(format==='json'){
      expect(JSON.parse(content)).toEqual({format:'samith-ai-conversation',schema:1,title:'My private chat',messages:[
        {role:'user',content:'Test workspace'},{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}]});
    }else expect(content).toContain('```text\n<img src=x onerror=alert(1)> safe literal\n```');
  }
  await openConversationActions(page);await page.locator('#ai-export-format').selectOption('txt');await page.locator('#ai-conversation-actions').click();
  const reuse=page.locator('[data-role="assistant"] [data-reuse]');
  await page.locator('#ai-prompt').fill('Keep this draft');
  await expect(reuse).toBeDisabled();
  await page.locator('#ai-prompt').fill('');
  await reuse.click();
  await expect(page.locator('#ai-prompt')).toHaveValue('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.locator('#ai-prompt').fill('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  // On compact windows the sidebar must scroll instead of having its footer
  // overlap the search or history controls.
  await expect.poll(()=>page.evaluate(()=>{
    const history=document.querySelector('.ai-history').getBoundingClientRect();
    const footer=document.querySelector('.ai-sidebar-bottom').getBoundingClientRect();
    return history.bottom<=footer.top+1;
  })).toBe(true);
  await page.locator('#ai-search-open').click({timeout:10000});
  await expect(page.locator('#ai-search-dialog')).toBeVisible();
  await page.locator('#ai-search-query').fill('safe literal');
  const searchResponse=page.waitForResponse(r=>r.url().endsWith('/conversations/search')&&r.request().method()==='POST');
  await page.locator('#ai-search-submit').click();
  const searchData=await (await searchResponse).json();
  expect(searchData.conversations).toHaveLength(1);expect(searchData.conversations[0].title).toBe('My private chat');
  expect(searchData.conversations[0]).not.toHaveProperty('messages');
  await expect(page.locator('#ai-search-results button')).toHaveText('My private chat');
  await page.screenshot({path:test.info().outputPath('private-search-preview.png')});
  await page.locator('#ai-search-results button').click();
  await expect(page.locator('#ai-search-dialog')).toBeHidden();
  // The search result selects the same active chat asynchronously. Its old
  // message text can match before the GET finishes and the mobile sidebar closes.
  // Wait for the mutation to finish and the actual mobile nav state before reopening.
  await expect(page.locator('#ai-export')).toBeEnabled();
  if((await page.evaluate(()=>innerWidth))<768)await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');

  // Explicit private library CRUD and draft reuse; no model request or automatic turn.
  let libraryTurns=0;
  const countTurn=request=>{if(request.method()==='POST' && /\/conversations\/[^/]+\/turn$/.test(request.url()))libraryTurns++};
  page.on('request',countTurn);
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#knowledge-list-status')).toHaveText('No saved sources match.');
  const excerpt='Fixture decision <img src=x onerror=alert(1)>\nខ្មែរ';
  await page.locator('#knowledge-title').fill('Private source <img src=x>');
  await page.locator('#knowledge-body').fill(excerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-status')).toHaveText('Source saved.');
  await expect(page.locator('#knowledge-list button')).toHaveText('Private source <img src=x>');
  await expect(page.locator('#knowledge-list img')).toHaveCount(0);
  await page.locator('#knowledge-search').fill('ខ្មែរ');
  const sourceSearch=page.waitForResponse(r=>r.url().endsWith('/knowledge/search')&&r.request().method()==='POST');
  await page.locator('#knowledge-find').click();
  const sourceData=await (await sourceSearch).json();
  expect(sourceData.sources).toHaveLength(1);expect(sourceData.sources[0]).not.toHaveProperty('body');
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-title').fill('Reviewed source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-list button')).toHaveText('Reviewed source');
  await expect(page.locator('#knowledge-use')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('private-knowledge-preview.png')});
  await page.locator('#knowledge-use').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-prompt')).toHaveValue(excerpt);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-title')).toHaveValue('Reviewed source');
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(1);
  await page.locator('#knowledge-new').click();
  await page.locator('#knowledge-title').fill('Second source');
  await page.locator('#knowledge-body').fill('Second reviewed excerpt');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-add')).toBeEnabled();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-list small')).toHaveText(['L2–L3','L6']);
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  // Saving another revision must not silently change an already selected snapshot.
  await page.locator('#knowledge-title').fill('Revised second source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-use-selection')).toBeEnabled();
  const conflict=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  expect((await conflict).status()).toBe(409);
  await expect(page.locator('#knowledge-selection-notice')).toContainText('A selected source changed or was deleted.');
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  await page.locator('#knowledge-selection-list').getByRole('button',{name:'Remove Second source',exact:true}).click();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-count')).toContainText('2/3');
  await page.screenshot({path:test.info().outputPath('multi-source-knowledge-preview.png')});
  const selection=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  const selectionResponse=await selection;
  expect(selectionResponse.status()).toBe(200);
  expect(selectionResponse.request().postDataJSON().sources.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-task-primary')).toHaveValue('compare');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  let semanticCalls=0;
  const countSemantic=request=>{if(request.method()==='POST'&&request.url().endsWith('/knowledge/semantic'))semanticCalls++};
  page.on('request',countSemantic);
  await page.locator('#knowledge-search').fill('policy change');
  await expect(page.locator('#knowledge-semantic')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());
  await page.locator('#knowledge-semantic').click();
  expect(semanticCalls).toBe(0);
  page.once('dialog',d=>d.accept());
  const ranked=page.waitForResponse(r=>r.url().endsWith('/knowledge/semantic')&&r.request().method()==='POST');
  await page.locator('#knowledge-semantic').click();
  const rankedResponse=await ranked;
  expect(rankedResponse.status()).toBe(200);
  expect(rankedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const rankedData=await rankedResponse.json();
  expect(rankedData.examined).toBe(2);
  expect(rankedData.sources.map(s=>s.title)).toEqual(['Reviewed source','Revised second source']);
  expect(rankedData.sources.every(s=>!Object.hasOwn(s,'body'))).toBe(true);
  expect(rankedData).not.toHaveProperty('embeddings');
  expect(semanticCalls).toBe(1);page.off('request',countSemantic);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await page.locator('#knowledge-add').click();
  }
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await expect(page.locator('#knowledge-semantic-question')).toContainText('policy change');
  await page.screenshot({path:test.info().outputPath('semantic-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  let builds=0;const countBuild=r=>{if(r.method()==='POST'&&r.url().endsWith('/index'))builds++};page.on('request',countBuild);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-build')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());await page.locator('#knowledge-index-build').click();expect(builds).toBe(0);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    page.once('dialog',d=>d.accept());
    const build=page.waitForResponse(r=>r.url().endsWith('/index')&&r.request().method()==='POST');
    await page.locator('#knowledge-index-build').click();
    const response=await build;expect(response.status()).toBe(200);
    expect(Object.keys(response.request().postDataJSON())).toEqual(['revision']);
    const data=await response.json();expect(data.indexed.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
    await expect(page.locator('#knowledge-index-build')).toHaveText('Rebuild index');
    await expect(page.locator('#knowledge-status')).toHaveText('Search index saved.');
  }
  expect(builds).toBe(2);page.off('request',countBuild);
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-search').fill('policy change');
  page.once('dialog',d=>d.accept());
  const indexed=page.waitForResponse(r=>r.url().endsWith('/knowledge/index-search')&&r.request().method()==='POST');
  await page.locator('#knowledge-index-search').click();
  const indexedResponse=await indexed;expect(indexedResponse.status()).toBe(200);
  expect(indexedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const indexedData=await indexedResponse.json();
  expect(indexedData.examined).toBe(2);expect(indexedData.stale).toBe(0);
  expect(indexedData.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1)).toBe(true);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-part')).toHaveText('Best matching passage: 1 of 1');
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 1');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText(excerpt.trim());
  await page.locator('#knowledge-add-passage').click();
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  await page.locator('#knowledge-export-format').selectOption('json');
  const evidenceDownloadPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const evidenceDownload=await evidenceDownloadPromise;
  expect(evidenceDownload.suggestedFilename()).toBe('samith-knowledge-evidence.json');
  const evidence=JSON.parse(await readFile(await evidenceDownload.path(),'utf8'));
  expect(evidence.question).toBe('policy change');
  expect(evidence.sources[0]).toMatchObject({title:'Reviewed source',part:1,parts:1,text:excerpt.trim(),startChar:1,endChar:[...excerpt.trim()].length});
  expect(evidence.draft).toContain('passage 1/1');
  expect(JSON.stringify(evidence)).not.toContain(indexedData.sources[0].id);
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('indexed-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('#knowledge-index-remove').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('1/50');
  await expect(page.locator('#knowledge-status')).toHaveText('Search index removed.');
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-list').getByRole('button',{name:'Revised second source',exact:true}).click();
  await page.locator('#knowledge-body').fill('Edited source must invalidate index');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  await expect(page.locator('#knowledge-index-build')).toHaveText('Build index');
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#knowledge-delete')).toBeEnabled();
    page.once('dialog',d=>d.accept());
    await page.locator('#knowledge-delete').click();
    await expect(page.locator('#knowledge-status')).toHaveText('Source deleted.');
  }
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  const longExcerpt='a'.repeat(719)+'\n Khmer 😀\n'+'b'.repeat(100);
  await page.locator('#knowledge-title').fill('Passage navigation fixture');
  await page.locator('#knowledge-body').fill(longExcerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 2 of 2 · L2–L3 · characters 722–');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText('Khmer 😀\n'+'b'.repeat(100));
  await page.locator('#knowledge-passage-prev').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-export-format').selectOption('md');
  const markdownPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const markdown=await markdownPromise;
  expect(markdown.suggestedFilename()).toBe('samith-knowledge-evidence.md');
  expect(await readFile(await markdown.path(),'utf8')).toContain('passage 2/2');
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await page.locator('#knowledge-summary').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('summarize');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-report').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('report');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  page.once('dialog',d=>d.accept());await page.locator('#knowledge-delete').click();
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  await page.locator('#knowledge-close').click();
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='true' && (await page.evaluate(()=>innerWidth))<768)await page.locator('#ai-menu').click();
  expect(libraryTurns).toBe(0);page.off('request',countTurn);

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
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click({timeout:10000});
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
));
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
));
  await expect(page.locator('#ai-conversation-title')).toHaveText('Test workspace');
  await page.locator('a[lang="en"]').click();
  await expect(page).toHaveURL(new RegExp(chatPath+'
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  // All formats preserve literal text and the JSON export excludes account UUIDs.
  for(const format of ['md','json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const nextDownload=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await nextDownload;expect(exported.suggestedFilename()).toBe('samith-ai-conversation.'+format);
    const content=await readFile(await exported.path(),'utf8');
    if(format==='json'){
      expect(JSON.parse(content)).toEqual({format:'samith-ai-conversation',schema:1,title:'My private chat',messages:[
        {role:'user',content:'Test workspace'},{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}]});
    }else expect(content).toContain('```text\n<img src=x onerror=alert(1)> safe literal\n```');
  }
  await openConversationActions(page);await page.locator('#ai-export-format').selectOption('txt');await page.locator('#ai-conversation-actions').click();
  const reuse=page.locator('[data-role="assistant"] [data-reuse]');
  await page.locator('#ai-prompt').fill('Keep this draft');
  await expect(reuse).toBeDisabled();
  await page.locator('#ai-prompt').fill('');
  await reuse.click();
  await expect(page.locator('#ai-prompt')).toHaveValue('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.locator('#ai-prompt').fill('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  // On compact windows the sidebar must scroll instead of having its footer
  // overlap the search or history controls.
  await expect.poll(()=>page.evaluate(()=>{
    const history=document.querySelector('.ai-history').getBoundingClientRect();
    const footer=document.querySelector('.ai-sidebar-bottom').getBoundingClientRect();
    return history.bottom<=footer.top+1;
  })).toBe(true);
  await page.locator('#ai-search-open').click({timeout:10000});
  await expect(page.locator('#ai-search-dialog')).toBeVisible();
  await page.locator('#ai-search-query').fill('safe literal');
  const searchResponse=page.waitForResponse(r=>r.url().endsWith('/conversations/search')&&r.request().method()==='POST');
  await page.locator('#ai-search-submit').click();
  const searchData=await (await searchResponse).json();
  expect(searchData.conversations).toHaveLength(1);expect(searchData.conversations[0].title).toBe('My private chat');
  expect(searchData.conversations[0]).not.toHaveProperty('messages');
  await expect(page.locator('#ai-search-results button')).toHaveText('My private chat');
  await page.screenshot({path:test.info().outputPath('private-search-preview.png')});
  await page.locator('#ai-search-results button').click();
  await expect(page.locator('#ai-search-dialog')).toBeHidden();
  // The search result selects the same active chat asynchronously. Its old
  // message text can match before the GET finishes and the mobile sidebar closes.
  // Wait for the mutation to finish and the actual mobile nav state before reopening.
  await expect(page.locator('#ai-export')).toBeEnabled();
  if((await page.evaluate(()=>innerWidth))<768)await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');

  // Explicit private library CRUD and draft reuse; no model request or automatic turn.
  let libraryTurns=0;
  const countTurn=request=>{if(request.method()==='POST' && /\/conversations\/[^/]+\/turn$/.test(request.url()))libraryTurns++};
  page.on('request',countTurn);
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#knowledge-list-status')).toHaveText('No saved sources match.');
  const excerpt='Fixture decision <img src=x onerror=alert(1)>\nខ្មែរ';
  await page.locator('#knowledge-title').fill('Private source <img src=x>');
  await page.locator('#knowledge-body').fill(excerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-status')).toHaveText('Source saved.');
  await expect(page.locator('#knowledge-list button')).toHaveText('Private source <img src=x>');
  await expect(page.locator('#knowledge-list img')).toHaveCount(0);
  await page.locator('#knowledge-search').fill('ខ្មែរ');
  const sourceSearch=page.waitForResponse(r=>r.url().endsWith('/knowledge/search')&&r.request().method()==='POST');
  await page.locator('#knowledge-find').click();
  const sourceData=await (await sourceSearch).json();
  expect(sourceData.sources).toHaveLength(1);expect(sourceData.sources[0]).not.toHaveProperty('body');
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-title').fill('Reviewed source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-list button')).toHaveText('Reviewed source');
  await expect(page.locator('#knowledge-use')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('private-knowledge-preview.png')});
  await page.locator('#knowledge-use').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-prompt')).toHaveValue(excerpt);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-title')).toHaveValue('Reviewed source');
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(1);
  await page.locator('#knowledge-new').click();
  await page.locator('#knowledge-title').fill('Second source');
  await page.locator('#knowledge-body').fill('Second reviewed excerpt');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-add')).toBeEnabled();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-list small')).toHaveText(['L2–L3','L6']);
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  // Saving another revision must not silently change an already selected snapshot.
  await page.locator('#knowledge-title').fill('Revised second source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-use-selection')).toBeEnabled();
  const conflict=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  expect((await conflict).status()).toBe(409);
  await expect(page.locator('#knowledge-selection-notice')).toContainText('A selected source changed or was deleted.');
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  await page.locator('#knowledge-selection-list').getByRole('button',{name:'Remove Second source',exact:true}).click();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-count')).toContainText('2/3');
  await page.screenshot({path:test.info().outputPath('multi-source-knowledge-preview.png')});
  const selection=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  const selectionResponse=await selection;
  expect(selectionResponse.status()).toBe(200);
  expect(selectionResponse.request().postDataJSON().sources.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-task-primary')).toHaveValue('compare');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  let semanticCalls=0;
  const countSemantic=request=>{if(request.method()==='POST'&&request.url().endsWith('/knowledge/semantic'))semanticCalls++};
  page.on('request',countSemantic);
  await page.locator('#knowledge-search').fill('policy change');
  await expect(page.locator('#knowledge-semantic')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());
  await page.locator('#knowledge-semantic').click();
  expect(semanticCalls).toBe(0);
  page.once('dialog',d=>d.accept());
  const ranked=page.waitForResponse(r=>r.url().endsWith('/knowledge/semantic')&&r.request().method()==='POST');
  await page.locator('#knowledge-semantic').click();
  const rankedResponse=await ranked;
  expect(rankedResponse.status()).toBe(200);
  expect(rankedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const rankedData=await rankedResponse.json();
  expect(rankedData.examined).toBe(2);
  expect(rankedData.sources.map(s=>s.title)).toEqual(['Reviewed source','Revised second source']);
  expect(rankedData.sources.every(s=>!Object.hasOwn(s,'body'))).toBe(true);
  expect(rankedData).not.toHaveProperty('embeddings');
  expect(semanticCalls).toBe(1);page.off('request',countSemantic);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await page.locator('#knowledge-add').click();
  }
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await expect(page.locator('#knowledge-semantic-question')).toContainText('policy change');
  await page.screenshot({path:test.info().outputPath('semantic-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  let builds=0;const countBuild=r=>{if(r.method()==='POST'&&r.url().endsWith('/index'))builds++};page.on('request',countBuild);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-build')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());await page.locator('#knowledge-index-build').click();expect(builds).toBe(0);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    page.once('dialog',d=>d.accept());
    const build=page.waitForResponse(r=>r.url().endsWith('/index')&&r.request().method()==='POST');
    await page.locator('#knowledge-index-build').click();
    const response=await build;expect(response.status()).toBe(200);
    expect(Object.keys(response.request().postDataJSON())).toEqual(['revision']);
    const data=await response.json();expect(data.indexed.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
    await expect(page.locator('#knowledge-index-build')).toHaveText('Rebuild index');
    await expect(page.locator('#knowledge-status')).toHaveText('Search index saved.');
  }
  expect(builds).toBe(2);page.off('request',countBuild);
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-search').fill('policy change');
  page.once('dialog',d=>d.accept());
  const indexed=page.waitForResponse(r=>r.url().endsWith('/knowledge/index-search')&&r.request().method()==='POST');
  await page.locator('#knowledge-index-search').click();
  const indexedResponse=await indexed;expect(indexedResponse.status()).toBe(200);
  expect(indexedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const indexedData=await indexedResponse.json();
  expect(indexedData.examined).toBe(2);expect(indexedData.stale).toBe(0);
  expect(indexedData.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1)).toBe(true);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-part')).toHaveText('Best matching passage: 1 of 1');
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 1');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText(excerpt.trim());
  await page.locator('#knowledge-add-passage').click();
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  await page.locator('#knowledge-export-format').selectOption('json');
  const evidenceDownloadPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const evidenceDownload=await evidenceDownloadPromise;
  expect(evidenceDownload.suggestedFilename()).toBe('samith-knowledge-evidence.json');
  const evidence=JSON.parse(await readFile(await evidenceDownload.path(),'utf8'));
  expect(evidence.question).toBe('policy change');
  expect(evidence.sources[0]).toMatchObject({title:'Reviewed source',part:1,parts:1,text:excerpt.trim(),startChar:1,endChar:[...excerpt.trim()].length});
  expect(evidence.draft).toContain('passage 1/1');
  expect(JSON.stringify(evidence)).not.toContain(indexedData.sources[0].id);
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('indexed-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('#knowledge-index-remove').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('1/50');
  await expect(page.locator('#knowledge-status')).toHaveText('Search index removed.');
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-list').getByRole('button',{name:'Revised second source',exact:true}).click();
  await page.locator('#knowledge-body').fill('Edited source must invalidate index');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  await expect(page.locator('#knowledge-index-build')).toHaveText('Build index');
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#knowledge-delete')).toBeEnabled();
    page.once('dialog',d=>d.accept());
    await page.locator('#knowledge-delete').click();
    await expect(page.locator('#knowledge-status')).toHaveText('Source deleted.');
  }
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  const longExcerpt='a'.repeat(719)+'\n Khmer 😀\n'+'b'.repeat(100);
  await page.locator('#knowledge-title').fill('Passage navigation fixture');
  await page.locator('#knowledge-body').fill(longExcerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 2 of 2 · L2–L3 · characters 722–');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText('Khmer 😀\n'+'b'.repeat(100));
  await page.locator('#knowledge-passage-prev').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-export-format').selectOption('md');
  const markdownPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const markdown=await markdownPromise;
  expect(markdown.suggestedFilename()).toBe('samith-knowledge-evidence.md');
  expect(await readFile(await markdown.path(),'utf8')).toContain('passage 2/2');
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await page.locator('#knowledge-summary').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('summarize');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-report').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('report');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  page.once('dialog',d=>d.accept());await page.locator('#knowledge-delete').click();
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  await page.locator('#knowledge-close').click();
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='true' && (await page.evaluate(()=>innerWidth))<768)await page.locator('#ai-menu').click();
  expect(libraryTurns).toBe(0);page.off('request',countTurn);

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
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click({timeout:10000});
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
));
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');
  await openConversationActions(page);await page.locator('#ai-rename').click();
  await page.locator('#ai-rename-input').fill('My private chat');
  await page.locator('#ai-rename-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  const downloadPromise=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('samith-ai-conversation.txt');
  expect(await readFile(await download.path(),'utf8')).toContain('safe literal');
  // All formats preserve literal text and the JSON export excludes account UUIDs.
  for(const format of ['md','json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const nextDownload=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await nextDownload;expect(exported.suggestedFilename()).toBe('samith-ai-conversation.'+format);
    const content=await readFile(await exported.path(),'utf8');
    if(format==='json'){
      expect(JSON.parse(content)).toEqual({format:'samith-ai-conversation',schema:1,title:'My private chat',messages:[
        {role:'user',content:'Test workspace'},{role:'assistant',content:'<img src=x onerror=alert(1)> safe literal'}]});
    }else expect(content).toContain('```text\n<img src=x onerror=alert(1)> safe literal\n```');
  }
  await openConversationActions(page);await page.locator('#ai-export-format').selectOption('txt');await page.locator('#ai-conversation-actions').click();
  const reuse=page.locator('[data-role="assistant"] [data-reuse]');
  await page.locator('#ai-prompt').fill('Keep this draft');
  await expect(reuse).toBeDisabled();
  await page.locator('#ai-prompt').fill('');
  await reuse.click();
  await expect(page.locator('#ai-prompt')).toHaveValue('<img src=x onerror=alert(1)> safe literal');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await page.locator('#ai-prompt').fill('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  // On compact windows the sidebar must scroll instead of having its footer
  // overlap the search or history controls.
  await expect.poll(()=>page.evaluate(()=>{
    const history=document.querySelector('.ai-history').getBoundingClientRect();
    const footer=document.querySelector('.ai-sidebar-bottom').getBoundingClientRect();
    return history.bottom<=footer.top+1;
  })).toBe(true);
  await page.locator('#ai-search-open').click({timeout:10000});
  await expect(page.locator('#ai-search-dialog')).toBeVisible();
  await page.locator('#ai-search-query').fill('safe literal');
  const searchResponse=page.waitForResponse(r=>r.url().endsWith('/conversations/search')&&r.request().method()==='POST');
  await page.locator('#ai-search-submit').click();
  const searchData=await (await searchResponse).json();
  expect(searchData.conversations).toHaveLength(1);expect(searchData.conversations[0].title).toBe('My private chat');
  expect(searchData.conversations[0]).not.toHaveProperty('messages');
  await expect(page.locator('#ai-search-results button')).toHaveText('My private chat');
  await page.screenshot({path:test.info().outputPath('private-search-preview.png')});
  await page.locator('#ai-search-results button').click();
  await expect(page.locator('#ai-search-dialog')).toBeHidden();
  // The search result selects the same active chat asynchronously. Its old
  // message text can match before the GET finishes and the mobile sidebar closes.
  // Wait for the mutation to finish and the actual mobile nav state before reopening.
  await expect(page.locator('#ai-export')).toBeEnabled();
  if((await page.evaluate(()=>innerWidth))<768)await expect(page.locator('#ai-menu')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('[data-role="assistant"] > p')).toHaveText('<img src=x onerror=alert(1)> safe literal');

  // Explicit private library CRUD and draft reuse; no model request or automatic turn.
  let libraryTurns=0;
  const countTurn=request=>{if(request.method()==='POST' && /\/conversations\/[^/]+\/turn$/.test(request.url()))libraryTurns++};
  page.on('request',countTurn);
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#knowledge-list-status')).toHaveText('No saved sources match.');
  const excerpt='Fixture decision <img src=x onerror=alert(1)>\nខ្មែរ';
  await page.locator('#knowledge-title').fill('Private source <img src=x>');
  await page.locator('#knowledge-body').fill(excerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-status')).toHaveText('Source saved.');
  await expect(page.locator('#knowledge-list button')).toHaveText('Private source <img src=x>');
  await expect(page.locator('#knowledge-list img')).toHaveCount(0);
  await page.locator('#knowledge-search').fill('ខ្មែរ');
  const sourceSearch=page.waitForResponse(r=>r.url().endsWith('/knowledge/search')&&r.request().method()==='POST');
  await page.locator('#knowledge-find').click();
  const sourceData=await (await sourceSearch).json();
  expect(sourceData.sources).toHaveLength(1);expect(sourceData.sources[0]).not.toHaveProperty('body');
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-title').fill('Reviewed source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-list button')).toHaveText('Reviewed source');
  await expect(page.locator('#knowledge-use')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('private-knowledge-preview.png')});
  await page.locator('#knowledge-use').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-prompt')).toHaveValue(excerpt);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list button').click();
  await expect(page.locator('#knowledge-title')).toHaveValue('Reviewed source');
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(1);
  await page.locator('#knowledge-new').click();
  await page.locator('#knowledge-title').fill('Second source');
  await page.locator('#knowledge-body').fill('Second reviewed excerpt');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-add')).toBeEnabled();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-list small')).toHaveText(['L2–L3','L6']);
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  // Saving another revision must not silently change an already selected snapshot.
  await page.locator('#knowledge-title').fill('Revised second source');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-use-selection')).toBeEnabled();
  const conflict=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  expect((await conflict).status()).toBe(409);
  await expect(page.locator('#knowledge-selection-notice')).toContainText('A selected source changed or was deleted.');
  await expect(page.locator('#knowledge-dialog')).toBeVisible();
  await expect(page.locator('#ai-prompt')).toHaveValue('');
  await page.locator('#knowledge-selection-list').getByRole('button',{name:'Remove Second source',exact:true}).click();
  await page.locator('#knowledge-add').click();
  await expect(page.locator('#knowledge-selection-list li')).toHaveCount(2);
  await expect(page.locator('#knowledge-selection-count')).toContainText('2/3');
  await page.screenshot({path:test.info().outputPath('multi-source-knowledge-preview.png')});
  const selection=page.waitForResponse(r=>r.url().endsWith('/knowledge/selection')&&r.request().method()==='POST');
  await page.locator('#knowledge-use-selection').click();
  const selectionResponse=await selection;
  expect(selectionResponse.status()).toBe(200);
  expect(selectionResponse.request().postDataJSON().sources.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-mode')).toHaveValue('document');
  await expect(page.locator('#ai-task-primary')).toHaveValue('compare');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  let semanticCalls=0;
  const countSemantic=request=>{if(request.method()==='POST'&&request.url().endsWith('/knowledge/semantic'))semanticCalls++};
  page.on('request',countSemantic);
  await page.locator('#knowledge-search').fill('policy change');
  await expect(page.locator('#knowledge-semantic')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());
  await page.locator('#knowledge-semantic').click();
  expect(semanticCalls).toBe(0);
  page.once('dialog',d=>d.accept());
  const ranked=page.waitForResponse(r=>r.url().endsWith('/knowledge/semantic')&&r.request().method()==='POST');
  await page.locator('#knowledge-semantic').click();
  const rankedResponse=await ranked;
  expect(rankedResponse.status()).toBe(200);
  expect(rankedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const rankedData=await rankedResponse.json();
  expect(rankedData.examined).toBe(2);
  expect(rankedData.sources.map(s=>s.title)).toEqual(['Reviewed source','Revised second source']);
  expect(rankedData.sources.every(s=>!Object.hasOwn(s,'body'))).toBe(true);
  expect(rankedData).not.toHaveProperty('embeddings');
  expect(semanticCalls).toBe(1);page.off('request',countSemantic);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await page.locator('#knowledge-add').click();
  }
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await expect(page.locator('#knowledge-semantic-question')).toContainText('policy change');
  await page.screenshot({path:test.info().outputPath('semantic-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('#ai-prompt')).toHaveValue(['--- Source 1: "Reviewed source" ---',excerpt,'','--- Source 2: "Revised second source" ---','Second reviewed excerpt'].join('\n'));
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  let builds=0;const countBuild=r=>{if(r.method()==='POST'&&r.url().endsWith('/index'))builds++};page.on('request',countBuild);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-build')).toBeEnabled();
  page.once('dialog',d=>d.dismiss());await page.locator('#knowledge-index-build').click();expect(builds).toBe(0);
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    page.once('dialog',d=>d.accept());
    const build=page.waitForResponse(r=>r.url().endsWith('/index')&&r.request().method()==='POST');
    await page.locator('#knowledge-index-build').click();
    const response=await build;expect(response.status()).toBe(200);
    expect(Object.keys(response.request().postDataJSON())).toEqual(['revision']);
    const data=await response.json();expect(data.indexed.every(s=>Object.keys(s).sort().join(',')==='id,revision')).toBe(true);
    await expect(page.locator('#knowledge-index-build')).toHaveText('Rebuild index');
    await expect(page.locator('#knowledge-status')).toHaveText('Search index saved.');
  }
  expect(builds).toBe(2);page.off('request',countBuild);
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-search').fill('policy change');
  page.once('dialog',d=>d.accept());
  const indexed=page.waitForResponse(r=>r.url().endsWith('/knowledge/index-search')&&r.request().method()==='POST');
  await page.locator('#knowledge-index-search').click();
  const indexedResponse=await indexed;expect(indexedResponse.status()).toBe(200);
  expect(indexedResponse.request().postDataJSON()).toEqual({query:'policy change'});
  const indexedData=await indexedResponse.json();
  expect(indexedData.examined).toBe(2);expect(indexedData.stale).toBe(0);
  expect(indexedData.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1)).toBe(true);
  await expect(page.locator('#knowledge-list button')).toHaveText(['Reviewed source','Revised second source']);
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  await expect(page.locator('#knowledge-index-part')).toHaveText('Best matching passage: 1 of 1');
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 1');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText(excerpt.trim());
  await page.locator('#knowledge-add-passage').click();
  await expect(page.locator('#knowledge-add')).toBeDisabled();
  await page.locator('#knowledge-export-format').selectOption('json');
  const evidenceDownloadPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const evidenceDownload=await evidenceDownloadPromise;
  expect(evidenceDownload.suggestedFilename()).toBe('samith-knowledge-evidence.json');
  const evidence=JSON.parse(await readFile(await evidenceDownload.path(),'utf8'));
  expect(evidence.question).toBe('policy change');
  expect(evidence.sources[0]).toMatchObject({title:'Reviewed source',part:1,parts:1,text:excerpt.trim(),startChar:1,endChar:[...excerpt.trim()].length});
  expect(evidence.draft).toContain('passage 1/1');
  expect(JSON.stringify(evidence)).not.toContain(indexedData.sources[0].id);
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await expect(page.locator('#knowledge-use-qa')).toBeEnabled();
  await page.screenshot({path:test.info().outputPath('indexed-knowledge-preview.png')});
  await page.locator('#knowledge-use-qa').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('ask');
  await expect(page.locator('#ai-document-question')).toHaveValue('policy change');
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(1);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('2/50');
  await page.locator('#knowledge-list').getByRole('button',{name:'Reviewed source',exact:true}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('#knowledge-index-remove').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('1/50');
  await expect(page.locator('#knowledge-status')).toHaveText('Search index removed.');
  await expect(page.locator('#knowledge-body')).toHaveValue(excerpt);
  await page.locator('#knowledge-list').getByRole('button',{name:'Revised second source',exact:true}).click();
  await page.locator('#knowledge-body').fill('Edited source must invalidate index');
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-index-count')).toContainText('0/50');
  await expect(page.locator('#knowledge-index-build')).toHaveText('Build index');
  for(const name of ['Reviewed source','Revised second source']){
    await page.locator('#knowledge-list').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#knowledge-delete')).toBeEnabled();
    page.once('dialog',d=>d.accept());
    await page.locator('#knowledge-delete').click();
    await expect(page.locator('#knowledge-status')).toHaveText('Source deleted.');
  }
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  const longExcerpt='a'.repeat(719)+'\n Khmer 😀\n'+'b'.repeat(100);
  await page.locator('#knowledge-title').fill('Passage navigation fixture');
  await page.locator('#knowledge-body').fill(longExcerpt);
  await page.locator('#knowledge-save').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 2 of 2 · L2–L3 · characters 722–');
  await expect(page.locator('#knowledge-passage-preview')).toHaveText('Khmer 😀\n'+'b'.repeat(100));
  await page.locator('#knowledge-passage-prev').click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-export-format').selectOption('md');
  const markdownPromise=page.waitForEvent('download');
  await page.locator('#knowledge-export').click();
  const markdown=await markdownPromise;
  expect(markdown.suggestedFilename()).toBe('samith-knowledge-evidence.md');
  expect(await readFile(await markdown.path(),'utf8')).toContain('passage 2/2');
  await expect(page.locator('#knowledge-selection-notice')).toHaveText('Evidence exported.');
  await page.locator('#knowledge-summary').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('summarize');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  await expect(page.locator('#knowledge-passage-position')).toContainText('Passage 1 of 2');
  await page.locator('#knowledge-passage-next').click();
  await page.locator('#knowledge-add-passage').click();
  await page.locator('#knowledge-report').click();
  await expect(page.locator('#knowledge-dialog')).toBeHidden();
  await expect(page.locator('#ai-task-primary')).toHaveValue('report');
  await expect(page.locator('#ai-prompt')).toHaveValue(/passage 2\/2/);
  await chooseTool(page, 'assistant');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#knowledge-open').click();
  await page.locator('#knowledge-list').getByRole('button',{name:'Passage navigation fixture',exact:true}).click();
  page.once('dialog',d=>d.accept());await page.locator('#knowledge-delete').click();
  await expect(page.locator('#knowledge-list button')).toHaveCount(0);
  await page.locator('#knowledge-close').click();
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='true' && (await page.evaluate(()=>innerWidth))<768)await page.locator('#ai-menu').click();
  expect(libraryTurns).toBe(0);page.off('request',countTurn);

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
  await page.locator('#ai-history-list').getByRole('button',{name:'My private chat'}).click({timeout:10000});
  await expect(page.locator('#ai-conversation-title')).toHaveText('My private chat');
  await openConversationActions(page);await page.locator('#ai-delete').click();
  await page.locator('#ai-delete-dialog button[type="submit"]').click();
  await expect(page.locator('#ai-welcome')).toBeVisible();
  // Structured tools use independently saved conversations and actual server compilation.
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#ai-history-search').fill(''); // Clear the earlier history search before checking all saved tasks.
  const primary=page.locator('#ai-task-primary'),secondary=page.locator('#ai-task-secondary');
  for(const [kind,first,second,input,expected] of [
    ['writer','rewrite','professional','fixture writer','Rewrite the supplied text'],
    ['developer','review','php','fixture developer','Review the supplied code'],
    ['translator','en','km','fixture translator','Translate from English to Khmer']
  ]){
    await chooseTool(page, kind);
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
    await expect(page.locator('[data-role="assistant"] > p')).toHaveText('Task fixture result');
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
  await chooseTool(page, 'translator');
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
  await page.locator('#ai-model').selectOption('@refresh');
  await expect(page.locator('#ai-model-status')).toHaveAttribute('data-error','true');
  await expect(page.locator('#ai-send')).toBeDisabled();
});


test('bounded text and Office import, citation grounding and honest file boundaries', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Document Browser Test');
  await page.locator('#email').fill('doc-browser-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await reviewLargerTextFile(page);
  await reviewLargerPdf(page);
  await reviewImage(page);
  await chooseTool(page, 'document');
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
  await page.locator('#ai-task-primary').selectOption('report');
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Report fixture findings [L1]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L2: Fixture document line two.');
  await expect(page.locator('#ai-conversation-title')).toHaveText('AI Documents');
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  const details=page.locator('.research-evidence');
  await expect(details.locator(':scope > summary')).toHaveText('Inspect cited source lines (1)');
  await details.locator(':scope > summary').click();
  await expect(details.locator(':scope > ul li')).toHaveText(['L1: Fixture document line one.']);
  await expect(details.locator('.research-coverage')).toHaveText('Cited source lines: 1/2 · Uncited source lines: 1');
  await details.locator('.research-uncited summary').click();
  await expect(details.locator('.research-uncited li')).toHaveText('Fixture document line two.');
  await expect(details.locator('.research-uncited li')).toHaveAttribute('value','2');
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-evidence-preview.png')});
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await details.locator('.research-uncited li').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('research-report-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  for(const format of ['report-md','report-json']){
    await openConversationActions(page);await page.locator('#ai-export-format').selectOption(format);
    const promise=page.waitForEvent('download');await openConversationActions(page);await page.locator('#ai-export').click();
    const exported=await promise,content=await readFile(await exported.path(),'utf8');
    expect(exported.suggestedFilename()).toBe('samith-ai-research-report.'+format.slice(7));
    if(format==='report-json'){
      const parsed=JSON.parse(content);
      expect(parsed.references).toEqual({status:'valid',valid:[1],invalid:[]});
      expect(parsed.coverage).toEqual({nonblank:2,cited:1,uncited:[2]});
      expect(parsed.source).toEqual([{line:1,text:'Fixture document line one.'},{line:2,text:'Fixture document line two.'}]);
    }else expect(content).toContain('L2: Fixture document line two.');
  }
  await chooseTool(page,'document');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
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
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check');
  await expect(question).toHaveValue('');
  await test.step('Office extraction, privacy and malformed package rejection',()=>checkOffice(page));
  await test.step('PDF extraction, worker and privacy boundaries',()=>checkPdf(page));
  await page.locator('#ai-new-chat').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#ai-menu').click();
  await page.locator('a[lang="km"]').click();
  await chooseTool(page, 'document');
  await expect(page.getByRole('heading',{name:'AI ឯកសារ'})).toBeVisible();
  await expect(page.locator('#ai-document-privacy')).toContainText('ឯកសារ');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('documents-khmer-mobile-preview.png')});
});


// Reuse this test's isolated document account. Creating six accounts in one
// minute would intentionally hit the unchanged production registration throttle.
async function checkOffice(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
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
  await expect(page.locator('#ai-history-list button')).toHaveCount(3);
  await page.screenshot({path:test.info().outputPath('office-extracted-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result [L2] [L7] [L12]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L7: A1: Revenue | B1: 42 | C1: [formula omitted]');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('private-quarter.docx');
  await expect(page.locator('[data-role="user"] p')).not.toContainText('999');
  expect(turns).toBe(1);expect(external).toBe(0);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Office fixture result');
}


async function checkPdf(page){
  await page.locator('#ai-new-chat').click();
  await chooseTool(page, 'document');
  await page.locator('#ai-task-primary').selectOption('compare');
  const file=page.locator('#ai-document-file'),prompt=page.locator('#ai-prompt'),send=page.locator('#ai-send'),status=page.locator('#ai-document-status');
  const item=(name,buffer)=>({name,mimeType:name.endsWith('.pdf')?'application/pdf':'text/plain',buffer});
  const captured=[],workers=[];
  const workerListener=worker=>workers.push(worker.url());
  page.on('worker',workerListener);
  const listener=request=>captured.push({url:request.url(),method:request.method(),body:request.postData()});
  page.on('request',listener);
  for(const [bytes,message] of [
    [Buffer.from('%PDF-1.7 damaged'),'damaged or unsupported'],
    [pdf.pdf(['','']),'No selectable text'],
    [pdf.pdf(Array(21).fill('x')),'exceeds the 20-page'],
    [pdf.pdf([Array(55).fill('x'.repeat(55)).join('\n')]),'exceeds the 20-page'],
    [pdf.encrypted(),'Protected or encrypted'],
  ]){
    await file.setInputFiles([item('bad.pdf',bytes)]);
    await expect(status).toContainText(message,{timeout:18000});
    await expect(prompt).toHaveValue('');
    await expect(send).toBeDisabled();
  }
  const input=[item('private-pdf.pdf',pdf.pdf()),item('comparison.txt',Buffer.from('Comparison text'))];
  await file.setInputFiles(input);
  const expected='--- Source 1 ---\n'+pdf.expected+'\n\n--- Source 2 ---\nComparison text';
  await expect(prompt).toHaveValue(expected,{timeout:18000});
  await expect(page.locator('#ai-document-count')).toContainText('8/80 lines');
  await expect(send).toBeEnabled();
  expect(captured.filter(x=>x.url.includes('/turn'))).toHaveLength(0);
  expect(captured.every(x=>x.url.startsWith('http://127.0.0.1:8000/'))).toBeTruthy();
  expect(workers.some(url=>url.includes('/pdfjs/pdf.worker.js'))).toBeTruthy();
  await expect(page.locator('#ai-history-list button')).toHaveCount(4);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await send.scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('pdf-mobile-preview.png')});
  await page.setViewportSize({width:1440,height:900});
  await page.screenshot({path:test.info().outputPath('pdf-desktop-preview.png')});
  await send.click();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result [L3] [L5] [L8]');
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('Reference check: cited line numbers exist');
  await expect(page.locator('[data-role="user"] p')).toContainText('L5: Fixture second page.');
  const turns=captured.filter(x=>x.url.includes('/turn'));
  expect(turns).toHaveLength(1);expect(JSON.parse(turns[0].body).prompt).toBe(expected);
  expect(turns[0].body).not.toContain('private-pdf.pdf');
  expect(turns[0].body).not.toContain('%PDF-');
  page.off('request',listener);page.off('worker',workerListener);
  await page.reload();
  await expect(page.locator('[data-role="assistant"] > p')).toContainText('PDF fixture result');
}

test('premium chat scroll, composer order and grouped account portals', async ({page}) => {
  await page.goto('/register');
  await page.locator('#name').fill('Premium Browser Test');
  await page.locator('#email').fill('premium-browser-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'@example.test');
  await page.locator('#password').fill('SecurePass12345');
  await page.locator('#password_confirmation').fill('SecurePass12345');
  await page.getByRole('button',{name:'Create account'}).click();
  await page.goto('/account/ai');
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  await expect(page.locator('body')).not.toContainText('Hosted AI');
  await expect(page.locator('#ai-send svg')).toHaveCount(1);
  await expect(page.locator('#ai-tool-toggle svg')).toHaveCount(1);
  await expect(page.locator('.ai-sidebar [data-ai-tool]')).toHaveCount(0);
  await page.locator('#ai-tool-toggle').click();
  await expect(page.locator('[data-ai-tool="translator"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-ai-tool="translator"]')).toBeHidden();
  await expect(page.locator('.ai-privacy')).toHaveText('Samith AI can make mistakes. Avoid sensitive information.');
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-profile-menu summary').click();
  await expect(page.locator('#ai-profile-menu a[href$="/account/settings"]')).toBeVisible();
  await expect(page.locator('#ai-profile-menu button[type="submit"]')).toBeVisible();
  await page.keyboard.press('Escape');
  if(await page.evaluate(()=>innerWidth<768))await page.locator('#ai-menu').click();
  await expect.poll(()=>page.evaluate(()=>{
    const model=document.querySelector('#ai-model').getBoundingClientRect(), send=document.querySelector('#ai-send').getBoundingClientRect();
    const plus=document.querySelector('#ai-tool-toggle').getBoundingClientRect(),prompt=document.querySelector('#ai-prompt').getBoundingClientRect();
    return plus.right<=prompt.left+1&&prompt.right<=model.left+1&&model.right<=send.left+1&&Math.abs(model.top-send.top)<15;
  })).toBe(true);
  const prompt=page.locator('#ai-prompt'),transcript=page.locator('#ai-transcript');
  const initialHeight=await prompt.evaluate(el=>el.getBoundingClientRect().height);
  await prompt.fill('Line one\nLine two\nLine three\nLine four');
  await expect.poll(()=>prompt.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(initialHeight);
  await prompt.fill('Scroll quality fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"]')).toContainText('End of response.');
  await expect(page.locator('[data-role="assistant"]')).toHaveAttribute('data-khmer','true');
  await expect(page.locator('[data-role="assistant"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.querySelector('[data-role="assistant"]')).fontSize)).toBe('18px');
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  const activeId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.locator('#ai-model').selectOption('test:alternate');
  await expect(page.locator('#ai-conversation-title')).toHaveText('Scroll quality fixture');
  await expect(page.locator('[data-role="assistant"] [data-reuse] svg')).toHaveCount(1);
  await expect(page.locator('[data-role="assistant"] .ai-copy svg')).toHaveCount(2);
  await prompt.fill('Continue scroll fixture');
  await page.locator('#ai-send').click();
  await expect(page.locator('[data-role="assistant"][data-pending="true"]')).toBeVisible();
  await expect(page.locator('[data-role="assistant"][data-pending="true"] h3')).toHaveText('Reading the response');
  await expect(page.locator('[data-role="assistant"][data-pending="true"] strong:not(.ai-message-author)')).toHaveText('Important:');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await transcript.focus();
  await page.keyboard.press('Home');
  await expect(page.locator('#ai-jump-latest')).toBeVisible();
  await expect(page.locator('[data-role="assistant"]').last()).toContainText('End of response.');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(activeId);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(2);
  await page.locator('#ai-model').selectOption('@auto');
  await expect(page.locator('#ai-model')).toHaveAttribute('title','test:alternate');
  await expect.poll(()=>transcript.evaluate(el=>el.scrollTop)).toBeLessThan(100);
  await page.locator('#ai-jump-latest').click();
  await expect.poll(()=>transcript.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(85);
  await expect.poll(()=>page.evaluate(()=>{
    const area=document.querySelector('#ai-transcript').getBoundingClientRect();
    const composer=document.querySelector('#ai-form').getBoundingClientRect();
    return area.bottom<=composer.top+2&&composer.bottom<=innerHeight+2;
  })).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-chat-preview.png')});
  await page.locator('#ai-theme').click();
  await page.screenshot({path:test.info().outputPath('premium-chat-other-theme-preview.png')});
  // Reuse this authenticated fixture account: registration rate limits remain enabled.
  if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
  await page.locator('#ai-new-chat').click();
  await page.locator('#ai-prompt').fill('Long response fixture');
  await page.locator('#ai-send').click();
  const answer=page.locator('[data-role="assistant"]');
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await expect(page.locator('#ai-stop')).toBeHidden();
  const longChatId=await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'));
  await page.reload();
  await expect(answer).toContainText('Unique final response phrase.');
  await expect(answer.locator('.ai-response-limit')).toBeVisible();
  await openConversationActions(page);
  await page.locator('#ai-export-format').selectOption('json');
  const download=page.waitForEvent('download');
  await openConversationActions(page);await page.locator('#ai-export').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  expect(saved.messages[1].content).toBe('Detailed explanation. '.repeat(400)+'Unique final response phrase.');
  expect(saved.messages[1].truncated).toBe(true);
  await answer.getByRole('button',{name:'Continue response'}).click();
  await expect(page.locator('#ai-prompt')).toHaveValue('Continue');
  expect(await page.evaluate(()=>sessionStorage.getItem('samith-ai-v2-active'))).toBe(longChatId);
  await page.goto('/account');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','account');
  await expect(page.locator('#account-profile')).toBeVisible();
  await expect(page.locator('#account-security')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await page.locator('#panel-menu').click();
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.locator('#panel-sidebar a[href$="#account-security"]').click();
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.screenshot({path:test.info().outputPath('premium-account-mobile-preview.png')});
  await page.goto('/developer');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','developer');
  await expect(page.locator('#developer-access')).toBeVisible();
  await expect(page.locator('#developer-keys')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-developer-desktop-preview.png')});
});

test('admin portal honors role navigation in both themes and small viewports', async ({page}) => {
  test.skip(process.env.CI!=='true','Requires the explicitly seeded local CI fixture');
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.goto('/dashboard');
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator('#panel-sidebar')).toBeVisible();
  await expect(page.locator('.panel-directory')).toBeVisible();
  await expect(page.locator('#panel-sidebar a[href$="/dashboard/developers"]')).toBeVisible();
  await page.screenshot({path:test.info().outputPath('premium-admin-desktop-preview.png')});
  await page.locator('#panel-theme').click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#panel-menu')).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await expect.poll(()=>page.locator('.panel-directory-filter input').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(200);
  await expect.poll(()=>page.locator('.panel-directory .panel-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect.poll(()=>page.locator('.panel-directory tbody select').first().evaluate(el=>{const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth+1})).toBe(true);
  await page.screenshot({path:test.info().outputPath('premium-admin-mobile-preview.png')});
  await page.locator('#panel-menu').click();
  await page.locator('#panel-sidebar a[href$="/dashboard/developers"]').click();
  await expect(page).toHaveURL(/\/dashboard\/developers$/);
  await expect(page.locator('.panel-shell')).toHaveAttribute('data-panel-context','admin');
});

test('authenticated workspace, admin and account reflow in both languages and themes across five widths', async ({page}, info) => {
  test.skip(process.env.CI !== 'true' || info.project.name !== 'desktop-chromium',
    'One isolated CI admin session exercises all responsive widths');
  test.setTimeout(120_000);
  await page.goto('/login');
  await page.locator('#email').fill('premium-panel-admin@example.test');
  await page.locator('#password').fill('FixtureAdminPassword12345');
  await page.getByRole('button',{name:'Sign in'}).click();
  for (const locale of ['en','km']) {
    await page.goto('/'+locale);
    for (const route of ['/'+locale,'/dashboard','/account']) {
      await page.goto(route);
      const workspace = route === '/'+locale;
      const controls = workspace ? ['#ai-prompt','#ai-model','#ai-send'] : route === '/dashboard'
        ? ['.panel-directory-filter input','.panel-directory tbody select']
        : ['#account-profile input[name="name"]','#account-security input[name="current_password"]'];
      await expect(page.locator(workspace?'#ai-form':'.panel-shell')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang',locale);
      if (workspace) await expect(page.locator('#ai-model')).toHaveValue('@auto');
      for (const theme of ['light','dark']) {
        const button=page.locator(workspace?'#ai-theme':'#panel-theme');
        if (await page.locator('html').getAttribute('data-theme')!==theme) await button.click();
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
        for (const width of [320,390,768,1024,1440]) {
          await page.setViewportSize({width,height:900});
          await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
          for (const selector of controls) {
            const control=page.locator(selector).first();
            await expect(control).toBeVisible();
            await expect.poll(()=>control.evaluate(el=> {
              const r=el.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&r.width>0;
            })).toBe(true);
          }
          if (workspace) {
            await expect.poll(()=>page.evaluate(()=>{
              const model=document.querySelector('#ai-model').getBoundingClientRect();
              const send=document.querySelector('#ai-send').getBoundingClientRect();
              return model.right<=send.left+2&&Math.abs(model.top-send.top)<15;
            })).toBe(true);
          }
        }
      }
    }
  }
  // Actual streamed fixture echoes a writing request. No partial reply may
  // remain in history, and the exact draft stays editable.
  await page.goto('/en');
  await page.locator('#ai-new-chat').click();
  await expect(page.locator('#ai-model')).toHaveValue('@auto');
  const writing='Please write a short story in Khmer for primary school children about helping friends.';
  await page.locator('#ai-prompt').fill(writing);
  await page.locator('#ai-send').click();
  await expect(page.locator('#ai-chat-status')).toContainText('The model returned an unusable response. No reply was saved.');
  await expect(page.locator('#ai-prompt')).toHaveValue(writing);
  await expect(page.locator('[data-role="assistant"]')).toHaveCount(0);

});
