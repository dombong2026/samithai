'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {createOllama,requestJson,requestStream,validateHistory,CATALOG}=require('../runtime/local-ollama.cjs');
const user=[{role:'user',content:'Hello'}], approved=CATALOG[0].name;
const models={models:[{name:'test:local',size:100},{name:approved,size:986000000},{name:'remote:cloud',size:100},{name:'other:latest',size:100,remote_host:'https://remote.invalid'},{name:'empty:latest',size:0}]};
const reply=(content,done=false)=>({message:{role:'assistant',content},done});
const json=async(path)=>path==='/api/tags'?models:{capabilities:['completion']};
test('local model discovery excludes named cloud, remote metadata, missing content and invalid names',async()=>{
    const client=createOllama(async(path)=>{assert.equal(path,'/api/tags');return models;});
    assert.deepEqual(await client.list(),[{name:'test:local',size:100},{name:approved,size:986000000}]);
});
test('chat accepts only installed local model and bounded clean roles; streams real complete reply',async()=>{
    const calls=[],updates=[];
    const client=createOllama(async(path,body)=>{calls.push({path,body});return json(path);},async(path,body,onRecord)=>{
        calls.push({path,body});onRecord(reply('<script>'));onRecord(reply('literal output</script>',true));
    });
    assert.equal(await client.chat('test:local',user,{onText:text=>updates.push(text)}),'<script>literal output</script>');
    assert.deepEqual(updates,['<script>','<script>literal output</script>']);
    assert.deepEqual(calls.map(c=>c.path),['/api/tags','/api/show','/api/chat']);
    assert.deepEqual(calls[2].body.messages,user);
    assert.equal(calls[2].body.stream,true);
    assert.equal(calls[2].body.options.num_predict,512);
    await assert.rejects(()=>client.chat('remote:cloud',user),{code:'model'});
    assert.throws(()=>validateHistory([{role:'system',content:'bad'}]),{code:'invalid'});
    assert.throws(()=>validateHistory([{role:'user',content:'x'.repeat(4001)}]),{code:'invalid'});
    assert.throws(()=>validateHistory([...user,{role:'assistant',content:'not last user'}]),{code:'invalid'});
});
test('remote show metadata cannot reach chat endpoint',async()=>{
    const client=createOllama(async(path)=>path==='/api/tags'?models:{remote_model:'remote'},async()=>assert.fail('Unexpected chat'));
    await assert.rejects(()=>client.chat('test:local',user),{code:'model'});
});
test('incomplete, excessive, remote and duplicate terminal chat frames are rejected',async()=>{
    for(const frames of [[reply('incomplete')],[reply('x'.repeat(4001),true)],[{...reply('x',true),remote_host:'bad'}],[reply('x',true),reply('extra',true)]]){
        const client=createOllama(json,async(_p,_b,onRecord)=>frames.forEach(onRecord));
        await assert.rejects(()=>client.chat('test:local',user),{code:'unavailable'});
    }
});
test('pull only approved exact tags, emits per-layer progress, and verifies installed model',async()=>{
    const calls=[],events=[];
    const client=createOllama(async(path,body)=>{calls.push({path,body});return json(path);},async(path,body,onRecord)=>{
        calls.push({path,body});
        onRecord({status:'pulling manifest'});
        onRecord({status:'pulling abc',total:100,completed:42});
        onRecord({status:'success'});
    });
    await assert.rejects(()=>client.pull('arbitrary:latest'),{code:'model'});
    assert.equal(calls.length,0);
    const list=await client.pull(approved,{onProgress:p=>events.push(p)});
    assert.ok(list.some(m=>m.name===approved));
    assert.deepEqual(calls[0],{path:'/api/pull',body:{model:approved,stream:true,insecure:false}});
    assert.deepEqual(calls.map(c=>c.path),['/api/pull','/api/tags','/api/show','/api/tags']);
    assert.deepEqual(events[1],{stage:'downloading',total:100,completed:42});
    const unfinished=createOllama(json,async(_p,_b,onRecord)=>onRecord({status:'pulling abc'}));
    await assert.rejects(()=>unfinished.pull(approved),{code:'unavailable'});
    const missing=createOllama(async()=>({models:[]}),async(_p,_b,onRecord)=>onRecord({status:'success'}));
    await assert.rejects(()=>missing.pull(approved),{code:'model'});
});
test('real HTTP transport: fixed loopback, UTF-8 split NDJSON, redirects, invalid records, abort',async(t)=>{
    const requested=[];
    const server=http.createServer((req,res)=>{
        requested.push({url:req.url,host:req.headers.host});
        if(req.url==='/api/tags'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(models));}
        else if(req.url==='/api/embed'){res.end(JSON.stringify({model:'bge-m3:latest',embeddings:[[1,0],[0,1]]}));}
        else if(req.url==='/api/chat'){
            let raw='';req.on('data',c=>raw+=c);req.on('end',()=>{
                const body=JSON.parse(raw);res.writeHead(200,{'Content-Type':'application/x-ndjson'});
                if(body.model==='cancel'){res.write(JSON.stringify(reply('hello'))+'\n');return;}
                if(body.model==='bad'){res.end('not json\n');return;}
                const bytes=Buffer.from(JSON.stringify(reply('សួស្តី'))+'\n'+JSON.stringify(reply('!',true)));
                const index=bytes.indexOf(Buffer.from('ស'));res.write(bytes.subarray(0,index+1));res.end(bytes.subarray(index+1));
            });
        }else{res.writeHead(302,{Location:'https://samithai.com/'});res.end();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(11434,'127.0.0.1',resolve);});
    t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
    const client=createOllama();
    assert.equal((await client.list()).length,2);
    assert.deepEqual(await requestJson('/api/embed',{model:'bge-m3:latest',input:['query','source']}),{model:'bge-m3:latest',embeddings:[[1,0],[0,1]]});
    await assert.rejects(()=>requestJson('/api/show',{model:'test:local'}),{code:'unavailable'});
    await assert.rejects(()=>requestJson('https://samithai.com/'),{code:'invalid'});
    await assert.rejects(()=>requestStream('/api/pull',{},()=>{}),{code:'unavailable'});
    await assert.rejects(()=>requestStream('https://samithai.com/',{},()=>{}),{code:'invalid'});
    const records=[];
    await requestStream('/api/chat',{model:'test:local'},record=>records.push(record));
    assert.deepEqual(records,[reply('សួស្តី'),reply('!',true)]);
    await assert.rejects(()=>requestStream('/api/chat',{model:'bad'},()=>{}),{code:'unavailable'});
    const controller=new AbortController();
    await assert.rejects(()=>requestStream('/api/chat',{model:'cancel'},()=>controller.abort(),{signal:controller.signal}),{code:'cancelled'});
    assert.ok(requested.every(r=>r.host==='127.0.0.1:11434'));
});
