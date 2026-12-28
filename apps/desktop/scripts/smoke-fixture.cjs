'use strict';
// CI-only HTTP fixture. Never bundles a model or impersonates real inference.
const http=require('node:http'),path=require('node:path'),{spawn}=require('node:child_process');
const electron=require('electron');
const model='qwen2.5:1.5b-instruct',embedding='bge-m3:latest';
const frame=(content,done=false)=>JSON.stringify({message:{role:'assistant',content},done})+'\n';
async function run(){
    const server=http.createServer((req,res)=>{
        if(req.url==='/api/tags'){res.end(JSON.stringify({models:[{name:model,size:986000000},{name:embedding,size:100,digest:'a'.repeat(64)}]}));return;}
        if(!['/api/show','/api/chat','/api/embed'].includes(req.url)){res.writeHead(404);res.end();return;}
        let body='';req.on('data',chunk=>body+=chunk);
        req.on('end',()=>{
            const data=JSON.parse(body);
            if(req.url==='/api/show'){res.end(JSON.stringify({capabilities:[data.model===embedding?'embedding':'completion']}));return;}
            if(req.url==='/api/embed'){
                const inputs=['policy change','Fixture source\nSaved source fixture: ខ្មែរ','Second fixture\nSecond reviewed excerpt'];
                if(data.model!==embedding||data.truncate!==false||data.keep_alive!=='0s'||!Array.isArray(data.input)||!((data.input.length===1&&inputs.includes(data.input[0]))||(data.input.length===3&&data.input[0]===inputs[0]&&inputs.slice(1).every(x=>data.input.includes(x))))){res.writeHead(400);res.end();return;}
                res.end(JSON.stringify({model:embedding,embeddings:data.input.map(x=>x===inputs[0]||x===inputs[1]?[1,0]:[0,1])}));return;
            }
            const prompt=data.messages.at(-1)?.content??'';
            if(prompt.includes('--- BEGIN NUMBERED SOURCE ---')){
                const summary=prompt.startsWith('Summarize the source faithfully. Answer in English.')&&prompt.includes('L1: Fixture document line one.\nL2: Fixture document line two.');
            const report=prompt.startsWith('Write a research report with sections for executive summary, findings, disagreements or gaps, and limitations. Answer in English.')&&prompt.includes('L1: Fixture document line one.\nL2: Fixture document line two.');
            const sources=prompt.includes('L1: --- Source 1 ---\nL2: status,open\nL3: \nL4: --- Source 2 ---\nL5: {"status":"closed"}');
            const question=prompt.startsWith('Answer the user question using the supplied source excerpts. Answer in English.')&&prompt.includes('User question: What changed?');
            const comparison=prompt.startsWith('Compare the supplied source excerpts.');
            const office=comparison&&prompt.includes('L2: Quarter report\nL3: Profit improved.')&&prompt.includes('L7: A1: Revenue | B1: 42 | C1: [formula omitted]')&&prompt.includes('L12: Milestone\nL13: Next steps')&&!prompt.includes('private-')&&!prompt.includes('999');
            const pdf=comparison&&prompt.includes('L2: --- PDF page 1 ---\nL3: Fixture first page.\nL4: --- PDF page 2 ---\nL5: Fixture second page.')&&prompt.includes('L8: Comparison text')&&!prompt.includes('private-');
            const knowledge=comparison&&prompt.includes('L1: --- Source 1: "Fixture source" ---\nL2: Saved source fixture: ខ្មែរ\nL3: \nL4: --- Source 2: "Second fixture" ---\nL5: Second reviewed excerpt');
            if(data.messages.length!==1||!(summary||report||office||pdf||knowledge||(sources&&(question||comparison)))){res.writeHead(400);res.end();return;}
                res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame(report?'Report fixture findings [L1] [L2]':knowledge?'Knowledge fixture result [L2] [L5]':pdf?'PDF fixture result [L3] [L5] [L8]':office?'Office fixture result [L2] [L7] [L12]':summary?'Document fixture result [L1]':'Document fixture result [L2] [L5]',true));return;
            }
            const task=prompt.match(/\n\nUser input:\nfixture (writer|developer|translator)$/);
            if(task){
                const expected={writer:'Rewrite the supplied text',developer:'Review the supplied code',translator:'Translate from English to Khmer'}[task[1]];
                if(data.messages.length!==1||!prompt.startsWith(expected)){res.writeHead(400);res.end();return;}
                res.writeHead(200,{'Content-Type':'application/x-ndjson'});res.end(frame('Task fixture result',true));return;
            }
            res.writeHead(200,{'Content-Type':'application/x-ndjson'});
            if(prompt==='fixture cancel'){res.write(frame('Unfinished'));return;}
            res.write(frame('Fixture '));
            const timer=setTimeout(()=>res.end(frame('reply',true)),700);
            res.on('close',()=>clearTimeout(timer));
        });
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(11434,'127.0.0.1',resolve);});
    try{
        await new Promise((resolve,reject)=>{
            const child=spawn(electron,[path.resolve(__dirname,'../runtime'),'--samith-smoke-test','--samith-smoke-fixture'],{stdio:'inherit',windowsHide:false});
            const timer=setTimeout(()=>{child.kill();reject(new Error('Native fixture smoke timed out'));},90000);
            child.on('error',err=>{clearTimeout(timer);reject(err);});
            child.on('exit',code=>{clearTimeout(timer);code===0?resolve():reject(new Error('Native fixture smoke failed'));});
        });
    }finally{await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});}
}
run().then(()=>console.log('Native streamed conversation and cancellation fixture passed')).catch(err=>{console.error(err.message);process.exitCode=1;});
