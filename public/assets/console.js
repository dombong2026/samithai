(() => {
 'use strict';
 const fmt = new Intl.NumberFormat(document.documentElement.lang);
 const overview=document.querySelector('[data-overview]');
 if(overview){
   const charts=[...overview.querySelectorAll('[data-chart]')];
   function draw(chart,values){
     const total=Object.values(values).reduce((a,b)=>a+Number(b),0);let offset=0;
     chart.querySelector('[data-chart-total]').textContent=fmt.format(total);
     chart.querySelectorAll('[data-segment]').forEach(segment=>{
       const value=Number(values[segment.dataset.segment]||0),percent=total?value*100/total:0;
       segment.setAttribute('stroke-dasharray',percent+' '+(100-percent));segment.setAttribute('stroke-dashoffset',-offset);offset+=percent;
     });
     chart.querySelectorAll('[data-count]').forEach(node=>node.textContent=fmt.format(values[node.dataset.count]||0));
   }
   function bars(days){
     const max=Math.max(1,...days.map(d=>d.count));
     overview.querySelectorAll('.overview-day').forEach((node,i)=>{
       const day=days[i],h=100*day.count/max;
       node.querySelector('[data-day-count]').textContent=fmt.format(day.count);
       const rect=node.querySelector('[data-day-bar]');rect.setAttribute('y',100-h);rect.setAttribute('height',h);
       const date=node.querySelector('[data-day-date]');date.dateTime=day.date;date.textContent=day.date.slice(5);
     });
   }
   charts.forEach(chart=>draw(chart,Object.fromEntries([...chart.querySelectorAll('[data-count]')].map(node=>[node.dataset.count,Number(node.textContent)]))));
   bars([...overview.querySelectorAll('.overview-day')].map(node=>({date:node.querySelector('time').dateTime,count:Number(node.querySelector('[data-day-count]').textContent)})));
   function time(value){const node=overview.querySelector('[data-updated]');node.dateTime=value;node.textContent=new Date(value).toLocaleString(document.documentElement.lang);}
   time(overview.querySelector('[data-updated]').dateTime);
   const refresh=overview.querySelector('[data-refresh]'),error=overview.querySelector('[data-refresh-error]');
   async function update(){
     if(document.hidden||refresh.disabled)return;
     refresh.disabled=true;
     try{
       const response=await fetch(overview.dataset.endpoint,{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
       if(!response.ok)throw Error();const data=await response.json();
       overview.querySelectorAll('[data-metric]').forEach(node=>node.textContent=fmt.format(data.metrics[node.dataset.metric]));
       charts.forEach(chart=>draw(chart,data[chart.dataset.chart]));bars(data.days);time(data.updated);error.hidden=true;
     }catch{error.textContent=overview.dataset.failure;error.hidden=false;}
     finally{refresh.disabled=false;}
   }
   refresh.addEventListener('click',update);setInterval(update,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
 }
 // Leave read-only rows untouched. Menus position outside table clipping and close on scrolling.
 let active=null;
 function close(){if(active){active.open=false;active=null;}}
 document.querySelectorAll('.row-actions').forEach(details=>{
   details.addEventListener('toggle',()=>{
     if(!details.open){if(active===details)active=null;return;}
     if(active&&active!==details)active.open=false;active=details;
     const menu=details.querySelector('.row-action-menu'),r=details.querySelector('summary').getBoundingClientRect();
     const width=Math.min(260,innerWidth-24),height=Math.min(menu.scrollHeight,innerHeight-24);
     menu.style.width=width+'px';menu.style.maxHeight=(innerHeight-24)+'px';
     menu.style.left=Math.max(12,Math.min(innerWidth-width-12,r.right-width))+'px';
     menu.style.top=Math.max(12,Math.min(innerHeight-height-12,r.bottom+6))+'px';
   });
 });
 document.addEventListener('click',e=>{if(active&&!active.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){const trigger=active.querySelector('summary');close();trigger.focus();}});
 addEventListener('resize',close);document.addEventListener('scroll',e=>{if(active&&!active.contains(e.target))close();},true);
 document.querySelectorAll('.panel-table table').forEach(table=>{
   const labels=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim());
   table.querySelectorAll('tbody tr').forEach(tr=>[...tr.cells].forEach((td,i)=>{if(td.colSpan===1&&labels[i])td.dataset.label=labels[i];}));
 });
 const editor=document.querySelector('[data-editor]');
 if(editor){
   const field=editor.querySelector('textarea'),form=field.form,preview=editor.querySelector('[data-preview-output]'),source=editor.querySelector('[data-editor-source]'),show=editor.querySelector('[data-editor-preview]');
   const toolbar=editor.querySelector('.editor-toolbar'),link=editor.querySelector('.editor-link');
   const count=()=>editor.querySelector('[data-editor-count]').textContent=fmt.format(field.value.length)+' / 100,000';field.addEventListener('input',count);count();
   const history=[],redo=[];let selection;
   const state=()=>({value:field.value,start:field.selectionStart,end:field.selectionEnd});
   function restore(s){field.value=s.value;field.focus();field.setSelectionRange(s.start,s.end);count();}
   function insert(text,start=field.selectionStart,end=field.selectionEnd){
     if(field.value.length-(end-start)+text.length>100000)return;
     history.push(state());if(history.length>50)history.shift();redo.length=0;field.setRangeText(text,start,end,'end');field.focus();count();
   }
   field.addEventListener('beforeinput',()=>{history.push(state());if(history.length>50)history.shift();redo.length=0;});
   toolbar.addEventListener('click',e=>{
     const action=e.target.closest('[data-editor-action]')?.dataset.editorAction;if(!action)return;
     const selected=field.value.slice(field.selectionStart,field.selectionEnd);
     if(action==='undo'){if(history.length){redo.push(state());restore(history.pop());}return;}
     if(action==='redo'){if(redo.length){history.push(state());restore(redo.pop());}return;}
     if(action==='link'){selection=state();link.hidden=false;link.querySelector('[data-link-text]').value=selected;link.querySelector('[data-link-url]').focus();return;}
     const text=selected||'…';
     const formats={heading:'\n## '+text+'\n',subheading:'\n### '+text+'\n',bold:'**'+text+'**',italic:'*'+text+'*',bullet:'\n'+text.split('\n').map(x=>'- '+x).join('\n')+'\n',numbered:'\n'+text.split('\n').map((x,i)=>(i+1)+'. '+x).join('\n')+'\n',quote:'\n'+text.split('\n').map(x=>'> '+x).join('\n')+'\n',code:'\n```\n'+text+'\n```\n',table:'\n| Column 1 | Column 2 |\n| --- | --- |\n| '+text.replace(/[\r\n|]/g,' ')+' | … |\n',divider:'\n\n---\n\n'};
     if(formats[action])insert(formats[action]);
   });
   link.querySelector('[data-link-insert]').addEventListener('click',()=>{
     const raw=link.querySelector('[data-link-url]').value.trim();let url;
     try{url=new URL(raw);if(url.protocol!=='https:')throw Error();}catch{link.querySelector('[data-link-url]').setCustomValidity('HTTPS URL required');link.querySelector('[data-link-url]').reportValidity();return;}
     const label=link.querySelector('[data-link-text]').value.replace(/[\[\]\r\n]/g,'')||url.hostname;
     if(selection&&field.value===selection.value)insert('['+label+']('+url.href.replace(/[()]/g,ch=>ch==='('? '%28':'%29')+')',selection.start,selection.end);
     link.hidden=true;
   });
   link.querySelector('[data-link-url]').addEventListener('input',e=>e.target.setCustomValidity(''));
   let generation=0;
   function edit(){generation++;preview.hidden=true;field.hidden=false;toolbar.hidden=false;link.hidden=true;source.setAttribute('aria-pressed','true');show.setAttribute('aria-pressed','false');}
   source.addEventListener('click',edit);
   show.addEventListener('click',async()=>{
     const id=++generation;link.hidden=true;field.hidden=true;toolbar.hidden=true;preview.hidden=false;preview.textContent='…';source.setAttribute('aria-pressed','false');show.setAttribute('aria-pressed','true');
     try{
       const res=await fetch(editor.dataset.previewUrl,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-CSRF-TOKEN':form.elements._token.value},body:JSON.stringify({body:field.value})});
       if(!res.ok)throw Error();const data=await res.json();if(id!==generation)return;
       // Server strips raw HTML and unsafe Markdown links. Preview stays inert: no remote images or navigations.
       const doc=new DOMParser().parseFromString(data.html,'text/html');
       doc.querySelectorAll('img').forEach(img=>img.replaceWith(document.createTextNode(img.alt||'Image')));
       doc.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));
       preview.replaceChildren(...doc.body.childNodes);if(!preview.textContent.trim())preview.textContent=editor.dataset.error;
     }catch{if(id===generation){edit();document.dispatchEvent(new CustomEvent('platform:notice',{detail:{message:editor.dataset.error,error:true}}));}}
   });
   form.addEventListener('submit',()=>{field.hidden=false;});
 }
})();
