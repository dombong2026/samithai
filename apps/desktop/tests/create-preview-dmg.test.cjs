'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync,writeFileSync,existsSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {createPreviewDmg}=require('../scripts/create-preview-dmg.cjs');

function fixture(t){
    const dir=mkdtempSync(path.join(tmpdir(),'samith-dmg-test-'));
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    return {directory:dir,dmg:path.join(dir,'preview.dmg')};
}
test('DMG creation retries a resource-busy failure and removes incomplete output',async t=>{
    const {directory,dmg}=fixture(t);
    let calls=0;const waits=[];
    writeFileSync(dmg+'.sha256','stale');
    await createPreviewDmg(directory,dmg,{
        run(command,args,options){
            assert.equal(command,'hdiutil');
            assert.equal(args.at(-1),dmg);
            assert.equal(options.timeout,180000);
            assert.equal(existsSync(dmg),false);
            calls++;
            writeFileSync(dmg,calls===1?'partial':'complete');
            return calls===1?{status:1,stderr:'hdiutil: create failed - Resource busy\n'}:{status:0};
        },
        wait:async ms=>{waits.push(ms);}
    });
    assert.equal(calls,2);
    assert.deepEqual(waits,[5000]);
    assert.equal(existsSync(dmg),true);
    assert.equal(existsSync(dmg+'.sha256'),false);
});
test('DMG creation bounds retries and removes last partial artifact',async t=>{
    const {directory,dmg}=fixture(t);
    const waits=[];let calls=0;
    await assert.rejects(createPreviewDmg(directory,dmg,{
        run(){calls++;writeFileSync(dmg,'partial');return {status:1,stderr:'Resource busy'};},
        wait:async ms=>{waits.push(ms);}
    }),/Preview DMG creation failed/);
    assert.equal(calls,3);
    assert.deepEqual(waits,[5000,10000]);
    assert.equal(existsSync(dmg),false);
});
test('DMG creation fails immediately for unrelated errors',async t=>{
    const {directory,dmg}=fixture(t);let calls=0;
    await assert.rejects(createPreviewDmg(directory,dmg,{
        run(){calls++;return {status:1,stderr:'Permission denied'};},
        wait:async()=>assert.fail('Unexpected retry')
    }),/Preview DMG creation failed/);
    assert.equal(calls,1);
});
test('DMG creation rejects missing image even when command exits successfully',async t=>{
    const {directory,dmg}=fixture(t);
    await assert.rejects(createPreviewDmg(directory,dmg,{
        run(){return {status:0};},
        wait:async()=>assert.fail('Unexpected retry')
    }),/Preview DMG creation failed/);
});
