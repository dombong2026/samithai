/* Bounded static-image preparation. Image bytes never leave this renderer. */
(function(root){
 'use strict';
 const MAX_BYTES=2*1024*1024,MAX_SIDE=4096,MAX_PIXELS=4000000,MAX_SEGMENTS=512;
 const fail=code=>{throw Object.assign(Error('Image review rejected'),{code})};
 const dimensions=(width,height)=>{
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)fail('imageInvalid');
  if(width>MAX_SIDE||height>MAX_SIDE||width*height>MAX_PIXELS)fail('imageLimit');
  return {width,height};
 };
 const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
 function crc32(bytes,start,end){let crc=0xffffffff;for(let i=start;i<end;i++)crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
 function join(parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length}return out}
 function png(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),parts=[bytes.subarray(0,8)];
  let offset=8,size=null,segments=0,seenData=false,dataEnded=false,palette=false,transparency=false;
  while(offset+12<=bytes.length){
   if(++segments>MAX_SEGMENTS)fail('imageLimit');
   const length=view.getUint32(offset),end=offset+12+length;
   if(end>bytes.length)fail('imageInvalid');
   const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
   if(!/^[A-Za-z]{4}$/.test(type)||crc32(bytes,offset+4,end-4)!==view.getUint32(end-4))fail('imageInvalid');
   if(!size){
    if(type!=='IHDR'||length!==13)fail('imageInvalid');
    size=dimensions(view.getUint32(offset+8),view.getUint32(offset+12));
    const depth=bytes[offset+16],color=bytes[offset+17];
    if(!({0:[1,2,4,8],2:[8],3:[1,2,4,8],4:[8],6:[8]}[color]||[]).includes(depth)||bytes[offset+18]||bytes[offset+19]||bytes[offset+20]>1)fail('imageInvalid');
    parts.push(bytes.subarray(offset,end));
   }else if(type==='IHDR'||['acTL','fcTL','fdAT'].includes(type))fail('imageInvalid');
   else if(type==='IEND'){
    if(length||!seenData||end!==bytes.length)fail('imageInvalid');
    parts.push(bytes.subarray(offset,end));return {...size,mime:'image/png',bytes:join(parts)};
   }else if(type==='IDAT'){
    if(dataEnded)fail('imageInvalid');
    seenData=true;parts.push(bytes.subarray(offset,end));
   }else{
    if(seenData)dataEnded=true;
    if(type==='PLTE'||type==='tRNS'){
     if(seenData||(type==='PLTE'&&(palette||transparency||length<3||length>768||length%3))||(type==='tRNS'&&(transparency||length<1||length>256)))fail('imageInvalid');
     if(type==='PLTE')palette=true;else transparency=true;
     parts.push(bytes.subarray(offset,end));
    }else if(type[0]===type[0].toUpperCase())fail('imageInvalid');
    // Drop all other ancillary chunks (including compressed profiles/text).
   }
   offset=end;
  }
  fail('imageInvalid');
 }
 function jpeg(bytes){
  let offset=2,segments=0,scans=0,size=null,inScan=false;
  const parts=[bytes.subarray(0,2)],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  while(offset<bytes.length){
   if(inScan){
    const start=offset;
    while(offset<bytes.length){
     if(bytes[offset++]!==255)continue;
     const markerStart=offset-1;
     while(bytes[offset]===255)offset++;
     if(bytes[offset]===0||(bytes[offset]>=0xd0&&bytes[offset]<=0xd7)){offset++;continue}
     offset=markerStart;break;
    }
    if(offset>=bytes.length)fail('imageInvalid');
    parts.push(bytes.subarray(start,offset));inScan=false;
   }
   if(++segments>MAX_SEGMENTS)fail('imageLimit');
   const start=offset;
   if(bytes[offset++]!==255)fail('imageInvalid');
   while(bytes[offset]===255)offset++;
   const marker=bytes[offset++];
   if(marker===0xd9){
    if(!size||!scans||offset!==bytes.length)fail('imageInvalid');
    parts.push(bytes.subarray(start,offset));return {...size,mime:'image/jpeg',bytes:join(parts)};
   }
   if(offset+2>bytes.length)fail('imageInvalid');
   const length=view.getUint16(offset),end=offset+length;
   if(length<2||end>bytes.length)fail('imageInvalid');
   if([0xc0,0xc1,0xc2].includes(marker)){
    if(size||length<11||bytes[offset+2]!==8)fail('imageInvalid');
    const channels=bytes[offset+7];
    if(![1,3].includes(channels)||length!==8+3*channels)fail('imageInvalid');
    size=dimensions(view.getUint16(offset+5),view.getUint16(offset+3));
   }else if(marker===0xda){
    if(!size||length<6||++scans>32)fail('imageInvalid');
    inScan=true;
   }else if(![0xc4,0xdb,0xdd,0xfe].includes(marker)&&!(marker>=0xe0&&marker<=0xef))fail('imageInvalid');
   // Strip comments and APP metadata, including EXIF orientation and profiles.
   // The user can rotate explicitly; no original filename/metadata is retained.
   if(marker!==0xfe&&!(marker>=0xe0&&marker<=0xef))parts.push(bytes.subarray(start,end));
   offset=end;
  }
  fail('imageInvalid');
 }
 function inspect(name,bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length)fail('imageInvalid');
  if(bytes.length>MAX_BYTES)fail('imageLimit');
  if(typeof name!=='string')fail('imageInvalid');
  if(/\.png$/i.test(name)&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))return png(bytes);
  if(/\.jpe?g$/i.test(name)&&bytes[0]===255&&bytes[1]===216)return jpeg(bytes);
  fail('imageInvalid');
 }
 function draw(canvas,bitmap,rotation){
  const swap=rotation%2===1;
  canvas.width=swap?bitmap.height:bitmap.width;canvas.height=swap?bitmap.width:bitmap.height;
  const ctx=canvas.getContext('2d');if(!ctx)fail('imageInvalid');
  // Composite onto white so invert/contrast preview matches OCR luminance, including transparency.
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/2);
  ctx.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);
 }
 // Coordinates are integer pixels of the current rotated preview, never CSS
 // coordinates or a source-file path. Crop must remain inside the full image.
 function region(rect,width,height){
  dimensions(width,height);
  if(!rect||Object.keys(rect).sort().join(',')!=='height,width,x,y')fail('imageInvalid');
  const {x,y,width:w,height:h}=rect;
  if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<16||h<16||x+w>width||y+h>height)fail('imageInvalid');
  return {x,y,width:w,height:h};
 }
 function regionFromPoints(a,b,width,height){
  dimensions(width,height);
  if(![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite))return null;
  const clamp=(n,max)=>Math.min(Math.max(n,0),max);
  const x=Math.floor(clamp(Math.min(a.x,b.x),width)),y=Math.floor(clamp(Math.min(a.y,b.y),height));
  const right=Math.ceil(clamp(Math.max(a.x,b.x),width)),bottom=Math.ceil(clamp(Math.max(a.y,b.y),height));
  try{return region({x,y,width:right-x,height:bottom-y},width,height)}catch{return null}
 }
 const api=Object.freeze({MAX_BYTES,inspect,dimensions,draw,region,regionFromPoints});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SamithImageReview=api;
})(typeof globalThis!=='undefined'?globalThis:this);
