'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {Knowledge,MAX_SOURCES}=require('../runtime/knowledge.cjs');
async function setup(t){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'samith-knowledge-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=new Knowledge(dir);await store.load();return {dir,store};
}
test('private local source CRUD, literal search, persistence, separate device and conflict protection',async t=>{
 const {dir,store}=await setup(t);
 const item=await store.create('Review <img src=x>', 'Line one\r\nខ្មែរ 100%_MATCH');
 assert.equal(item.body,'Line one\nខ្មែរ 100%_MATCH');assert.equal(item.revision,0);
 assert.equal(store.list().length,1);assert.equal('body' in store.list()[0],false);
 for(const q of ['review','ខ្មែរ','100%_match'])assert.equal(store.list(q)[0].id,item.id);
 assert.deepEqual(store.list('100XXMATCH'),[]);
 const another=new Knowledge(path.join(dir,'independent'));await another.load();assert.deepEqual(another.list(),[]);
 const reopened=new Knowledge(dir);await reopened.load();assert.deepEqual(reopened.get(item.id),item);
 const updated=await reopened.update(item.id,0,'Renamed','Changed excerpt');assert.equal(updated.revision,1);assert.equal(reopened.get(item.id).body,'Changed excerpt');
 await assert.rejects(reopened.update(item.id,0,'Stale','Stale'),{code:'conflict'});
 await assert.rejects(reopened.remove(item.id,0),{code:'conflict'});
 assert.equal(await reopened.remove(item.id,1),true);assert.deepEqual(reopened.list(),[]);
 const again=new Knowledge(dir);await again.load();assert.deepEqual(again.list(),[]);
 if(process.platform!=='win32')assert.equal((await fs.stat(again.file)).mode&0o777,0o600);
});
test('bounded text validation and maximum source count leave existing records intact',async t=>{
 const {store}=await setup(t);
 for(const [title,body] of [['','ok'],['x'.repeat(101),'ok'],['bad\nline','ok'],['ok','ខ'.repeat(2501)],['ok','x\n'.repeat(81)],['ok','x\x00y'],['ok',[]],['ok','\uD800']]){
  await assert.rejects(store.create(title,body),{code:'invalid'});
 }
 for(let i=0;i<MAX_SOURCES;i++)await store.create('Source '+i,'Reviewed text');
 await assert.rejects(store.create('Too many','Text'),{code:'limit'});assert.equal(store.list().length,50);
 assert.throws(()=>store.list('x'.repeat(101)),{code:'invalid'});
});
test('corrupt or oversized storage fails closed without overwrite; history file is untouched',async t=>{
 const {dir}=await setup(t);
 for(const corrupt of ['{bad','{"version":2,"sources":[]}','x'.repeat(1024*1024+1)]){
  const file=path.join(dir,'knowledge-v1.json'),history=path.join(dir,'history.json');
  await fs.writeFile(file,corrupt);await fs.writeFile(history,'unchanged');
  const broken=new Knowledge(dir);await assert.rejects(broken.load(),{code:'storage'});
  assert.throws(()=>broken.list(),{code:'storage'});await assert.rejects(broken.create('Title','Text'),{code:'storage'});
  assert.equal(await fs.readFile(file,'utf8'),corrupt);assert.equal(await fs.readFile(history,'utf8'),'unchanged');
 }
});
test('Web and desktop knowledge UI source is identical at build time',async()=>{
 for(const file of ['knowledge-library.js','knowledge-library.css']){
  assert.deepEqual(await fs.readFile(path.join(__dirname,'../runtime/renderer',file)),await fs.readFile(path.join(__dirname,'../../../public/assets',file)));
 }
});

test('selection is atomic, ordered, local, revision-checked and bounded',async t=>{
 const {dir,store}=await setup(t);
 const first=await store.create('First','Line one'),second=await store.create('Second','ខ្មែរ');
 const pick=({id,revision})=>({id,revision});
 assert.deepEqual(store.selection([pick(second),pick(first)]),[second,first]);
 for(const invalid of [[],[pick(first),pick(first)],Array(4).fill(pick(first)),[{...pick(first),body:'bad'}],[{id:first.id,revision:'0'}],[{id:'bad',revision:0}]])assert.throws(()=>store.selection(invalid),{code:'invalid'});
 const other=new Knowledge(path.join(dir,'other'));await other.load();const foreign=await other.create('Other','Private');
 assert.throws(()=>store.selection([pick(first),pick(foreign)]),{code:'conflict'});
 const changed=await store.update(first.id,0,'Changed','New text');
 assert.throws(()=>store.selection([pick(first),pick(second)]),{code:'conflict'});
 assert.deepEqual(store.selection([pick(changed),pick(second)]),[changed,second]);
 await store.remove(second.id,0);assert.throws(()=>store.selection([pick(changed),pick(second)]),{code:'conflict'});
});
test('selection compiler preserves title and line attribution, enforces total budget, rejects changed snapshots',()=>{
 require('../runtime/renderer/knowledge-library.js');
 const {composeSelection,reviewedSelection}=globalThis.SamithKnowledgeLibrary;
 const source=(n,title,body)=>({id:'00000000-0000-4000-8000-00000000000'+n,revision:0,title,body});
 const first=source(1,'Policy "A"','Alpha\nBeta'),second=source(2,'ខ្មែរ <img src=x>','Gamma');
 const draft=composeSelection([first,second]);
 assert.equal(draft.text,['--- Source 1: '+JSON.stringify(first.title)+' ---','Alpha','Beta','','--- Source 2: "ខ្មែរ <img src=x>" ---','Gamma'].join('\n'));
 assert.equal(draft.lines,6);assert.deepEqual(draft.ranges,[{start:2,end:3},{start:6,end:6}]);assert.equal(draft.chars,[...draft.text].length);
 assert.deepEqual(reviewedSelection([first,second],[{...first},{...second}]),draft);
 for(const result of [[second,first],[first],[first,{...second,revision:1}],[first,{...second,body:'Altered'}]])assert.throws(()=>reviewedSelection([first,second],result),{code:'conflict'});
 assert.throws(()=>composeSelection([first,first]),{code:'invalid'});
 assert.throws(()=>composeSelection([first,second,source(3,'Three','Text'),source(4,'Four','Text')]),{code:'invalid'});
 assert.throws(()=>composeSelection([source(3,'Long','x'.repeat(2500))]),{code:'selectionLimit'});
 assert.throws(()=>composeSelection([source(3,'Long','x\n'.repeat(79)+'x')]),{code:'selectionLimit'});
 delete globalThis.SamithKnowledgeLibrary;
});
test('semantic candidates are bounded recent local snapshots, not persisted vectors',async t=>{
 const {dir,store}=await setup(t);
 const oldest=await store.create('Oldest','Text');
 for(let i=0;i<12;i++)await store.create('Source '+i,'Reviewed text');
 const candidates=store.semanticCandidates();assert.equal(candidates.length,12);
 assert.ok(candidates.every(s=>s.id!==oldest.id));
 candidates[0].body='Changed copy';assert.notEqual(store.semanticCandidates()[0].body,'Changed copy');
 const other=new Knowledge(path.join(dir,'other'));await other.load();assert.deepEqual(other.semanticCandidates(),[]);
 assert.equal(JSON.parse(await fs.readFile(store.file,'utf8')).sources.length,13);
});
