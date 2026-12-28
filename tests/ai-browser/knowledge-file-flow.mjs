import {test,expect} from '@playwright/test';

// Reuse the isolated document-test account; do not exceed production signup throttling.
export async function reviewLargerTextFile(page){
  const k=id=>page.locator('#knowledge-'+id);
  const writes=[],inference=[];
  const track=r=>{
    if(r.method()==='POST'&&r.url().endsWith('/knowledge'))writes.push(r.postDataJSON());
    if(r.method()==='POST'&&/\/(semantic|index|index-search|turn)$/.test(r.url()))inference.push(r.url());
  };
  page.on('request',track);
  const open=async()=>{
    if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
    await k('open').click();
    await expect(k('title')).toBeEnabled();
  };
  await open();
  await k('file-review').locator('summary').click();
  await k('file-input').setInputFiles({name:'too-large.txt',mimeType:'text/plain',buffer:Buffer.alloc(65537,65)});
  await expect(k('file-status')).toContainText('64 KiB');
  await expect(k('file-status')).toHaveAttribute('data-error','true');
  await expect(k('file-controls')).toBeHidden();
  const first='A'.repeat(2400),second='B'.repeat(2400),third='ខ្មែរ 😀 <img src=x>';
  await k('file-input').setInputFiles({name:'private-file-name.txt',mimeType:'text/plain',buffer:Buffer.from(first+second+third)});
  await expect(k('file-status')).toHaveText('File reviewed. Choose a section to load.');
  await expect(k('file-position')).toContainText('File section 1 of 3');
  await expect(k('file-preview')).toHaveText(first);
  await k('file-next').click();
  await expect(k('file-position')).toContainText('characters 2401–4800');
  await expect(k('file-preview')).toHaveText(second);
  await k('file-next').click();
  await expect(k('file-preview')).toHaveText(third);
  await expect(k('file-preview').locator('img')).toHaveCount(0);
  await expect(k('file-next')).toBeDisabled();
  await k('file-prev').click();
  expect(writes).toHaveLength(0);expect(inference).toHaveLength(0);
  await page.screenshot({path:test.info().outputPath('larger-file-review-preview.png')});
  await k('file-load').click();
  await expect(k('title')).toHaveValue('Imported excerpt 2/3');
  await expect(k('body')).toHaveValue(second);
  await expect(k('list button')).toHaveCount(0);
  // Navigating review sections cannot silently replace the current unsaved editor.
  await k('file-next').click();
  page.once('dialog',d=>d.dismiss());await k('file-load').click();
  await expect(k('body')).toHaveValue(second);
  await k('title').fill('Reviewed middle section');
  await k('save').click();
  await expect(k('status')).toHaveText('Source saved.');
  await expect(k('list button')).toHaveText('Reviewed middle section');
  expect(writes).toEqual([{title:'Reviewed middle section',body:second}]);
  await k('file-load').click();
  await expect(k('title')).toHaveValue('Imported excerpt 3/3');
  await expect(k('body')).toHaveValue(third);
  await expect(k('list button')).toHaveCount(1);
  // Close discards the temporary full-file review and the unsaved final section.
  page.once('dialog',d=>d.accept());await k('close').click();
  await expect(k('dialog')).toBeHidden();
  await open();
  await expect(k('file-review')).not.toHaveAttribute('open','');
  await expect(k('file-controls')).toBeHidden();
  await expect(k('file-preview')).toHaveText('');
  await expect(k('list button')).toHaveText('Reviewed middle section');
  await expect(k('body')).toHaveValue('');
  expect(writes).toHaveLength(1);expect(inference).toHaveLength(0);
  page.off('request',track);
  await k('list button').click();
  page.once('dialog',d=>d.accept());await k('delete').click();
  await expect(k('list button')).toHaveCount(0);
  await k('close').click();
  if((await page.evaluate(()=>innerWidth))<768&&await page.locator('#ai-menu').getAttribute('aria-expanded')==='true')await page.locator('#ai-menu').click();
}
