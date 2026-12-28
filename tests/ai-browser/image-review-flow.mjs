import {test,expect} from '@playwright/test';
import fixtures from '../../apps/desktop/tests/ocr-fixtures.cjs';
import scans from '../../apps/desktop/tests/scan-fixtures.cjs';
import pdfs from '../../apps/desktop/tests/pdf-fixtures.cjs';

export async function reviewImage(page){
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
  await k('image-review').locator('summary').click();
  await k('image-input').setInputFiles({name:'too-big.png',mimeType:'image/png',buffer:Buffer.alloc(2*1024*1024+1)});
  await expect(k('image-status')).toContainText('2 MiB');
  await k('image-input').setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await expect(k('image-status')).toContainText('Choose a valid static');
  const fixture=async mime=>Buffer.from(await page.evaluate(async mime=>{
   const c=document.createElement('canvas');c.width=480;c.height=220;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,480,220);ctx.fillStyle='#14532d';ctx.fillRect(20,20,440,10);
   ctx.fillStyle='#555';ctx.font='26px sans-serif';ctx.fillText('Synthetic document',35,80);ctx.font='20px sans-serif';ctx.fillText('12 schools in March',35,124);ctx.fillText('June review planned',35,158);
   const blob=await new Promise(resolve=>c.toBlob(resolve,mime));return [...new Uint8Array(await blob.arrayBuffer())];
  },mime));
  const buffer=await fixture('image/png');
  await k('image-input').setInputFiles({name:'private-fixture.jpg',mimeType:'image/jpeg',buffer:await fixture('image/jpeg')});
  await expect(k('image-size')).toHaveText('480 × 220 px');
  // Delay a real decoder call, clear the review, then release the late result.
  await page.evaluate(()=>{const decode=window.createImageBitmap;window.createImageBitmap=(...args)=>new Promise((resolve,reject)=>{window.finishTestImageDecode=()=>{window.createImageBitmap=decode;delete window.finishTestImageDecode;decode.call(window,...args).then(resolve,reject)}})});
  await k('image-input').setInputFiles({name:'late.png',mimeType:'image/png',buffer});
  await page.waitForFunction(()=>typeof window.finishTestImageDecode==='function');
  await k('image-clear').click();await expect(k('image-controls')).toBeHidden();
  await page.evaluate(()=>window.finishTestImageDecode());
  await expect(k('image-input')).toBeEnabled();await expect(k('image-canvas')).toHaveAttribute('width','1');
  await k('image-review').locator('summary').click();
  await k('image-input').setInputFiles({name:'private-fixture.png',mimeType:'image/png',buffer});
  await expect(k('image-size')).toHaveText('480 × 220 px');await expect(k('image-controls')).toBeVisible();
  await k('image-rotate').click();await expect(k('image-size')).toHaveText('220 × 480 px');
  for(let i=0;i<3;i++)await k('image-rotate').click();
  await k('image-contrast').click();await expect(k('image-contrast')).toHaveAttribute('aria-pressed','true');
  await k('image-zoom').click();await expect(k('image-zoom')).toHaveAttribute('aria-pressed','true');
  await k('image-zoom').click();await k('image-contrast').click();
  await k('image-canvas').scrollIntoViewIfNeeded();
  await page.screenshot({path:test.info().outputPath('local-image-review-preview.png')});
  await k('image-draft').click();await expect(k('title')).toHaveValue('Image transcription');
  await expect(k('body')).toHaveValue('');await expect(k('save')).toBeDisabled();
  await k('body').fill('12 schools in March\nJune review planned');
  expect(writes).toHaveLength(0);expect(inference).toHaveLength(0);
  await k('image-clear').click();await expect(k('image-controls')).toBeHidden();await expect(k('image-canvas')).toHaveAttribute('width','1');
  await expect(k('body')).toHaveValue('12 schools in March\nJune review planned');
  await k('save').click();await expect(k('status')).toHaveText('Source saved.');
  expect(writes).toEqual([{title:'Image transcription',body:'12 schools in March\nJune review planned'}]);
  expect(inference).toHaveLength(0);
  page.once('dialog',d=>d.accept());await k('delete').click();await expect(k('list button')).toHaveCount(0);
  await k('image-review').locator('summary').click();
  const load=async lang=>{
   // A save may still be finishing or a previous same-sized bitmap may be
   // visible. Wait for the picker and verify the actual new synthetic pixels,
   // not only width/height, before selecting a recognition language.
   await expect(k('image-input')).toBeEnabled();
   const signature=await page.evaluate(async encoded=>{
    const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const bitmap=await createImageBitmap(new Blob([raw],{type:'image/png'}));
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let dark=0;for(let i=0;i<rgba.length;i+=4)if(rgba[i]<128)dark++;
    return dark;
   },fixtures[lang]);
   await k('image-input').setInputFiles({name:'synthetic-'+lang+'.png',mimeType:'image/png',buffer:Buffer.from(fixtures[lang],'base64')});
   await page.waitForFunction(expected=>{
    const canvas=document.querySelector('#knowledge-image-canvas');
    if(document.querySelector('#knowledge-image-input').disabled||canvas.width!==1000||canvas.height!==340)return false;
    const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let dark=0;for(let i=0;i<rgba.length;i+=4)if(rgba[i]<128)dark++;
    return dark===expected;
   },signature,{timeout:15000});
   await expect(k('ocr-result')).toBeHidden();
   await k('ocr-language').selectOption(lang);
  };
  // Verify the actual policy headers, not a page-wide WASM exception.
  const worker=await page.request.get('/assets/ocr-worker.js');
  expect(worker.ok()).toBeTruthy();expect(worker.headers()['content-security-policy']).toContain("connect-src 'none'");
  expect(worker.headers()['content-security-policy']).toContain("'wasm-unsafe-eval'");
  // Actual local worker: rotate a negative one-line scan back, then invert it.
  const negativeLine=Buffer.from(await page.evaluate(async encoded=>{
   const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([raw],{type:'image/png'}));
   const canvas=document.createElement('canvas');canvas.width=100;canvas.height=1000;
   const ctx=canvas.getContext('2d');ctx.translate(0,1000);ctx.rotate(-Math.PI/2);ctx.filter='invert(1)';
   ctx.drawImage(bitmap,0,0,1000,100,0,0,1000,100);bitmap.close();
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));
   return [...new Uint8Array(await blob.arrayBuffer())];
  },fixtures.eng));
  await k('image-input').setInputFiles({name:'negative-line.jpg',mimeType:'image/jpeg',buffer:negativeLine});
  await expect(k('image-size')).toHaveText('100 × 1000 px');
  await k('image-rotate').click();await expect(k('image-size')).toHaveText('1000 × 100 px');
  await expect(k('quality-check')).toBeEnabled();await k('quality-check').click();
  await expect(k('quality-scope')).toHaveText('Full image · 1000 × 100 px · Sample 384 × 38');
  const rawMedian=Number(await k('quality-original-median').textContent());expect(rawMedian).toBeLessThan(96);
  await expect(k('quality-adjusted-median')).toHaveText(String(rawMedian));
  await k('image-invert').click();await expect(k('quality-panel')).toBeHidden();
  await k('quality-check').click();expect(Number(await k('quality-adjusted-median').textContent())).toBeGreaterThan(160);
  await k('quality-panel').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('negative-quality-review.png')});
  await expect(k('quality-panel')).toBeVisible();await expect(k('image-invert')).toHaveAttribute('aria-pressed','true');
  await k('ocr-profile').selectOption('line');await k('ocr-language').selectOption('eng');await k('ocr-start').click();
  await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toHaveText('Synthetic document review');
  await expect(k('ocr-duration')).toHaveText(/Recognition time \(device\): \d+ ms/);
  await expect(k('quality-panel')).toBeVisible();
  await k('ocr-profile').selectOption('page');await expect(k('ocr-duration')).toHaveText('');await expect(k('ocr-result')).toBeHidden();
  expect(writes).toHaveLength(1);expect(inference).toHaveLength(0);
  await load('eng');await expect(k('ocr-profile')).toHaveValue('block');await expect(k('image-invert')).toHaveAttribute('aria-pressed','false');
  await k('ocr-start').click();
  await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toContainText('Synthetic document review');
  await expect(k('ocr-preview')).toContainText('12 schools in March');
  await k('ocr-preview').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('ocr-english-preview.png')});
  await k('ocr-load').click();await expect(k('title')).toHaveValue('Recognized image · 1/1');
  await expect(k('body')).toHaveValue(/Synthetic document review/);
  expect(writes).toHaveLength(1);expect(inference).toHaveLength(0);
  await k('reference').locator('summary').click();await k('reference-capture').click();
  // The reference intentionally differs from the reviewed text saved below.
  await k('reference-input').fill('Private synthetic reference only');await k('reference-run').click();
  await k('body').fill('Verified OCR excerpt');await expect(k('reference-result')).toBeHidden();
  await k('save').click();await expect(k('status')).toHaveText('Source saved.');
  await expect(k('reference-input')).toHaveValue('');await expect(k('reference-baseline-preview')).toHaveText('');
  await expect(k('reference')).not.toHaveAttribute('open','');
  expect(writes).toEqual([{title:'Image transcription',body:'12 schools in March\nJune review planned'},{title:'Recognized image · 1/1',body:'Verified OCR excerpt'}]);
  await load('khm');await k('ocr-start').click();await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toContainText('សូមអរគុណ');
  await expect(k('ocr-preview')).toContainText('ភាសាខ្មែរ');
  await k('ocr-preview').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('ocr-khmer-preview.png')});
  // Cancel synchronously in the same task to avoid a race with the fast engine.
  await page.evaluate(()=>{document.querySelector('#knowledge-ocr-start').click();document.querySelector('#knowledge-ocr-cancel').click()});
  await expect(k('ocr-status')).toHaveText('OCR cancelled.');await expect(k('ocr-preview')).toHaveText('');
  expect(writes).toHaveLength(2);expect(inference).toHaveLength(0);
  const scanWorker=await page.request.get('/assets/scan-worker.js');
  expect(scanWorker.ok()).toBeTruthy();
  expect(scanWorker.headers()['content-security-policy']).toContain("connect-src 'none'");
  expect(scanWorker.headers()['content-security-policy']).not.toContain('wasm-unsafe-eval');
  await k('image-input').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(2*1024*1024+1)});
  await expect(k('image-status')).toContainText('2 MiB');
  await k('image-input').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:Buffer.from('broken scan')});
  await expect(k('image-status')).toContainText('damaged or unsupported');
  await k('image-input').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:pdfs.encrypted()});
  await expect(k('image-status')).toContainText('Protected or encrypted',{timeout:15000});
  await k('image-input').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:pdfs.pdf(Array(21).fill('Synthetic page'))});
  await expect(k('image-status')).toContainText('20-page',{timeout:15000});
  await k('image-input').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:scans.scanPdf()});
  await expect(k('scan-position')).toHaveText('Scanned PDF page 1 of 3',{timeout:15000});
  await expect(k('image-size')).toHaveText('2000 × 680 px');
  await expect(k('scan-prev')).toBeDisabled();
  await k('ocr-language').selectOption('eng');await k('ocr-start').click();
  await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toContainText('Synthetic document review');
  await k('ocr-preview').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('scan-english-preview.png')});
  const pageOneText=await k('ocr-preview').textContent();
  await expect(k('ocr-stage')).toBeEnabled();await k('ocr-stage').click();
  await expect(k('stage-list').locator('li')).toHaveCount(1);await expect(k('ocr-stage')).toBeDisabled();
  await expect(k('stage-add-status')).toContainText('already staged');
  await k('scan-next').click();
  await expect(k('scan-position')).toHaveText('Scanned PDF page 2 of 3');
  await expect(k('image-status')).toContainText('Scan page ready',{timeout:15000});
  await expect(k('ocr-preview')).toHaveText('');
  await k('ocr-language').selectOption('khm');await k('ocr-start').click();
  await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toContainText('សូមអរគុណ');
  await k('ocr-preview').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('scan-khmer-preview.png')});
  const pageTwoText=await k('ocr-preview').textContent();
  await k('ocr-stage').click();await expect(k('stage-list').locator('li')).toHaveCount(2);
  await k('ocr-load').click();await expect(k('title')).toHaveValue('Scanned PDF page 2 · 1/1');
  expect(writes).toHaveLength(2);expect(inference).toHaveLength(0);
  await k('scan-next').click();await expect(k('image-status')).toContainText('not a supported simple image scan',{timeout:15000});
  await expect(k('image-canvas')).toHaveAttribute('width','1');await expect(k('scan-next')).toBeDisabled();
  // The queue survives even an unsupported page; reorder explicitly, then load a single draft.
  await expect(k('stage-panel')).toBeVisible();
  await k('stage-list').locator('[data-stage-action="up"]').nth(1).click();
  await expect(k('stage-list').locator('li').first()).toContainText('Scanned PDF page 2');
  await expect(k('stage-count')).toContainText('2/6');
  await k('stage-panel').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('scan-staged-review.png')});
  page.once('dialog',d=>d.dismiss());await k('stage-load').click();await expect(k('stage-list').locator('li')).toHaveCount(2);
  page.once('dialog',d=>d.accept());await k('stage-load').click();
  await expect(k('stage-panel')).toBeHidden();await expect(k('title')).toHaveValue('Combined OCR review · 2');
  await expect(k('body')).toHaveValue(pageTwoText+'\n\n'+pageOneText);
  // Correct literal text in the combined draft, without saving or altering the scan.
  const combinedText=pageTwoText+'\n\n'+pageOneText;
  // A temporary before/after comparison against a deliberately edited synthetic reference.
  await k('reference').locator('summary').click();
  await expect(k('reference-run')).toBeDisabled();
  await k('reference-capture').click();
  await expect(k('reference-capture')).toBeDisabled();
  await expect(k('reference-baseline-preview')).toHaveText(combinedText);
  const verifiedFixture=combinedText.split('review').join('assessment');
  await k('reference-input').fill('x'.repeat(2501));await expect(k('reference-run')).toBeDisabled();
  await k('reference-input').fill(verifiedFixture);
  await k('reference-run').click();
  await expect(k('reference-before-exact')).toHaveText('Differences found');
  await expect(k('reference-now-exact')).toHaveText('Differences found');
  await k('reference').locator('summary').click();
  await k('correction').locator('summary').click();
  await k('correction-find').fill('review');await k('correction-replace').fill('assessment');
  await expect(k('correction-position')).toContainText('Match 1 of 2');
  await expect(k('correction-preview').locator('mark')).toHaveText('review');
  await k('correction-replace').press('Enter');expect(writes).toHaveLength(2);
  await k('correction-find').press('Enter');await expect(k('correction-position')).toContainText('Match 2 of 2');
  await k('correction-prev').click();await expect(k('correction-position')).toContainText('Match 1 of 2');
  await k('correction-next').click();await expect(k('correction-position')).toContainText('Match 2 of 2');
  await k('correction-one').click();
  const lastReview=combinedText.lastIndexOf('review');
  await expect(k('body')).toHaveValue(combinedText.slice(0,lastReview)+'assessment'+combinedText.slice(lastReview+6));
  await k('correction-undo').click();await expect(k('body')).toHaveValue(combinedText);
  await k('correction-all').click();await expect(k('body')).toHaveValue(verifiedFixture);
  await k('reference').locator('summary').click();
  await expect(k('reference-result')).toBeHidden();await expect(k('reference-status')).toContainText('Text changed');
  await k('reference-run').click();
  await expect(k('reference-now-exact')).toHaveText('Exact normalized match');
  await expect(k('reference-now-codePoints')).toHaveText(/^0 \/ \d+$/);
  await expect(k('reference-before-exact')).toHaveText('Differences found');
  await k('reference-result').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('ocr-reference-comparison.png')});
  await k('reference').locator('summary').click();
  await k('correction-undo').click();await expect(k('body')).toHaveValue(combinedText);
  await k('correction-find').fill('សូមអរគុណ');await k('correction-replace').fill('សួស្តី');
  await expect(k('correction-preview').locator('mark')).toHaveText('សូមអរគុណ');
  await k('correction-one').click();await expect(k('body')).toHaveValue(combinedText.replace('សូមអរគុណ','សួស្តី'));
  await k('correction-undo').click();await expect(k('body')).toHaveValue(combinedText);
  await k('correction-position').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('scan-correction.png')});
  await k('correction').locator('summary').click();
  await k('reference').locator('summary').click();
  await expect(k('reference-result')).toBeHidden();
  await k('reference-clear').click();await expect(k('reference-input')).toHaveValue('');
  await expect(k('reference-baseline-preview')).toHaveText('');await expect(k('reference-run')).toBeDisabled();
  await k('reference-input').fill(combinedText);await k('reference-run').click();
  await expect(k('reference-before-exact')).toHaveText('Not captured');
  await expect(k('reference-now-exact')).toHaveText('Exact normalized match');
  await k('reference').locator('summary').click();

  expect(writes).toHaveLength(2);expect(inference).toHaveLength(0);

  await k('scan-prev').click();await expect(k('image-status')).toContainText('Scan page ready',{timeout:15000});
  const cancelled=await page.evaluate(async bytes=>{const op=SamithScanPdf.start(new Uint8Array(bytes),1);op.cancel();return op.promise.catch(error=>error.code)},Array.from(scans.scanPdf()));
  expect(cancelled).toBe('pdfCancelled');
  // A rotated, original RGB JPEG scan: explicitly recognize only the selected line.
  await expect(k('image-input')).toBeEnabled();
  await k('image-input').setInputFiles({name:'color-scan.pdf',mimeType:'application/pdf',buffer:scans.colorScanPdf()});
  await expect(k('scan-position')).toHaveText('Scanned PDF page 1 of 1',{timeout:15000});
  await expect(k('image-size')).toHaveText('680 × 2000 px');
  await k('image-rotate').click();await expect(k('image-size')).toHaveText('2000 × 680 px');
  await k('region-select').click();await expect(k('ocr-start')).toBeDisabled();
  await k('region-height').fill('10');await expect(k('region-error')).toBeVisible();await expect(k('region-apply')).toBeDisabled();
  await k('region-height').fill('200');await k('region-apply').click();
  await expect(k('region-status')).toHaveText('Selected area · 2000 × 200 px (0, 0)');
  await k('quality-check').click();await expect(k('quality-scope')).toHaveText('Selected area · 2000 × 200 px · Sample 384 × 38');
  await k('region-select').click();await expect(k('quality-check')).toBeDisabled();await expect(k('quality-panel')).toBeHidden();await k('region-height').fill('300');await k('region-cancel').click();
  await expect(k('region-status')).toHaveText('Selected area · 2000 × 200 px (0, 0)');
  await k('ocr-language').selectOption('eng');await k('ocr-profile').selectOption('line');await k('ocr-start').click();
  await expect(k('ocr-status')).toContainText('Recognition complete',{timeout:35000});
  await expect(k('ocr-preview')).toHaveText('Synthetic document review');
  await expect(k('title')).toHaveValue('Combined OCR review · 2');
  await k('ocr-stage').click();await expect(k('stage-list').locator('li')).toHaveCount(1);
  page.once('dialog',d=>d.dismiss());await k('stage-clear').click();await expect(k('stage-panel')).toBeVisible();
  await k('stage-list').locator('[data-stage-action="remove"]').click();await expect(k('stage-panel')).toBeHidden();

  await k('region-status').scrollIntoViewIfNeeded();await page.screenshot({path:test.info().outputPath('scan-region-preview.png')});
  await k('region-clear').click();await expect(k('region-status')).toBeHidden();await expect(k('ocr-result')).toBeHidden();await expect(k('quality-panel')).toBeHidden();await expect(k('quality-original-range')).toHaveText('');
  await k('image-clear').click();await expect(k('scan-controls')).toBeHidden();await expect(k('ocr-result')).toBeHidden();
  await expect(k('title')).toHaveValue('Combined OCR review · 2');expect(writes).toHaveLength(2);expect(inference).toHaveLength(0);
  // Discard the unsaved scan draft, then reopen the saved source for deletion.
  page.once('dialog',d=>d.accept());await k('list button').first().click();await expect(k('delete')).toBeEnabled();
  await expect(k('reference-input')).toHaveValue('');await expect(k('reference-result')).toBeHidden();
  // Clear already reset and closed the preview; do not click its hidden button again.
  await expect(k('image-review')).not.toHaveAttribute('open','');await expect(k('image-clear')).toBeDisabled();await expect(k('ocr-result')).toBeHidden();
  page.once('dialog',d=>d.accept());await k('delete').click();await expect(k('list button')).toHaveCount(0);
  await k('close').click();await expect(k('dialog')).toBeHidden();
 }finally{page.off('request',track)}
 if((await page.evaluate(()=>innerWidth))<768&&await page.locator('#ai-menu').getAttribute('aria-expanded')==='true')await page.locator('#ai-menu').click();
}
