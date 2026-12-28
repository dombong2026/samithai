/* Samith AI: isolated simple-image PDF page decoder; never runs a PDF viewer. */
import * as pdf from './pdfjs/pdf.module.js';
const MAX_BYTES=2*1024*1024,MAX_PIXELS=4000000,MAX_PAGES=20,MAX_SIDE=4096;
const fail=code=>{throw Object.assign(Error('Scan unavailable'),{code})};
const size=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=MAX_SIDE&&h<=MAX_SIDE&&w*h<=MAX_PIXELS;
function imageCanvas(image,w,h){
 if(!size(w,h)||image?.width!==w||image?.height!==h)fail('scanUnsupported');
 const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d');
 if(image.bitmap){if(image.bitmap.width!==w||image.bitmap.height!==h)fail('scanUnsupported');ctx.drawImage(image.bitmap,0,0);return canvas}
 const src=image.data,kind=image.kind,bytes=kind===1?Math.ceil(w/8)*h:kind===2?w*h*3:kind===3?w*h*4:0;
 if(!bytes||!ArrayBuffer.isView(src)||src.BYTES_PER_ELEMENT!==1||src.length!==bytes)fail('scanUnsupported');
 const out=ctx.createImageData(w,h),dst=out.data;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  if(kind===1){const v=src[y*Math.ceil(w/8)+(x>>3)]&(128>>(x&7))?255:0;dst[i]=dst[i+1]=dst[i+2]=v;dst[i+3]=255}
  else{const j=(i/4)*(kind===2?3:4);dst[i]=src[j];dst[i+1]=src[j+1];dst[i+2]=src[j+2];dst[i+3]=kind===3?src[j+3]:255}
 }
 ctx.putImageData(out,0,0);return canvas;
}
self.onmessage=async({data})=>{
 self.onmessage=null;
 let port,task,pages=0;
 try{
  const bytes=new Uint8Array(data.bytes),number=data.page;
  if(bytes.length<8||bytes.length>MAX_BYTES||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-'||!Number.isInteger(number)||number<1||number>MAX_PAGES)fail('pdfInvalid');
  if(pdf.version!=='6.5.438'||typeof OffscreenCanvas!=='function')fail('pdfEngine');
  port=new Worker(new URL('./pdfjs/pdf.worker.js',import.meta.url),{type:'module'});
  port.addEventListener('error',()=>{self.postMessage({error:'pdfEngine',pages});self.close()},{once:true});
  const worker=pdf.PDFWorker.create({port,verbosity:0});
  task=pdf.getDocument({data:bytes,worker,verbosity:0,stopAtErrors:true,disableFontFace:true,useSystemFonts:false,enableXfa:false,
   disableRange:true,disableStream:true,disableAutoFetch:true,useWorkerFetch:false,useWasm:false,disableWorkerRendering:true,
   isOffscreenCanvasSupported:false,isImageDecoderSupported:false,maxImageSize:MAX_PIXELS,canvasMaxAreaInBytes:MAX_PIXELS*4});
  task.onPassword=()=>{self.postMessage({error:'pdfPassword',pages:0});port.terminate();self.close()};
  const doc=await task.promise;
  if(doc.isPureXfa)fail('pdfInvalid');
  if(await doc.getPermissions()!==null)fail('pdfPassword');
  if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>MAX_PAGES)fail('pdfLimit');
  pages=doc.numPages;if(number>pages)fail('pdfInvalid');
  self.postMessage({pages,progress:true});
  const page=await doc.getPage(number);
  // No annotations, text, masks, arbitrary vectors, patterns or graphics-state effects.
  // Only image placements with a bounded, balanced transform stack are accepted.
  if((await page.getAnnotations({intent:'display'})).length)fail('scanUnsupported');
  const unit=page.getViewport({scale:1}),w=unit.width,h=unit.height;
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w>14400||h>14400)fail('scanUnsupported');
  const viewport=page.getViewport({scale:Math.min(2,MAX_SIDE/w,MAX_SIDE/h,Math.sqrt(MAX_PIXELS/(w*h)))});
  const width=Math.floor(viewport.width),height=Math.floor(viewport.height);
  if(!size(width,height))fail('scanUnsupported');
  const list=await page.getOperatorList({annotationMode:pdf.AnnotationMode.DISABLE});
  if(!Array.isArray(list.fnArray)||list.fnArray.length>128||list.argsArray.length!==list.fnArray.length)fail('scanUnsupported');
  const O=pdf.OPS,allowed=new Set([O.save,O.restore,O.transform,O.dependency,O.paintImageXObject,O.paintInlineImageXObject]);
  if(list.fnArray.some(op=>!allowed.has(op)))fail('scanUnsupported');
  const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='white';ctx.fillRect(0,0,width,height);ctx.setTransform(...viewport.transform);
  let depth=0,pixels=0,images=0;
  for(let i=0;i<list.fnArray.length;i++){
   const op=list.fnArray[i],a=list.argsArray[i];
   if(op===O.save){if(++depth>16)fail('scanUnsupported');ctx.save()}
   else if(op===O.restore){if(--depth<0)fail('scanUnsupported');ctx.restore()}
   else if(op===O.transform){
    if(!Array.isArray(a)||a.length!==6||a.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))fail('scanUnsupported');
    ctx.transform(...a);const m=ctx.getTransform();if([m.a,m.b,m.c,m.d,m.e,m.f].some(v=>!Number.isFinite(v)||Math.abs(v)>1e7))fail('scanUnsupported');
   }else if(op===O.dependency){continue}
   else{
    if(++images>8||!Array.isArray(a))fail('scanUnsupported');
    let image,iw,ih;
    if(op===O.paintImageXObject){
     const id=a[0];iw=a[1];ih=a[2];
     if(typeof id!=='string'||!size(iw,ih)||pixels+iw*ih>MAX_PIXELS)fail('scanUnsupported');
     const objects=id.startsWith('g_')?page.commonObjs:page.objs;
     image=await new Promise(resolve=>objects.get(id,resolve));
    }else{image=a[0];iw=image?.width;ih=image?.height}
    if(!size(iw,ih)||(pixels+=iw*ih)>MAX_PIXELS)fail('scanUnsupported');
    const scratch=imageCanvas(image,iw,ih);
    ctx.save();ctx.transform(1,0,0,-1,0,1);ctx.drawImage(scratch,0,0,1,1);ctx.restore();
    scratch.width=1;scratch.height=1;
   }
  }
  if(depth!==0||images===0)fail('scanUnsupported');
  const bitmap=canvas.transferToImageBitmap();
  self.postMessage({bitmap,width,height,page:number,pages},[bitmap]);
 }catch(error){self.postMessage({error:['pdfInvalid','pdfLimit','pdfPassword','pdfEngine','scanUnsupported'].includes(error?.code)?error.code:'pdfInvalid',pages})}
 finally{port?.terminate();self.close()}
};
