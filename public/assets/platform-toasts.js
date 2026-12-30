(() => {
 'use strict';
 const region=document.getElementById('platform-toasts');
 if(!region)return;
 const header = document.querySelector('header.ai-header,header.panel-topbar,header.panel-header');
 if(header){
   const position=()=>region.style.setProperty('--platform-toast-top',Math.max(10,Math.ceil(header.getBoundingClientRect().bottom)+10)+'px');
   position();
   window.addEventListener('resize',position,{passive:true});
   window.addEventListener('scroll',position,{passive:true});
   if(typeof ResizeObserver==='function')new ResizeObserver(position).observe(header);
 }
 const close=(node)=>node?.remove();
 const button=(label,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;};
 region.addEventListener('click',e=>{const b=e.target.closest('[data-panel-toast-close]');if(b)close(b.closest('.panel-toast'));});
 function expire(toast,delay){
   setTimeout(()=>{
     if(!toast.isConnected)return;
     if(toast.matches(':hover')||toast.contains(document.activeElement)){expire(toast,1500);return;}
     close(toast);
   },delay);
 }
 function notify(message,error=false,persistent=false){
   if(!message)return;
   const toast=document.createElement('div');toast.className='panel-toast '+(error?'panel-toast-error':'panel-toast-success');toast.setAttribute('role',error?'alert':'status');
   const body=document.createElement('div');body.textContent=message;const dismiss=button('×','panel-toast-close');dismiss.setAttribute('aria-label',region.dataset.dismissLabel);dismiss.dataset.panelToastClose='';
   toast.append(body,dismiss);
   if(!persistent){
     toast.dataset.transientToast='';
     const prior=Array.from(region.querySelectorAll('[data-transient-toast]'));
     const duplicate=prior.find(item=>item.firstElementChild?.textContent===message&&item.classList.contains(error?'panel-toast-error':'panel-toast-success'));
     if(duplicate)return duplicate;
     while(prior.length>=3)close(prior.shift());
   }
   region.append(toast);
   if(!persistent)expire(toast,error?12000:8000);
   return toast;
 }
 document.addEventListener('platform:notice',e=>notify(String(e.detail?.message||''),Boolean(e.detail?.error)));
 region.querySelectorAll('.panel-toast-success').forEach(node=>expire(node,8000));
 const confirmed=new WeakSet();
 document.addEventListener('submit',e=>{
   const form=e.target;
   if(!(form instanceof HTMLFormElement)||!form.dataset.confirm)return;
   if(confirmed.has(form)){confirmed.delete(form);return;}
   e.preventDefault();const submitter=e.submitter;
   region.querySelector('.panel-toast-confirm')?.remove();
   const toast=notify(form.dataset.confirm,true,true);toast.classList.add('panel-toast-confirm');
   const actions=document.createElement('div');actions.className='panel-toast-buttons';
   const yes=button(region.dataset.confirmLabel,'ai-send'),no=button(region.dataset.cancelLabel,'ai-secondary');
   actions.append(yes,no);toast.firstElementChild.append(actions);
   yes.addEventListener('click',()=>{close(toast);confirmed.add(form);form.requestSubmit(submitter||undefined);});
   no.addEventListener('click',()=>{close(toast);submitter?.focus();});
   no.focus();
 },true);
})();
