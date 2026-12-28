'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reviewFile,bodyValid}=require('../runtime/renderer/knowledge-library.js');
const {evaluate,metrics,corpus}=require('../../../scripts/evaluate-knowledge.cjs');
const {chunks}=require('../runtime/knowledge-index.cjs');
const bytes=t=>new TextEncoder().encode(t);
test('larger file review is exact, line-aware, Unicode safe, and never duplicates non-whitespace text',()=>{
 const raw=('សួស្តី 😀 row\r\n'.repeat(130))+'x'.repeat(4900)+'\r\nEnd <img src=x>';
 const normalized=raw.replace(/\r\n?/g,'\n'),chars=[...normalized];
 const sections=reviewFile('test.TXT',bytes(raw));
 assert.ok(sections.length>=4);
 for(const [i,e] of sections.entries()){
  assert.ok(bodyValid(e.text));assert.ok([...e.text].length<=2400);assert.ok(e.text.split('\n').length<=80);
  assert.equal(chars.slice(e.startChar-1,e.endChar).join(''),e.text);
  assert.equal(e.startLine,1+chars.slice(0,e.startChar-1).filter(c=>c==='\n').length);
  assert.equal(e.endLine,1+chars.slice(0,e.endChar-1).filter(c=>c==='\n').length);
  if(i)assert.ok(e.startChar>sections[i-1].endChar);
 }
 assert.equal(sections.map(e=>e.text).join('').replace(/\s/g,''),normalized.replace(/\s/g,''));
 assert.equal(reviewFile('boundary.md',bytes('a'.repeat(2400)))[0].text.length,2400);
 assert.equal(reviewFile('boundary.md',bytes('a'.repeat(2401))).length,2);
 assert.equal(reviewFile('bom.json',new Uint8Array([239,187,191,123,125]))[0].text,'{}');
 assert.equal(reviewFile('max.csv',bytes('a'.repeat(65536))).length,28);
 for(const [name,data] of [['bad.pdf',bytes('test')],['x.txt',bytes('')],['x.txt',bytes(' \n ')],['x.txt',bytes('abc\0def')],['x.txt',new Uint8Array([255])],['x.txt',bytes('a'.repeat(65537))],['x.txt',bytes('a\n'.repeat(8001))]])assert.throws(()=>reviewFile(name,data),{code:'invalid'});
});
test('synthetic retrieval harness uses index chunks then query-only embeddings; reports per-language and joint passage metrics',async()=>{
 const dim=corpus.sources.length+2,digest='a'.repeat(64),vec=i=>Array.from({length:dim},(_,j)=>Number(i===j));
 let calls=0;
 const result=await evaluate(async input=>{
  const i=calls++;
  if(i<corpus.sources.length){assert.deepEqual(input,chunks(corpus.sources[i]));return {digest,vectors:input.map((_,p)=>vec(i===dim-3&&p!==2?dim-1:i))}}
  const q=corpus.queries[i-corpus.sources.length];assert.deepEqual(input,[q.text]);
  return {digest,vectors:[vec(corpus.sources.findIndex(s=>s.id===q.source))]};
 });
 assert.equal(calls,corpus.sources.length+corpus.queries.length);
 assert.equal(result.overall.hitAt1,1);assert.equal(result.overall.jointTop1PassageAccuracy,1);assert.equal(result.byLanguage.en.queries,6);assert.equal(result.byLanguage.km.queries,6);
 assert.equal(result.passages,9);assert.equal(result.digest,digest);
 assert.ok(!JSON.stringify(result).includes(corpus.sources[0].body));assert.ok(!JSON.stringify(result).includes(corpus.queries[0].text));
 assert.deepEqual(metrics([{rank:1,predictedPart:1,expectedPart:2,queryMs:5},{rank:4,predictedPart:2,expectedPart:2,queryMs:10}]),{queries:2,hitAt1:.5,hitAt3:.5,mrr:.625,passageQueries:2,jointTop1PassageAccuracy:0,queryMsP50:5,queryMsP95:10});
 let n=0;await assert.rejects(evaluate(async input=>({digest:++n===1?digest:'b'.repeat(64),vectors:input.map(()=>vec(0))})),/changed/);
 await assert.rejects(evaluate(async()=>{throw Error('unavailable')}),/unavailable/);
});
