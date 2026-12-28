'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {correctionMatches,planCorrection}=require('../runtime/renderer/knowledge-library.js');
const {evaluateReview}=require('../../../scripts/evaluate-ocr-review.cjs');
test('literal Unicode corrections preserve exact reading order, case, spacing, and UTF-16 offsets',()=>{
 const source='😀 សូមអរគុណ.\nSchool 학교 school.\nសូមអរគុណ. $&';
 assert.deepEqual(correctionMatches(source,'សូមអរគុណ'),[3,source.lastIndexOf('សូមអរគុណ')]);
 assert.deepEqual(correctionMatches(source,'school'),[source.lastIndexOf('school')]);
 assert.deepEqual(correctionMatches('aaa','aa'),[0]);
 assert.deepEqual(planCorrection(source,'សូមអរគុណ','សួស្តី',1),{text:source.slice(0,source.lastIndexOf('សូមអរគុណ'))+'សួស្តី. $&',count:1});
 assert.equal(planCorrection('a.b a.b','a.b','$&').text,'$& $&');
 assert.equal(planCorrection('A  B','  ',' ').text,'A B');
 assert.equal(planCorrection('A B',' B','').text,'A');
 assert.equal(planCorrection('e\u0301 é','é','x').text,'e\u0301 x');
});
test('correction plan rejects invalid, null, oversized, empty and non-matching edits without mutation',()=>{
 for(const args of [['abc','','x'],['abc','a','a'],['abc','x','y'],['abc','a','b',2],['abc','a','\0'],['abc','a','\ud800'],['abc','a','x'.repeat(161)],['abc','a','x\ny']])assert.throws(()=>planCorrection(...args),{code:'correctionInvalid'});
 assert.throws(()=>planCorrection('a','a',''),{code:'correctionLimit'});
 assert.equal(planCorrection('a'.repeat(2499)+'b','b','c').text.length,2500);
 assert.throws(()=>planCorrection('a'.repeat(2499)+'b','b','cc'),{code:'correctionLimit'});
 assert.throws(()=>planCorrection('a'.repeat(2500),'a','bb',0),{code:'correctionLimit'});
 assert.equal(planCorrection('a'.repeat(2499),'a','bb',0).text.length,2500);
 assert.throws(()=>planCorrection('a'.repeat(2499),'a','bb'),{code:'correctionLimit'});
});
test('consented text evaluation uses code points, exact token order and line sequence without returning content',()=>{
 const metric=evaluateReview('A\nB','B\nA');
 assert.equal(metric.exact,false);assert.equal(metric.lineSequence.edits,2);assert.equal(metric.whitespaceTokens.edits,2);
 assert.equal(evaluateReview('សូមអរគុណ 😀','សូមអរគុណ').codePoints.edits,2);
 assert.equal(evaluateReview('e\u0301\r\nA ','é\nA').exact,true);
 assert.equal(evaluateReview('abc','').codePoints.errorRate,1);
 assert.throws(()=>evaluateReview('','a'));assert.throws(()=>evaluateReview('a','b'.repeat(2501)));
 assert.throws(()=>evaluateReview('a','x\n'.repeat(81)));assert.throws(()=>evaluateReview('a','\0'));
 assert.ok(!JSON.stringify(evaluateReview('Secret phrase','Different')).includes('Secret'));
});
test('same bounded browser/CLI evaluation handles exact limits, insertions, Khmer and invalid input',()=>{
 const local=require('../runtime/renderer/knowledge-library.js').evaluateReview;
 assert.equal(evaluateReview,local);
 assert.deepEqual(local('abc','abcd').codePoints,{edits:1,referenceUnits:3,errorRate:0.3333});
 assert.equal(local('a','abc').codePoints.errorRate,2);
 assert.equal(local('a'.repeat(2500),'b'.repeat(2500)).codePoints.edits,2500);
 assert.equal(local(Array(80).fill('ក').join('\n'),Array(80).fill('ក').join('\n')).exact,true);
 assert.equal(local('😀 សួស្តី','សួស្តី').codePoints.edits,2);
 for(const bad of ['\ud800','\0','x'.repeat(2501),Array(81).fill('x').join('\n'),' '.repeat(20001)])assert.throws(()=>local(bad,'x'));
 assert.throws(()=>local('   ','x'));
 assert.equal(local('A\nB','A\nB ').exact,true);
});
