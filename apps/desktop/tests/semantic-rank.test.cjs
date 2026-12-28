'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {order,inputs}=require('../runtime/semantic-rank.cjs');
const {createOllama}=require('../runtime/local-ollama.cjs');
const model='bge-m3:latest',sources=[{title:'First',body:'Reviewed ខ្មែរ'},{title:'Second',body:'More text'}];
test('semantic rank is cosine-based with stable ties and strict shape',()=>{
 assert.deepEqual(order([[1,0],[0,1],[2,0],[-1,0],[3,0]],4),[1,3,0,2]);
 for(const v of [null,[],[[1,0]],[[1,0],[0,0]],[[1,0],[1]],[[1,0],['1',0]],[[1,0],[Infinity,0]],[[1,0],[1000001,0]],[[1,0],[NaN,0]],[Array(4097).fill(1),Array(4097).fill(1)]])assert.throws(()=>order(v,1),{code:'unavailable'});
 assert.deepEqual(inputs('ខ្មែរ',sources),['ខ្មែរ','First\nReviewed ខ្មែរ','Second\nMore text']);
 for(const q of ['', 'a'.repeat(101),'a\nb','\uD800'])assert.throws(()=>inputs(q,sources),{code:'unavailable'});
 assert.throws(()=>inputs('x',Array(13).fill(sources[0])),{code:'unavailable'});
 assert.throws(()=>inputs('x',[{title:'X',body:'a'.repeat(2501)}]),{code:'unavailable'});
});
test('only the exact installed local embedding model receives query and reviewed excerpts',async()=>{
 const calls=[],client=createOllama(async(path,body,timeout)=>{
  calls.push({path,body,timeout});
  if(path==='/api/tags')return {models:[{name:model,size:100},{name:'test:local',size:100}]};
  if(path==='/api/show')return {capabilities:['embedding']};
  return {model,embeddings:[[1,0],[0,1],[1,0]]};
 },async()=>assert.fail('unexpected stream'));
 assert.deepEqual(await client.list(),[{name:'test:local',size:100}]);
 calls.length=0;
 assert.deepEqual(await client.semanticOrder('meaning',sources),[1,0]);
 assert.deepEqual(calls.map(c=>c.path),['/api/tags','/api/show','/api/embed']);
 assert.deepEqual(calls[2],{path:'/api/embed',body:{model,input:['meaning','First\nReviewed ខ្មែរ','Second\nMore text'],truncate:false,keep_alive:'0s'},timeout:25000});
 await assert.rejects(()=>client.chat(model,[{role:'user',content:'hello'}]),{code:'model'});
});
test('embedding model absence, remote metadata, capability mismatch, invalid results and cancellation fail closed',async()=>{
 for(const tag of [null,{name:model,size:0},{name:model,size:100,remote_host:'bad'}]){
  const client=createOllama(async p=>{assert.equal(p,'/api/tags');return {models:tag?[tag]:[]}});
  await assert.rejects(()=>client.semanticOrder('meaning',sources),{code:'model'});
 }
 for(const show of [{capabilities:['completion']},{capabilities:['embedding'],remote_model:'bad'}]){
  const client=createOllama(async p=>{if(p==='/api/tags')return {models:[{name:model,size:100}]};assert.equal(p,'/api/show');return show});
  await assert.rejects(()=>client.semanticOrder('meaning',sources),{code:'model'});
 }
 for(const result of [{model:'other',embeddings:[[1,0],[0,1],[1,0]]},{model,embeddings:[[1,0],[0,0],[1,0]]},{model,remote_host:'bad',embeddings:[[1,0],[0,1],[1,0]]}]){
  const client=createOllama(async p=>p==='/api/tags'?{models:[{name:model,size:100}]}:p==='/api/show'?{capabilities:['embedding']}:result);
  await assert.rejects(()=>client.semanticOrder('meaning',sources),{code:'unavailable'});
 }
 const controller=new AbortController();
 const client=createOllama(async p=>{if(p==='/api/tags')return {models:[{name:model,size:100}]};if(p==='/api/show')return {capabilities:['embedding']};controller.abort();return {model,embeddings:[[1,0],[0,1],[1,0]]}});
 await assert.rejects(()=>client.semanticOrder('meaning',sources,{signal:controller.signal}),{code:'cancelled'});
});
