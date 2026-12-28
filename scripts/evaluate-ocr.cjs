'use strict';
// Optional source-only lab. Never included in the products or invoked by them.
// Run in a network-denied development sandbox with independently installed packages.
const {createRequire}=require('node:module'),{createHash}=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const fixtures={
 eng:{expected:'Synthetic document review\n12 schools in March\nJune review planned',hash:'45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91'},
 khm:{expected:'សាលារៀនកម្ពុជា\nសូមអរគុណ\nខ្ញុំស្រឡាញ់ភាសាខ្មែរ',hash:'f3aab6301b2570ee7cd6cd051094e1c4f075a0a7eeeb4ff111e7e67a9bc012c9'}
};
function distance(actual,expected){
 const a=[...actual],b=[...expected];let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=0;i<a.length;i++){const row=[i+1];for(let j=0;j<b.length;j++)row.push(Math.min(previous[j+1]+1,row[j]+1,previous[j]+Number(a[i]!==b[j])));previous=row;}
 return previous[b.length];
}
async function main(){
 if(process.argv.length!==4)throw Error('Usage: node scripts/evaluate-ocr.cjs /absolute/isolated-npm-lab /absolute/synthetic-fixtures');
 const lab=path.resolve(process.argv[2]),images=path.resolve(process.argv[3]),requireLab=createRequire(path.join(lab,'package.json'));
 if(requireLab('tesseract.js/package.json').version!=='7.0.0'||requireLab('tesseract.js-core/package.json').version!=='7.0.0')throw Error('Unexpected OCR engine version');
 const {createWorker}=requireLab('tesseract.js');
 const languages=fs.mkdtempSync(path.join(os.tmpdir(),'samith-ocr-lab-'));
 const deadline=setTimeout(()=>{console.error('OCR lab exceeded 60 seconds');process.exit(1)},60000);deadline.unref();
 try{
  for(const [lang,fixture] of Object.entries(fixtures)){
   const pkg='@tesseract.js-data/'+lang;
   const meta=requireLab(pkg+'/package.json');if(meta.version!=='1.0.0')throw Error('Unexpected language version');
   const file=path.join(path.dirname(requireLab.resolve(pkg+'/package.json')),'4.0.0_best_int',lang+'.traineddata.gz');
   const data=fs.readFileSync(file);
   if(createHash('sha256').update(data).digest('hex')!==fixture.hash)throw Error('Unexpected language file hash');
   fs.writeFileSync(path.join(languages,lang+'.traineddata.gz'),data,{mode:0o600});
  }
  for(const [lang,fixture] of Object.entries(fixtures)){
   const source=fs.readFileSync(path.join(images,lang+'.png'));
   if(source.length>2*1024*1024)throw Error('Fixture too large');
   const start=performance.now(),worker=await createWorker(lang,1,{langPath:languages,cacheMethod:'none',gzip:true});
   try {
    await worker.setParameters({tessedit_pageseg_mode:'6'});
    const {data}=await worker.recognize(source),actual=data.text.trim().normalize('NFC'),expected=fixture.expected.normalize('NFC');
    if(actual.length>1000)throw Error('Unexpected OCR output size');
    const edits=distance(actual,expected);
    console.log(JSON.stringify({lang,exact:actual===expected,codePointEdits:edits,expectedCodePoints:[...expected].length,characterErrorRate:edits/[...expected].length,engineConfidence:data.confidence,ms:Math.round(performance.now()-start)}));
   }finally{await worker.terminate()}
  }
 }finally{clearTimeout(deadline);fs.rmSync(languages,{recursive:true,force:true})}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={distance};
