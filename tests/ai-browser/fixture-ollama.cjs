'use strict';
// CI fixture only: fixed loopback HTTP protocol, no model, no external network.
const http=require('node:http');
const name='test:local';
const server=http.createServer((req,res)=>{
    if(req.url==='/api/tags'&&req.method==='GET'){
        res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({models:[{name,size:10}]}));return;
    }
    if(req.method!=='POST'||!['/api/show','/api/chat'].includes(req.url)){res.writeHead(404);res.end();return;}
    let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>100000)req.destroy();});
    req.on('end',()=>{
        let body;try{body=JSON.parse(raw);}catch{res.writeHead(400);res.end();return;}
        if(body.model!==name){res.writeHead(400);res.end();return;}
        if(req.url==='/api/show'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({capabilities:['completion']}));return;}
        if(!body.stream||!Array.isArray(body.messages)){res.writeHead(400);res.end();return;}
        const frame=(content,done=false)=>JSON.stringify({message:{role:'assistant',content},done})+'\n';
        const prompt=body.messages.at(-1)?.content??'';
        if(prompt.includes('--- BEGIN NUMBERED SOURCE ---')){
            const summary=prompt.startsWith('Summarize the source faithfully. Answer in English.')&&prompt.includes('L1: Fixture document line one.\nL2: Fixture document line two.');
            const sources=prompt.includes('L1: --- Source 1 ---\nL2: status,open\nL3: \nL4: --- Source 2 ---\nL5: {"status":"closed"}');
            const question=prompt.startsWith('Answer the user question using the supplied source excerpts. Answer in English.')&&prompt.includes('User question: What changed?');
            const comparison=prompt.startsWith('Compare the supplied source excerpts.');
            const office=comparison&&prompt.includes('L2: Quarter report\nL3: Profit improved.')&&prompt.includes('L7: A1: Revenue | B1: 42 | C1: [formula omitted]')&&prompt.includes('L12: Milestone\nL13: Next steps')&&!prompt.includes('private-')&&!prompt.includes('999');
            const pdf=comparison&&prompt.includes('L2: --- PDF page 1 ---\nL3: Fixture first page.\nL4: --- PDF page 2 ---\nL5: Fixture second page.')&&prompt.includes('L8: Comparison text')&&!prompt.includes('private-');
            if(body.messages.length!==1||!(summary||office||pdf||(sources&&(question||comparison)))){res.writeHead(400);res.end();return;}
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame(pdf?'PDF fixture result [L3] [L5] [L8]':office?'Office fixture result [L2] [L7] [L12]':summary?'Document fixture result [L1]':'Document fixture result [L2] [L5]',true));return;
        }
        const task=prompt.match(/\n\nUser input:\nfixture (writer|developer|translator)$/);
        if(task){
            const expected={writer:'Rewrite the supplied text',developer:'Review the supplied code',translator:'Translate from English to Khmer'}[task[1]];
            if(body.messages.length!==1||!prompt.startsWith(expected)){res.writeHead(400);res.end();return;}
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame('Task fixture result',true));return;
        }
        const cancel=prompt==='Cancel fixture turn';
        res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});
        res.write(frame(cancel?'Unfinished fixture':'<img src=x onerror=alert(1)> '));
        if(cancel){
            const heartbeat=setInterval(()=>res.write(frame('')),180);
            const timeout=setTimeout(()=>{clearInterval(heartbeat);res.end(frame('late reply',true));},12000);
            res.on('close',()=>{clearInterval(heartbeat);clearTimeout(timeout);});
        } else {
            const timer=setTimeout(()=>res.end(frame('safe literal',true)),750);
            res.on('close',()=>clearTimeout(timer));
        }
    });
});
server.listen(11434,'127.0.0.1',()=>console.log('Loopback synthetic protocol fixture ready'));
