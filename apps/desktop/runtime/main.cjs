'use strict';
const {app,BrowserWindow,ipcMain,protocol,session,net,shell,dialog,clipboard}=require('electron');
const path=require('node:path');
const os=require('node:os');
const fsSync=require('node:fs');
const {pathToFileURL}=require('node:url');
const {createOllama,LocalError,CATALOG}=require('./local-ollama.cjs');
const {History,MAX_MESSAGES}=require('./history.cjs');
const {Knowledge,titleText}=require('./knowledge.cjs');
const index=require('./knowledge-index.cjs');
const {compileTask}=require('./task-prompt.cjs');
const {checkedReply}=require('./document-prompt.cjs');
const {serialize}=require('./renderer/conversation-export.js');
const {evidencePicks,prepareEvidence,serializeEvidence}=require('./renderer/knowledge-library.js');

const PAGE='samith://workspace/index.html';
const ASSETS=new Set(['/index.html','/app.css','/app.js','/office-text.js','/image-review.js','/ocr.js','/ocr-worker.js','/scan-pdf.js','/scan-worker.js','/ocr/core.js','/ocr/core-binary.js','/ocr/eng.js','/ocr/khm.js','/ocr/manifest.json','/conversation-export.js','/knowledge-library.js','/knowledge-library.css','/pdf-text.js','/pdfjs/pdf.module.js','/pdfjs/pdf.worker.js','/pdfjs/LICENSE.txt','/pdfjs/manifest.json','/fonts/noto-sans-khmer-khmer-wght-normal.woff2']);
const CSP="default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
const OCR_CSP="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const smoke=app.commandLine.hasSwitch('samith-smoke-test');
const fixtureSmoke=smoke&&app.commandLine.hasSwitch('samith-smoke-fixture');
protocol.registerSchemesAsPrivileged([{scheme:'samith',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
app.enableSandbox();
const dataDirectory=smoke?fsSync.mkdtempSync(path.join(os.tmpdir(),'samith-smoke-')):path.join(app.getPath('appData'),'Samith AI 2 Preview');
fsSync.mkdirSync(dataDirectory,{recursive:true,mode:0o700});
app.setPath('userData',dataDirectory);
const single=smoke||app.requestSingleInstanceLock();
if(!single) app.quit();

let win,history,knowledge,busy=false,storageAvailable=true,active=null;
const ollama=createOllama();
const trusted=event=>win&&!win.isDestroyed()&&event.sender.id===win.webContents.id&&event.senderFrame?.parent===null&&event.senderFrame.url===PAGE;
const known=new Set(['busy','invalid','model','unavailable','storage','limit','cancelled','conflict']);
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
function sendProgress(channel,data) {
    if(active&&!active.controller.signal.aborted&&!active.contents.isDestroyed())active.contents.send(channel,data);
}
async function withOperation(kind,run) {
    if(active)throw new LocalError('busy');
    const op={kind,controller:new AbortController(),contents:win.webContents};
    active=op;
    try{return await run(op.controller.signal);}
    finally{if(active===op)active=null;}
}
function installHandlers(){
    const op={mutation:true,needsStorage:true};
    expose('samith:state',()=>history.snapshot(),{needsStorage:true});
    expose('samith:knowledge-list',query=>({sources:knowledge.list(query)}));
    expose('samith:knowledge-show',id=>({source:knowledge.get(id)}));
    expose('samith:knowledge-selection',picks=>({sources:knowledge.selection(picks)}));
    expose('samith:knowledge-export',async(picks,format,question)=>{
        const checked=evidencePicks(picks);
        const draft=prepareEvidence(checked,knowledge.selection(checked.map(({id,revision})=>({id,revision}))));
        const exported=serializeEvidence(draft,format,question);
        const result=await dialog.showSaveDialog(win,{title:'Export reviewed knowledge evidence / នាំចេញភស្តុតាង',defaultPath:exported.filename,filters:[{name:exported.label,extensions:[exported.extension]}]});
        if(result.canceled||!result.filePath)return false;
        try{await fsSync.promises.writeFile(result.filePath,exported.content,{encoding:'utf8',mode:0o600});}catch{throw new LocalError('storage');}
        return true;
    },{mutation:true});
    expose('samith:knowledge-semantic',async query=>{
        query=titleText(query);
        const sources=knowledge.semanticCandidates();
        if(!sources.length)return {sources:[],examined:0};
        return withOperation('semantic',async signal=>{
            const order=await ollama.semanticOrder(query,sources,{signal});
            return {sources:order.map(index=>{const {body,...summary}=sources[index];return summary}),examined:sources.length};
        });
    },{mutation:true});
    expose('samith:knowledge-index-state',()=>({indexed:knowledge.indexState()}));
    expose('samith:knowledge-index-build',async(id,revision)=>{
        const source=knowledge.get(id);
        if(!Number.isInteger(revision)||source.revision!==revision)throw new LocalError('conflict');
        return withOperation('index',async signal=>{
            const result=await ollama.indexEmbedding(index.chunks(source),{signal});
            return {indexed:await knowledge.saveIndex(id,revision,result.digest,result.vectors)};
        });
    },{mutation:true});
    expose('samith:knowledge-index-remove',async(id,revision)=>({indexed:await knowledge.removeIndex(id,revision)}),{mutation:true});
    expose('samith:knowledge-index-search',async query=>{
        query=titleText(query);
        const before=knowledge.indexState();
        if(!before.length)return {sources:[],examined:0,stale:0};
        return withOperation('index',async signal=>{
            const result=await ollama.indexEmbedding([query],{signal});
            const entries=knowledge.indexSnapshot(result.digest);
            const ranked=index.rank(result.vectors[0],entries);
            const sources=ranked.map(({index:i,part,parts})=>{const {body,...summary}=knowledge.get(entries[i].id);return {...summary,part,parts}});
            return {sources,examined:entries.length,stale:before.length-entries.length};
        });
    },{mutation:true});
    expose('samith:knowledge-create',async(title,body)=>({source:await knowledge.create(title,body)}),{mutation:true});
    expose('samith:knowledge-update',async(id,revision,title,body)=>({source:await knowledge.update(id,revision,title,body)}),{mutation:true});
    expose('samith:knowledge-delete',async(id,revision)=>({deleted:await knowledge.remove(id,revision)}),{mutation:true});

    expose('samith:new-chat',()=>history.create(),op);
    expose('samith:select-chat',id=>history.select(id),op);
    expose('samith:rename-chat',(id,title)=>history.rename(id,title),op);
    expose('samith:delete-chat',id=>history.remove(id),op);
    // Only allow copying saved messages, not arbitrary renderer-supplied data.
    expose('samith:copy-message',(id,index)=>{
        const item=history.find(id);
        if(!Number.isInteger(index)||index<0||index>=item.messages.length)throw new LocalError('invalid');
        clipboard.writeText(item.messages[index].content);
        return true;
    },{needsStorage:true});
    // Destination is chosen explicitly using the native dialog; no renderer
    // file paths, arbitrary filesystem IPC, or network transfer.
    expose('samith:export-chat',async(id,format='txt')=>{
        const item=history.find(id);
        let exported;try{exported=serialize(item,format);}catch{throw new LocalError('invalid');}
        const result=await dialog.showSaveDialog(win,{title:format.startsWith('report-')?'Export research report':'Export conversation',defaultPath:exported.filename,filters:[{name:exported.label,extensions:[exported.extension]}]});
        if(result.canceled||!result.filePath)return false;
        try{await fsSync.promises.writeFile(result.filePath,exported.content,{encoding:'utf8',mode:0o600});}catch{throw new LocalError('storage');}
        return true;
    },op);
    expose('samith:models',()=>ollama.list());
    expose('samith:catalog',()=>CATALOG);
    expose('samith:installer',async()=>{
        const url=process.platform==='darwin'?'https://ollama.com/download/mac':process.platform==='win32'?'https://ollama.com/download/windows':null;
        if(!url)throw new LocalError('invalid');
        await shell.openExternal(url);
        return true;
    });
    expose('samith:cancel',kind=>{
        if(!active||active.kind!==kind)return false;
        active.controller.abort();return true;
    });
    expose('samith:pull',async model=>{
        const item=CATALOG.find(m=>m.name===model);
        if(!item)throw new LocalError('model');
        const choice=await dialog.showMessageBox(win,{type:'question',buttons:['Download','Cancel'],defaultId:1,cancelId:1,
            title:'Download local AI model',message:item.name,detail:`${item.sizeLabel} approximate download, ${item.license}. Ollama will contact its model registry; no chats are sent by Samith AI. Verify local-only Ollama configuration and available disk space first. Proceed?

Ollama នឹងទាញយកគំរូតាមអ៊ីនធឺណិត។ សូមពិនិត្យទំហំថាស និងការកំណត់ក្នុងម៉ាស៊ីនជាមុន។`});
        if(choice.response!==0)throw new LocalError('cancelled');
        if(!win||win.isDestroyed())throw new LocalError('cancelled');
        return withOperation('pull',signal=>{
            let last=0;
            return ollama.pull(model,{signal,onProgress:progress=>{
                const now=Date.now();
                if(progress.stage==='success'||now-last>=100){last=now;sendProgress('samith:pull-progress',progress);}
            }});
        });
    },{mutation:true});
    expose('samith:system',()=>({platform:process.platform,arch:process.arch,ramGiB:Math.round(os.totalmem()/1024**3)}));
    expose('samith:send',async(id,model,prompt,task)=>{
        const compiled=compileTask(prompt,task);
        const current=history.find(id);
        if(task!=null&&current.messages.length)throw new LocalError('invalid');
        if(current.messages.length>=MAX_MESSAGES) throw new LocalError('limit');
        const user={role:'user',content:compiled};
        let recent=current.messages.slice(-10);
        while(recent.length&&[...recent,user].reduce((n,m)=>n+[...m.content].length,0)>16000) recent=recent.slice(2);
        return withOperation('chat',async signal=>{
            let reply=await ollama.chat(model,[...recent,user],{signal,onText:text=>sendProgress('samith:chat-progress',text)});
            if(signal.aborted)throw new LocalError('cancelled');
            if(task?.kind==='document')reply=checkedReply(prompt,reply,task.secondary);
            return history.append(id,user.content,reply);
        });
    },op);
}
async function createWindow(){
    win=new BrowserWindow({
        title:'Samith AI',width:1280,height:850,minWidth:360,minHeight:560,show:!smoke,
        backgroundColor:'#111815',
        webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,webviewTag:false,devTools:!app.isPackaged},
    });
    win.on('closed',()=>{active?.controller.abort();});
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    win.webContents.on('will-navigate',event=>event.preventDefault());
    win.webContents.on('will-frame-navigate',(event)=>event.preventDefault());
    win.webContents.on('will-attach-webview',event=>event.preventDefault());
    await win.loadURL(PAGE);
    if(smoke){
        const pdfInputs=fixtureSmoke?require('../tests/pdf-fixtures.cjs').pdf().toString('base64'):'';
        const ocrInputs=fixtureSmoke?require('../tests/ocr-fixtures.cjs'):{};
        const scanInput=fixtureSmoke?require('../tests/scan-fixtures.cjs').scanPdf().toString('base64'):'';
        const colorScanInput=fixtureSmoke?require('../tests/scan-fixtures.cjs').colorScanPdf().toString('base64'):'';
        const pdfReviewInput=fixtureSmoke?require('../tests/pdf-fixtures.cjs').reviewPdf().toString('base64'):'';
        const officeInputs=fixtureSmoke?require('../tests/office-fixtures.cjs').officeFiles().map(([name,bytes])=>[name,bytes.toString('base64')]):[];
        const result=await win.webContents.executeJavaScript(`(async()=>{
            const state=await window.samithLocal.state(),system=await window.samithLocal.system();
            const initialTheme=document.documentElement.dataset.theme;
            document.getElementById('theme').click();
            const themeChanged=document.documentElement.dataset.theme!==initialTheme;
            const language=document.getElementById('language');
            language.value='km';language.dispatchEvent(new Event('change'));
            const khmer=document.documentElement.lang==='km';
            const faces=await document.fonts.load('15px "Noto Sans Khmer Variable"','ភាសាខ្មែរ');
            const khmerFont=faces.length>0&&faces.every(face=>face.status==='loaded');
            language.value='en';language.dispatchEvent(new Event('change'));
            document.getElementById('new').click();
            for(let n=0;n<50&&!document.querySelector('.chat-item');n++)await new Promise(resolve=>setTimeout(resolve,50));
            const saved=await window.samithLocal.state();
            const catalog=await window.samithLocal.catalog();
            let streamChecked=true;
            if(${fixtureSmoke}){
                const waitFor=async (fn,iterations=150)=>{for(let n=0;n<iterations;n++){if(fn())return true;await new Promise(resolve=>setTimeout(resolve,40));}return false;};
                const ready=await waitFor(()=>!document.getElementById('model').disabled);
                const prompt=document.getElementById('prompt'),send=document.getElementById('send'),stop=document.getElementById('stop-chat');
                prompt.value='fixture success';prompt.dispatchEvent(new Event('input'));send.click();
                const partial=await waitFor(()=>document.getElementById('messages').textContent.includes('Fixture ')&&!stop.hidden);
                const completed=await waitFor(()=>stop.hidden&&document.getElementById('messages').textContent.includes('Fixture reply'));
                const stored=await window.samithLocal.state();
                // Search saved local message content; select a result; reuse
                // a committed message without inference or overwriting a draft.
                const searchOpen=document.getElementById('search-open'),searchQuery=document.getElementById('search-query');
                searchOpen.click();searchQuery.value='Fixture reply';searchQuery.dispatchEvent(new Event('input'));
                document.getElementById('search-submit').click();
                const matching=await waitFor(()=>document.querySelectorAll('#search-results button').length===1);
                document.querySelector('#search-results button')?.click();
                const selected=await waitFor(()=>!document.getElementById('search-dialog').open&&document.querySelector('[data-role="assistant"] [data-reuse]')&&!document.getElementById('search-open').disabled);
                const reuse=document.querySelector('[data-role="assistant"] [data-reuse]');
                prompt.value='Existing draft';prompt.dispatchEvent(new Event('input'));
                const guarded=!!reuse?.disabled;
                prompt.value='';prompt.dispatchEvent(new Event('input'));reuse?.click();
                const reused=prompt.value==='Fixture reply'&&document.querySelectorAll('[data-role="assistant"]').length===1;
                const deniedExport=await window.samithLocal.exportChat(stored.data.selectedId,'exe');
                const workflowChecked=matching&&selected&&guarded&&reused&&!deniedExport.ok&&deniedExport.error==='invalid';

                prompt.value='fixture cancel';prompt.dispatchEvent(new Event('input'));send.click();
                const canStop=await waitFor(()=>document.getElementById('messages').textContent.includes('Unfinished')&&!stop.hidden);
                stop.click();
                const stopped=await waitFor(()=>stop.hidden&&prompt.value==='fixture cancel');
                const final=await window.samithLocal.state();
                const mode=document.getElementById('task-mode'),primary=document.getElementById('task-primary'),secondary=document.getElementById('task-secondary');
                let tasksChecked=true;
                for(const [kind,first,second,prefix] of [['writer','rewrite','professional','Rewrite the supplied text'],['developer','review','php','Review the supplied code'],['translator','en','km','Translate from English to Khmer']]){
                    mode.value=kind;mode.dispatchEvent(new Event('change'));
                    primary.value=first;secondary.value=second;secondary.dispatchEvent(new Event('change'));
                    prompt.value='fixture '+kind;prompt.dispatchEvent(new Event('input'));send.click();
                    const success=await waitFor(()=>stop.hidden&&document.getElementById('messages').textContent.includes('Task fixture result')&&!prompt.value);
                    const result=await window.samithLocal.state();
                    tasksChecked=tasksChecked&&success&&result.ok&&result.data.conversations[0].messages.length===2&&result.data.conversations[0].messages[0].content.startsWith(prefix);
                }
                mode.value='document';mode.dispatchEvent(new Event('change'));
                primary.value='summarize';secondary.value='en';secondary.dispatchEvent(new Event('change'));
                const picker=document.getElementById('document-file');
                const selectFile=(name,contents)=>{const transfer=new DataTransfer();transfer.items.add(new File([contents],name,{type:'text/plain'}));picker.files=transfer.files;picker.dispatchEvent(new Event('change'));};
                selectFile('unsupported.pdf','%PDF-1.7');
                const invalidFile=await waitFor(()=>document.getElementById('document-status').dataset.error==='true'&&send.disabled);
                selectFile('fixture.md','Fixture document line one.\\nFixture document line two.');
                const documentLoaded=await waitFor(()=>prompt.value.includes('Fixture document line two.')&&!send.disabled);
                send.click();
                const documentDone=await waitFor(()=>stop.hidden&&document.getElementById('messages').textContent.includes('Reference check: cited line numbers exist')&&!prompt.value);
                const taskState=await window.samithLocal.state();
                tasksChecked=tasksChecked&&invalidFile&&documentLoaded&&documentDone&&taskState.ok&&taskState.data.conversations[0].messages[0].content.includes('L2: Fixture document line two.');
                const selectSources=entries=>{const transfer=new DataTransfer();for(const [name,contents] of entries)transfer.items.add(new File([contents],name,{type:'text/plain'}));picker.files=transfer.files;picker.dispatchEvent(new Event('change'));};
                const inputs=[['private-report.csv','status,open'],['private-report.json','{"status":"closed"}']];
                primary.value='compare';primary.dispatchEvent(new Event('change'));
                selectSources([...inputs,['third.txt','x'],['fourth.txt','y']]);
                const tooMany=await waitFor(()=>document.getElementById('document-status').dataset.error==='true'&&send.disabled&&!prompt.value);
                selectSources(inputs);
                const multiLoaded=await waitFor(()=>prompt.value.includes('--- Source 2 ---')&&!prompt.value.includes('private-report')&&!send.disabled);
                send.click();
                const comparisonDone=await waitFor(()=>stop.hidden&&!prompt.value&&document.getElementById('messages').textContent.includes('Reference check: cited line numbers exist'));
                primary.value='ask';primary.dispatchEvent(new Event('change'));
                selectSources(inputs);
                const question=document.getElementById('document-question');
                const questionBlocked=await waitFor(()=>prompt.value.includes('--- Source 2 ---')&&send.disabled&&!question.value);
                question.value='What changed?';question.dispatchEvent(new Event('input'));
                const questionReady=await waitFor(()=>!send.disabled);
                send.click();
                const questionDone=await waitFor(()=>stop.hidden&&!prompt.value&&!question.value&&document.getElementById('messages').textContent.includes('Reference check: cited line numbers exist'));
                const multiState=await window.samithLocal.state();
                tasksChecked=tasksChecked&&tooMany&&multiLoaded&&comparisonDone&&questionBlocked&&questionReady&&questionDone&&multiState.ok&&multiState.data.conversations.length===7&&multiState.data.conversations[0].messages[0].content.includes('User question: What changed?')&&multiState.data.conversations[0].messages[0].content.includes('L5: {"status":"closed"}');
                primary.value='compare';primary.dispatchEvent(new Event('change'));
                const officeInputs=${JSON.stringify(officeInputs)};
                selectSources(officeInputs.map(([name,encoded])=>[name,Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))]));
                const officeLoaded=await waitFor(()=>prompt.value.includes('A1: Revenue | B1: 42 | C1: [formula omitted]')&&prompt.value.includes('Milestone')&&!prompt.value.includes('private-')&&!prompt.value.includes('999')&&!send.disabled);
                send.click();
                const officeDone=await waitFor(()=>stop.hidden&&!prompt.value&&document.getElementById('messages').textContent.includes('Office fixture result [L2] [L7] [L12]'));
                const officeState=await window.samithLocal.state();
                tasksChecked=tasksChecked&&officeLoaded&&officeDone&&officeState.ok&&officeState.data.conversations.length===8&&officeState.data.conversations[0].messages[0].content.includes('L12: Milestone');
                selectSources([['bad.pdf','%PDF-1.7 damaged']]);
                const badPdf=await waitFor(()=>document.getElementById('document-status').dataset.error==='true'&&send.disabled&&!prompt.value);
                const pdfBytes=Uint8Array.from(atob(${JSON.stringify(pdfInputs)}),c=>c.charCodeAt(0));
                selectSources([['private-pdf.pdf',pdfBytes],['comparison.txt','Comparison text']]);
                const pdfLoaded=await waitFor(()=>prompt.value.includes('--- PDF page 2 ---')&&prompt.value.includes('Fixture second page.')&&prompt.value.includes('Comparison text')&&!prompt.value.includes('private-')&&!send.disabled);
                send.click();
                const pdfDone=await waitFor(()=>stop.hidden&&!prompt.value&&document.getElementById('messages').textContent.includes('PDF fixture result [L3] [L5] [L8]'));
                const pdfState=await window.samithLocal.state();
                tasksChecked=tasksChecked&&badPdf&&pdfLoaded&&pdfDone&&pdfState.ok&&pdfState.data.conversations.length===9&&pdfState.data.conversations[0].messages[0].content.includes('L5: Fixture second page.');
                // Drive the real packaged renderer and its scoped local storage IPC.
                const k=id=>document.getElementById('knowledge-'+id);
                const excerpt='Saved source fixture: ខ្មែរ';
                k('open').click();
                const libraryOpened=await waitFor(()=>k('dialog').open&&!k('title').disabled);
                k('title').value='Fixture source';k('title').dispatchEvent(new Event('input',{bubbles:true}));
                k('body').value=excerpt;k('body').dispatchEvent(new Event('input',{bubbles:true}));
                k('save').click();
                const librarySaved=await waitFor(()=>k('list').querySelectorAll('button').length===1&&!k('use').disabled);
                k('search').value='ខ្មែរ';k('find').click();
                const libraryFound=await waitFor(()=>k('list').querySelectorAll('button').length===1&&!k('find').disabled);
                const listed=await window.samithLocal.knowledgeList('ខ្មែរ');
                const savedSource=listed.ok&&listed.data.sources[0];
                const detail=savedSource?await window.samithLocal.knowledgeShow(savedSource.id):null;
                k('use').click();
                const libraryDraft=await waitFor(()=>!k('dialog').open&&prompt.value===excerpt&&document.getElementById('task-mode').value==='document');
                prompt.value='';prompt.dispatchEvent(new Event('input',{bubbles:true}));
                k('open').click();
                const reopened=await waitFor(()=>k('dialog').open&&k('list').querySelectorAll('button').length===1&&!k('title').disabled);
                k('list').querySelector('button')?.click();
                const firstReady=await waitFor(()=>!k('add').disabled&&k('title').value==='Fixture source');
                k('add').click();k('new').click();
                k('title').value='Second fixture';k('title').dispatchEvent(new Event('input',{bubbles:true}));
                k('body').value='Second reviewed excerpt';k('body').dispatchEvent(new Event('input',{bubbles:true}));
                k('save').click();
                const secondReady=await waitFor(()=>k('title').value==='Second fixture'&&!k('add').disabled&&k('list').querySelectorAll('button').length===2);
                k('add').click();
                const basketReady=await waitFor(()=>k('selection-list').querySelectorAll('li').length===2&&!k('use-selection').disabled);
                const sourcesBefore=await window.samithLocal.knowledgeList('');
                const semantic=await window.samithLocal.knowledgeSemantic('policy change');
                const semanticChecked=semantic.ok&&semantic.data.examined===2&&semantic.data.sources[0].title==='Fixture source'&&semantic.data.sources.every(s=>!Object.hasOwn(s,'body'))&&!Object.hasOwn(semantic.data,'embeddings');
                const indexedBefore=await window.samithLocal.knowledgeIndexState();
                let indexChecked=indexedBefore.ok&&indexedBefore.data.indexed.length===0;
                for(const s of sourcesBefore.ok?sourcesBefore.data.sources:[]){
                    const built=await window.samithLocal.knowledgeIndexBuild(s.id,s.revision);indexChecked=indexChecked&&built.ok;
                }
                const indexed=await window.samithLocal.knowledgeIndexSearch('policy change');
                indexChecked=indexChecked&&indexed.ok&&indexed.data.examined===2&&indexed.data.stale===0&&indexed.data.sources[0].title==='Fixture source'&&indexed.data.sources.every(s=>!Object.hasOwn(s,'body')&&!Object.hasOwn(s,'vectors')&&s.part===1&&s.parts===1);
                const row=sourcesBefore.data.sources.find(s=>s.title==='Second fixture');
                const cleared=await window.samithLocal.knowledgeIndexRemove(row.id,row.revision);
                indexChecked=indexChecked&&cleared.ok&&cleared.data.indexed.length===1;
                k('use-selection').click();
                const expectedDraft=['--- Source 1: "Fixture source" ---',excerpt,'','--- Source 2: "Second fixture" ---','Second reviewed excerpt'].join(String.fromCharCode(10));
                const pickedDraft=await waitFor(()=>!k('dialog').open&&prompt.value===expectedDraft&&document.getElementById('task-primary').value==='compare');
                const afterLibrary=await window.samithLocal.state();
                send.click();
                const comparisonSaved=await waitFor(()=>stop.hidden&&!prompt.value&&document.getElementById('messages').textContent.includes('Knowledge fixture result [L2] [L5]'));
                const afterComparison=await window.samithLocal.state();
                // Actual native renderer handles the larger file without network or filesystem IPC.
                const importReady=await waitFor(()=>!k('open').disabled);
                k('open').click();
                const importOpened=await waitFor(()=>k('dialog').open&&!k('title').disabled&&k('list').querySelectorAll('button').length===2);
                k('file-review').open=true;
                const fileText='A'.repeat(2400)+'B'.repeat(2400)+'ខ្មែរ 😀';
                const transfer=new DataTransfer();transfer.items.add(new File([fileText],'private-fixture.txt',{type:'text/plain'}));
                k('file-input').files=transfer.files;k('file-input').dispatchEvent(new Event('change',{bubbles:true}));
                const fileReviewed=await waitFor(()=>k('file-position').textContent.includes('File section 1 of 3')&&k('file-preview').textContent==='A'.repeat(2400));
                k('file-next').click();k('file-next').click();
                const thirdPreview=k('file-preview').textContent==='ខ្មែរ 😀';
                k('file-load').click();
                const draftImported=k('body').value==='ខ្មែរ 😀'&&k('title').value==='Imported excerpt 3/3';
                const priorSave=await window.samithLocal.knowledgeList('');
                k('save').click();
                const importedSaved=await waitFor(()=>k('list').querySelectorAll('button').length===3&&!k('use').disabled);
                const allSources=await window.samithLocal.knowledgeList('');
                const imported=allSources.ok&&allSources.data.sources.find(s=>s.title==='Imported excerpt 3/3');
                const importedDetail=imported?await window.samithLocal.knowledgeShow(imported.id):null;
                const pdfReviewTransfer=new DataTransfer();
                const pdfReviewBytes=Uint8Array.from(atob(${JSON.stringify(pdfReviewInput)}),c=>c.charCodeAt(0));
                pdfReviewTransfer.items.add(new File([pdfReviewBytes],'private-review.pdf',{type:'application/pdf'}));
                k('file-input').files=pdfReviewTransfer.files;k('file-input').dispatchEvent(new Event('change',{bubbles:true}));
                const pdfReviewReady=await waitFor(()=>k('file-position').textContent.includes('File section 1 of 4 · PDF page 1 · part 1/2')&&k('file-preview').textContent.includes('Entry 01'));
                k('file-next').click();const pdfPartTwo=k('file-position').textContent.includes('PDF page 1 · part 2/2');
                k('file-next').click();const pdfTextless=k('file-position').textContent.includes('PDF page 2')&&k('file-load').disabled&&k('file-preview').textContent.includes('No selectable text');
                k('file-next').click();const pdfFinal=k('file-position').textContent.includes('PDF page 3 · part 1/1')&&k('file-preview').textContent==='Final reviewed PDF page.';
                const afterPdfReview=await window.samithLocal.knowledgeList('');
                const pdfReviewChecked=pdfReviewReady&&pdfPartTwo&&pdfTextless&&pdfFinal&&afterPdfReview.ok&&afterPdfReview.data.sources.length===3&&k('body').value==='ខ្មែរ 😀';
                k('file-clear').click();const fileCleared=k('file-controls').hidden&&k('file-preview').textContent==='';
                // Image review uses browser-local bytes with no model or IPC transfer.
                k('image-review').open=true;
                const imageCanvas=document.createElement('canvas');imageCanvas.width=320;imageCanvas.height=120;
                const imageCtx=imageCanvas.getContext('2d');imageCtx.fillStyle='#fff';imageCtx.fillRect(0,0,320,120);imageCtx.fillStyle='#123c28';imageCtx.font='22px sans-serif';imageCtx.fillText('Synthetic image',10,45);
                const imageBlob=await new Promise(resolve=>imageCanvas.toBlob(resolve,'image/png'));
                const imageTransfer=new DataTransfer();imageTransfer.items.add(new File([imageBlob],'private-image.png',{type:'image/png'}));
                k('image-input').files=imageTransfer.files;k('image-input').dispatchEvent(new Event('change',{bubbles:true}));
                const imageReady=await waitFor(()=>!k('image-controls').hidden&&k('image-canvas').width===320);
                k('image-rotate').click();const rotated=k('image-canvas').width===120&&k('image-canvas').height===320;
                k('image-contrast').click();const contrast=k('image-contrast').getAttribute('aria-pressed')==='true';
                k('image-zoom').click();const zoom=k('image-zoom').getAttribute('aria-pressed')==='true';
                k('image-draft').click();const transcription=k('title').value==='Image transcription'&&!k('body').value&&k('save').disabled;
                k('body').value='Reviewed synthetic image';k('body').dispatchEvent(new Event('input'));
                k('image-clear').click();const imageCleared=k('image-controls').hidden&&k('image-canvas').width===1&&k('body').value==='Reviewed synthetic image';
                const imageAfter=await window.samithLocal.knowledgeList('');
                // Discard the unsaved draft via the normal UI before closing.
                k('title').value='';k('body').value='';k('title').dispatchEvent(new Event('input'));
                const ocrInputs=${JSON.stringify(ocrInputs)};
                let ocrChecked=true;
                for(const lang of ['eng','khm']){
                    k('image-review').open=true;
                    const content=Uint8Array.from(atob(ocrInputs[lang]),c=>c.charCodeAt(0)),transfer=new DataTransfer();
                    transfer.items.add(new File([content],'synthetic-'+lang+'.png',{type:'image/png'}));
                    k('image-input').files=transfer.files;k('image-input').dispatchEvent(new Event('change',{bubbles:true}));
                    const loaded=await waitFor(()=>!k('image-input').disabled&&k('image-canvas').width===1000);
                    k('ocr-language').value=lang;k('ocr-language').dispatchEvent(new Event('change',{bubbles:true}));k('ocr-start').click();
                    const recognized=await waitFor(()=>k('ocr-status').textContent.includes('Recognition complete')||k('ocr-status').dataset.error==='true',800);
                    const text=k('ocr-preview').textContent;
                    ocrChecked=ocrChecked&&loaded&&recognized&&(lang==='eng'?text.includes('Synthetic document review')&&text.includes('12 schools in March'):text.includes('សូមអរគុណ')&&text.includes('ភាសាខ្មែរ'));
                }
                k('ocr-start').click();k('ocr-cancel').click();
                ocrChecked=ocrChecked&&k('ocr-status').textContent==='OCR cancelled.'&&k('ocr-preview').textContent==='';
                // Rotate/invert a private synthetic negative JPEG, then explicitly recognize one line.
                const negSource=Uint8Array.from(atob(ocrInputs.eng),c=>c.charCodeAt(0));
                const negBitmap=await createImageBitmap(new Blob([negSource],{type:'image/png'})),negCanvas=document.createElement('canvas');
                negCanvas.width=100;negCanvas.height=1000;
                const negContext=negCanvas.getContext('2d');negContext.translate(0,1000);negContext.rotate(-Math.PI/2);negContext.filter='invert(1)';
                negContext.drawImage(negBitmap,0,0,1000,100,0,0,1000,100);negBitmap.close();
                const negBlob=await new Promise(resolve=>negCanvas.toBlob(resolve,'image/jpeg',0.82)),negFiles=new DataTransfer();
                negFiles.items.add(new File([negBlob],'negative-line.jpg',{type:'image/jpeg'}));negCanvas.width=1;negCanvas.height=1;
                k('image-input').files=negFiles.files;k('image-input').dispatchEvent(new Event('change',{bubbles:true}));
                const negReady=await waitFor(()=>!k('image-input').disabled&&k('image-canvas').width===100);
                k('image-rotate').click();k('quality-check').click();
                const originalMedian=Number(k('quality-original-median').textContent);
                const qualityOriginal=!k('quality-panel').hidden&&originalMedian<96&&k('quality-scope').textContent.includes('1000 × 100 px');
                k('image-invert').click();const qualityReset=k('quality-panel').hidden;
                k('quality-check').click();const qualityInverted=Number(k('quality-adjusted-median').textContent)>160;

                k('ocr-profile').value='line';k('ocr-profile').dispatchEvent(new Event('change',{bubbles:true}));
                k('ocr-language').value='eng';k('ocr-language').dispatchEvent(new Event('change',{bubbles:true}));k('ocr-start').click();
                const negRecognized=await waitFor(()=>k('ocr-status').textContent.includes('Recognition complete')||k('ocr-status').dataset.error==='true',800);
                ocrChecked=ocrChecked&&negReady&&qualityOriginal&&qualityReset&&qualityInverted&&negRecognized&&!k('quality-panel').hidden&&k('ocr-duration').textContent.includes(' ms')&&k('image-canvas').width===1000&&k('image-invert').getAttribute('aria-pressed')==='true'&&k('ocr-preview').textContent==='Synthetic document review';
                k('ocr-profile').value='page';k('ocr-profile').dispatchEvent(new Event('change',{bubbles:true}));
                ocrChecked=ocrChecked&&k('ocr-result').hidden;
                const ocrAfter=await window.samithLocal.knowledgeList('');
                ocrChecked=ocrChecked&&ocrAfter.ok&&ocrAfter.data.sources.length===3;
                k('image-clear').click();
                k('image-review').open=true;
                const scanBytes=Uint8Array.from(atob(${JSON.stringify(scanInput)}),c=>c.charCodeAt(0)),scanFiles=new DataTransfer();
                scanFiles.items.add(new File([scanBytes],'scan.pdf',{type:'application/pdf'}));
                k('image-input').files=scanFiles.files;k('image-input').dispatchEvent(new Event('change',{bubbles:true}));
                let scanChecked=await waitFor(()=>k('scan-position').textContent==='Scanned PDF page 1 of 3'&&k('image-canvas').width===2000,320);
                const stagedScanTexts=[];
                for(const lang of ['eng','khm']){
                    k('ocr-language').value=lang;k('ocr-language').dispatchEvent(new Event('change',{bubbles:true}));k('ocr-start').click();
                    const recognized=await waitFor(()=>k('ocr-status').textContent.includes('Recognition complete')||k('ocr-status').dataset.error==='true',800);
                    const recognizedText=k('ocr-preview').textContent;
                    scanChecked=scanChecked&&recognized&&(lang==='eng'?recognizedText.includes('Synthetic document review'):recognizedText.includes('សូមអរគុណ'));
                    const canStageScan=await waitFor(()=>!k('ocr-stage').disabled);
                    stagedScanTexts.push(recognizedText);k('ocr-stage').click();
                    scanChecked=scanChecked&&canStageScan&&k('ocr-stage').disabled&&k('stage-list').children.length===stagedScanTexts.length;

                    k('scan-next').click();
                    const ready=await waitFor(()=>k('image-status').textContent.includes(lang==='eng'?'Scan page ready':'not a supported simple image scan'),320);
                    scanChecked=scanChecked&&ready&&k('ocr-preview').textContent==='';
                }
                scanChecked=scanChecked&&k('image-canvas').width===1&&k('scan-position').textContent==='Scanned PDF page 3 of 3';
                const stageReady=await waitFor(()=>!k('stage-load').disabled);
                k('stage-list').children[1]?.querySelector('[data-stage-action="up"]').click();
                const stageOrder=k('stage-list').children[0]?.textContent.includes('Scanned PDF page 2');
                k('stage-load').click();
                scanChecked=scanChecked&&stageReady&&stageOrder&&k('stage-panel').hidden&&k('title').value==='Combined OCR review · 2'&&k('body').value===stagedScanTexts.reverse().join('\\n\\n');
                const reviewOriginal=k('body').value;k('reference').open=true;k('reference-capture').click();
                const referenceFixture=reviewOriginal.split('review').join('assessment');
                k('reference-input').value=referenceFixture;k('reference-input').dispatchEvent(new Event('input',{bubbles:true}));
                k('reference-run').click();
                const comparisonReady=k('reference-capture').disabled&&k('reference-baseline-preview').textContent===reviewOriginal&&k('reference-now-exact').textContent==='Differences found';
                k('correction').open=true;
                k('correction-find').value='review';k('correction-find').dispatchEvent(new Event('input',{bubbles:true}));
                k('correction-replace').value='assessment';k('correction-replace').dispatchEvent(new Event('input',{bubbles:true}));
                const correctionReady=k('correction-position').textContent.includes('Match 1 of 2')&&k('correction-preview').querySelector('mark')?.textContent==='review';
                k('correction-all').click();const reviewCorrected=k('body').value===reviewOriginal.split('review').join('assessment');
                const comparisonStale=k('reference-result').hidden;
                k('reference-run').click();
                const comparisonExact=k('reference-now-exact').textContent==='Exact normalized match'&&k('reference-before-exact').textContent==='Differences found';
                k('correction-undo').click();const reviewUndo=k('body').value===reviewOriginal;
                const comparisonUndo=k('reference-result').hidden;
                k('reference-clear').click();const comparisonCleared=k('reference-input').value===''&&k('reference-baseline-preview').textContent===''&&k('reference-run').disabled;
                scanChecked=scanChecked&&comparisonReady&&comparisonStale&&comparisonExact&&comparisonUndo&&comparisonCleared;
                k('correction-find').value='សូមអរគុណ';k('correction-find').dispatchEvent(new Event('input',{bubbles:true}));
                k('correction-replace').value='សួស្តី';k('correction-replace').dispatchEvent(new Event('input',{bubbles:true}));
                k('correction-one').click();const reviewKhmer=k('body').value===reviewOriginal.replace('សូមអរគុណ','សួស្តី');
                k('correction-undo').click();scanChecked=scanChecked&&correctionReady&&reviewCorrected&&reviewUndo&&reviewKhmer&&k('body').value===reviewOriginal;

                k('title').value='';k('body').value='';k('title').dispatchEvent(new Event('input'));

                k('scan-prev').click();scanChecked=(await waitFor(()=>k('image-status').textContent.includes('Scan page ready'),320))&&scanChecked;
                const colorBytes=Uint8Array.from(atob(${JSON.stringify(colorScanInput)}),c=>c.charCodeAt(0)),colorFiles=new DataTransfer();
                colorFiles.items.add(new File([colorBytes],'color-scan.pdf',{type:'application/pdf'}));
                k('image-input').files=colorFiles.files;k('image-input').dispatchEvent(new Event('change',{bubbles:true}));
                const colorReady=await waitFor(()=>k('scan-position').textContent==='Scanned PDF page 1 of 1'&&k('image-canvas').width===680&&k('image-canvas').height===2000,320);
                k('image-rotate').click();k('region-select').click();
                k('region-height').value='10';k('region-height').dispatchEvent(new Event('input',{bubbles:true}));
                const invalidRegion=!k('region-error').hidden&&k('region-apply').disabled&&k('ocr-start').disabled;
                k('region-height').value='200';k('region-height').dispatchEvent(new Event('input',{bubbles:true}));k('region-apply').click();
                const regionSelected=k('region-status').textContent==='Selected area · 2000 × 200 px (0, 0)';
                k('quality-check').click();const regionQuality=k('quality-scope').textContent==='Selected area · 2000 × 200 px · Sample 384 × 38';

                k('ocr-language').value='eng';k('ocr-language').dispatchEvent(new Event('change',{bubbles:true}));
                k('ocr-profile').value='line';k('ocr-profile').dispatchEvent(new Event('change',{bubbles:true}));k('ocr-start').click();
                const regionRecognized=await waitFor(()=>k('ocr-status').textContent.includes('Recognition complete')||k('ocr-status').dataset.error==='true',800);
                scanChecked=scanChecked&&colorReady&&invalidRegion&&regionSelected&&regionQuality&&regionRecognized&&k('ocr-preview').textContent==='Synthetic document review';
                k('region-clear').click();scanChecked=scanChecked&&k('region-status').hidden&&k('ocr-result').hidden&&k('quality-panel').hidden&&k('quality-original-range').textContent==='';
                k('image-clear').click();scanChecked=scanChecked&&k('scan-controls').hidden&&k('image-canvas').width===1;
                const scanAfter=await window.samithLocal.knowledgeList('');
                scanChecked=scanChecked&&scanAfter.ok&&scanAfter.data.sources.length===3;
                const imageChecked=scanChecked&&ocrChecked&&imageReady&&rotated&&contrast&&zoom&&transcription&&imageCleared&&imageAfter.ok&&imageAfter.data.sources.length===3;
                k('close').click();
                const fileChecked=imageChecked&&pdfReviewChecked&&importReady&&importOpened&&fileReviewed&&thirdPreview&&draftImported&&priorSave.ok&&priorSave.data.sources.length===2&&importedSaved&&importedDetail?.ok&&importedDetail.data.source.body==='ខ្មែរ 😀'&&fileCleared&&!k('dialog').open;
                let removed=true;
                for(const item of allSources.ok?allSources.data.sources:[]){const result=await window.samithLocal.knowledgeDelete(item.id,item.revision);removed=removed&&result.ok&&result.data.deleted;}
                const indexAfter=await window.samithLocal.knowledgeIndexState();
                const knowledgeChecked=fileChecked&&indexChecked&&indexAfter.ok&&indexAfter.data.indexed.length===0&&semanticChecked&&libraryOpened&&librarySaved&&libraryFound&&savedSource&&!Object.hasOwn(savedSource,'body')&&detail?.ok&&detail.data.source.body===excerpt&&libraryDraft&&reopened&&firstReady&&secondReady&&basketReady&&pickedDraft&&afterLibrary.ok&&afterLibrary.data.conversations.length===9&&comparisonSaved&&afterComparison.ok&&afterComparison.data.conversations.length===10&&afterComparison.data.conversations[0].messages[0].content.includes('L5: Second reviewed excerpt')&&removed;
                // Research reports use the same bounded local prompt and saved history.
                mode.value='document';mode.dispatchEvent(new Event('change'));
                primary.value='report';secondary.value='en';primary.dispatchEvent(new Event('change'));secondary.dispatchEvent(new Event('change'));
                prompt.value='Fixture document line one.\\nFixture document line two.';prompt.dispatchEvent(new Event('input'));
                const reportReady=await waitFor(()=>!send.disabled);
                send.click();
                const reportDone=await waitFor(()=>stop.hidden&&!prompt.value&&document.querySelector('.research-evidence summary')?.textContent.includes('(1)'));
                const reportState=await window.samithLocal.state();
                const reportDetails=document.querySelector('.research-evidence');
                const reportChecked=reportReady&&reportDone&&reportState.ok&&reportState.data.conversations.length===11&&reportState.data.conversations[0].messages[0].content.startsWith('Write a research report')&&reportDetails?.querySelectorAll(':scope > ul li').length===1&&reportDetails?.querySelector('.research-coverage')?.textContent.includes('1/2')&&reportDetails?.querySelector('.research-uncited li')?.value===2&&!document.querySelector('#export-format option[value="report-json"]').disabled;
                streamChecked=reportChecked&&knowledgeChecked&&workflowChecked&&ready&&partial&&completed&&stored.ok&&stored.data.conversations[0].messages.length===2&&canStop&&stopped&&final.ok&&final.data.conversations[0].messages.length===2&&tasksChecked&&taskState.ok&&taskState.data.conversations.length===5;
            }
            return {streamChecked,catalog:catalog.ok&&catalog.data.length===2,version:document.querySelector('.local-mode').textContent.includes('v0.0.1'),url:location.href,title:document.title,bridge:typeof window.samithLocal?.state==='function',require:typeof window.require,state:state.ok,system:system.ok,localCreated:saved.ok&&saved.data.conversations.length===1,themeChanged,khmer,khmerFont};
        })()`);
        if(app.getVersion()!=='0.0.1'||!result.version||!result.catalog||!result.streamChecked||result.url!==PAGE||result.title!=='Samith AI'||!result.bridge||result.require!=='undefined'||!result.state||!result.system||!result.localCreated||!result.themeChanged||!result.khmer||!result.khmerFont) throw new Error('Desktop smoke failed');
        console.log('SAMITH_DESKTOP_SMOKE_OK');app.exit(0);
    }
}
if(single){
    app.on('second-instance',()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();}});
    app.whenReady().then(async()=>{
        history=new History(app.getPath('userData'));
        try{await history.load();}catch{storageAvailable=false;}
        knowledge=new Knowledge(app.getPath('userData'));
        try{await knowledge.load();}catch{/* Knowledge fails closed independently; do not rewrite its data. */}
        session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
        session.defaultSession.setPermissionCheckHandler(()=>false);
        // Explicitly deny all renderer-initiated network requests in addition to CSP.
        // The bounded Node loopback adapter is not routed through Chromium's session.
        session.defaultSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:/^(?:https?|wss?):/i.test(details.url)}));
        protocol.handle('samith',async request=>{
            const url=new URL(request.url);
            if(url.host!=='workspace'||!ASSETS.has(url.pathname)||url.search||request.method!=='GET') return new Response('Not found',{status:404});
            const response=await net.fetch(pathToFileURL(path.join(__dirname,'renderer',url.pathname.slice(1))).href);
            const headers=new Headers(response.headers);headers.set('Content-Security-Policy',url.pathname==='/ocr-worker.js'?OCR_CSP:CSP);headers.set('X-Content-Type-Options','nosniff');
            if(url.pathname.endsWith('.woff2'))headers.set('Content-Type','font/woff2');
            if(url.pathname.endsWith('.js'))headers.set('Content-Type','text/javascript; charset=utf-8');
            return new Response(response.body,{status:response.status,headers});
        });
        installHandlers();
        await createWindow();
        app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow().catch(()=>app.exit(1));});
    }).catch(()=>{console.error('Samith AI desktop initialization failed');app.exit(1);});
    app.on('window-all-closed',()=>{if(process.platform!=='darwin'||smoke)app.quit();});
}
