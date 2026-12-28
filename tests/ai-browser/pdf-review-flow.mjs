import {test,expect} from '@playwright/test';
import fixtures from '../../apps/desktop/tests/pdf-fixtures.cjs';

// Reuse the already isolated document-test account, preserving registration and
// inference throttles. Exercise actual local PDF.js worker and save only a draft.
export async function reviewLargerPdf(page){
 const k=id=>page.locator('#knowledge-'+id);
 if(await page.locator('#ai-menu').getAttribute('aria-expanded')==='false')await page.locator('#ai-menu').click();
 await k('open').click();await expect(k('title')).toBeEnabled();
 const writes=[],inference=[];
 const track=r=>{
  if(r.method()==='POST'&&r.url().endsWith('/knowledge'))writes.push(r.postDataJSON());
  if(r.method()==='POST'&&/\/(semantic|index|index-search|turn)$/.test(r.url()))inference.push(r.url());
 };
 page.on('request',track);
 try{
  await k('file-review').locator('summary').click();
  await k('file-input').setInputFiles({name:'oversize.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(2*1024*1024+1)});
  await expect(k('file-status')).toContainText('2 MiB');
  await expect(k('file-controls')).toBeHidden();
  await k('file-input').setInputFiles({name:'empty.pdf',mimeType:'application/pdf',buffer:fixtures.pdf(['',''])});
  await expect(k('file-status')).toContainText('No selectable text found');
  await expect(k('file-controls')).toBeHidden();
  await k('file-input').setInputFiles({name:'encrypted.pdf',mimeType:'application/pdf',buffer:fixtures.encrypted()});
  await expect(k('file-status')).toContainText('Protected or encrypted PDFs');
  await expect(k('file-controls')).toBeHidden();
  const chosen={name:'never-upload-original-name.pdf',mimeType:'application/pdf',buffer:fixtures.reviewPdf()};
  await k('file-input').setInputFiles(chosen);
  await expect(k('file-position')).toContainText('File section 1 of 4 · PDF page 1 · part 1/2');
  await expect(k('file-preview')).toHaveText(fixtures.reviewPages[0].split('\n').slice(0,38).join('\n'));
  await page.screenshot({path:test.info().outputPath('larger-pdf-review-preview.png')});
  await k('file-next').click();
  await expect(k('file-position')).toContainText('PDF page 1 · part 2/2');
  await expect(k('file-preview')).toHaveText(fixtures.reviewPages[0].split('\n').slice(38).join('\n'));
  await k('file-next').click();
  await expect(k('file-position')).toContainText('PDF page 2');
  await expect(k('file-preview')).toContainText('No selectable text on this page');
  await expect(k('file-load')).toBeDisabled();
  await k('file-next').click();
  await expect(k('file-position')).toContainText('PDF page 3 · part 1/1');
  await expect(k('file-preview')).toHaveText(fixtures.reviewPages[2]);
  await expect(k('file-next')).toBeDisabled();
  expect(writes).toHaveLength(0);expect(inference).toHaveLength(0);
  await k('file-load').click();
  await expect(k('title')).toHaveValue('Imported PDF page 3 · part 1/1');
  await expect(k('body')).toHaveValue(fixtures.reviewPages[2]);
  await expect(k('list button')).toHaveCount(0);
  await k('save').click();await expect(k('status')).toHaveText('Source saved.');
  expect(writes).toEqual([{title:'Imported PDF page 3 · part 1/1',body:fixtures.reviewPages[2]}]);
  expect(inference).toHaveLength(0);
  await k('file-clear').click();await expect(k('file-controls')).toBeHidden();
  await expect(k('file-preview')).toHaveText('');
  await expect(k('body')).toHaveValue(fixtures.reviewPages[2]);
  page.once('dialog',d=>d.accept());await k('delete').click();
  await expect(k('list button')).toHaveCount(0);
  await k('close').click();await expect(k('dialog')).toBeHidden();
 }finally{page.off('request',track)}
 if((await page.evaluate(()=>innerWidth))<768&&await page.locator('#ai-menu').getAttribute('aria-expanded')==='true')await page.locator('#ai-menu').click();
}
