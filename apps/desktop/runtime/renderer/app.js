(() => {
'use strict';
const api=window.samithLocal, $=id=>document.getElementById(id), root=document.documentElement;
const copy={
 en:{newChat:'New chat',assistant:'AI Assistant',modelManager:'Model manager',history:'Recent conversations',localMode:'Local workspace',notSignedIn:'No account required',setup:'Local AI setup',selectModel:'Select local model',checking:'Checking engine…',language:'Language',greeting:'What would you like to work on?',intro:'Create, learn and solve problems with local AI.',write:'Write & create',code:'Build & code',translate:'Translate Khmer',learn:'Explore a topic',message:'Message',placeholder:'Ask Samith AI anything…',localOllama:'Local Ollama',send:'Send',privacy:'Chat history stays on this computer. Use a local-only Ollama daemon. No automatic sync.',rename:'Rename',delete:'Delete',modelIntro:'Installed models on this computer.',refresh:'Refresh models',system:'This computer',setupHint:'Install Ollama and a reviewed local model first. Enable local-only mode and restart the Ollama daemon before using chat.',instructions:'View instructions',setup1:'Install official Ollama on this computer (ollama.com/download).',setup2:'Disable Ollama cloud features using server.json or OLLAMA_NO_CLOUD=1; restart and verify local-only mode.',setup3:'Use Ollama’s official tooling to install a reviewed local model. Refresh the model list in Samith AI.',setupNote:'Samith AI uses only the local address 127.0.0.1:11434. It never needs access to the Samith AI website. This preview does not install models automatically.',ready:'Local engine ready',empty:'No local models',unavailable:'Ollama unavailable',model:'Model unavailable or not a supported local chat model.',busy:'A request is already running.',invalid:'Invalid or too-long message.',storage:'Local history is unavailable. No data was overwritten.',limit:'Local history limit reached. Start a new chat or delete an old one.',untitled:'New conversation',you:'You',reply:'Samith AI',working:'Generating locally…',renamePrompt:'Conversation name',deleteConfirm:'Delete this local conversation?',toggle:'Toggle sidebar',theme:'Switch light or dark mode',close:'Close',writePrompt:'Help me write clearly about ',codePrompt:'Help me plan and implement ',translatePrompt:'Translate the following into natural Khmer: ',learnPrompt:'Teach me about ',noModels:'No compatible local models were reported by the daemon. Follow setup instructions.',modelError:'Start Ollama locally and refresh models.',select:'Select',error:'The request failed. Try again.',ram:'GB RAM'},
 km:{newChat:'ការសន្ទនាថ្មី',assistant:'ជំនួយការ AI',modelManager:'គ្រប់គ្រងគំរូ',history:'ការសន្ទនាថ្មីៗ',localMode:'កន្លែងធ្វើការក្នុងម៉ាស៊ីន',notSignedIn:'មិនត្រូវការគណនី',setup:'ដំឡើង AI ក្នុងម៉ាស៊ីន',selectModel:'ជ្រើសរើសគំរូ',checking:'កំពុងពិនិត្យ…',language:'ភាសា',greeting:'តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?',intro:'បង្កើត រៀន និងដោះស្រាយបញ្ហាជាមួយ AI ក្នុងម៉ាស៊ីន។',write:'សរសេរ និងបង្កើត',code:'បង្កើត និងសរសេរកូដ',translate:'បកប្រែជាភាសាខ្មែរ',learn:'ស្វែងយល់ពីប្រធានបទ',message:'សារ',placeholder:'សួរ Samith AI…',localOllama:'Ollama ក្នុងម៉ាស៊ីន',send:'ផ្ញើ',privacy:'ការសន្ទនារក្សាទុកក្នុងកុំព្យូទ័រនេះ។ ប្រើ Ollama ក្នុងម៉ាស៊ីនតែប៉ុណ្ណោះ។ គ្មានការធ្វើសមកាលកម្មស្វ័យប្រវត្តិ។',rename:'ប្ដូរឈ្មោះ',delete:'លុប',modelIntro:'គំរូដែលបានដំឡើងក្នុងកុំព្យូទ័រនេះ។',refresh:'ធ្វើបច្ចុប្បន្នភាពគំរូ',system:'កុំព្យូទ័រនេះ',setupHint:'ដំឡើង Ollama និងគំរូដែលបានពិនិត្យជាមុន។ បិទមុខងារ Cloud រួចចាប់ផ្តើម Ollama ឡើងវិញ។',instructions:'មើលការណែនាំ',setup1:'ដំឡើង Ollama ផ្លូវការក្នុងកុំព្យូទ័រនេះ (ollama.com/download)។',setup2:'បិទមុខងារ Cloud តាម server.json ឬ OLLAMA_NO_CLOUD=1 រួចចាប់ផ្តើម Ollama ឡើងវិញ និងផ្ទៀងផ្ទាត់។',setup3:'ប្រើឧបករណ៍ Ollama ផ្លូវការដើម្បីដំឡើងគំរូក្នុងម៉ាស៊ីន រួចធ្វើបច្ចុប្បន្នភាពបញ្ជី។',setupNote:'Samith AI ប្រើតែអាសយដ្ឋានក្នុងម៉ាស៊ីន 127.0.0.1:11434។ មិនត្រូវការគេហទំព័រ Samith AI ទេ។ កំណែសាកល្បងនេះមិនដំឡើងគំរូដោយស្វ័យប្រវត្តិទេ។',ready:'AI ក្នុងម៉ាស៊ីនរួចរាល់',empty:'គ្មានគំរូក្នុងម៉ាស៊ីន',unavailable:'Ollama មិនអាចប្រើបាន',model:'គំរូមិនអាចប្រើបាន។',busy:'សំណើកំពុងដំណើរការ។',invalid:'សារមិនត្រឹមត្រូវ ឬវែងពេក។',storage:'មិនអាចអានការសន្ទនាក្នុងម៉ាស៊ីន។ ទិន្នន័យមិនត្រូវបានសរសេរជាន់ទេ។',limit:'ដល់កម្រិតផ្ទុក។ សូមចាប់ផ្ដើមការសន្ទនាថ្មី ឬលុបចាស់។',untitled:'ការសន្ទនាថ្មី',you:'អ្នក',reply:'Samith AI',working:'កំពុងបង្កើតចម្លើយក្នុងម៉ាស៊ីន…',renamePrompt:'ឈ្មោះការសន្ទនា',deleteConfirm:'លុបការសន្ទនានេះ?',toggle:'បិទ ឬបើកម៉ឺនុយ',theme:'ប្ដូររបៀបពន្លឺ ឬងងឹត',close:'បិទ',writePrompt:'ជួយខ្ញុំសរសេរអំពី ',codePrompt:'ជួយខ្ញុំរៀបចំផែនការ និងបង្កើត ',translatePrompt:'សូមបកប្រែអត្ថបទខាងក្រោមជាភាសាខ្មែរ៖ ',learnPrompt:'សូមបង្រៀនខ្ញុំអំពី ',noModels:'មិនមានគំរូក្នុងម៉ាស៊ីន។ សូមអនុវត្តតាមការណែនាំ។',modelError:'ចាប់ផ្ដើម Ollama ក្នុងម៉ាស៊ីន រួចធ្វើបច្ចុប្បន្នភាពគំរូ។',select:'ជ្រើសរើស',error:'សំណើបរាជ័យ។ សូមសាកល្បងម្ដងទៀត។',ram:'GB RAM'}
};
const getPref=(key)=>{try{return localStorage.getItem(key)}catch{return null}};
const setPref=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let lang=getPref('samith-lang')==='km'?'km':'en', modelList=[],selectedModel='', state={conversations:[],selectedId:null}, working=false, loading=false, storage=true, view='chat', engine='checking', systemInfo=null, noticeKey='',noticeError=false;
const t=key=>copy[lang][key]??copy.en[key]??key;
const chat=()=>state.conversations.find(c=>c.id===state.selectedId);
const narrow=matchMedia('(max-width:700px)');
const collapse=v=>{$('workspace').dataset.collapsed=String(v);$('sidebar-toggle').setAttribute('aria-expanded',String(!v));};
collapse(narrow.matches);narrow.addEventListener('change',e=>collapse(e.matches));
$('sidebar-toggle').addEventListener('click',()=>collapse($('workspace').dataset.collapsed!=='true'));
const theme=v=>{root.dataset.theme=v;$('theme').setAttribute('aria-pressed',String(v==='dark'));};
theme(getPref('samith-theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('theme').addEventListener('click',()=>{const v=root.dataset.theme==='dark'?'light':'dark';theme(v);setPref('samith-theme',v);});
function setNotice(key,error=false){noticeKey=key;noticeError=error;$('notice').textContent=key?t(key):'';$('notice').dataset.error=String(error);}
function error(key){setNotice(key==='unavailable'?'modelError':key||'error',true);}
function sync(){
 $('send').disabled=working||loading||!storage||!selectedModel||!$('prompt').value.trim();
 $('prompt').readOnly=working||!storage;
 for(const id of ['new','rename','delete']) $(id).disabled=working||!storage;
 $('model').disabled=working||loading||!modelList.length;$('refresh').disabled=working||loading;
 $('history').querySelectorAll('button').forEach(b=>b.disabled=working||!storage);
}
function setView(next){
 view=next;$('chat-panel').hidden=next!=='chat';$('models-panel').hidden=next!=='models';
 for(const [id,active] of [['assistant-nav',next==='chat'],['models-nav',next==='models']]){
   $(id).classList.toggle('selected',active);if(active)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
 }
 if(narrow.matches) collapse(true);
}
$('assistant-nav').addEventListener('click',()=>setView('chat'));
$('models-nav').addEventListener('click',()=>{setView('models');if(!modelList.length&&!working)refreshModels();});
for(const id of ['setup','setup-models'])$(id).addEventListener('click',()=>$('setup-dialog').showModal());
$('close-setup').addEventListener('click',()=>$('setup-dialog').close());
function applyLanguage(){
 root.lang=lang;$('language').value=lang;
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 $('prompt').placeholder=t('placeholder');$('sidebar-toggle').setAttribute('aria-label',t('toggle'));$('theme').setAttribute('aria-label',t('theme'));$('close-setup').setAttribute('aria-label',t('close'));
 renderHistory();renderChat();renderModels();setNotice(noticeKey,noticeError);sync();
}
$('language').addEventListener('change',()=>{lang=$('language').value;setPref('samith-lang',lang);applyLanguage();});
function renderHistory(){
 const list=$('history');list.replaceChildren();
 for(const c of state.conversations){
   const button=document.createElement('button');button.type='button';button.className='chat-item';button.classList.toggle('selected',c.id===state.selectedId);button.textContent=c.title||t('untitled');button.title=button.textContent;
   button.addEventListener('click',async()=>{if(await change(()=>api.selectChat(c.id))){$('prompt').value='';sync();setView('chat');}});list.append(button);
 }
}
function renderChat(pending){
 const current=chat(), messages=[...(current?.messages??[]),...(pending?[{role:'user',content:pending}]:[])];
 $('chat-tools').hidden=!current;$('chat-title').textContent=current?.title||t('untitled');
 $('welcome').hidden=messages.length>0;$('messages').hidden=messages.length===0;$('messages').replaceChildren();
 for(const message of messages){
   const el=document.createElement('article');el.className='message';el.dataset.role=message.role;
   const label=document.createElement('strong'),body=document.createElement('p');
   label.textContent=t(message.role==='user'?'you':'reply');body.textContent=message.content;
   el.append(label,body);$('messages').append(el);
 }
 $('content').scrollTop=$('content').scrollHeight;
}
function renderModels(){
 $('engine-status').dataset.state=engine==='ready'?'ready':engine==='checking'?'checking':'error';
 $('engine-label').textContent=t(engine);
 const select=$('model');select.replaceChildren(new Option(t('selectModel'),''));
 for(const m of modelList)select.add(new Option(m.name,m.name));
 select.value=selectedModel;
 $('model-list').replaceChildren();
 for(const m of modelList){
   const row=document.createElement('div');row.className='model-row';
   const label=document.createElement('strong'),size=document.createElement('small'),button=document.createElement('button');
   label.textContent=m.name;size.textContent=(m.size/1024**3).toFixed(1)+' GB';button.className='secondary';button.textContent=t('select');button.type='button';button.disabled=working;
   button.addEventListener('click',()=>{if(working)return;selectedModel=m.name;renderModels();setView('chat');sync()});
   row.append(label,size,button);$('model-list').append(row);
 }
 $('model-note').textContent=engine==='empty'?t('noModels'):engine==='unavailable'?t('modelError'):'';
 $('system-value').textContent=systemInfo?`${systemInfo.platform==='darwin'?'macOS':systemInfo.platform==='win32'?'Windows':systemInfo.platform} · ${systemInfo.arch} · ${systemInfo.ramGiB} ${t('ram')}`:'—';
}
let modelEvent=0;
async function refreshModels(){
 if(loading||working)return;loading=true;const sequence=++modelEvent;engine='checking';renderModels();sync();
 try{
   const result=await api.models();if(sequence!==modelEvent)return;
   modelList=result.ok?result.data:[];selectedModel=modelList.some(m=>m.name===selectedModel)?selectedModel:(modelList[0]?.name??'');engine=result.ok?(modelList.length?'ready':'empty'):'unavailable';
 }catch{modelList=[];selectedModel='';engine='unavailable';}
 finally{loading=false;renderModels();sync();}
}
$('refresh').addEventListener('click',refreshModels);
$('model').addEventListener('change',e=>{selectedModel=e.target.value;sync();});
async function change(operation){
 if(working||!storage)return false;working=true;sync();setNotice('');
 try{const result=await operation();if(!result.ok){error(result.error);return false;}state=result.data;renderHistory();renderChat();return true;}
 catch{error('error');return false;}finally{working=false;sync();}
}
$('new').addEventListener('click',async()=>{if(await change(()=>api.newChat())){$('prompt').value='';setView('chat');$('prompt').focus();}});
$('rename').addEventListener('click',async()=>{
 const current=chat();if(!current)return;
 // In-window dialog rather than navigator prompt (which Electron may disable).
 const dialog=document.createElement('dialog'),label=document.createElement('label'),input=document.createElement('input'),buttons=document.createElement('div'),cancel=document.createElement('button'),save=document.createElement('button');
 label.textContent=t('renamePrompt');input.value=current.title||t('untitled');input.maxLength=100;label.append(input);cancel.textContent=t('close');save.textContent=t('rename');cancel.type=save.type='button';cancel.className='secondary';save.className='secondary';buttons.append(cancel,save);dialog.append(label,buttons);document.body.append(dialog);
 const close=()=>{dialog.close();dialog.remove()};cancel.addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});save.addEventListener('click',async()=>{const value=input.value.trim();if(!value)return;close();await change(()=>api.renameChat(current.id,value));});dialog.showModal();input.focus();input.select();
});
$('delete').addEventListener('click',async()=>{
 const current=chat();if(!current)return;
 if(window.confirm(t('deleteConfirm'))&&await change(()=>api.deleteChat(current.id))){$('prompt').value='';sync();}
});
document.querySelectorAll('[data-starter]').forEach(b=>b.addEventListener('click',()=>{if(!working&&storage){$('prompt').value=t(b.dataset.starter+'Prompt');sync();$('prompt').focus();}}));
$('prompt').addEventListener('input',sync);
$('composer').addEventListener('submit',async e=>{
 e.preventDefault();const prompt=$('prompt').value.trim(),model=selectedModel;
 if(working||loading||!storage||!prompt||!model)return;
 working=true;sync();setNotice('working');
 try{
   if(!chat()){const created=await api.newChat();if(!created.ok){error(created.error);return;}state=created.data;renderHistory();}
   renderChat(prompt);
   const result=await api.send(state.selectedId,model,prompt);
   if(!result.ok){error(result.error);return;}
   state=result.data;$('prompt').value='';setNotice('');
 }catch{error('error');}
 finally{working=false;renderHistory();renderChat();sync();$('prompt').focus();}
});
(async()=>{
 applyLanguage();
 try{const result=await api.state();if(result.ok){state=result.data;renderHistory();renderChat();}else{storage=false;error('storage');}const sys=await api.system();if(sys.ok)systemInfo=sys.data;}
 catch{storage=false;error('storage');}
 sync();await refreshModels();
})();
})();
