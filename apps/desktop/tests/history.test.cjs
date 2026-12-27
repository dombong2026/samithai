'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {History}=require('../runtime/history.cjs');
test('independent local history persists across app instances, supports rename and delete',async(t)=>{
    const directory=await fs.mkdtemp(path.join(os.tmpdir(),'samith-history-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
    const store=new History(directory);await store.load();
    let state=await store.create();const id=state.selectedId;
    await store.append(id,'Hello','Local reply');
    await store.rename(id,'My conversation');
    const second=new History(directory);state=await second.load();
    assert.equal(state.selectedId,id);assert.equal(state.conversations[0].title,'My conversation');
    assert.deepEqual(state.conversations[0].messages,[{role:'user',content:'Hello'},{role:'assistant',content:'Local reply'}]);
    const other=await second.create();assert.notEqual(other.selectedId,id);
    await second.select(id);
    state=await second.remove(id);assert.equal(state.conversations.length,1);assert.notEqual(state.selectedId,id);
    await assert.rejects(()=>second.select(id),{code:'invalid'});
});
test('damaged history is rejected without overwriting original',async(t)=>{
    const directory=await fs.mkdtemp(path.join(os.tmpdir(),'samith-history-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
    const file=path.join(directory,'conversations-v1.json');await fs.writeFile(file,'invalid local content');
    await assert.rejects(()=>new History(directory).load(),{code:'storage'});
    assert.equal(await fs.readFile(file,'utf8'),'invalid local content');
});
test('rejects invalid conversation identifiers and oversized data',async(t)=>{
    const directory=await fs.mkdtemp(path.join(os.tmpdir(),'samith-history-'));t.after(()=>fs.rm(directory,{recursive:true,force:true}));
    const store=new History(directory);await store.load();const state=await store.create();
    await assert.rejects(()=>store.select('../invalid'),{code:'invalid'});
    await assert.rejects(()=>store.rename(state.selectedId,'a'.repeat(101)),{code:'invalid'});
    await assert.rejects(()=>store.append(state.selectedId,'p','a'.repeat(4001)),{code:'limit'});
});
