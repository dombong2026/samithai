'use strict';
// Developer-only synthetic benchmark of the ACTUAL independently bundled renderer/worker.
// No private files, cloud service, user inputs, inference requests or runtime dependencies.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {distance}=require('./evaluate-ocr.cjs');
const fixtures=require('../apps/desktop/tests/ocr-fixtures.cjs');
const root=path.resolve(__dirname,'..');
const expected={
 eng:'Synthetic document review\n12 schools in March\nJune review planned',
 khm:'សាលារៀនកម្ពុជា\nសូមអរគុណ\nខ្ញុំស្រឡាញ់ភាសាខ្មែរ'
};
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const normalize=text=>text.trim().normalize('NFC');
async function benchmark(target){
 const {chromium}=require('playwright');
 const assets=path.join(root,target==='web'?'public/assets':'apps/desktop/runtime/renderer');
 const worker=path.join(root,target==='web'?'resources/js/ocr-worker.js':'apps/desktop/runtime/renderer/ocr-worker.js');
 const manifest=JSON.parse(fs.readFileSync(path.join(assets,'ocr/manifest.json'),'utf8'));
 assert.equal(manifest.core,'7.0.0');assert.equal(manifest.dataCommit,'65727574dfcd264acbb0c3e07860e4e9e9b22185');assert.equal(manifest.maxLinearMemoryBytes,268435456);
 const files=new Map([['/ocr-worker.js',worker],['/image-review.js',path.join(assets,'image-review.js')],['/ocr.js',path.join(assets,'ocr.js')]]);
 for(const filename of ['core.js','core-binary.js','eng.js','khm.js']){
  const file=path.join(assets,'ocr',filename);assert.equal(sha(fs.readFileSync(file)),manifest.files[filename]);files.set('/ocr/'+filename,file);
 }
 const denied=[];
 const server=http.createServer((req,res)=>{
  const url=req.url;
  if(req.method!=='GET'||(url!=='/'&&!files.has(url))){denied.push(url);res.writeHead(404);res.end();return}
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',url==='/ocr-worker.js'?"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'":"default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'none'; base-uri 'none'");
  res.setHeader('Content-Type',url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8');
  res.end(url==='/'?'<!doctype html><title>Local OCR synthetic benchmark</title><script defer src="/image-review.js"></script><script defer src="/ocr.js"></script>':fs.readFileSync(files.get(url)));
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 let browser;
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  const launch=process.env.SAMITH_CHROMIUM_PATH?{executablePath:process.env.SAMITH_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--disable-gpu']}:{};
  browser=await chromium.launch(launch);
  const page=await browser.newPage(),external=[],errors=[];
  await page.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')){external.push(route.request().url());return route.abort()}return route.continue()});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);await page.waitForFunction(()=>typeof SamithOcr==='object');
  console.log(JSON.stringify({target,chromium:browser.version(),core:manifest.core,dataCommit:manifest.dataCommit,maxLinearMemoryBytes:manifest.maxLinearMemoryBytes,platform:process.platform,architecture:process.arch}));
  const cases=[];
  for(const language of ['eng','khm']){
   for(const variant of ['clean','color-jpeg','rotated-jpeg','negative-jpeg','low-contrast-jpeg']){
    cases.push({language,variant,profile:'block',expected:expected[language]});
   }
   cases.push({language,variant:'single-line',profile:'line',expected:expected[language].split('\n')[0]});
  }
  cases.push({language:'eng',variant:'two-columns',profile:'block',expected:expected.eng+'\n\n'+expected.eng});
  cases.push({language:'eng',variant:'two-columns',profile:'page',expected:expected.eng+'\n\n'+expected.eng});
  for(const region of ['left','right'])cases.push({language:'eng',variant:'two-columns',profile:'block',region,expected:expected.eng});
  cases.push({language:'khm',variant:'clean',profile:'line',region:'first-line',expected:expected.khm.split('\n')[0]});
  const results=[];
  for(const entry of cases){
   const {language,variant,profile,region}=entry;
   const result=await page.evaluate(async ({source,language,variant,profile,region})=>{
    // All images derive solely from the checked-in original synthetic 1-bit fixtures.
    const raw=Uint8Array.from(atob(source),c=>c.charCodeAt(0)),base=await createImageBitmap(new Blob([raw],{type:'image/png'}));
    const canvas=document.createElement('canvas');canvas.width=base.width;canvas.height=base.height;
    const line=variant==='single-line',columns=variant==='two-columns',rotate=variant==='rotated-jpeg';
    if(line)canvas.height=100;if(columns){canvas.width=2200;canvas.height=500}
    if(rotate){canvas.width=base.height;canvas.height=base.width}
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    if(rotate){ctx.translate(0,canvas.height);ctx.rotate(-Math.PI/2)}
    if(columns){ctx.drawImage(base,0,0);ctx.drawImage(base,1200,0)}
    else ctx.drawImage(base,0,0);
    if(['color-jpeg','negative-jpeg','low-contrast-jpeg'].includes(variant)){
     const image=ctx.getImageData(0,0,canvas.width,canvas.height),colors=variant==='color-jpeg'?[[20,55,115],[251,235,183]]:variant==='negative-jpeg'?[[250,250,250],[12,18,25]]:[[151,148,142],[193,190,184]];
     for(let i=0;i<image.data.length;i+=4){const t=image.data[i]/255;for(let c=0;c<3;c++)image.data[i+c]=Math.round(colors[0][c]+(colors[1][c]-colors[0][c])*t)}
     ctx.putImageData(image,0,0);
    }
    base.close();
    const mime=variant.endsWith('-jpeg')?'image/jpeg':'image/png',blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,0.78)),bytes=new Uint8Array(await blob.arrayBuffer());
    const info=SamithImageReview.inspect(mime==='image/jpeg'?'fixture.jpg':'fixture.png',bytes);
    const bitmap=await createImageBitmap(new Blob([info.bytes],{type:mime})),review=document.createElement('canvas');
    SamithImageReview.draw(review,bitmap,rotate?1:0);bitmap.close();
    const width=review.width,height=review.height;
    let start=null,quality=null,qualityMs=null;
    try{
     const selectedRegion=region==='left'?{x:0,y:0,width:1000,height:500}:region==='right'?{x:1200,y:0,width:1000,height:500}:region==='first-line'?{x:0,y:0,width:1000,height:100}:null;
     const contrast=variant==='low-contrast-jpeg',invert=variant==='negative-jpeg',qualityStart=performance.now();
     quality=SamithOcr.assess(review,contrast,invert,selectedRegion);qualityMs=Math.round(performance.now()-qualityStart);start=performance.now();
     const op=SamithOcr.start(review,language,contrast,profile,invert,selectedRegion);

     const text=await op.promise;return {text,width,height,bytes:bytes.length,ms:Math.round(performance.now()-start),quality,qualityMs};
    }catch(e){return {error:e.code??'unknown',width,height,bytes:bytes.length,ms:start===null?null:Math.round(performance.now()-start),quality,qualityMs}}
    finally{canvas.width=1;canvas.height=1;review.width=1;review.height=1}
   },{source:fixtures[language],language,variant,profile,region});
   const reference=normalize(entry.expected),actual=normalize(result.text??''),edits=distance(actual,reference),count=[...reference].length;
   const report={language,variant,profile,region:region??null,width:result.width,height:result.height,bytes:result.bytes,ms:result.ms,qualityMs:result.qualityMs??null,quality:result.quality??null,expectedCodePoints:count,edits,cer:Math.round(edits/count*10000)/10000,exact:actual===reference,error:result.error??null};
   // Only aggregate metrics from original synthetic data, never extracted strings.
   console.log(JSON.stringify(report));results.push(report);
  }
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.deepEqual(denied,[]);
  for(const report of results){
   assert.ok(report.quality,'Diagnostic unavailable for bounded synthetic fixture');
   assert.ok(report.quality.sampleWidth<=384&&report.quality.sampleHeight<=384);
   if(report.variant==='negative-jpeg')assert.ok(report.quality.adjusted.median>report.quality.original.median,'Negative fixture adjustment regressed');
   if(report.variant==='low-contrast-jpeg')assert.ok(report.quality.adjusted.range>report.quality.original.range,'Low contrast fixture adjustment regressed');
  }
  // Benchmark values are observations, not passing grades for all variants.
  // Basic local recognition must work in both languages; preserve the existing pilot baseline.
  for(const language of ['eng','khm']){const clean=results.find(r=>r.language===language&&r.variant==='clean');assert.equal(clean.error,null);assert.ok(clean.cer<=0.1,'Clean synthetic baseline regressed')}
  return results;
 }finally{await browser?.close();server.close()}
}
const target=process.argv[2];
if(!['web','desktop'].includes(target)||process.argv.length!==3){console.error('Usage: node scripts/evaluate-local-ocr.cjs web|desktop');process.exitCode=1}
else benchmark(target).catch(error=>{console.error(error.message);process.exitCode=1});
