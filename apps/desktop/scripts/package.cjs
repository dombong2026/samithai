'use strict';
const path=require('node:path');
const {packager}=require('@electron/packager');
const {spawnSync}=require('node:child_process');
const {existsSync,createReadStream,writeFileSync,rmSync}=require('node:fs');
const {createHash}=require('node:crypto');
const version=require('../package.json').devDependencies.electron;
async function build(platform){
    if(process.platform!==platform)throw new Error('Build this application on the matching operating system');
    if(!['x64','arm64'].includes(process.arch))throw new Error('Unsupported architecture');
    const target=platform==='darwin'?'macos':'windows';
    const output=path.resolve(__dirname,'../../',target,'dist');
    const [directory]=await packager({
        dir:path.resolve(__dirname,'../runtime'),out:output,name:'Samith AI',platform,arch:process.arch,
        electronVersion:version,appVersion:'2.0.0',buildVersion:'2.0.1',appBundleId:'com.samithai.desktop.preview',
        appCopyright:'Copyright (c) 2026 Ton Samith. All rights reserved.',asar:true,overwrite:true,
        prune:false,
    });
    const binary=platform==='darwin'?path.join(directory,'Samith AI.app','Contents','MacOS','Samith AI'):path.join(directory,'Samith AI.exe');
    if(!existsSync(binary))throw new Error('Packaged native executable not found');
    console.log('Portable build:',directory);
    const smoke=spawnSync(binary,['--samith-smoke-test'],{stdio:'inherit',timeout:90000,windowsHide:false});
    if(smoke.error||smoke.status!==0)throw new Error('Packaged app standalone smoke failed');
    console.log('Packaged app smoke passed (preview; not signed installer)');
    const archive=path.join(output,`Samith-AI-2-preview-${target}-${process.arch}.zip`);
    rmSync(archive,{force:true});
    const zip=platform==='darwin'
        ? spawnSync('ditto',['-c','-k','--sequesterRsrc','--keepParent',directory,archive],{stdio:'inherit'})
        : spawnSync('tar.exe',['-a','-c','-f',archive,'-C',path.dirname(directory),path.basename(directory)],{stdio:'inherit'});
    if(zip.error||zip.status!==0||!existsSync(archive))throw new Error('Portable archive creation failed');
    const hash=createHash('sha256');for await(const chunk of createReadStream(archive))hash.update(chunk);
    writeFileSync(archive+'.sha256',hash.digest('hex')+'  '+path.basename(archive)+'\n');
}
module.exports={build};
