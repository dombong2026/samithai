'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
const electron=require('electron');
const result=spawnSync(electron,[path.resolve(__dirname,'../runtime'),'--samith-smoke-test'],{stdio:'inherit',timeout:90000,windowsHide:false});
if(result.error||result.status!==0) {console.error('Standalone desktop smoke failed');process.exit(1);}
console.log('Standalone desktop smoke passed');
