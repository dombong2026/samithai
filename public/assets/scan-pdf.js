/* One page per disposable local worker. Transferred bytes are a private copy. */
(function(root){
 'use strict';
 const MAX_BYTES=2*1024*1024,MAX_PAGES=20,MAX_PIXELS=4000000,DEADLINE=12000;
 const url=typeof document!=='undefined'&&document.currentScript?new URL('scan-worker.js',document.currentScript.src):null;
 const failure=(code,pages=0)=>Object.assign(Error('Scan review unavailable'),{code,pages});
 const pageCount=n=>Number.isInteger(n)&&n>=1&&n<=MAX_PAGES;
 function start(bytes,page){
  if(!(bytes instanceof Uint8Array)||bytes.length<8||bytes.length>MAX_BYTES||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-'||!pageCount(page))throw failure('pdfInvalid');
  if(!url||typeof Worker!=='function')throw failure('pdfEngine');
  let worker;
  try{worker=new Worker(url,{type:'module'})}catch{throw failure('pdfEngine')}
  let timer,settled=false,rejectPromise,pages=0;
  const dispose=()=>{settled=true;clearTimeout(timer);worker.terminate()};
  const cancel=(code='pdfCancelled')=>{if(!settled){dispose();rejectPromise(failure(code,pages))}};
  const promise=new Promise((resolve,reject)=>{
   rejectPromise=reject;
   timer=setTimeout(()=>cancel('pdfTimeout'),DEADLINE);
   worker.onmessage=({data})=>{
    if(settled){data?.bitmap?.close();return}
    if(pageCount(data?.pages))pages=data.pages;
    if(data?.progress===true)return;
    if(data?.error){cancel(['pdfInvalid','pdfLimit','pdfPassword','pdfEngine','scanUnsupported'].includes(data.error)?data.error:'pdfInvalid');return}
    const b=data?.bitmap;
    if(typeof ImageBitmap==='undefined'||!(b instanceof ImageBitmap)||b.width!==data.width||b.height!==data.height||!Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<1||data.height<1||data.width>4096||data.height>4096||data.width*data.height>MAX_PIXELS||data.page!==page||!pageCount(pages)||page>pages){b?.close();cancel('pdfInvalid');return}
    dispose();resolve({bitmap:b,pages});
   };
   worker.onerror=()=>cancel('pdfEngine');worker.onmessageerror=()=>cancel('pdfInvalid');
   try{const copy=bytes.slice();worker.postMessage({bytes:copy.buffer,page},[copy.buffer])}catch{cancel('pdfEngine')}
  });
  return {promise,cancel:()=>cancel()};
 }
 root.SamithScanPdf=Object.freeze({start,MAX_BYTES,MAX_PAGES});
})(globalThis);
