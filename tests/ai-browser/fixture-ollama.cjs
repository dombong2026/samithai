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
        const cancel=body.messages.at(-1)?.content==='Cancel fixture turn';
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
