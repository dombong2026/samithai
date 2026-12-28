'use strict';
// Developer-only, deliberately opt-in, fixed loopback; never reads user data.
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const index=require('../apps/desktop/runtime/knowledge-index.cjs');
const {createOllama}=require('../apps/desktop/runtime/local-ollama.cjs');
const corpus=JSON.parse(fs.readFileSync(path.join(__dirname,'../tests/fixtures/knowledge-retrieval-v1.json'),'utf8'));
const round=n=>Math.round(n*10000)/10000;
const percentile=(numbers,p)=>[...numbers].sort((a,b)=>a-b)[Math.ceil(numbers.length*p)-1];
function metrics(records){
 const mean=fn=>round(records.reduce((sum,r)=>sum+fn(r),0)/records.length);
 const passage=records.filter(r=>r.expectedPart!==null);
 return {queries:records.length,hitAt1:mean(r=>Number(r.rank===1)),hitAt3:mean(r=>Number(r.rank<=3)),mrr:mean(r=>1/r.rank),passageQueries:passage.length,
  jointTop1PassageAccuracy:passage.length?round(passage.filter(r=>r.rank===1&&r.predictedPart===r.expectedPart).length/passage.length):null,
  queryMsP50:Math.round(percentile(records.map(r=>r.queryMs),.5)),queryMsP95:Math.round(percentile(records.map(r=>r.queryMs),.95))};
}
async function evaluate(embed,{signal,clock=()=>performance.now()}={}){
 let digest=null,dimensions=null;
 const checked=async input=>{
  if(signal?.aborted)throw Error('Benchmark cancelled');
  const result=await embed(input,{signal});
  if(!index.digest(result?.digest)||digest!==null&&result.digest!==digest)throw Error('Benchmark model changed');
  const vectors=index.validate(result.vectors,input.length);
  digest=result.digest;
  if(dimensions!==null&&vectors[0].length!==dimensions)throw Error('Benchmark dimensions changed');
  dimensions=vectors[0].length;return vectors;
 };
 const started=clock(),entries=[];
 for(const s of corpus.sources)entries.push({vectors:await checked(index.chunks(s))});
 const buildMs=Math.round(clock()-started),records=[];
 for(const q of corpus.queries){
  const before=clock(),[query]=await checked([q.text]),ranked=index.rank(query,entries);
  const found=ranked.findIndex(r=>corpus.sources[r.index].id===q.source);
  if(found<0)throw Error('Benchmark invalid ranking');
  records.push({id:q.id,language:q.language,rank:found+1,predictedPart:ranked[found].part,expectedPart:q.part,queryMs:Math.round(clock()-before)});
 }
 return {schema:1,corpus:corpus.id,model:'bge-m3:latest',digest,dimensions,algorithm:index.ALGORITHM,sources:entries.length,passages:entries.reduce((sum,e)=>sum+e.vectors.length,0),buildMs,
  overall:metrics(records),byLanguage:Object.fromEntries(['en','km'].map(lang=>[lang,metrics(records.filter(r=>r.language===lang))])),records};
}
if(require.main===module){
 if(process.argv.slice(2).join(' ')!=='--run-local'){
  console.error('Usage: node scripts/evaluate-knowledge.cjs --run-local (isolated installed Ollama, synthetic inputs only; no automatic pull).');process.exitCode=2;
 }else{
  evaluate(createOllama().indexEmbedding,{signal:AbortSignal.timeout(600000)}).then(result=>console.log(JSON.stringify({mode:'local-loopback-engine',...result},null,2))).catch(()=>{console.error('Evaluation not completed: local model unavailable, invalid, changed, or timed out. No accuracy result.');process.exitCode=1});
 }
}
module.exports={evaluate,metrics,corpus};
