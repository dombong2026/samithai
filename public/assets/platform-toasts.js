(() => {
 'use strict';
 const region=document.getElementById('platform-toasts');
 if(!region)return;
 const close=(node)=>node?.remove();
 const button=(label,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;};
 region.addEventListener('click',e=>{const b=e.target.closest('[data-panel-toast-close]');if(b)close(b.closest('.panel-toast'));});
 function notify(message,error=false){
   if(!message)return;
   const toast=document.createElement('div');toast.className='panel-toast '+(error?'panel-toast-error':'panel-toast-success');toast.setAttribute('role',error?'alert':'status');
   const body=document.createElement('div');body.textContent=message;const dismiss=button('×','panel-toast-close');dismiss.setAttribute('aria-label',region.dataset.dismissLabel);dismiss.dataset.panelToastClose='';
   toast.append(body,dismiss);region.append(toast);
   if(!error)setTimeout(()=>{if(!toast.matches(':hover')&&!toast.contains(document.activeElement))close(toast);},8000);
   return toast;
 }
 document.addEventListener('platform:notice',e=>notify(String(e.detail?.message||''),Boolean(e.detail?.error)));
 region.querySelectorAll('.panel-toast-success').forEach(node=>setTimeout(()=>{if(!node.matches(':hover')&&!node.contains(document.activeElement))close(node);},8000));
 const confirmed=new WeakSet();
 document.addEventListener('submit',e=>{
   const form=e.target;
   if(!(form instanceof HTMLFormElement)||!form.dataset.confirm)return;
   if(confirmed.has(form)){confirmed.delete(form);return;}
   e.preventDefault();const submitter=e.submitter;
   region.querySelector('.panel-toast-confirm')?.remove();
   const toast=notify(form.dataset.confirm,true);toast.classList.add('panel-toast-confirm');
   const actions=document.createElement('div');actions.className='panel-toast-buttons';
   const yes=button(region.dataset.confirmLabel,'ai-send'),no=button(region.dataset.cancelLabel,'ai-secondary');
   actions.append(yes,no);toast.firstElementChild.append(actions);
   yes.addEventListener('click',()=>{close(toast);confirmed.add(form);form.requestSubmit(submitter||undefined);});
   no.addEventListener('click',()=>{close(toast);submitter?.focus();});
   no.focus();
 },true);
})();
