'use strict';
const http = require('node:http');

class LocalError extends Error {
    constructor(code) { super(code); this.code = code; }
}
const fail = code => new LocalError(code);
const allowedPaths = new Set(['/api/tags', '/api/show', '/api/chat']);
const MODEL = /^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,149}$/;
const remote = info => Boolean(info?.remote_model || info?.remote_host);
const modelName = name => typeof name === 'string' && MODEL.test(name) && !/(?:[:\-]cloud)(?:$|[:\-])/i.test(name);
const length = value => [...value].length;

function requestJson(path, body, timeout = 5000) {
    if (!allowedPaths.has(path)) return Promise.reject(fail('invalid'));
    const payload = body === undefined ? undefined : JSON.stringify(body);
    return new Promise((resolve, reject) => {
        let timer;
        const req = http.request({
            hostname: '127.0.0.1', port: 11434, path, method: payload === undefined ? 'GET' : 'POST',
            headers: payload === undefined ? {Accept: 'application/json'} : {
                Accept: 'application/json', 'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
            },
            agent: false,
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
            res.on('error', () => reject(fail('unavailable')));
            res.on('end', () => {
                try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
                catch { reject(fail('unavailable')); }
            });
        });
        req.on('error', () => reject(fail('unavailable')));
        req.on('close', () => clearTimeout(timer));
        timer = setTimeout(() => req.destroy(fail('unavailable')), timeout);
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
function createOllama(request = requestJson) {
    async function list() {
        const data = await request('/api/tags');
        if (!Array.isArray(data?.models)) throw fail('unavailable');
        return [...new Map(data.models.filter(m => modelName(m?.name) && !remote(m)
             && Number.isFinite(m.size) && m.size>0).map(m=>[m.name,{name:m.name,size:m.size}])).values()]
             .slice(0,100);
    }
    async function chat(model, messages) {
        const clean = validateHistory(messages);
        if (!modelName(model) || !(await list()).some(m=>m.name===model)) throw fail('model');
        const details = await request('/api/show', {model});
        if (!details || typeof details !== 'object' || Array.isArray(details) || remote(details) ||
            (Array.isArray(details.capabilities) && !details.capabilities.includes('completion'))) throw fail('model');
        const result = await request('/api/chat',{
            model, messages:clean,stream:false,options:{num_ctx:4096,num_predict:512},
        }, 90000);
        const reply = result?.message?.content;
        if (remote(result) || typeof reply !== 'string' || !reply.trim() || length(reply)>4000) throw fail('unavailable');
        return reply;
    }
    return {list,chat};
}
module.exports = {createOllama,requestJson,validateHistory,LocalError,modelName};
