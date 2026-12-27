'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
test('product version stays v0.0.1 across web and independent desktop packages',()=>{
    const desktop=require('../package.json'),lock=require('../package-lock.json'),runtime=require('../runtime/package.json'),web=require('../../../composer.json');
    for(const version of [desktop.version,lock.version,lock.packages[''].version,runtime.version,web.version])assert.equal(version,'0.0.1');
});
