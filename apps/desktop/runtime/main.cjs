'use strict';
const {app,BrowserWindow,ipcMain,protocol,session,net}=require('electron');
const path=require('node:path');
const os=require('node:os');
const fsSync=require('node:fs');
const {pathToFileURL}=require('node:url');
const {createOllama,LocalError}=require('./local-ollama.cjs');
const {History,MAX_MESSAGES}=require('./history.cjs');

const PAGE='samith://workspace/index.html';
const ASSETS=new Set(['/index.html','/app.css','/app.js']);
const CSP="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
const smoke=app.commandLine.hasSwitch('samith-smoke-test');
protocol.registerSchemesAsPrivileged([{scheme:'samith',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
app.enableSandbox();
const dataDirectory=smoke?fsSync.mkdtempSync(path.join(os.tmpdir(),'samith-smoke-')):path.join(app.getPath('appData'),'Samith AI 2 Preview');
fsSync.mkdirSync(dataDirectory,{recursive:true,mode:0o700});
app.setPath('userData',dataDirectory);
const single=smoke||app.requestSingleInstanceLock();
if(!single) app.quit();

let win,history,busy=false,storageAvailable=true;
const ollama=createOllama();
const trusted=event=>win&&!win.isDestroyed()&&event.sender.id===win.webContents.id&&event.senderFrame?.parent===null&&event.senderFrame.url===PAGE;
const known=new Set(['busy','invalid','model','unavailable','storage','limit']);
function expose(channel,fn,{mutation=false,needsStorage=false}={}) {
    ipcMain.handle(channel,async(event,...args)=>{
        if(!trusted(event)) return {ok:false,error:'invalid'};
        if(needsStorage&&!storageAvailable) return {ok:false,error:'storage'};
        if(mutation&&busy) return {ok:false,error:'busy'};
        if(mutation) busy=true;
        try {return {ok:true,data:await fn(...args)};}
        catch(e){return {ok:false,error:known.has(e?.code)?e.code:'unavailable'};}
        finally{if(mutation)busy=false;}
    });
}
function installHandlers(){
    const op={mutation:true,needsStorage:true};
    expose('samith:state',()=>history.snapshot(),{needsStorage:true});
    expose('samith:new-chat',()=>history.create(),op);
    expose('samith:select-chat',id=>history.select(id),op);
    expose('samith:rename-chat',(id,title)=>history.rename(id,title),op);
    expose('samith:delete-chat',id=>history.remove(id),op);
    expose('samith:models',()=>ollama.list());
    expose('samith:system',()=>({platform:process.platform,arch:process.arch,ramGiB:Math.round(os.totalmem()/1024**3)}));
    expose('samith:send',async(id,model,prompt)=>{
        if(typeof prompt!=='string'||!prompt.trim()||[...prompt].length>4000) throw new LocalError('invalid');
        const current=history.find(id);
        if(current.messages.length>=MAX_MESSAGES) throw new LocalError('limit');
        const user={role:'user',content:prompt.trim()};
        let recent=current.messages.slice(-10);
        while(recent.length&&[...recent,user].reduce((n,m)=>n+[...m.content].length,0)>16000) recent=recent.slice(2);
        const reply=await ollama.chat(model,[...recent,user]);
        return history.append(id,user.content,reply);
    },op);
}
async function createWindow(){
    win=new BrowserWindow({
        title:'Samith AI',width:1280,height:850,minWidth:360,minHeight:560,show:!smoke,
        backgroundColor:'#111815',
        webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,webviewTag:false,devTools:!app.isPackaged},
    });
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',event=>event.preventDefault());
    win.webContents.on('will-frame-navigate',(event)=>event.preventDefault());
    win.webContents.on('will-attach-webview',event=>event.preventDefault());
    await win.loadURL(PAGE);
    if(smoke){
        const result=await win.webContents.executeJavaScript(`(async()=>{
            const state=await window.samithLocal.state(),system=await window.samithLocal.system();
            const initialTheme=document.documentElement.dataset.theme;
            document.getElementById('theme').click();
            const themeChanged=document.documentElement.dataset.theme!==initialTheme;
            const language=document.getElementById('language');
            language.value='km';language.dispatchEvent(new Event('change'));
            const khmer=document.documentElement.lang==='km';
            language.value='en';language.dispatchEvent(new Event('change'));
            document.getElementById('new').click();
            for(let n=0;n<50&&!document.querySelector('.chat-item');n++)await new Promise(resolve=>setTimeout(resolve,50));
            const saved=await window.samithLocal.state();
            return {url:location.href,title:document.title,bridge:typeof window.samithLocal?.state==='function',require:typeof window.require,state:state.ok,system:system.ok,localCreated:saved.ok&&saved.data.conversations.length===1,themeChanged,khmer};
        })()`);
        if(result.url!==PAGE||result.title!=='Samith AI'||!result.bridge||result.require!=='undefined'||!result.state||!result.system||!result.localCreated||!result.themeChanged||!result.khmer) throw new Error('Desktop smoke failed');
        console.log('SAMITH_DESKTOP_SMOKE_OK');app.exit(0);
    }
}
if(single){
    app.on('second-instance',()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();}});
    app.whenReady().then(async()=>{
        history=new History(app.getPath('userData'));
        try{await history.load();}catch{storageAvailable=false;}
        session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
        session.defaultSession.setPermissionCheckHandler(()=>false);
        // Explicitly deny all renderer-initiated network requests in addition to CSP.
        // The bounded Node loopback adapter is not routed through Chromium's session.
        session.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:/^(?:https?|wss?):/i.test(details.url)}));
        protocol.handle('samith',async request=>{
            const url=new URL(request.url);
            if(url.host!=='workspace'||!ASSETS.has(url.pathname)||url.search||request.method!=='GET') return new Response('Not found',{status:404});
            const response=await net.fetch(pathToFileURL(path.join(__dirname,'renderer',url.pathname.slice(1))).href);
            const headers=new Headers(response.headers);headers.set('Content-Security-Policy',CSP);headers.set('X-Content-Type-Options','nosniff');
            return new Response(response.body,{status:response.status,headers});
        });
        installHandlers();
        await createWindow();
        app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow().catch(()=>app.exit(1));});
    }).catch(()=>{console.error('Samith AI desktop initialization failed');app.exit(1);});
    app.on('window-all-closed',()=>{if(process.platform!=='darwin'||smoke)app.quit();});
}
