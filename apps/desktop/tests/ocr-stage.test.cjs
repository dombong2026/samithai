'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {composeOcrStage}=require('../runtime/renderer/knowledge-library.js');
const entry=(text='First',extra={})=>({text,page:1,rotation:0,width:2000,height:680,region:{x:0,y:0,width:1000,height:340},language:'eng',profile:'block',part:1,parts:1,...extra});
test('staged OCR preserves explicit reading order and Unicode including separators',()=>{
 const first=entry('First <img src=x>'),second=entry('សូមអរគុណ 😀',{page:2,language:'khm',region:null});
 const text=second.text+'\n\n'+first.text;
 assert.deepEqual(composeOcrStage([second,first]),{text,chars:[...text].length,lines:3});
 assert.deepEqual(composeOcrStage([first]),{text:first.text,chars:first.text.length,lines:1});
 assert.throws(()=>composeOcrStage([first,{...first,language:'khm',text:'Changed'}]),{code:'stageDuplicate'});
 assert.ok(composeOcrStage([first,entry('Separate crop',{region:{x:1000,y:0,width:1000,height:340}})]));
});
test('stage rejects invalid metadata, unsafe text, duplicates and combined overflow atomically',()=>{
 const first=entry('x'.repeat(1249)),second=entry('y'.repeat(1249),{page:2});
 assert.equal(composeOcrStage([first,second]).chars,2500);
 assert.throws(()=>composeOcrStage([first,{...second,text:second.text+'y'}]),{code:'stageLimit'});
 assert.throws(()=>composeOcrStage([entry('a\n'.repeat(40)+'a'),entry('b\n'.repeat(39)+'b',{page:2})]),{code:'stageLimit'});
 assert.equal(composeOcrStage(Array.from({length:6},(_,i)=>entry('row',{page:i+1}))).text,'row\n\nrow\n\nrow\n\nrow\n\nrow\n\nrow');
 assert.throws(()=>composeOcrStage(Array.from({length:7},(_,i)=>entry('row',{page:i+1}))),{code:'stageLimit'});
 for(const bad of [entry('bad\0text'),entry(' '),entry('x',{page:21}),entry('x',{rotation:-1}),entry('x',{profile:'unknown'}),entry('x',{width:5000}),entry('x',{region:{x:1999,y:0,width:16,height:16}}),entry('x',{parts:101}),entry('x',{region:{x:0,y:0,width:15,height:16}})])assert.throws(()=>composeOcrStage([bad]),{code:'stageInvalid'});
});
