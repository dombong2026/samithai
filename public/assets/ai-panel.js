(() => {
 'use strict';
 const button=document.getElementById('panel-theme');
 const root=document.documentElement;
 const apply=(theme)=>{root.dataset.theme=theme;button.setAttribute('aria-pressed',String(theme==='dark'));};
 let saved;try{saved=localStorage.getItem('samith-theme')||localStorage.getItem('samith-ai-v2-theme');}catch{}
 apply(['light','dark'].includes(saved)?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 button.addEventListener('click',()=>{const next=root.dataset.theme==='dark'?'light':'dark';apply(next);try{localStorage.setItem('samith-theme',next);localStorage.setItem('samith-ai-v2-theme',next);}catch{}});
 document.querySelectorAll('[data-panel-toast-close]').forEach(close=>{
   close.addEventListener('click',()=>close.closest('.panel-toast')?.remove());
 });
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
   document.addEventListener('keydown',(event)=>{if(event.key==='Escape'&&shell.dataset.collapsed!=='true'){setOpen(false);menu.focus();}});
 }
})();
