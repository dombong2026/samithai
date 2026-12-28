'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {capMemory,MAX_PAGES}=require('../../../scripts/prepare-ocr.cjs');
const {grayscale}=require('../runtime/renderer/ocr.js');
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
