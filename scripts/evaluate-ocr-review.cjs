'use strict';
// Developer-only, offline comparison of explicitly consented local text excerpts.
// Prints aggregate metrics only: no paths, recognized text, hashes or identifiers.
const fs=require('node:fs');
const MAX_BYTES=20000;
const {evaluateReview}=require('../apps/desktop/runtime/renderer/knowledge-library.js');
function readText(filename){
 if(!fs.statSync(filename).isFile())throw Error('Invalid excerpt file');
 const fd=fs.openSync(filename,fs.constants.O_RDONLY|(fs.constants.O_NONBLOCK??0));
 try{
  const info=fs.fstatSync(fd);
  if(!info.isFile()||info.size>MAX_BYTES)throw Error('Invalid excerpt file');
  const bytes=Buffer.alloc(MAX_BYTES+1);
  let length=0;
  while(length<bytes.length){const n=fs.readSync(fd,bytes,length,bytes.length-length,null);if(!n)break;length+=n}
  if(length>MAX_BYTES)throw Error('Excerpt file too large');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length));
 }finally{fs.closeSync(fd)}
}
function main(){
 const [consent,language,reference,recognized,corrected,...extra]=process.argv.slice(2);
 if(consent!=='--consented'||!['eng','khm'].includes(language)||!reference||!recognized||extra.length)throw Error('Usage: node scripts/evaluate-ocr-review.cjs --consented eng|khm reference.txt recognized.txt [corrected.txt]');
 const expected=readText(reference),before=evaluateReview(expected,readText(recognized));
 const after=corrected?evaluateReview(expected,readText(corrected)):null;
 console.log(JSON.stringify({language,normalization:'NFC + LF + trim',metricNote:'Whitespace tokens are not linguistic Khmer words; line edits combine content and order errors.',before,after}));
}
if(require.main===module)try{main()}catch(e){console.error(e.message?.startsWith('Usage:')?e.message:'Evaluation refused: use regular UTF-8 files within 20 KB, 2,500 characters and 80 lines; nonempty reference required.');process.exitCode=1}
module.exports={evaluateReview};
