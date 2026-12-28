'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {LocalError}=require('./local-ollama.cjs');
const {MAX_CANDIDATES}=require('./semantic-rank.cjs');
const index=require('./knowledge-index.cjs');
const MAX_SOURCES=50,MAX_BYTES=1024*1024,MAX_INDEX_BYTES=8*1024*1024,MAX_REVISION=1000000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail=code=>{throw new LocalError(code)};
function titleText(value){
 if(typeof value!=='string'||[...value].length>100||!value.trim()||/[\x00-\x1f\x7f]/.test(value)||/[\uD800-\uDFFF]/u.test(value))fail('invalid');
 return value.trim();
}
function bodyText(value){
 if(typeof value!=='string'||Buffer.byteLength(value)>12000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)||/[\uD800-\uDFFF]/u.test(value))fail('invalid');
 const text=value.replace(/\r\n?/g,'\n').trim();
 if(!text||[...text].length>2500||text.split('\n').length>80)fail('invalid');
 return text;
}
function revisionValid(value){return Number.isInteger(value)&&value>=0&&value<=MAX_REVISION}
function valid(data){
 if(data?.version!==1||!Array.isArray(data.sources)||data.sources.length>MAX_SOURCES)return false;
 const seen=new Set();
 try{
  for(const s of data.sources){
   if(!s||Object.keys(s).sort().join(',')!=='body,id,revision,title,updated_at'||typeof s.id!=='string'||!uuid.test(s.id)||seen.has(s.id)||!revisionValid(s.revision)||typeof s.updated_at!=='string'||s.updated_at.length>40||!Number.isFinite(Date.parse(s.updated_at))||
    titleText(s.title)!==s.title||bodyText(s.body)!==s.body)return false;
   seen.add(s.id);
  }
  if(data.indexes!==undefined){
   if(!Array.isArray(data.indexes)||data.indexes.length>MAX_SOURCES) return false;
   const indexed=new Set();
   for(const entry of data.indexes){
    if(!entry||Object.keys(entry).sort().join(',')!=='algorithm,digest,id,revision,vectors'||entry.algorithm!==index.ALGORITHM||indexed.has(entry.id)||!index.digest(entry.digest))return false;
    const source=data.sources.find(s=>s.id===entry.id&&s.revision===entry.revision);
    if(!source)return false;
    index.validate(entry.vectors,index.chunks(source).length);
    indexed.add(entry.id);
   }
  }
 }catch{return false}
 return true;
}
class Knowledge{
 constructor(directory){this.dir=directory;this.file=path.join(directory,'knowledge-v1.json');this.data={version:1,sources:[]};this.available=false}
 async load(){
  try{
   const stat=await fs.stat(this.file);
   if(stat.size>MAX_INDEX_BYTES)fail('storage');
   const data=JSON.parse(await fs.readFile(this.file,'utf8'));
   if(!valid(data)||(!data.indexes?.length&&stat.size>MAX_BYTES))fail('storage');
   this.data=data;
  }catch(error){if(error.code!=='ENOENT')fail('storage')}
  this.available=true;
 }
 check(){if(!this.available)fail('storage')}
 async write(sources,indexes=this.data.indexes??[]){
  this.check();const next={version:1,sources,...(indexes.length?{indexes}:{})};
  if(!valid(next))fail('storage');
  const content=JSON.stringify(next);if(Buffer.byteLength(content)>(indexes.length?MAX_INDEX_BYTES:MAX_BYTES))fail('limit');
  const temp=path.join(this.dir,'knowledge-'+randomUUID()+'.tmp');
  try{
   await fs.mkdir(this.dir,{recursive:true,mode:0o700});await fs.writeFile(temp,content,{encoding:'utf8',mode:0o600,flag:'wx'});
   await fs.rename(temp,this.file);this.data=next;
  }catch{await fs.rm(temp,{force:true}).catch(()=>{});fail('storage')}
 }
 list(query=''){
  this.check();if(query!=='')query=titleText(query).toLowerCase();
  return this.data.sources.filter(s=>!query||s.title.toLowerCase().includes(query)||s.body.toLowerCase().includes(query))
   .map(({id,title,revision,updated_at})=>({id,title,revision,updated_at}));
 }
 get(id){
  this.check();if(typeof id!=='string'||!uuid.test(id))fail('invalid');
  const item=this.data.sources.find(s=>s.id===id);if(!item)fail('invalid');return structuredClone(item);
 }
 semanticCandidates(){this.check();return structuredClone(this.data.sources.slice(0,MAX_CANDIDATES))}
 indexState(){this.check();return (this.data.indexes??[]).map(({id,revision})=>({id,revision}))}
 indexSnapshot(digest){this.check();return structuredClone((this.data.indexes??[]).filter(e=>e.digest===digest))}
 async saveIndex(id,revision,digest,vectors){
  const source=this.get(id);if(!revisionValid(revision)||source.revision!==revision)fail('conflict');
  if(!index.digest(digest))fail('invalid');
  index.validate(vectors,index.chunks(source).length);
  const indexes=[...(this.data.indexes??[]).filter(e=>e.id!==id),{id,revision,digest,algorithm:index.ALGORITHM,vectors:structuredClone(vectors)}];
  await this.write(this.data.sources,indexes);return this.indexState();
 }
 async removeIndex(id,revision){
  const source=this.get(id);if(!revisionValid(revision)||source.revision!==revision)fail('conflict');
  await this.write(this.data.sources,(this.data.indexes??[]).filter(e=>e.id!==id));return this.indexState();
 }
 selection(picks){
  this.check();
  if(!Array.isArray(picks)||picks.length<1||picks.length>3)fail('invalid');
  const seen=new Set();
  for(const pick of picks){
   if(!pick||typeof pick!=='object'||Array.isArray(pick)||Object.keys(pick).length!==2||!Object.hasOwn(pick,'id')||!Object.hasOwn(pick,'revision')||typeof pick.id!=='string'||!uuid.test(pick.id)||pick.id!==pick.id.toLowerCase()||seen.has(pick.id)||!revisionValid(pick.revision))fail('invalid');
   seen.add(pick.id);
  }
  // One synchronous snapshot of this device's library; no partial results.
  const found=picks.map(pick=>this.data.sources.find(s=>s.id===pick.id&&s.revision===pick.revision));
  if(found.some(s=>!s))fail('conflict');
  return structuredClone(found);
 }
 async create(title,body){
  this.check();title=titleText(title);body=bodyText(body);
  if(this.data.sources.length>=MAX_SOURCES)fail('limit');
  const source={id:randomUUID(),title,body,revision:0,updated_at:new Date().toISOString()};
  await this.write([source,...this.data.sources]);return structuredClone(source);
 }
 async update(id,revision,title,body){
  const old=this.get(id);if(!revisionValid(revision))fail('invalid');
  if(old.revision!==revision||revision>=MAX_REVISION)fail('conflict');
  const source={...old,title:titleText(title),body:bodyText(body),revision:revision+1,updated_at:new Date().toISOString()};
  await this.write([source,...this.data.sources.filter(s=>s.id!==id)],(this.data.indexes??[]).filter(e=>e.id!==id));return structuredClone(source);
 }
 async remove(id,revision){
  const old=this.get(id);if(!revisionValid(revision))fail('invalid');if(old.revision!==revision)fail('conflict');
  await this.write(this.data.sources.filter(s=>s.id!==id),(this.data.indexes??[]).filter(e=>e.id!==id));return true;
 }
}
module.exports={Knowledge,MAX_SOURCES,titleText,bodyText};
