'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {inspect,dimensions,region,regionFromPoints,MAX_BYTES}=require('../runtime/renderer/image-review.js');
function chunk(type,data=Buffer.alloc(0)){
 const bytes=Buffer.concat([Buffer.from(type),data]),result=Buffer.alloc(bytes.length+8);result.writeUInt32BE(data.length);bytes.copy(result,4);
 let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1}
 result.writeUInt32BE((crc^0xffffffff)>>>0,result.length-4);return result;
}
function png(width=8,height=4,extra=[]){
 const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),...extra,chunk('IDAT',zlib.deflateSync(Buffer.alloc(4*25))),chunk('IEND')]);
}
test('image parser is identical in the separately bundled Web and desktop renderers',()=>{
 assert.deepEqual(fs.readFileSync(path.join(__dirname,'../runtime/renderer/image-review.js')),fs.readFileSync(path.join(__dirname,'../../../public/assets/image-review.js')));
});
test('PNG review validates framing, CRC, dimensions, static-only and strips metadata before decode',()=>{
 const result=inspect('sample.PNG',png(8,4,[chunk('tEXt',Buffer.from('private comment')),chunk('iCCP',Buffer.from('untrusted compressed profile'))]));
 assert.equal(result.width,8);assert.equal(result.height,4);assert.equal(result.mime,'image/png');
 assert.deepEqual(Buffer.from(result.bytes),png());
 const corrupt=png();corrupt[29]^=1;
 for(const data of [corrupt,png().subarray(0,-1),Buffer.concat([png(),Buffer.from([0])]),png(8,4,[chunk('acTL',Buffer.alloc(8))]),png(8,4,[chunk('ABCD')]),png(0,4)])assert.throws(()=>inspect('x.png',data),{code:'imageInvalid'});
 for(const data of [png(4097,1),png(2001,2000),Buffer.alloc(MAX_BYTES+1)])assert.throws(()=>inspect('x.png',data),{code:'imageLimit'});
 assert.deepEqual(dimensions(2000,2000),{width:2000,height:2000});
 assert.throws(()=>inspect('x.svg',png()),{code:'imageInvalid'});
});
const jpg=[
 '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDyyvtKiis4HPQ6n//Z',
 '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wgARCAAIABADASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAYH/8QAFQEBAQAAAAAAAAAAAAAAAAAAAgP/2gAMAwEAAhADEAAAAZXaQz//xAAUEAEAAAAAAAAAAAAAAAAAAAAQ/9oACAEBAAEFAj//xAAVEQEBAAAAAAAAAAAAAAAAAAAAAv/aAAgBAwEBPwGH/8QAFREBAQAAAAAAAAAAAAAAAAAAAAH/2gAIAQIBAT8Bj//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEABj8CP//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8hP//aAAwDAQACAAMAAAAQ8//EABURAQEAAAAAAAAAAAAAAAAAAABB/9oACAEDAQE/ELf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAUEAEAAAAAAAAAAAAAAAAAAAAQ/9oACAEBAAE/ED//2Q=='
].map(s=>Buffer.from(s,'base64'));
test('baseline and progressive JPEG framing, dimension bound and metadata stripping',()=>{
 for(const bytes of jpg){
  const result=inspect('sample.jpeg',bytes);assert.equal(result.mime,'image/jpeg');assert.equal(result.width,16);assert.equal(result.height,8);
  assert.ok(result.bytes.length<bytes.length);assert.deepEqual(inspect('x.jpg',result.bytes),result);
  assert.throws(()=>inspect('x.png',bytes),{code:'imageInvalid'});
  assert.throws(()=>inspect('x.jpg',bytes.subarray(0,-2)),{code:'imageInvalid'});
  assert.throws(()=>inspect('x.jpg',Buffer.concat([bytes,Buffer.from([1])])),{code:'imageInvalid'});
  const huge=Buffer.from(bytes);const sof=huge.indexOf(Buffer.from([255,192]))>=0?huge.indexOf(Buffer.from([255,192])):huge.indexOf(Buffer.from([255,194]));huge.writeUInt16BE(4097,sof+7);
  assert.throws(()=>inspect('x.jpg',huge),{code:'imageLimit'});
 }
});
test('developer OCR evaluation counts Unicode code-point edits, not UTF-16 units',()=>{
 const {distance}=require('../../../scripts/evaluate-ocr.cjs');
 assert.equal(distance('កម្ពជា','កម្ពុជា'),1);
 assert.equal(distance('A😀B','AB'),1);
 assert.equal(distance('exact','exact'),0);
});


test('selected region validates integer pixel coordinates inside the bounded image',()=>{
 const good={x:10,y:20,width:100,height:60};
 assert.deepEqual(region(good,300,200),good);
 assert.notEqual(region(good,300,200),good);
 for(const bad of [null,{...good,x:-1},{...good,width:15},{...good,x:250},{...good,height:181},{...good,y:0.5},{...good,width:'100'},{...good,extra:true},{...good,x:Infinity}])assert.throws(()=>region(bad,300,200),{code:'imageInvalid'});
 assert.throws(()=>region(good,4096,4096),{code:'imageLimit'});
});
test('pointer rectangles are orientation-independent and clamp dragged endpoints to the image',()=>{
 assert.deepEqual(regionFromPoints({x:200.3,y:100.1},{x:10.9,y:20.4},300,200),{x:10,y:20,width:191,height:81});
 assert.deepEqual(regionFromPoints({x:-10,y:-20},{x:330,y:250},300,200),{x:0,y:0,width:300,height:200});
 assert.equal(regionFromPoints({x:0,y:0},{x:15,y:30},300,200),null);
 assert.equal(regionFromPoints({x:NaN,y:0},{x:40,y:40},300,200),null);
});
