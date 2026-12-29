'use strict';
const {spawnSync}=require('node:child_process');
const {existsSync,rmSync}=require('node:fs');
const {setTimeout:sleep}=require('node:timers/promises');

async function createPreviewDmg(directory,dmg,{run=spawnSync,wait=sleep}={}){
    rmSync(dmg+'.sha256',{force:true});
    const args=['create','-volname','Samith AI Preview','-srcfolder',directory,'-format','UDZO','-ov',dmg];
    for(let attempt=1;attempt<=3;attempt++){
        rmSync(dmg,{force:true});
        const result=run('hdiutil',args,{encoding:'utf8',timeout:180000});
        if(result.stdout)process.stdout.write(result.stdout);
        if(result.stderr)process.stderr.write(result.stderr);
        if(!result.error&&result.status===0&&existsSync(dmg))return;
        rmSync(dmg,{force:true});
        const busy=!result.error&&result.status!==0&&/resource busy/i.test((result.stderr||'')+' '+(result.stdout||''));
        if(!busy||attempt===3)throw new Error('Preview DMG creation failed',{cause:result.error});
        console.warn('Disk image resource temporarily busy; retrying ('+attempt+'/3).');
        await wait(attempt*5000);
    }
}
module.exports={createPreviewDmg};
