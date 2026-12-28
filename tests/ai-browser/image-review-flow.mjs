import {test,expect} from '@playwright/test';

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
  await page.screenshot({path:test.info().outputPath('local-image-review.png')});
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
  await k('close').click();await expect(k('dialog')).toBeHidden();
 }finally{page.off('request',track)}
 if((await page.evaluate(()=>innerWidth))<768&&await page.locator('#ai-menu').getAttribute('aria-expanded')==='true')await page.locator('#ai-menu').click();
}
