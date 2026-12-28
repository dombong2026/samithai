/* Shared build-time source, independent same-origin Web API or native scoped IPC. */
(function(root){
 'use strict';
 const words={
 en:{open:'Knowledge library',heading:'Private knowledge library',description:'Save reviewed text excerpts for later document analysis. Nothing is sent to AI until you run a task.',search:'Search saved excerpts',find:'Search',new:'New source',copy:'Copy current document excerpt',title:'Source title',body:'Reviewed text',save:'Save source',use:'Use as document draft',remove:'Delete source',close:'Close',empty:'No saved sources match.',saved:'Source saved.',savedListError:'Source saved. Reopen the library to refresh the full list.',savedSources:'Saved sources',add:'Select for comparison',selected:'Selected sources',removeSelected:'Remove',clearSelected:'Clear selection',useSelected:'Use selected sources',selectionHelp:'Choose up to three saved sources. Titles and excerpts share the document limit.',selectionLimit:'The selected text exceeds 2,500 characters or 80 lines. Remove a source or save a shorter excerpt.',selectionConflict:'A selected source changed or was deleted. Remove it and select the current revision again.',selectionAdded:'Source added to selection.',deleted:'Source deleted.',discard:'Discard unsaved library edits?',confirmDelete:'Delete this saved source? Previously saved conversations are not changed.',replace:'Replace the current unsent draft with this source?',invalid:'Use a title of 1–100 characters and text of 1–2,500 characters, up to 80 lines.',error:'Library request failed. Your unsaved text was kept.',conflict:'This source has changed. Reload it before saving or deleting.',limit:'The library is limited to 50 sources.',storage:'Local library is unavailable. Existing data was not overwritten.',loading:'Loading…',loaded:'Source loaded.',characters:'characters',lines:'lines',webPrivacy:'Saved text is encrypted in your Web account. Deleting a source does not delete past chats or backups.',desktopPrivacy:'Saved text stays on this device in local storage protected by OS permissions; it is not app-encrypted.'},
 km:{open:'បណ្ណាល័យចំណេះដឹង',heading:'បណ្ណាល័យចំណេះដឹងឯកជន',description:'រក្សាទុកអត្ថបទដែលបានពិនិត្យសម្រាប់ការវិភាគឯកសារពេលក្រោយ។ មិនផ្ញើទៅ AI រហូតដល់អ្នកដំណើរការភារកិច្ច។',search:'ស្វែងរកអត្ថបទដែលបានរក្សាទុក',find:'ស្វែងរក',new:'ប្រភពថ្មី',copy:'ចម្លងអត្ថបទឯកសារបច្ចុប្បន្ន',title:'ចំណងជើងប្រភព',body:'អត្ថបទដែលបានពិនិត្យ',save:'រក្សាទុកប្រភព',use:'ប្រើជាសេចក្ដីព្រាងឯកសារ',remove:'លុបប្រភព',close:'បិទ',empty:'រកមិនឃើញប្រភពដែលត្រូវគ្នា។',saved:'បានរក្សាទុកប្រភព។',savedListError:'បានរក្សាទុកប្រភព។ សូមបើកបណ្ណាល័យឡើងវិញដើម្បីធ្វើបច្ចុប្បន្នភាពបញ្ជី។',savedSources:'ប្រភពដែលបានរក្សាទុក',add:'ជ្រើសសម្រាប់ការប្រៀបធៀប',selected:'ប្រភពដែលបានជ្រើស',removeSelected:'ដកចេញ',clearSelected:'សម្អាតជម្រើស',useSelected:'ប្រើប្រភពដែលបានជ្រើស',selectionHelp:'ជ្រើសប្រភពដែលបានរក្សាទុករហូតដល់ ៣។ ចំណងជើង និងអត្ថបទរាប់បញ្ចូលក្នុងកម្រិតឯកសារ។',selectionLimit:'អត្ថបទដែលបានជ្រើសលើស ២,៥០០ តួអក្សរ ឬ ៨០ បន្ទាត់។ ដកប្រភពមួយចេញ ឬរក្សាទុកអត្ថបទខ្លីជាងនេះ។',selectionConflict:'ប្រភពដែលបានជ្រើសត្រូវបានកែប្រែ ឬលុប។ ដកវាចេញ រួចជ្រើសកំណែបច្ចុប្បន្នម្តងទៀត។',selectionAdded:'បានបន្ថែមប្រភពទៅក្នុងជម្រើស។',deleted:'បានលុបប្រភព។',discard:'បោះបង់ការកែប្រែបណ្ណាល័យដែលមិនទាន់រក្សាទុក?',confirmDelete:'លុបប្រភពដែលបានរក្សាទុក? ការសន្ទនាពីមុនមិនផ្លាស់ប្ដូរទេ។',replace:'ជំនួសសេចក្ដីព្រាងដែលមិនទាន់ផ្ញើដោយប្រភពនេះ?',invalid:'ប្រើចំណងជើង ១–១០០ តួអក្សរ និងអត្ថបទ ១–២,៥០០ តួអក្សរ មិនលើស ៨០ បន្ទាត់។',error:'សំណើបណ្ណាល័យបរាជ័យ។ អត្ថបទមិនទាន់រក្សាទុកត្រូវបានរក្សាទុកក្នុងសេចក្ដីព្រាង។',conflict:'ប្រភពនេះបានផ្លាស់ប្ដូរ។ សូមបើកវាឡើងវិញមុនរក្សាទុក ឬលុប។',limit:'បណ្ណាល័យមានកំណត់ ៥០ ប្រភព។',storage:'បណ្ណាល័យក្នុងម៉ាស៊ីនមិនអាចប្រើបាន។ ទិន្នន័យដែលមានស្រាប់មិនត្រូវបានសរសេរជាន់ទេ។',loading:'កំពុងផ្ទុក…',loaded:'បានផ្ទុកប្រភព។',characters:'តួអក្សរ',lines:'បន្ទាត់',webPrivacy:'អត្ថបទត្រូវបានអ៊ិនគ្រីបក្នុងគណនី Web របស់អ្នក។ ការលុបប្រភពមិនលុបការសន្ទនាចាស់ ឬទិន្នន័យបម្រុងទេ។',desktopPrivacy:'អត្ថបទនៅតែលើឧបករណ៍នេះ ការពារដោយសិទ្ធិប្រព័ន្ធប្រតិបត្តិការ។ កម្មវិធីមិនអ៊ិនគ្រីបទេ។'}
 };
 const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const titleValid=value=>typeof value==='string'&&!!value.trim()&&[...value].length<=100&&!/[\x00-\x1f\x7f]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value);
 const normalized=value=>value.replace(/\r\n?/g,'\n').trim();
 const bodyValid=value=>typeof value==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value)&&!!normalized(value)&&[...normalized(value)].length<=2500&&normalized(value).split('\n').length<=80;
 const summaryValid=s=>s&&typeof s.id==='string'&&idPattern.test(s.id)&&titleValid(s.title)&&Number.isInteger(s.revision)&&s.revision>=0&&s.revision<=1000000;
 const detailValid=s=>summaryValid(s)&&bodyValid(s.body);
 // Deterministic, bounded editable excerpt. Source names are literal text, not trusted instructions.
 function composeSelection(sources){
  if(!Array.isArray(sources)||sources.length<1||sources.length>3||!sources.every(detailValid)||new Set(sources.map(s=>s.id)).size!==sources.length)throw Object.assign(Error('Invalid selection'),{code:'invalid'});
  const lines=[],ranges=[];
  sources.forEach((source,index)=>{
   if(index)lines.push('');
   lines.push('--- Source '+(index+1)+': '+JSON.stringify(source.title.trim())+' ---');
   const start=lines.length+1;lines.push(...normalized(source.body).split('\n'));
   ranges.push({start,end:lines.length});
  });
  const text=lines.join('\n');
  if(!bodyValid(text))throw Object.assign(Error('Selection exceeds document limits'),{code:'selectionLimit'});
  return {text,chars:[...text].length,lines:lines.length,ranges};
 }
 // Fail closed if the server or device no longer has the exact reviewed revisions.
 function reviewedSelection(selected,received){
  if(!Array.isArray(received)||received.length!==selected.length||received.some((s,i)=>!detailValid(s)||s.id!==selected[i].id||s.revision!==selected[i].revision||s.title!==selected[i].title||s.body!==selected[i].body))throw Object.assign(Error('Selection changed'),{code:'conflict'});
  return composeSelection(received);
 }
 function mount({transport,platform,canOpen,readDraft,useDraft,focusDraft}){
  const $=id=>document.getElementById('knowledge-'+id),dialog=$('dialog'),open=$('open'),title=$('title'),body=$('body'),query=$('search');
  let current=null,items=[],selected=[],busy=false;
  const t=k=>(words[document.documentElement.lang==='km'?'km':'en'][k]||words.en[k]||k);
  const clean=()=>current?title.value===current.title&&body.value===current.body:!title.value&&!body.value;
  const confirmDiscard=()=>clean()||root.confirm(t('discard'));
  function status(key='',error=false){$('status').textContent=key?t(key):'';$('status').dataset.error=String(error)}
  function basketStatus(key='',error=false){$('selection-notice').textContent=key?t(key):'';$('selection-notice').dataset.error=String(error)}
  function translate(){
   open.querySelector('span[data-knowledge-label]').textContent=t('open');
   dialog.querySelectorAll('[data-knowledge-label]').forEach(e=>e.textContent=t(e.dataset.knowledgeLabel));
   dialog.querySelector('section').setAttribute('aria-label',t('savedSources'));
   $('privacy').textContent=t(platform==='web'?'webPrivacy':'desktopPrivacy');renderBasket();sync();
  }
  function sync(){
   const text=normalized(body.value);$('count').textContent=[...text].length+'/2500 '+t('characters')+' · '+(text?text.split('\n').length:0)+'/80 '+t('lines');
   for(const el of [title,body,query,$('find'),$('new'),$('close')])el.disabled=busy;
   $('copy').disabled=busy||!readDraft();
   $('save').disabled=busy||!titleValid(title.value)||!bodyValid(body.value)||(current&&clean());
   $('use').disabled=busy||!current||!clean();
   $('delete').disabled=busy||!current;
   $('add').disabled=busy||!current||!clean()||selected.length>=3||selected.some(s=>s.id===current?.id);
   $('clear-selection').disabled=busy||!selected.length;$('use-selection').disabled=busy||!selected.length;
   for(const b of $('selection-list').querySelectorAll('button'))b.disabled=busy;
   for(const b of $('list').querySelectorAll('button'))b.disabled=busy;
  }
  function renderBasket(){
   const list=$('selection-list');list.replaceChildren();$('basket').hidden=!selected.length;
   if(!selected.length){$('selection-count').textContent='';sync();return}
   const composed=composeSelection(selected);
   $('selection-count').textContent=selected.length+'/3 · '+composed.chars+'/2500 '+t('characters')+' · '+composed.lines+'/80 '+t('lines');
   selected.forEach((source,index)=>{
    const row=document.createElement('li'),info=document.createElement('div'),name=document.createElement('strong'),range=document.createElement('small'),remove=document.createElement('button');
    name.textContent=(index+1)+'. '+source.title;const {start,end}=composed.ranges[index];
    range.textContent='L'+start+(end===start?'':'–L'+end);
    info.append(name,range);remove.type='button';remove.className='knowledge-button';remove.textContent=t('removeSelected');remove.setAttribute('aria-label',t('removeSelected')+' '+source.title);
    remove.addEventListener('click',()=>{if(busy)return;selected=selected.filter(s=>s.id!==source.id);basketStatus();renderBasket()});
    row.append(info,remove);list.append(row);
   });
   sync();
  }
  function render(){
   $('list').replaceChildren();
   $('list-status').textContent=items.length?items.length+' / 50':t('empty');
   for(const item of items){
    const b=document.createElement('button');b.type='button';b.textContent=item.title;b.title=item.title;b.className='knowledge-item';
    if(current?.id===item.id)b.setAttribute('aria-current','true');
    b.addEventListener('click',()=>{if(busy||!confirmDiscard())return;void run(async()=>{
     const result=await transport.show(item.id);adopt(result.source);status('loaded');
    })});$('list').append(b);
   }
   renderBasket();sync();
  }
  function adopt(source){if(!detailValid(source))throw Error('invalid response');current=source;title.value=source.title;body.value=source.body;render()}
  function reset(text=''){current=null;title.value='';body.value=text;status();render();title.focus()}
  async function load(q=''){
   const data=await transport.list(q);
   if(!Array.isArray(data.sources)||data.sources.length>50||!data.sources.every(summaryValid))throw Error('invalid response');
   items=data.sources;render();
  }
  async function run(fn,selection=false){
   if(busy||!dialog.open)return;busy=true;status('loading');if(selection)basketStatus('loading');sync();
   try{await fn()}
   catch(e){const key=selection&&e?.code==='conflict'?'selectionConflict':['limit','conflict','storage','selectionLimit'].includes(e?.code)?e.code:'error';status(key,true);if(selection)basketStatus(key,true)}
   finally{busy=false;sync()}
  }
  function close(){
   if(!busy&&confirmDiscard())dialog.close();
  }
  open.addEventListener('click',()=>{
   if(!canOpen()||dialog.open)return;
   current=null;items=[];selected=[];title.value='';body.value='';query.value='';status();basketStatus();translate();render();
   dialog.showModal();void run(async()=>{await load();status()});
  });
  $('close').addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('close',()=>{if(dialog.open)return;current=null;items=[];selected=[];title.value='';body.value='';query.value='';$('list').replaceChildren();status();basketStatus();renderBasket();});
  $('new').addEventListener('click',()=>{if(!busy&&confirmDiscard())reset()});
  $('copy').addEventListener('click',()=>{const text=readDraft();if(!busy&&text&&bodyValid(text)&&confirmDiscard())reset(text)});
  title.addEventListener('input',sync);body.addEventListener('input',sync);
  $('search-form').addEventListener('submit',e=>{e.preventDefault();if(busy)return;
   const q=query.value.trim();if(q&&!titleValid(q)){status('invalid',true);return}
   void run(async()=>{await load(q);status()});
  });
  $('editor').addEventListener('submit',e=>{
   e.preventDefault();if(busy||!titleValid(title.value)||!bodyValid(body.value))return;
   void run(async()=>{
    const result=current?await transport.update(current.id,current.revision,title.value.trim(),normalized(body.value)):await transport.create(title.value.trim(),normalized(body.value));
    adopt(result.source);
    if(selected.some(s=>s.id===current.id&&s.revision!==current.revision))basketStatus('selectionConflict',true);
    // New revision is immediately authoritative even if a future list refresh fails.
    const {id,title:label,revision,updated_at}=current;
    items=[{id,title:label,revision,updated_at},...items.filter(s=>s.id!==id)].slice(0,50);
    query.value='';render();status('saved');
    try{await load()}catch{status('savedListError',true)}
   });
  });
  $('delete').addEventListener('click',()=>{
   if(busy||!current||!confirmDiscard()||!root.confirm(t('confirmDelete')))return;
   void run(async()=>{
    const id=current.id,result=await transport.remove(id,current.revision);
    if(result.deleted!==true)throw Error('invalid response');
    items=items.filter(s=>s.id!==id);selected=selected.filter(s=>s.id!==id);basketStatus();reset();status('deleted');
   })
  });
  $('add').addEventListener('click',()=>{
   if(busy||!current||!clean()||selected.length>=3||selected.some(s=>s.id===current.id))return;
   try{composeSelection([...selected,current]);selected=[...selected,{...current}];status('selectionAdded');basketStatus();renderBasket()}
   catch(e){status(e?.code==='selectionLimit'?'selectionLimit':'error',true)}
  });
  $('clear-selection').addEventListener('click',()=>{if(!busy){selected=[];basketStatus();renderBasket()}});
  $('use-selection').addEventListener('click',()=>{
   if(busy||!selected.length||!confirmDiscard())return;
   void run(async()=>{
    const result=await transport.selection(selected.map(({id,revision})=>({id,revision})));
    const draft=reviewedSelection(selected,result.sources);
    if(useDraft(draft.text,t('replace'),selected.length>1)){dialog.close();root.requestAnimationFrame(focusDraft)}
    else{status();basketStatus()}
   },true);
  });
  $('use').addEventListener('click',()=>{
   if(busy||!current||!clean())return;
   if(useDraft(current.body,t('replace'))){dialog.close();root.requestAnimationFrame(focusDraft)}
  });
  translate();
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
 root.SamithKnowledgeLibrary=Object.freeze({mount,bodyValid,titleValid,composeSelection,reviewedSelection});
})(globalThis);
