/* Samith AI one-shot local OCR worker. No URL or filesystem access from input. */
'use strict';
let started=false;
const MAX_PIXELS=4000000,MAX_SIDE=4096,MAX_TEXT=65536;
// Explicit fixed segmentation modes, no user-supplied Tesseract settings or OSD model.
const SEGMENTATION=Object.freeze({block:6,page:3,line:7});
function decode(encoded){
 if(typeof encoded!=='string'||encoded.length>8000000)throw Error('Missing fixed OCR asset');
 const raw=atob(encoded),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
self.onmessage=async ({data})=>{
 if(started)return;started=true;
 let api=null,core=null;
 try{
  if(!data||Object.keys(data).sort().join(',')!=='height,language,pixels,profile,width'||typeof data.profile!=='string'||!Object.hasOwn(SEGMENTATION,data.profile)||!['eng','khm'].includes(data.language)||!Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<1||data.height<1||data.width>MAX_SIDE||data.height>MAX_SIDE||data.width*data.height>MAX_PIXELS||!(data.pixels instanceof ArrayBuffer)||data.pixels.byteLength!==data.width*data.height)throw Error('Invalid OCR input');
  // Fixed allowlisted scripts. Encoded bytes are local, checksum-verified at
  // build time. No fetch, XHR, storage, external scripts or arbitrary commands.
  importScripts('./ocr/core.js','./ocr/core-binary.js');
  const binary=decode(self.SamithOcrCoreBytes);delete self.SamithOcrCoreBytes;
  core=await TesseractCore({wasmBinary:binary,TesseractProgress:()=>{},print:()=>{},printErr:()=>{}});
  importScripts(data.language==='eng'?'./ocr/eng.js':'./ocr/khm.js');
  const trained=decode(self.SamithOcrData);delete self.SamithOcrData;
  core.FS.writeFile('/'+data.language+'.traineddata',trained);
  api=new core.TessBaseAPI();
  if(api.Init('/',data.language,1,null)!==0)throw Error('OCR init failed');
  // Only synthesized, bounded PGM is decoded by the core, not original file bytes.
  const header=new TextEncoder().encode('P5\n'+data.width+' '+data.height+'\n255\n');
  const pgm=new Uint8Array(header.length+data.pixels.byteLength);
  pgm.set(header);pgm.set(new Uint8Array(data.pixels),header.length);core.FS.writeFile('/input',pgm);
  if(api.SetImageFile(1,0)!==0)throw Error('OCR image rejected');
  api.SetPageSegMode(SEGMENTATION[data.profile]);api.SetSourceResolution(150);
  if(api.Recognize(null)!==0)throw Error('OCR failed');
  const text=api.GetUTF8Text().replace(/\r\n?/g,'\n').trim();
  if(!text){self.postMessage({kind:'error',code:'ocrEmpty'});return}
  if(text.length>MAX_TEXT*2||[...text].length>MAX_TEXT||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||/[\uD800-\uDFFF]/u.test(text)){self.postMessage({kind:'error',code:'ocrLimit'});return}
  self.postMessage({kind:'result',text});
 }catch{self.postMessage({kind:'error',code:'ocrFailed'})}
 finally{try{api?.End();core?.FS.unlink('/input')}catch{}self.close()}
};
