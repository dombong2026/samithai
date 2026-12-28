'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
test('embedded standalone and fixture Electron smoke scripts parse after interpolation',()=>{
 const main=fs.readFileSync(path.join(__dirname,'../runtime/main.cjs'),'utf8');
 const start=main.indexOf('win.webContents.executeJavaScript(`');
 assert.ok(start>=0);
 const templateStart=start+'win.webContents.executeJavaScript('.length;
 const end=main.indexOf('`);',templateStart+1);
 assert.ok(end>templateStart);
 // Evaluate only the checked-in template, never the generated renderer program.
 // The latter is compiled for syntax only: no Electron or user content needed.
 for(const fixtureSmoke of [false,true]){
  const script=vm.runInNewContext(main.slice(templateStart,end+1),{
   fixtureSmoke,pdfInputs:'',pdfReviewInput:'',ocrInputs:{},scanInput:'',colorScanInput:'',officeInputs:[]
  });
  assert.doesNotThrow(()=>new vm.Script(script));
 }
});
