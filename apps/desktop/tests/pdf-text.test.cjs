'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pdf=require('../runtime/renderer/pdf-text.js'),fixtures=require('./pdf-fixtures.cjs');
function document(pages,permissions=null){
 return {numPages:pages.length,isPureXfa:false,getPermissions:async()=>permissions,getPage:async n=>({streamTextContent:()=>new ReadableStream({start(c){c.enqueue({items:pages[n-1].map(str=>({str,hasEOL:true}))});c.close();}}),cleanup(){}})};
}
test('independent PDF runtime source is byte-identical; type and input caps fail closed',()=>{
 assert.deepEqual(fs.readFileSync(path.join(__dirname,'../runtime/renderer/pdf-text.js')),fs.readFileSync(path.join(__dirname,'../../../public/assets/pdf-text.js')));
 assert.doesNotThrow(()=>pdf.check(fixtures.pdf()));
 assert.throws(()=>pdf.check(new Uint8Array([1,2,3])),{code:'pdfInvalid'});
 assert.throws(()=>pdf.check(new Uint8Array(2*1024*1024+1)),{code:'pdfInvalid'});
});
test('PDF streams preserve page labels and report text-less pages',async()=>{
 assert.equal(await pdf.collect(document([['Fixture first page.'],['Fixture second page.']])),fixtures.expected);
 assert.equal(await pdf.collect(document([[],['Visible text']])), '--- PDF page 1 (no extractable text) ---\n--- PDF page 2 ---\nVisible text');
 await assert.rejects(()=>pdf.collect(document([[],[]])),{code:'pdfNoText'});
});
test('PDF collector rejects encrypted documents, too many pages, excessive lines/text/items and stale selection',async()=>{
 await assert.rejects(()=>pdf.collect(document([['secret']],[])),{code:'pdfPassword'});
 await assert.rejects(()=>pdf.collect(document(Array(21).fill(['x']))),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collect(document([Array(81).fill('x')])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collect(document([['x'.repeat(2501)]])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collect(document([Array(20001).fill('') ])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collect(document([['x']]),()=>false),{code:'pdfCancelled'});
});

test('staged PDF review extracts larger pages without expanding direct inference input',async()=>{
 const pages=[['x'.repeat(2600),'Second line'],[],['ខ្មែរ 😀']];
 const reviewed=await pdf.collectReview(document(pages));
 assert.deepEqual(reviewed,[{page:1,text:pages[0].join('\n')},{page:2,text:''},{page:3,text:'ខ្មែរ 😀'}]);
 await assert.rejects(()=>pdf.collect(document(pages)),{code:'pdfLimit'});
 assert.equal((await pdf.collectReview(document([[],['x'.repeat(65536)]])))[1].text.length,65536);
 await assert.rejects(()=>pdf.collectReview(document([['x'.repeat(65536)],['a']])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collectReview(document([['x'.repeat(65537)]])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collectReview(document([[],[]])),{code:'pdfNoText'});
 await assert.rejects(()=>pdf.collectReview(document([['text']],[])),{code:'pdfPassword'});
 await assert.rejects(()=>pdf.collectReview(document(Array(21).fill(['x']))),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collectReview(document([Array(20001).fill('')])),{code:'pdfLimit'});
 await assert.rejects(()=>pdf.collectReview(document([['text']]),()=>false),{code:'pdfCancelled'});
});
