'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {compileTask,MAX_INPUT}=require('../runtime/task-prompt.cjs');

test('ordinary assistant messages remain unchanged and all three structured tools compile matching requests',()=>{
    const source='Private source សួស្តី';
    assert.equal(compileTask(source),source);
    const cases=[
        ['writer','rewrite','professional','Rewrite the supplied text while preserving its meaning. Tone: Professional. Return the requested writing; do not invent facts.'],
        ['developer','review','php','Review the supplied code for correctness, security and maintainability. Language: PHP. Return explanation and code as text only; do not claim to run commands or tests.'],
        ['translator','en','km','Translate from English to Khmer. Preserve meaning, names and formatting. Return only the translation.'],
        ['translator','auto','en','Detect the source language and translate to English. Preserve meaning, names and formatting. Return only the translation.'],
    ];
    for(const [kind,primary,secondary,instruction] of cases){
        assert.equal(compileTask(source,{kind,primary,secondary}),instruction+'\n\nUser input:\n'+source);
    }
});
test('reject invalid task choices, unexpected keys, prototypes, same language and oversized input',()=>{
    for(const task of [
        {kind:'translator',primary:'en',secondary:'en'},
        {kind:'translator',primary:'auto',secondary:'auto'},
        {kind:'developer',primary:'execute',secondary:'php'},
        {kind:'writer',primary:'draft',secondary:['professional']},
        {kind:'writer',primary:'draft',secondary:'professional',endpoint:'https://example.test'},
        {kind:'writer',primary:'draft'},
        {kind:'__proto__',primary:'draft',secondary:'professional'},
        {kind:'writer',primary:'constructor',secondary:'professional'},
        [],
    ])assert.throws(()=>compileTask('Test',task),{code:'invalid'});
    const task={kind:'writer',primary:'draft',secondary:'neutral'};
    assert.throws(()=>compileTask('ខ'.repeat(MAX_INPUT+1),task),{code:'invalid'});
    assert.ok([...compileTask('ខ'.repeat(MAX_INPUT),task)].length<=4000);
});
