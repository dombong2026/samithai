'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const {LocalError} = require('./local-ollama.cjs');

const MAX_CHATS = 100, MAX_MESSAGES = 80;
const idPattern = /^[a-f0-9-]{36}$/i;
const str = (s,max) => typeof s === 'string' && [...s].length<=max;
const initial = () => ({version:1,conversations:[],selectedId:null});
function valid(data) {
    if (data?.version!==1 || !Array.isArray(data.conversations) || data.conversations.length>MAX_CHATS
        || !(data.selectedId===null || idPattern.test(data.selectedId))) return false;
    const ids = new Set();
    for (const c of data.conversations) {
        if (!c || typeof c.id!=='string' || !idPattern.test(c.id) || ids.has(c.id) || !str(c.title,100)
          || !str(c.createdAt,40)||!str(c.updatedAt,40)||!Array.isArray(c.messages)||c.messages.length>MAX_MESSAGES
          || c.messages.length%2!==0 || c.messages.some((m,i)=>!m || m.role!==(i%2===0?'user':'assistant')||!str(m.content,4000)||!m.content.trim())) return false;
        ids.add(c.id);
    }
    return data.selectedId===null || ids.has(data.selectedId);
}
class History {
    constructor(directory) { this.dir=directory; this.file=path.join(directory,'conversations-v1.json'); this.data=initial(); }
    async load() {
        try {
            const stat=await fs.stat(this.file);
            if(stat.size>80*1024*1024) throw new LocalError('storage');
            const data=JSON.parse(await fs.readFile(this.file,'utf8'));
            if(!valid(data)) throw new LocalError('storage');
            this.data=data;
        } catch(error) { if(error.code!=='ENOENT') throw new LocalError('storage'); }
        return this.snapshot();
    }
    snapshot() { return structuredClone(this.data); }
    async replace(next) {
        if (!valid(next)) throw new LocalError('storage');
        const serialized=JSON.stringify(next);
        if(Buffer.byteLength(serialized)>80*1024*1024) throw new LocalError('limit');
        const temp=path.join(this.dir,`conversations-${randomUUID()}.tmp`);
        try {
            await fs.mkdir(this.dir,{recursive:true,mode:0o700});
            await fs.writeFile(temp,serialized,{encoding:'utf8',mode:0o600,flag:'wx'});
            await fs.rename(temp,this.file);
            this.data=next;
        } catch { await fs.rm(temp,{force:true}).catch(()=>{}); throw new LocalError('storage'); }
        return this.snapshot();
    }
    find(id) {
        if(typeof id!=='string'||!idPattern.test(id)) throw new LocalError('invalid');
        const chat=this.data.conversations.find(c=>c.id===id);
        if(!chat) throw new LocalError('invalid');
        return structuredClone(chat);
    }
    async create() {
        if(this.data.conversations.length>=MAX_CHATS) throw new LocalError('limit');
        const date=new Date().toISOString(),id=randomUUID();
        return this.replace({...this.data,selectedId:id,conversations:[{id,title:'',createdAt:date,updatedAt:date,messages:[]},...this.data.conversations]});
    }
    async select(id) {
        this.find(id); return this.replace({...this.data,selectedId:id});
    }
    async rename(id,title) {
        this.find(id);
        if(!str(title,100)||!title.trim()) throw new LocalError('invalid');
        return this.replace({...this.data,conversations:this.data.conversations.map(c=>c.id===id?{...c,title:title.trim()}:c)});
    }
    async remove(id) {
        this.find(id);
        const remaining=this.data.conversations.filter(c=>c.id!==id);
        return this.replace({...this.data,selectedId:this.data.selectedId===id?(remaining[0]?.id??null):this.data.selectedId,conversations:remaining});
    }
    async append(id,prompt,reply) {
        const chat=this.find(id);
        if(chat.messages.length>=MAX_MESSAGES || !str(prompt,4000)||!prompt.trim()||!str(reply,4000)||!reply.trim()) throw new LocalError('limit');
        const item={...chat,title:chat.title||[...prompt.trim()].slice(0,60).join(''),updatedAt:new Date().toISOString(),messages:[...chat.messages,{role:'user',content:prompt},{role:'assistant',content:reply}]};
        return this.replace({...this.data,selectedId:id,conversations:[item,...this.data.conversations.filter(c=>c.id!==id)]});
    }
}
module.exports={History,MAX_MESSAGES};
