'use strict';
// CI fixture only: fixed loopback HTTP protocol, no model, no external network.
const http=require('node:http');
const name='test:local',alternate='test:alternate',embedding='bge-m3:latest';
const server=http.createServer((req,res)=>{
    if(req.url==='/api/tags'&&req.method==='GET'){
        res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({models:[{name,size:10},{name:alternate,size:10},{name:embedding,size:100,digest:'a'.repeat(64)}]}));return;
    }
    if(req.method!=='POST'||!['/api/show','/api/chat','/api/embed'].includes(req.url)){res.writeHead(404);res.end();return;}
    let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>100000)req.destroy();});
    req.on('end',()=>{
        let body;try{body=JSON.parse(raw);}catch{res.writeHead(400);res.end();return;}
        if(body.model===embedding&&req.url==='/api/show'){res.end(JSON.stringify({capabilities:['embedding']}));return;}
        if(body.model===embedding&&req.url==='/api/embed'){
            const inputs=['policy change','Reviewed source\nFixture decision <img src=x onerror=alert(1)>\nខ្មែរ','Revised second source\nSecond reviewed excerpt'];
            if(body.truncate!==false||body.keep_alive!=='0s'||!Array.isArray(body.input)||!((body.input.length===1&&inputs.includes(body.input[0]))||(body.input.length===3&&body.input[0]===inputs[0]&&inputs.slice(1).every(x=>body.input.includes(x))))){res.writeHead(400);res.end();return;}
            res.end(JSON.stringify({model:embedding,embeddings:body.input.map(x=>x===inputs[0]||x===inputs[1]?[1,0]:[0,1])}));return;
        }
        if(![name,alternate].includes(body.model)){res.writeHead(400);res.end();return;}
        if(req.url==='/api/show'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({capabilities:['completion']}));return;}
        if(!body.stream||!Array.isArray(body.messages)){res.writeHead(400);res.end();return;}
        const frame=(content,done=false)=>JSON.stringify({message:{role:'assistant',content},done})+'\n';
        const prompt=body.messages.at(-1)?.content??'';
        if(prompt.includes('--- BEGIN NUMBERED SOURCE ---')){
            const summary=prompt.startsWith('Summarize the source faithfully. Answer in English.')&&prompt.includes('L1: Fixture document line one.\nL2: Fixture document line two.');
            const report=prompt.startsWith('Write a research report with sections for executive summary, findings, disagreements or gaps, and limitations. Answer in English.')&&prompt.includes('L1: Fixture document line one.\nL2: Fixture document line two.');
            const sources=prompt.includes('L1: --- Source 1 ---\nL2: status,open\nL3: \nL4: --- Source 2 ---\nL5: {"status":"closed"}');
            const question=prompt.startsWith('Answer the user question using the supplied source excerpts. Answer in English.')&&prompt.includes('User question: What changed?');
            const comparison=prompt.startsWith('Compare the supplied source excerpts.');
            const office=comparison&&prompt.includes('L2: Quarter report\nL3: Profit improved.')&&prompt.includes('L7: A1: Revenue | B1: 42 | C1: [formula omitted]')&&prompt.includes('L12: Milestone\nL13: Next steps')&&!prompt.includes('private-')&&!prompt.includes('999');
            const pdf=comparison&&prompt.includes('L2: --- PDF page 1 ---\nL3: Fixture first page.\nL4: --- PDF page 2 ---\nL5: Fixture second page.')&&prompt.includes('L8: Comparison text')&&!prompt.includes('private-');
            if(body.messages.length!==1||!(summary||report||office||pdf||(sources&&(question||comparison)))){res.writeHead(400);res.end();return;}
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame(report?'Report fixture findings [L1]':pdf?'PDF fixture result [L3] [L5] [L8]':office?'Office fixture result [L2] [L7] [L12]':summary?'Document fixture result [L1]':'Document fixture result [L2] [L5]',true));return;
        }
        const task=prompt.match(/\n\nUser input:\nfixture (writer|developer|translator)$/);
        if(task){
            const expected={writer:'Rewrite the supplied text',developer:'Review the supplied code',translator:'Translate from English to Khmer'}[task[1]];
            const guidance=body.messages.length===2&&body.messages[0]?.role==='system'&&body.messages[0]?.content?.includes('idiomatic standard Khmer');
            const shape=task[1]==='translator'?guidance:task[1]==='writer'?(body.messages.length===1||guidance):body.messages.length===1;
            if(!shape||!prompt.startsWith(expected)){res.writeHead(400);res.end();return;}
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame('Task fixture result',true));return;
        }
        if(prompt==='Please write a short story in Khmer for primary school children about helping friends.'){
            if(body.messages.length!==2||body.messages[0]?.role!=='system'||!body.messages[0]?.content?.includes('idiomatic standard Khmer')){res.writeHead(400);res.end();return;}
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame(prompt,true));return;
        }
        if(prompt==='Scroll quality fixture' || prompt==='Continue scroll fixture'){
            if(prompt==='Continue scroll fixture' && body.model!==alternate){res.writeHead(400);res.end();return;}
            const paragraph='ភាសាខ្មែរ៖ ការរៀនសូត្រជួយឱ្យយើងរីកចម្រើន។ A clear paragraph with enough text to wrap across the conversation.';
            const long=Array.from({length:20},(_,i)=>'Paragraph '+(i+1)+': '+paragraph).join('\n\n');
            res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});
            res.write(frame('## Reading the response\n\n**Important:** '+long.slice(0,1400)));
            const timer=setTimeout(()=>res.end(frame(long.slice(1400)+'\n\nEnd of response.',true)),1300);
            res.on('close',()=>clearTimeout(timer));return;
        }
        if(prompt==='Long response fixture'){
            const reply='Detailed explanation. '.repeat(400)+'Unique final response phrase.';
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});
            res.end(frame(reply)+JSON.stringify({done:true,done_reason:'length'})+'\n');return;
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

