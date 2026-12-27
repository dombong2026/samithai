(() => {
 'use strict';
 const button=document.getElementById('panel-theme');
 const root=document.documentElement;
 const apply=(theme)=>{root.dataset.theme=theme;button.setAttribute('aria-pressed',String(theme==='dark'));};
 let saved;try{saved=localStorage.getItem('samith-theme')||localStorage.getItem('samith-ai-v2-theme');}catch{}
 apply(['light','dark'].includes(saved)?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 button.addEventListener('click',()=>{const next=root.dataset.theme==='dark'?'light':'dark';apply(next);try{localStorage.setItem('samith-theme',next);localStorage.setItem('samith-ai-v2-theme',next);}catch{}});
})();
