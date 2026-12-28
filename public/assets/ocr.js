/* One-operation OCR adapter; no provider, network transport, storage or IPC. */
(function(root){
 'use strict';
 const script=typeof document==='undefined'?null:document.currentScript;
 const workerUrl=script?new URL('ocr-worker.js',script.src):null;
 const locationUrl=script?new URL(root.location.href):null;
 const failure=code=>Object.assign(Error('Local OCR failed'),{code});
 const profiles=Object.freeze(['block','page','line']);
 function grayscale(rgba,width,height,contrast=false,invert=false){
  if(typeof contrast!=='boolean'||typeof invert!=='boolean'||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||width*height>4000000||!(rgba instanceof Uint8ClampedArray)||rgba.length!==width*height*4)throw failure('ocrLimit');
  const pixels=new Uint8Array(width*height);
  for(let i=0,j=0;j<pixels.length;i+=4,j++){
   const alpha=rgba[i+3]/255,gray=(rgba[i]*0.2126+rgba[i+1]*0.7152+rgba[i+2]*0.0722)*alpha+255*(1-alpha),luma=invert?255-gray:gray;
   pixels[j]=Math.round(Math.max(0,Math.min(255,contrast?(luma-128)*1.8+128:luma)));
  }
  return pixels;
 }
 // Explicit, inexpensive diagnostic only. Downsample the applied source
 // rectangle; never rasterize the UI overlay or retain additional source pixels.
 const QUALITY_SIDE=384,QUALITY_PIXELS=QUALITY_SIDE*QUALITY_SIDE;
 function qualityStats(pixels){
  if(!(pixels instanceof Uint8Array)||!pixels.length||pixels.length>QUALITY_PIXELS)throw failure('ocrLimit');
  const counts=new Uint32Array(256);
  for(const pixel of pixels)counts[pixel]++;
  const percentile=p=>{const rank=Math.floor((pixels.length-1)*p);let total=0;for(let i=0;i<256;i++){total+=counts[i];if(total>rank)return i}return 255};
  const low=percentile(.02),high=percentile(.98);
  return {low,high,median:percentile(.5),range:high-low};
 }
 function qualityAdvice(original,adjusted,width,height,contrast,invert){
  const hints=[];
  // Heuristics, not measured accuracy, text detection, blur or DPI.
  if(width<160||height<32)hints.push('qualitySmall');
  if(original.range<12)hints.push('qualityUniform');
  else if(!contrast&&original.range<45)hints.push('qualityLowContrast');
  if(original.median<96&&original.range>=45&&!invert)hints.push('qualityDark');
  if(invert&&adjusted.median<96&&adjusted.range>=45)hints.push('qualityInvertOff');
  if(contrast&&adjusted.range>original.range&&original.range<45)hints.push('qualityEnhanced');
  if(!hints.length)hints.push('qualityInspect');
  return hints;
 }
 function assess(canvas,contrast=false,invert=false,selectedRegion=null){
  if(typeof contrast!=='boolean'||typeof invert!=='boolean')throw failure('ocrFailed');
  const fullWidth=canvas.width,fullHeight=canvas.height;
  root.SamithImageReview.dimensions(fullWidth,fullHeight);
  const {x,y,width,height}=selectedRegion===null?{x:0,y:0,width:fullWidth,height:fullHeight}:root.SamithImageReview.region(selectedRegion,fullWidth,fullHeight);
  const scale=Math.min(1,QUALITY_SIDE/Math.max(width,height)),sampleWidth=Math.max(1,Math.round(width*scale)),sampleHeight=Math.max(1,Math.round(height*scale));
  const sample=canvas.ownerDocument.createElement('canvas');
  sample.width=sampleWidth;sample.height=sampleHeight;
  try{
   const ctx=sample.getContext('2d',{willReadFrequently:true});if(!ctx)throw failure('ocrFailed');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,sampleWidth,sampleHeight);
   ctx.drawImage(canvas,x,y,width,height,0,0,sampleWidth,sampleHeight);
   const rgba=ctx.getImageData(0,0,sampleWidth,sampleHeight).data;
   const original=qualityStats(grayscale(rgba,sampleWidth,sampleHeight)),adjusted=contrast||invert?qualityStats(grayscale(rgba,sampleWidth,sampleHeight,contrast,invert)):original;
   return {width,height,sampleWidth,sampleHeight,original,adjusted,hints:qualityAdvice(original,adjusted,width,height,contrast,invert)};
  }finally{sample.width=1;sample.height=1}
 }
 function start(canvas,language,contrast=false,profile='block',invert=false,selectedRegion=null){
  if(!profiles.includes(profile)||typeof invert!=='boolean'||typeof contrast!=='boolean'||!['eng','khm'].includes(language)||!workerUrl||workerUrl.protocol!==locationUrl.protocol||workerUrl.host!==locationUrl.host||typeof Worker!=='function')throw failure('ocrFailed');
  const fullWidth=canvas.width,fullHeight=canvas.height;
  root.SamithImageReview.dimensions(fullWidth,fullHeight);
  const {x,y,width,height}=selectedRegion===null?{x:0,y:0,width:fullWidth,height:fullHeight}:root.SamithImageReview.region(selectedRegion,fullWidth,fullHeight);
  // Read only the applied area of the pristine image canvas; the selection
  // outline is a separate SVG overlay and never enters the OCR worker.
  const pixels=grayscale(canvas.getContext('2d').getImageData(x,y,width,height).data,width,height,contrast,invert);
  const worker=new Worker(workerUrl),timeout=30000;
  let cancel=()=>{};
  const promise=new Promise((resolve,reject)=>{
   let done=false;
   const finish=(error,text)=>{if(done)return;done=true;clearTimeout(timer);worker.terminate();error?reject(failure(error)):resolve(text)};
   const timer=setTimeout(()=>finish('ocrTimeout'),timeout);
   cancel=()=>finish('ocrCancelled');
   worker.onmessage=({data})=>{
    if(data?.kind==='result'&&typeof data.text==='string'&&data.text.length<=131072&&[...data.text].length<=65536&&data.text.trim())finish(null,data.text);
    else finish(['ocrEmpty','ocrLimit'].includes(data?.code)?data.code:'ocrFailed');
   };
   worker.onerror=event=>{event.preventDefault();finish('ocrFailed')};worker.onmessageerror=()=>finish('ocrFailed');
   try{worker.postMessage({language,width,height,profile,pixels:pixels.buffer},[pixels.buffer])}catch{finish('ocrFailed')}
  });
  return {promise,cancel};
 }
 const api=Object.freeze({start,grayscale,profiles,assess,qualityStats,qualityAdvice,QUALITY_SIDE});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SamithOcr=api;
})(typeof globalThis!=='undefined'?globalThis:this);
