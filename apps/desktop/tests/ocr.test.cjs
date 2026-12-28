'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {capMemory,MAX_PAGES}=require('../../../scripts/prepare-ocr.cjs');
const {grayscale,profiles}=require('../runtime/renderer/ocr.js');
test('OCR Web/native adapters and worker sources match exactly',()=>{
 const root=path.resolve(__dirname,'../../..');
 for(const [web,desktop] of [['public/assets/ocr.js','ocr.js'],['resources/js/ocr-worker.js','ocr-worker.js']]){
  assert.deepEqual(fs.readFileSync(path.join(root,web)),fs.readFileSync(path.join(__dirname,'../runtime/renderer',desktop)));
 }
 const source=fs.readFileSync(path.join(__dirname,'../runtime/main.cjs'),'utf8');
 assert.match(source,/const CSP="[^"]*connect-src 'none'/);
 assert.doesNotMatch(source.match(/const CSP="[^"]+"/)[0],/wasm-unsafe-eval/);
 assert.match(source,/url\.pathname==='\/ocr-worker\.js'\?OCR_CSP:CSP/);
});
test('grayscale conversion composites transparency on white and bounds the original pixels',()=>{
 assert.deepEqual(grayscale(new Uint8ClampedArray([0,0,0,0,0,0,0,255,255,255,255,255,128,128,128,255]),4,1),Uint8Array.from([255,0,255,128]));
 assert.deepEqual(grayscale(new Uint8ClampedArray([64,64,64,255,192,192,192,255]),2,1,true),Uint8Array.from([13,243]));
 assert.throws(()=>grayscale(new Uint8ClampedArray(4),4097,1),{code:'ocrLimit'});
 assert.throws(()=>grayscale(new Uint8ClampedArray(4),1,2),{code:'ocrLimit'});
});
test('only exact locked WASM is transformed and hard memory maximum is 256 MiB',()=>{
 const source=fs.readFileSync(require.resolve('tesseract.js-core/tesseract-core-lstm.wasm'));
 const capped=capMemory(source);
 assert.equal(MAX_PAGES*65536,268435456);
 assert.equal(capped.length,source.length-1);
 assert.ok(WebAssembly.validate(capped));
 // Original memory section consists of one memory, min 264 and max 32768.
 const before=Buffer.from([5,7,1,1,0x88,2,0x80,0x80,2]),after=Buffer.from([5,6,1,1,0x88,2,0x80,0x20]);
 const i=source.indexOf(before);assert.ok(i>0);assert.deepEqual(capped.subarray(i,i+after.length),after);
 assert.deepEqual(source.subarray(0,i),capped.subarray(0,i));assert.deepEqual(source.subarray(i+before.length),capped.subarray(i+after.length));
 const bad=Buffer.from(source);bad[0]=1;assert.throws(()=>capMemory(bad),/Unexpected OCR WASM/);
});

test('recognition options are fixed and inversion composites transparency on white first',()=>{
 assert.deepEqual(profiles,['block','page','line']);assert.ok(Object.isFrozen(profiles));
 const pixels=new Uint8ClampedArray([0,0,0,0,0,0,0,255,255,255,255,255,64,64,64,255]);
 assert.deepEqual(grayscale(pixels,4,1,false,true),Uint8Array.from([0,255,0,191]));
 assert.deepEqual(grayscale(pixels,4,1,true,true),Uint8Array.from([0,255,0,241]));
 assert.throws(()=>grayscale(pixels,4,1,'true',false),{code:'ocrLimit'});
 assert.throws(()=>grayscale(pixels,4,1,false,1),{code:'ocrLimit'});
});
test('worker rejects unknown or non-string layouts before importing the core',async()=>{
 const vm=require('node:vm'),code=fs.readFileSync(path.join(__dirname,'../runtime/renderer/ocr-worker.js'),'utf8');
 for(const profile of ['toString','constructor','__proto__',7,null,{toString:'line'}]){
  const messages=[];let imports=0,closed=false;
  const self={postMessage:m=>messages.push(m),close:()=>{closed=true}};
  vm.runInNewContext(code,{self,ArrayBuffer,Uint8Array,importScripts:()=>{imports++;throw Error('unexpected import')}});
  await self.onmessage({data:{language:'eng',width:1,height:1,pixels:new ArrayBuffer(1),profile}});
  assert.equal(imports,0);assert.equal(closed,true);assert.equal(messages[0].kind,'error');
 }
});


