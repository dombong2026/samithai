'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {corpus,scoreCase,evaluate}=require('../../../scripts/evaluate-reports.cjs');
const {sourceCoverage,reportAt,serialize}=require('../runtime/renderer/conversation-export.js');
const {compileDocument,checkedReply}=require('../runtime/document-prompt.cjs');
const digest='a'.repeat(64);
test('source coverage deduplicates citations, excludes blank lines, and exports exact uncited lines',()=>{
 const source='First\n\nSecond\nThird',reply=checkedReply(source,'Claim [L1] [L1] [L2] [L99].','en');
 const messages=[{role:'user',content:compileDocument(source,'report','en')},{role:'assistant',content:reply}];
 const report=reportAt(messages,1);
 assert.deepEqual(sourceCoverage(report),{nonblank:3,cited:1,uncited:[3,4]});
 assert.deepEqual(sourceCoverage(reportAt([messages[0],{role:'assistant',content:'No references'}],1)),{nonblank:3,cited:0,uncited:[1,3,4]});
 const item={title:'Report',messages};
 assert.deepEqual(JSON.parse(serialize(item,'report-json').content).coverage,{nonblank:3,cited:1,uncited:[3,4]});
 assert.match(serialize(item,'report-md').content,/Source-line coverage \(not an accuracy score\)/);
});
test('bilingual synthetic report evaluation scores target recall and unique references, not facts',async()=>{
 let calls=0,checks=0,time=0;
 const result=await evaluate('test:local',{digest:async model=>{assert.equal(model,'test:local');checks++;return digest;},
  chat:async(model,messages)=>{const item=corpus.cases[calls++];assert.equal(messages.length,1);assert.equal(messages[0].content,compileDocument(item.lines.join('\n'),'report',item.language));return 'Synthetic '+item.targets.map(n=>'[L'+n+']').join(' ');},clock:()=>++time});
 assert.equal(calls,6);assert.equal(checks,7);assert.equal(result.overall.targetLineRecall,1);assert.equal(result.overall.validUniqueReferenceRate,1);
 assert.equal(result.byLanguage.en.cases,3);assert.equal(result.byLanguage.km.cases,3);
 assert.equal(result.records.filter(r=>r.sourceLines===80&&r.sourceChars===2500).length,2);
 assert.equal(result.overall.latencyMsP95,1);assert.ok(!JSON.stringify(result).includes('Synthetic '));
 const scored=scoreCase(corpus.cases[0],'[L1] [L1] [L3] [L99] [L99]');
 assert.deepEqual(scored.missingTargets,[2,4,5]);assert.equal(scored.validUnique,1);assert.equal(scored.invalidUnique,2);
 assert.equal(scoreCase(corpus.cases[0],'No citations').validUnique,0);
});
test('report evaluation refuses changed digest, empty output, cloud model and cancellation',async()=>{
 const base={digest:async()=>digest,chat:async()=> '[L1]'};
 let called=0;
 await assert.rejects(evaluate('test:local',{...base,digest:async()=>++called===1?digest:'b'.repeat(64)}),/changed/);
 await assert.rejects(evaluate('test:local',{...base,chat:async()=>''}),/Invalid report/);
 await assert.rejects(evaluate('test:cloud',base),/Invalid model/);
 const controller=new AbortController();controller.abort();
 await assert.rejects(evaluate('test:local',{...base,signal:controller.signal}),/cancelled/);
});
