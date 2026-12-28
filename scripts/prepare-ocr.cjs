'use strict';
// Build-time only: exact official traineddata, exact locked core and its notices.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),VERSION='7.0.0',DATA_COMMIT='65727574dfcd264acbb0c3e07860e4e9e9b22185',MAX_PAGES=4096;
const pins={
 'tesseract-core-lstm.js':'6510efc4e8b45c5465df30679b9911ffe0071cd2ee982fa064e6f5136ef2de85',
 'tesseract-core-lstm.wasm':'66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3',
 'eng.traineddata':'7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2',
 'khm.traineddata':'47f110575341b322052f3becbefee61a3ecf1ef549352b5d4d33d28afe30d099',
 'LICENSE':'c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08'
};
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function checked(file,pin){const b=fs.readFileSync(file);if(hash(b)!==pin)throw Error('OCR source checksum mismatch: '+path.basename(file));return b}
function leb(bytes,index){
 let value=0;
 for(let shift=0;shift<=28;shift+=7){
  if(index>=bytes.length)throw Error('Truncated WASM');
  const b=bytes[index++];value+=(b&127)*2**shift;
  if(!(b&128)){if(value>0xffffffff)throw Error('WASM LEB overflow');return [value,index]}
 }throw Error('WASM LEB overflow');
}
function encode(value){const b=[];do{const next=value%128;value=Math.floor(value/128);b.push(next+(value?128:0))}while(value);return Buffer.from(b)}
// This transformation is accepted only for the exact upstream WASM pin above.
// The module defines one non-shared memory. Change only its maximum from 2 GiB
// to 256 MiB; preserve every other section byte-for-byte.
function capMemory(bytes){
 if(hash(bytes)!==pins['tesseract-core-lstm.wasm']||!bytes.subarray(0,8).equals(Buffer.from([0,97,115,109,1,0,0,0])))throw Error('Unexpected OCR WASM');
 let seen=false;const parts=[bytes.subarray(0,8)];
 for(let start=8;start<bytes.length;){
  const id=bytes[start],[length,offset]=leb(bytes,start+1),end=offset+length;
  if(end>bytes.length)throw Error('Truncated section');
  if(id===5){
   if(seen)throw Error('Multiple WASM memory sections');seen=true;
   const [count,p1]=leb(bytes,offset),[flags,p2]=leb(bytes,p1),[minimum,p3]=leb(bytes,p2),[maximum,p4]=leb(bytes,p3);
   if(count!==1||flags!==1||minimum!==264||maximum!==32768||p4!==end)throw Error('Unexpected WASM memory layout');
   const payload=Buffer.concat([encode(count),encode(flags),encode(minimum),encode(MAX_PAGES)]);
   parts.push(Buffer.from([5]),encode(payload.length),payload);
  }else parts.push(bytes.subarray(start,end));
  start=end;
 }
 if(!seen)throw Error('WASM memory missing');
 return Buffer.concat(parts);
}
function wrapped(key,bytes){return Buffer.from('self.'+key+'='+JSON.stringify(bytes.toString('base64'))+';\n')}
function loadData(name,tmp){
 const local=process.env.SAMITH_OCR_SOURCE_DIR;
 if(local)return checked(path.join(local,name),pins[name]);
 const file=path.join(tmp,name),url='https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/'+DATA_COMMIT+'/'+name;
 const result=spawnSync('curl',['--fail','--silent','--show-error','--location','--max-time','60','--retry','2','--proto','=https','--proto-redir','=https','--output',file,url],{stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('Could not retrieve pinned OCR build asset: '+name);
 return checked(file,pins[name]);
}
function prepare(target){
 if(!['web','desktop'].includes(target))throw Error('Choose web or desktop');
 const project=target==='web'?root:path.join(root,'apps','desktop'),source=path.join(project,'node_modules','tesseract.js-core');
 if(JSON.parse(fs.readFileSync(path.join(source,'package.json'))).version!==VERSION||JSON.parse(fs.readFileSync(path.join(project,'package.json'))).devDependencies['tesseract.js-core']!==VERSION)throw Error('OCR version differs from exact pin');
 const output=target==='web'?path.join(root,'public','assets','ocr'):path.join(project,'runtime','renderer','ocr');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'samith-ocr-build-'));
 try{
  const assets={
   'core.js':checked(path.join(source,'tesseract-core-lstm.js'),pins['tesseract-core-lstm.js']),
   'core-binary.js':wrapped('SamithOcrCoreBytes',capMemory(checked(path.join(source,'tesseract-core-lstm.wasm'),pins['tesseract-core-lstm.wasm']))),
   'eng.js':wrapped('SamithOcrData',loadData('eng.traineddata',tmp)),
   'khm.js':wrapped('SamithOcrData',loadData('khm.traineddata',tmp)),
   'LICENSE-core.txt':checked(path.join(source,'LICENSE'),pins.LICENSE)
  };
  const noticeDir=path.join(root,'third_party','ocr-notices');
  for(const name of fs.readdirSync(noticeDir))assets['notices/'+name]=name==='Tessdata-fast.txt'?checked(path.join(noticeDir,name),'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'):fs.readFileSync(path.join(noticeDir,name));
  fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
  const manifest={core:VERSION,dataCommit:DATA_COMMIT,maxLinearMemoryBytes:MAX_PAGES*65536,files:{}};
  for(const [name,bytes] of Object.entries(assets)){const file=path.join(output,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);manifest.files[name]=hash(bytes)}
  fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log('Prepared independently bundled, bounded OCR assets for '+target);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
if(require.main===module)prepare(process.argv[2]);
module.exports={capMemory,pins,MAX_PAGES};