test('OCR reads only selected source pixels, never the rest of the image or the overlay',async()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync(path.join(__dirname,'../runtime/renderer/ocr.js'),'utf8');
 const imageApi=require('../runtime/renderer/image-review.js');
 let read=null,message=null,terminated=false;
 class Worker{
  postMessage(data){message=data;this.onmessage({data:{kind:'result',text:'Region fixture'}})}
  terminate(){terminated=true}
 }
 const sandbox={document:{currentScript:{src:'https://local.test/assets/ocr.js'}},location:{href:'https://local.test/'},URL,Worker,Uint8Array,Uint8ClampedArray,setTimeout,clearTimeout,SamithImageReview:imageApi};
 vm.runInNewContext(source,sandbox);
 const canvas={width:100,height:80,getContext:()=>({getImageData:(...args)=>{read=args;return {data:new Uint8ClampedArray(args[2]*args[3]*4).fill(255)}}})};
 const rect={x:10,y:20,width:40,height:30};
 const op=sandbox.SamithOcr.start(canvas,'eng',false,'line',false,rect);
 assert.equal(await op.promise,'Region fixture');assert.deepEqual(read,[10,20,40,30]);
 assert.equal(message.width,40);assert.equal(message.height,30);assert.equal(message.pixels.byteLength,1200);assert.equal(terminated,true);
 assert.throws(()=>sandbox.SamithOcr.start(canvas,'eng',false,'line',false,{...rect,x:70}),{code:'imageInvalid'});
});


test('bounded luminance diagnostics measure distributions, not text confidence',()=>{
 const {qualityStats,qualityAdvice,QUALITY_SIDE}=require('../runtime/renderer/ocr.js');
 const uniform=qualityStats(new Uint8Array(100).fill(255));
 assert.deepEqual(uniform,{low:255,high:255,median:255,range:0});
 assert.deepEqual(qualityAdvice(uniform,uniform,1000,340,false,false),['qualityUniform']);
 const low=qualityStats(Uint8Array.from([...Array(75).fill(120),...Array(25).fill(150)]));
 assert.deepEqual(low,{low:120,high:150,median:120,range:30});
 assert.deepEqual(qualityAdvice(low,low,1000,340,false,false),['qualityLowContrast']);
 assert.deepEqual(qualityAdvice(low,{...low,range:54},1000,340,true,false),['qualityEnhanced']);
 const dark=qualityStats(Uint8Array.from([...Array(75).fill(20),...Array(25).fill(220)]));
 assert.deepEqual(qualityAdvice(dark,dark,1000,340,false,false),['qualityDark']);
 assert.deepEqual(qualityAdvice(dark,{...dark,median:235},1000,340,false,true),['qualityInspect']);
 assert.deepEqual(qualityAdvice(uniform,uniform,16,16,false,false),['qualitySmall','qualityUniform']);
 assert.throws(()=>qualityStats(new Uint8Array(QUALITY_SIDE*QUALITY_SIDE+1)),{code:'ocrLimit'});
 assert.throws(()=>qualityStats(new Uint8Array(0)),{code:'ocrLimit'});
});

test('quality assessment reads only the selected area via bounded temporary canvas and releases it',()=>{
 const vm=require('node:vm'),source=fs.readFileSync(path.join(__dirname,'../runtime/renderer/ocr.js'),'utf8');
 let drawn=null,read=null,creates=0;
 const sample={width:0,height:0,getContext:()=>({fillRect(){},drawImage(...args){drawn=args},getImageData(...args){read=args;return {data:new Uint8ClampedArray(args[2]*args[3]*4).fill(255)}}})};
 const canvas={width:2000,height:1000,ownerDocument:{createElement(tag){assert.equal(tag,'canvas');creates++;return sample}},getContext(){throw Error('must not read full source canvas')}};
 const sandbox={document:{currentScript:null},Uint8Array,Uint8ClampedArray,Uint32Array,SamithImageReview:require('../runtime/renderer/image-review.js')};
 vm.runInNewContext(source,sandbox);
 const result=sandbox.SamithOcr.assess(canvas,true,false,{x:400,y:500,width:1000,height:200});
 assert.deepEqual(drawn,[canvas,400,500,1000,200,0,0,384,77]);assert.deepEqual(read,[0,0,384,77]);
 assert.equal(result.original.median,255);assert.equal(result.width,1000);assert.equal(result.height,200);
 assert.equal(sample.width,1);assert.equal(sample.height,1);assert.equal(creates,1);
 assert.throws(()=>sandbox.SamithOcr.assess(canvas,false,false,{x:1900,y:0,width:200,height:100}),{code:'imageInvalid'});
 assert.equal(creates,1);
 sample.getContext=()=>null;
 assert.throws(()=>sandbox.SamithOcr.assess(canvas),{code:'ocrFailed'});assert.equal(sample.width,1);assert.equal(sample.height,1);
});
