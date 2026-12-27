'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {createOllama,requestJson,validateHistory}=require('../runtime/local-ollama.cjs');
const user=[{role:'user',content:'Hello'}];
const models={models:[{name:'test:local',size:100},{name:'remote:cloud',size:100},{name:'other:latest',size:100,remote_host:'https://remote.invalid'},{name:'empty:latest',size:0}]};
test('local model discovery excludes named cloud, remote metadata, missing content and invalid names',async()=>{
    const client=createOllama(async(path)=>{assert.equal(path,'/api/tags');return models;});
    assert.deepEqual(await client.list(),[{name:'test:local',size:100}]);
});
test('chat accepts only installed local model and bounded clean roles; checks show metadata',async()=>{
    const calls=[];
    const client=createOllama(async(path,body)=>{
        calls.push({path,body});
        if(path==='/api/tags')return models;
        if(path==='/api/show')return {capabilities:['completion']};
        return {message:{content:'<script>literal output</script>'}};
    });
    assert.equal(await client.chat('test:local',user),'<script>literal output</script>');
    assert.deepEqual(calls.map(c=>c.path),['/api/tags','/api/show','/api/chat']);
    assert.deepEqual(calls[2].body.messages,user);
    assert.equal(calls[2].body.stream,false);
    assert.equal(calls[2].body.options.num_predict,512);
    await assert.rejects(()=>client.chat('remote:cloud',user),{code:'model'});
    assert.throws(()=>validateHistory([{role:'system',content:'bad'}]),{code:'invalid'});
    assert.throws(()=>validateHistory([{role:'user',content:'x'.repeat(4001)}]),{code:'invalid'});
    assert.throws(()=>validateHistory([...user,{role:'assistant',content:'not last user'}]),{code:'invalid'});
});
test('remote show metadata cannot reach chat endpoint',async()=>{
    const client=createOllama(async(path)=>{if(path==='/api/tags')return models;if(path==='/api/show')return {remote_model:'remote'};assert.fail('Unexpected chat');});
    await assert.rejects(()=>client.chat('test:local',user),{code:'model'});
});
test('real HTTP transport calls only loopback and refuses redirects and unknown paths',async(t)=>{
    const requested=[];
    const server=http.createServer((req,res)=>{
        requested.push({url:req.url,host:req.headers.host});
        if(req.url==='/api/tags'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(models));}
        else{res.writeHead(302,{Location:'https://samithai.com/'});res.end();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(11434,'127.0.0.1',resolve);});
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    const client=createOllama();
    assert.deepEqual(await client.list(),[{name:'test:local',size:100}]);
    await assert.rejects(()=>requestJson('/api/show',{model:'test:local'}),{code:'unavailable'});
    await assert.rejects(()=>requestJson('https://samithai.com/'),{code:'invalid'});
    assert.deepEqual(requested,[{url:'/api/tags',host:'127.0.0.1:11434'},{url:'/api/show',host:'127.0.0.1:11434'}]);
});
