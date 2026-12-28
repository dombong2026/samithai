'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const parser=require('../runtime/renderer/office-text.js');
const {zip,officeFiles}=require('./office-fixtures.cjs');
test('web and local native ship identical standalone Office extraction logic',()=>{
    const native=fs.readFileSync(path.resolve(__dirname,'../runtime/renderer/office-text.js'));
    const web=fs.readFileSync(path.resolve(__dirname,'../../../public/assets/office-text.js'));
    assert.deepEqual(native,web);
});
test('valid stored/deflated/descriptor members are bounded and CRC-verified',async()=>{
    for(const options of [{stored:true},{},{descriptor:true}]){
        const z=zip([['word/document.xml','Fixture ខ្មែរ']],options);
        const dir=parser.directory(z);
        assert.equal(new TextDecoder().decode(await parser.member(z,dir,'word/document.xml')),'Fixture ខ្មែរ');
        const entry=dir.get('word/document.xml');const damaged=Buffer.from(z);damaged[entry.data]^=0xff;
        await assert.rejects(()=>parser.member(damaged,dir,'word/document.xml'));
    }
    for(const [,bytes] of officeFiles())assert.ok(parser.directory(bytes).size>=2);
});
test('ZIP structural ambiguity, traversal, encryption and size abuse fail closed',()=>{
    for(const entries of [[['../escape.xml','x']],[['a.xml','a'],['A.XML','b']],[['/absolute','x']],[['a\\b','x']],[['x','x'.repeat(8*1024*1024+1)]],Array.from({length:513},(_,i)=>['p'+i,'x'])]){
        assert.throws(()=>parser.directory(zip(entries)));
    }
    const valid=zip([['x','hello']]);
    const encrypted=Buffer.from(valid);encrypted.writeUInt16LE(0x801,6);assert.throws(()=>parser.directory(encrypted));
    const central=valid.readUInt32LE(valid.length-6),invalid=Buffer.from(valid);invalid.writeUInt32LE(0xffffffff,central+42);assert.throws(()=>parser.directory(invalid));
    assert.throws(()=>parser.directory(valid.subarray(0,valid.length-1)));
    assert.throws(()=>parser.directory(Buffer.alloc(2*1024*1024+1)));
});
test('declared inflated length, oversized selected part and missing members reject',async()=>{
    const z=zip([['big','x'.repeat(600*1024)]]);
    await assert.rejects(()=>parser.member(z,parser.directory(z),'big'));
    await assert.rejects(()=>parser.member(z,parser.directory(z),'missing'));
    const raw=zip([['x','hello world']]);const directory=parser.directory(raw);directory.get('x').plain=2;
    await assert.rejects(()=>parser.member(raw,directory,'x'));
});
test('plain text selections preserve exact combined bounds and cancel stale reads',async()=>{
    const file=(name,text)=>new File([text],name);
    assert.equal(await parser.readSelection([file('secret.csv','hello,world'),file('secret.json','{"a":1}')]),'--- Source 1 ---\nhello,world\n\n--- Source 2 ---\n{"a":1}');
    for(const files of [[file('txt','x')],[file('bad.pdf','x')],[file('bad.docm','x')],[file('empty.txt','')],[file('large.txt','x'.repeat(2501))],[file('invalid.txt','a\0b')],[file('binary.txt',new Uint8Array([255]))],[file('a.txt','x'.repeat(2490)),file('b.txt','y')]]){
        await assert.rejects(()=>parser.readSelection(files));
    }
    await assert.rejects(()=>parser.readSelection([file('okay.txt','x')],()=>false));
});
