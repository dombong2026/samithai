'use strict';
// Developer-only evaluation. Explicit isolated loopback model; no user history.
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const {createOllama,requestJson,modelName,EMBEDDING_MODEL}=require('../apps/desktop/runtime/local-ollama.cjs');
const {digest:validDigest}=require('../apps/desktop/runtime/knowledge-index.cjs');
const {compileDocument,checkedReply}=require('../apps/desktop/runtime/document-prompt.cjs');
const {reportAt,sourceCoverage}=require('../apps/desktop/runtime/renderer/conversation-export.js');
const corpus=JSON.parse(fs.readFileSync(path.join(__dirname,'../tests/fixtures/research-report-v1.json'),'utf8'));
const ratio=(n,d)=>d?Math.round(n/d*10000)/10000:null;
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
function scoreCase(item,reply){
 const source=item.lines.join('\n'),prompt=compileDocument(source,'report',item.language);
 if(typeof reply!=='string'||!reply.trim()||[...reply].length>4000)throw Error('Invalid report result');
 const report=reportAt([{role:'user',content:prompt},{role:'assistant',content:checkedReply(source,reply,item.language)}],1);
 if(!report)throw Error('Invalid report');
 const valid=new Set(report.references.valid),coverage=sourceCoverage(report);
 const missingTargets=item.targets.filter(n=>!valid.has(n));
 return {id:item.id,language:item.language,sourceChars:[...source].length,sourceLines:item.lines.length,
  targetHits:item.targets.length-missingTargets.length,targetTotal:item.targets.length,missingTargets,validUnique:valid.size,
  invalidUnique:report.references.invalid.length,nonblank:coverage.nonblank,cited:coverage.cited};
}
function metrics(records){
 const sum=key=>records.reduce((acc,r)=>acc+r[key],0);
 return {cases:records.length,targetLineRecall:ratio(sum('targetHits'),sum('targetTotal')),
  validUniqueReferenceRate:ratio(sum('validUnique'),sum('validUnique')+sum('invalidUnique')),
  casesWithReference:records.filter(r=>r.validUnique>0).length,
  casesWithInvalidReference:records.filter(r=>r.invalidUnique>0).length,
  latencyMsP50:percentile(records.map(r=>r.ms),.5),latencyMsP95:percentile(records.map(r=>r.ms),.95)};
}
async function evaluate(model,{chat,digest,signal,clock=()=>performance.now()}){
 if(!modelName(model)||model===EMBEDDING_MODEL||signal?.aborted)throw Error('Invalid model or cancelled');
 const expected=await digest(model,signal);
 if(!validDigest(expected))throw Error('Model digest unavailable');
 const records=[];
 for(const item of corpus.cases){
  if(signal?.aborted)throw Error('Cancelled');
  const source=item.lines.join('\n'),prompt=compileDocument(source,'report',item.language),before=clock();
  const reply=await chat(model,[{role:'user',content:prompt}],{signal});
  const ms=Math.round(clock()-before);
  if(signal?.aborted||await digest(model,signal)!==expected)throw Error('Model changed or cancelled');
  records.push({...scoreCase(item,reply),ms});
 }
 return {schema:1,corpus:corpus.id,model,digest:expected,overall:metrics(records),
  byLanguage:Object.fromEntries(['en','km'].map(lang=>[lang,metrics(records.filter(r=>r.language===lang))])),records};
}
async function installedDigest(model,signal){
 const result=await requestJson('/api/tags',undefined,5000,signal);
 if(!Array.isArray(result?.models))throw Error('Model unavailable');
 const found=result.models.filter(m=>m?.name===model);
 if(found.length!==1||found[0].remote_model||found[0].remote_host||!Number.isFinite(found[0].size)||found[0].size<=0||!validDigest(found[0].digest))throw Error('Model unavailable');
 return found[0].digest;
}
if(require.main===module){
 const [mode,model,...extra]=process.argv.slice(2);
 if(mode!=='--run-local'||!modelName(model)||model===EMBEDDING_MODEL||extra.length){
  console.error('Usage: node scripts/evaluate-reports.cjs --run-local <approved-installed-model> (isolated loopback engine, synthetic inputs only).');process.exitCode=2;
 }else evaluate(model,{chat:createOllama().chat,digest:installedDigest,signal:AbortSignal.timeout(780000)})
  .then(result=>console.log(JSON.stringify({mode:'local-loopback-engine',...result},null,2)))
  .catch(()=>{console.error('Evaluation not completed: model unavailable, changed, invalid or timed out. No result.');process.exitCode=1});
}
module.exports={corpus,evaluate,metrics,scoreCase};
