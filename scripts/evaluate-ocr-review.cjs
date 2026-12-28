'use strict';
// Developer-only, offline comparison of explicitly consented local text excerpts.
// Prints aggregate metrics only: no paths, recognized text, hashes or identifiers.
const fs=require('node:fs');
const MAX_BYTES=20000,MAX_CHARS=2500,MAX_LINES=80;
function normalizedText(raw,reference=false){
 if(typeof raw!=='string'||raw.length>MAX_BYTES||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(raw)||/[\uD800-\uDFFF]/u.test(raw))throw Error('Invalid excerpt');
 const value=raw.replace(/\r\n?/g,'\n').trim().normalize('NFC');
 if([...value].length>MAX_CHARS||value.split('\n').length>MAX_LINES||reference&&!value)throw Error('Excerpt exceeds limits or reference is blank');
 return value;
}
function sequenceDistance(a,b){
 let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=0;i<a.length;i++){
  const row=[i+1];
  for(let j=0;j<b.length;j++)row.push(Math.min(previous[j+1]+1,row[j]+1,previous[j]+Number(a[i]!==b[j])));
  previous=row;
 }
 return previous[b.length];
}
const tokens=s=>s?s.split(/\s+/u):[];
const lines=s=>s?s.split('\n'):[];
const rate=(actual,reference)=>{const edits=sequenceDistance(actual,reference);return {edits,referenceUnits:reference.length,errorRate:Math.round(edits/reference.length*10000)/10000}};
function evaluateReview(reference,actual){
 const expected=normalizedText(reference,true),recognized=normalizedText(actual);
 return {exact:recognized===expected,codePoints:rate([...recognized],[...expected]),whitespaceTokens:rate(tokens(recognized),tokens(expected)),lineSequence:rate(lines(recognized),lines(expected))};
}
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
