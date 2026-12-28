'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {Knowledge}=require('../runtime/knowledge.cjs'),{createOllama}=require('../runtime/local-ollama.cjs'),{chunks,validate,rank}=require('../runtime/knowledge-index.cjs');
const digest='a'.repeat(64),model='bge-m3:latest';
test('Unicode overlapping passages are bounded and rank once per source by best passage',()=>{
 const c=chunks({title:'Title',body:'😀'.repeat(2500)});assert.equal(c.length,4);assert.equal(c[0],'Title\n'+'😀'.repeat(800));assert.equal(c[3],'Title\n'+'😀'.repeat(340));
 assert.deepEqual(rank([1,0],[{vectors:[[0,1]]},{vectors:[[-1,0],[1,0]]}]),[{index:1,part:2,parts:2},{index:0,part:1,parts:1}]);
 for(const v of [[[0,0]],[[Infinity,0]],[[1,0],[0,1,0]],[Array(1025).fill(1)]])assert.throws(()=>validate(v,v.length),{code:'unavailable'});
 assert.throws(()=>rank([1,0],[{vectors:[[1,0,1]]}]),{code:'unavailable'});
});
test('persistent local indexes survive restart, cover older sources, invalidate edits and delete without touching source',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'samith-index-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const s=new Knowledge(dir);await s.load();
 const first=await s.create('Oldest','Reviewed');await s.saveIndex(first.id,0,digest,[[1,0]]);
 for(let i=0;i<15;i++){const r=await s.create('Later '+i,'Reviewed');await s.saveIndex(r.id,0,digest,[[0,1]])}
 const stale=await s.create('Stale','Text');await s.saveIndex(stale.id,0,'b'.repeat(64),[[1,0]]);
 assert.equal(s.indexState().length,17);assert.equal(s.indexSnapshot(digest).length,16);assert.equal(s.indexSnapshot(digest)[0].id,first.id);
 assert.deepEqual(s.get(first.id),first);assert.equal('vectors' in s.list()[0],false);assert.equal('vectors' in s.selection([{id:first.id,revision:0}])[0],false);
 const reopened=new Knowledge(dir);await reopened.load();assert.equal(reopened.indexSnapshot(digest).length,16);
 const ranked=rank([1,0],reopened.indexSnapshot(digest));assert.equal(reopened.indexSnapshot(digest)[ranked[0].index].id,first.id);
 await reopened.update(first.id,0,'Changed','Text');assert.ok(!reopened.indexState().some(x=>x.id===first.id));
 await assert.rejects(()=>reopened.saveIndex(first.id,0,digest,[[1,0]]),{code:'conflict'});
 await reopened.removeIndex(stale.id,0);assert.equal(reopened.get(stale.id).title,'Stale');
 const other=new Knowledge(path.join(dir,'other'));await other.load();assert.deepEqual(other.indexState(),[]);
 const next=reopened.indexState()[0];await reopened.remove(next.id,next.revision);assert.ok(!reopened.indexState().some(x=>x.id===next.id));
 const file=JSON.parse(await fs.readFile(reopened.file,'utf8'));assert.equal(file.indexes.length,14);
});
test('invalid persistent index fails closed without overwriting source data',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'samith-index-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const s=new Knowledge(dir);await s.load();const r=await s.create('Title','Text');await s.saveIndex(r.id,0,digest,[[1,0]]);
 const data=JSON.parse(await fs.readFile(s.file));data.indexes[0].revision=1;
 await fs.writeFile(s.file,JSON.stringify(data));const other=new Knowledge(dir);await assert.rejects(()=>other.load(),{code:'storage'});
 assert.equal((await fs.readFile(s.file,'utf8')),JSON.stringify(data));
});
test('indexed embedding verifies exact model digest before and after, sends fixed bounded batch',async()=>{
 const calls=[],client=createOllama(async(p,b)=>{calls.push([p,b]);if(p==='/api/tags')return {models:[{name:model,size:100,digest}]};if(p==='/api/show')return {capabilities:['embedding']};return {model,embeddings:[[1,0]]}});
 assert.deepEqual(await client.indexEmbedding(['query']),{digest,vectors:[[1,0]]});
 assert.deepEqual(calls.map(c=>c[0]),['/api/tags','/api/show','/api/embed','/api/tags']);
 assert.deepEqual(calls[2][1],{model,input:['query'],truncate:false,keep_alive:'0s'});
 let n=0;const changed=createOllama(async p=>p==='/api/tags'?{models:[{name:model,size:100,digest:(++n===1?'a':'b').repeat(64)}]}:p==='/api/show'?{capabilities:['embedding']}:{model,embeddings:[[1,0]]});
 await assert.rejects(()=>changed.indexEmbedding(['query']),{code:'unavailable'});
 const missing=createOllama(async p=>{assert.equal(p,'/api/tags');return {models:[{name:model,size:100}]}});
 await assert.rejects(()=>missing.indexEmbedding(['query']),{code:'model'});
});
