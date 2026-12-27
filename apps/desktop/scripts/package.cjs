'use strict';
const path=require('node:path');
const {packager}=require('@electron/packager');
const {spawnSync}=require('node:child_process');
const {existsSync,createReadStream,writeFileSync,rmSync}=require('node:fs');
const {createHash}=require('node:crypto');
const version=require('../package.json').devDependencies.electron;
const releaseVersion=require('../runtime/package.json').version;
async function build(platform){
    if(process.platform!==platform)throw new Error('Build this application on the matching operating system');
    if(!['x64','arm64'].includes(process.arch))throw new Error('Unsupported architecture');
    const target=platform==='darwin'?'macos':'windows';
    const output=path.resolve(__dirname,'../../',target,'dist');
    const [directory]=await packager({
        dir:path.resolve(__dirname,'../runtime'),out:output,name:'Samith AI',platform,arch:process.arch,
        electronVersion:version,appVersion:releaseVersion,buildVersion:releaseVersion,appBundleId:'com.samithai.desktop.preview',
        appCopyright:'Copyright (c) 2026 Ton Samith. All rights reserved.',asar:true,overwrite:true,
        prune:false,
    });
    const binary=platform==='darwin'?path.join(directory,'Samith AI.app','Contents','MacOS','Samith AI'):path.join(directory,'Samith AI.exe');
    if(!existsSync(binary))throw new Error('Packaged native executable not found');
    console.log('Portable build:',directory);
    const smoke=spawnSync(binary,['--samith-smoke-test'],{stdio:'inherit',timeout:90000,windowsHide:false});
    if(smoke.error||smoke.status!==0)throw new Error('Packaged app standalone smoke failed');
    console.log('Packaged app smoke passed (preview; not signed installer)');
    const archive=path.join(output,`Samith-AI-v${releaseVersion}-preview-${target}-${process.arch}.zip`);
    rmSync(archive,{force:true});
    const zip=platform==='darwin'
        ? spawnSync('ditto',['-c','-k','--sequesterRsrc','--keepParent',directory,archive],{stdio:'inherit'})
        : spawnSync('tar.exe',['-a','-c','-f',archive,'-C',path.dirname(directory),path.basename(directory)],{stdio:'inherit'});
    if(zip.error||zip.status!==0||!existsSync(archive))throw new Error('Portable archive creation failed');
    async function checksum(file){
        const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);
        writeFileSync(file+'.sha256',hash.digest('hex')+'  '+path.basename(file)+'\n');
    }
    await checksum(archive);
    if(platform==='darwin'){
        const dmg=path.join(output,`Samith-AI-v${releaseVersion}-preview-${target}-${process.arch}.dmg`);
        rmSync(dmg,{force:true});
        const result=spawnSync('hdiutil',['create','-volname','Samith AI Preview','-srcfolder',directory,'-format','UDZO','-ov',dmg],{stdio:'inherit',timeout:180000});
        if(result.error||result.status!==0||!existsSync(dmg))throw new Error('Preview DMG creation failed');
        const verify=spawnSync('hdiutil',['verify',dmg],{stdio:'inherit',timeout:180000});
        if(verify.error||verify.status!==0)throw new Error('Preview DMG verification failed');
        await checksum(dmg);
        console.log('Unsigned development DMG verified; not a notarized release.');
    }
}
module.exports={build};
