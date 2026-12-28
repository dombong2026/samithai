'use strict';
const http = require('node:http');
const {StringDecoder}=require('node:string_decoder');
const semantic=require('./semantic-rank.cjs');
const index=require('./knowledge-index.cjs');
const EMBEDDING_MODEL='bge-m3:latest';

class LocalError extends Error {
    constructor(code) { super(code); this.code = code; }
}
const fail = code => new LocalError(code);
const allowedPaths = new Set(['/api/tags', '/api/show', '/api/embed']);
const streamPaths = new Set(['/api/chat','/api/pull']);
const CATALOG = Object.freeze([
    Object.freeze({name:'qwen2.5:1.5b-instruct',sizeLabel:'~1 GB',license:'Apache-2.0'}),
    Object.freeze({name:'qwen2.5:7b-instruct',sizeLabel:'~4.7 GB',license:'Apache-2.0'}),
]);
const MODEL = /^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,149}$/;
const remote = info => Boolean(info?.remote_model || info?.remote_host);
const modelName = name => typeof name === 'string' && MODEL.test(name) && !/(?:[:\-]cloud)(?:$|[:\-])/i.test(name);
const length = value => [...value].length;

function requestJson(path, body, timeout = 5000, signal) {
    if (!allowedPaths.has(path)) return Promise.reject(fail('invalid'));
    if(signal?.aborted) return Promise.reject(fail('cancelled'));
    const payload = body === undefined ? undefined : JSON.stringify(body);
    return new Promise((resolve, reject) => {
        let timer;
        const req = http.request({
            hostname: '127.0.0.1', port: 11434, path, method: payload === undefined ? 'GET' : 'POST',
            headers: payload === undefined ? {Accept: 'application/json'} : {
                Accept: 'application/json', 'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
            },
            agent: false, signal,
        }, res => {
            if (res.statusCode < 200 || res.statusCode >= 300) {
                res.destroy(); reject(fail('unavailable')); return;
            }
            const chunks = []; let bytes = 0;
            res.on('data', chunk => {
                bytes += chunk.length;
                if (bytes > 2 * 1024 * 1024) { req.destroy(fail('unavailable')); return; }
                chunks.push(chunk);
            });
            res.on('aborted', () => reject(fail(signal?.aborted?'cancelled':'unavailable')));
            res.on('error', () => reject(fail(signal?.aborted?'cancelled':'unavailable')));
            res.on('end', () => {
                try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
                catch { reject(fail('unavailable')); }
            });
        });
        req.on('error', () => reject(fail(signal?.aborted?'cancelled':'unavailable')));
        req.on('close', () => clearTimeout(timer));
        timer = setTimeout(() => req.destroy(fail('unavailable')), timeout);
        req.end(payload);
    });
}
// Only fixed loopback paths; never follow redirects or accept caller-supplied hosts.
function requestStream(path, body, onRecord, {signal,timeout=120000}={}) {
    if(!streamPaths.has(path)) return Promise.reject(fail('invalid'));
    if(signal?.aborted) return Promise.reject(fail('cancelled'));
    const payload=JSON.stringify(body);
    return new Promise((resolve,reject)=>{
        const decoder=new StringDecoder('utf8');
        let timer,req,buffer='',bytes=0,settled=false;
        function finish(error) {
            if(settled)return;
            settled=true;clearTimeout(timer);
            if(error){req?.destroy();reject(error);}else resolve();
        }
        function record(line) {
            if(!line.trim())return;
            if(Buffer.byteLength(line)>128*1024)throw fail('unavailable');
            const data=JSON.parse(line);
            if(!data||typeof data!=='object'||Array.isArray(data)||data.error||remote(data))throw fail('unavailable');
            onRecord(data);
        }
        req=http.request({hostname:'127.0.0.1',port:11434,path,method:'POST',agent:false,signal,
            headers:{Accept:'application/x-ndjson','Content-Type':'application/json','Content-Length':Buffer.byteLength(payload)}},res=>{
            if(res.statusCode<200||res.statusCode>=300){res.destroy();finish(fail('unavailable'));return;}
            res.on('data',chunk=>{
                if(settled)return;
                try {
                    bytes+=chunk.length;if(bytes>16*1024*1024)throw fail('unavailable');
                    buffer+=decoder.write(chunk);
                    let i;while((i=buffer.indexOf('\n'))!==-1){record(buffer.slice(0,i));buffer=buffer.slice(i+1);}
                    if(Buffer.byteLength(buffer)>128*1024)throw fail('unavailable');
                }catch{finish(fail('unavailable'));}
            });
            res.on('aborted',()=>finish(fail(signal?.aborted?'cancelled':'unavailable')));
            res.on('error',()=>finish(fail(signal?.aborted?'cancelled':'unavailable')));
            res.on('end',()=>{
                if(settled)return;
                try{record(buffer+decoder.end());finish(signal?.aborted?fail('cancelled'):undefined);}
                catch{finish(fail('unavailable'));}
            });
        });
        req.on('error',()=>finish(fail(signal?.aborted?'cancelled':'unavailable')));
        timer=setTimeout(()=>finish(fail('unavailable')),timeout);
        req.end(payload);
    });
}
function validateHistory(messages) {
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 11 || messages.length % 2 === 0 ||
        messages.some((m,i) => !m || m.role !== (i % 2 === 0 ? 'user' : 'assistant') ||
            typeof m.content !== 'string' || !m.content.trim() || length(m.content)>4000) ||
        messages.reduce((sum,m)=>sum+length(m.content),0)>16000) throw fail('invalid');
    return messages.map(({role,content})=>({role,content}));
}
function createOllama(request=requestJson, stream=requestStream) {
    async function installed(signal) {
        const data = await request('/api/tags',undefined,5000,signal);
        if (!Array.isArray(data?.models)) throw fail('unavailable');
        return [...new Map(data.models.filter(m => modelName(m?.name) && !remote(m)
             && Number.isFinite(m.size) && m.size>0).map(m=>[m.name,{name:m.name,size:m.size}])).values()]
             .slice(0,100);
    }
    async function list(signal){return (await installed(signal)).filter(m=>m.name!==EMBEDDING_MODEL)}
    async function checkModel(model,signal) {
        if (!modelName(model) || !(await list(signal)).some(m=>m.name===model)) throw fail('model');
        const details = await request('/api/show',{model},5000,signal);
        if (!details || typeof details !== 'object' || Array.isArray(details) || remote(details) ||
            (Array.isArray(details.capabilities) && !details.capabilities.includes('completion'))) throw fail('model');
    }
    async function semanticOrder(query,sources,{signal}={}){
        const input=semantic.inputs(query,sources);
        if(!(await installed(signal)).some(m=>m.name===EMBEDDING_MODEL))throw fail('model');
        const details=await request('/api/show',{model:EMBEDDING_MODEL},5000,signal);
        if(!details||typeof details!=='object'||Array.isArray(details)||remote(details)||!Array.isArray(details.capabilities)||!details.capabilities.includes('embedding'))throw fail('model');
        const result=await request('/api/embed',{model:EMBEDDING_MODEL,input,truncate:false,keep_alive:'0s'},25000,signal);
        if(!result||typeof result!=='object'||Array.isArray(result)||remote(result)||result.error||result.model!==EMBEDDING_MODEL)throw fail('unavailable');
        if(signal?.aborted)throw fail('cancelled');
        return semantic.order(result.embeddings,sources.length);
    }
    async function indexDigest(signal){
        const data=await request('/api/tags',undefined,5000,signal);
        if(!Array.isArray(data?.models))throw fail('unavailable');
        const found=data.models.filter(m=>m?.name===EMBEDDING_MODEL);
        if(found.length!==1||remote(found[0])||!Number.isFinite(found[0].size)||found[0].size<=0||!index.digest(found[0].digest))throw fail('model');
        return found[0].digest;
    }
    async function indexEmbedding(input,{signal}={}){
        if(!Array.isArray(input)||input.length<1||input.length>index.MAX_CHUNKS||input.some(s=>typeof s!=='string'||!s.trim()||length(s)>901||Buffer.byteLength(s)>4000||/[\uD800-\uDFFF]/u.test(s)))throw fail('invalid');
        const digest=await indexDigest(signal);
        const details=await request('/api/show',{model:EMBEDDING_MODEL},5000,signal);
        if(!details||typeof details!=='object'||Array.isArray(details)||remote(details)||!Array.isArray(details.capabilities)||!details.capabilities.includes('embedding'))throw fail('model');
        const result=await request('/api/embed',{model:EMBEDDING_MODEL,input,truncate:false,keep_alive:'0s'},25000,signal);
        if(!result||typeof result!=='object'||Array.isArray(result)||remote(result)||result.error||result.model!==EMBEDDING_MODEL||digest!==await indexDigest(signal))throw fail('unavailable');
        if(signal?.aborted)throw fail('cancelled');
        return {digest,vectors:index.validate(result.embeddings,input.length)};
    }
    async function chat(model,messages,{signal,onText=()=>{}}={}) {
        const clean=validateHistory(messages);
        await checkModel(model,signal);
        let reply='',done=false;
        await stream('/api/chat',{model,messages:clean,stream:true,options:{num_ctx:4096,num_predict:512}},record=>{
            if(done||remote(record)||record.error||typeof record.done!=='boolean')throw fail('unavailable');
            const chunk=record.message?.content??'';
            if(typeof chunk!=='string'||(record.message?.role&&record.message.role!=='assistant'))throw fail('unavailable');
            reply+=chunk;
            if(length(reply)>4000)throw fail('unavailable');
            if(chunk)onText(reply);
            done=record.done;
        },{signal,timeout:120000});
        if(signal?.aborted)throw fail('cancelled');
        if(!done||!reply.trim())throw fail('unavailable');
        return reply;
    }
    async function pull(model,{signal,onProgress=()=>{}}={}) {
        if(!CATALOG.some(m=>m.name===model))throw fail('model');
        let success=false;
        await stream('/api/pull',{model,stream:true,insecure:false},record=>{
            if(success||record.error||remote(record)||typeof record.status!=='string')throw fail('unavailable');
            success=record.status==='success';
            // Ollama reports per-layer bytes, not a reliable overall percentage.
            const total=Number.isSafeInteger(record.total)&&record.total>0?record.total:null;
            const completed=total&&Number.isSafeInteger(record.completed)&&record.completed>=0?Math.min(record.completed,total):null;
            const stage=success?'success':record.status==='pulling manifest'?'manifest':record.status.startsWith('pulling ')?'downloading':record.status.includes('verifying')?'verifying':'processing';
            onProgress({stage,total,completed});
        },{signal,timeout:30*60*1000});
        if(signal?.aborted)throw fail('cancelled');
        if(!success)throw fail('unavailable');
        await checkModel(model,signal);
        return list(signal);
    }
    return {list,chat,pull,semanticOrder,indexEmbedding};
}
module.exports = {createOllama,requestJson,requestStream,validateHistory,LocalError,modelName,CATALOG,EMBEDDING_MODEL};
