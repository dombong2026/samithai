(() => {
 'use strict';
 const button=document.getElementById('panel-theme');
 const root=document.documentElement;
 const apply=(theme)=>{root.dataset.theme=theme;button?.setAttribute('aria-pressed',String(theme==='dark'));};
 let saved;try{saved=localStorage.getItem('samith-theme')||localStorage.getItem('samith-ai-v2-theme');}catch{}
 apply(['light','dark'].includes(saved)?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 button?.addEventListener('click',()=>{const next=root.dataset.theme==='dark'?'light':'dark';apply(next);try{localStorage.setItem('samith-theme',next);localStorage.setItem('samith-ai-v2-theme',next);}catch{}});

 const config=document.querySelector('[data-panel-dialog]');
 if(config){
   const backdrop=document.createElement('div');backdrop.className='panel-modal-backdrop';backdrop.setAttribute('aria-hidden','true');
   document.body.append(backdrop,config);document.body.classList.add('panel-modal-open');
   const shell=document.querySelector('.panel-shell');if(shell)shell.inert=true;
   const close=config.querySelector('[data-dialog-close]');const closeDialog=()=>{if(close)location.assign(close.href);};
   backdrop.addEventListener('click',closeDialog);close?.focus();
   config.addEventListener('keydown',event=>{
     if(event.key==='Escape'){event.stopPropagation();closeDialog();return;}
     if(event.key!=='Tab')return;
     const items=[...config.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),summary')].filter(item=>item.getClientRects().length);
     if(!items.length){event.preventDefault();return;}
     const first=items[0],last=items[items.length-1];
     if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
     else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
   });
 }
 const dialog=document.getElementById('settings-confirm-dialog');
 const confirmForm=document.getElementById('settings-confirm-form');let pending=null;
 if(dialog&&confirmForm){
   const password=confirmForm.elements.current_password,error=confirmForm.querySelector('[data-confirm-error]'),submit=confirmForm.querySelector('[type=submit]');
   const cancel=()=>{pending=null;password.value='';error.hidden=true;dialog.close();};
   confirmForm.querySelector('[data-confirm-cancel]').addEventListener('click',cancel);
   dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
   document.addEventListener('submit',event=>{
     const form=event.target;
     if(event.defaultPrevented||!form.matches('form[data-recent-auth]')||Number(document.body.dataset.settingsUntil)>Date.now()/1000)return;
     event.preventDefault();
     pending={form,submitter:event.submitter};
     if(!dialog.open)dialog.showModal();password.focus();
   });
   confirmForm.addEventListener('submit',async e=>{
     e.preventDefault();if(submit.disabled)return;submit.disabled=true;error.hidden=true;
     try{
       const response=await fetch(confirmForm.action,{method:'POST',body:new FormData(confirmForm),headers:{Accept:'application/json'},credentials:'same-origin',cache:'no-store'});
       if(!response.ok)throw Error(response.status===419||response.status===401?confirmForm.dataset.expired:confirmForm.dataset.failure);
       const data=await response.json();if(!Number.isFinite(data.until))throw Error(confirmForm.dataset.failure);
       document.body.dataset.settingsUntil=data.until;const next=pending;cancel();if(next)next.form.requestSubmit(next.submitter||undefined);
     }catch(ex){error.textContent=ex.message===confirmForm.dataset.expired?ex.message:confirmForm.dataset.failure;error.hidden=false;password.value='';password.focus();}
     finally{submit.disabled=false;}
   });
 }

 const shell=document.querySelector('.panel-shell');
 const menu=document.getElementById('panel-menu');
 const sidebar=document.getElementById('panel-sidebar');
 if(shell&&menu&&sidebar){
   const mobile=matchMedia('(max-width:767px)');
   const setOpen=(open)=>{shell.dataset.collapsed=String(!open);menu.setAttribute('aria-expanded',String(open));};
   setOpen(!mobile.matches);
   mobile.addEventListener('change',()=>setOpen(!mobile.matches));
   menu.addEventListener('click',()=>setOpen(shell.dataset.collapsed==='true'));
   sidebar.addEventListener('click',(event)=>{if(mobile.matches&&event.target.closest('a'))setOpen(false);});
   const syncSection=()=>{
     const links=[...sidebar.querySelectorAll('a[href*="#"]')];
     const here=new URL(location.href);
     const samePage=links.filter(link=>{const url=new URL(link.href);return url.pathname===here.pathname||(shell.dataset.panelContext==='account'&&['/account','/account/settings'].includes(here.pathname)&&url.pathname==='/account/settings');});
     for(const link of links)link.removeAttribute('aria-current');
     const active=samePage.find(link=>new URL(link.href).hash===here.hash)||(!here.hash?samePage[0]:null);
     if(active)active.setAttribute('aria-current','location');
   };
   addEventListener('hashchange',syncSection);syncSection();
   document.addEventListener('keydown',(event)=>{if(event.key==='Escape'&&!config&&!dialog?.open&&shell.dataset.collapsed!=='true'){setOpen(false);menu.focus();}});
 }
})();
