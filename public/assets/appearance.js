(() => {
  'use strict';
  for (const form of document.querySelectorAll('[data-appearance-form]')) {
    const rows=form.querySelector('[data-appearance-rows]'), template=form.querySelector('[data-appearance-template]'), add=form.querySelector('[data-appearance-add]');
    const update=()=>{
      const items=[...rows.querySelectorAll('[data-appearance-row]')];
      items.forEach((row,index)=>{
        row.querySelector('[data-appearance-order]').textContent=String(index+1);
        for (const input of row.querySelectorAll('[data-field]')) input.name='items['+index+']['+input.dataset.field+']';
        row.querySelector('[data-appearance-action="up"]').disabled=index===0;
        row.querySelector('[data-appearance-action="down"]').disabled=index===items.length-1;
      });
      add.disabled=items.length>=Number(form.dataset.max);
      form.querySelector('[data-appearance-empty]').hidden=items.length>0;
    };
    add.addEventListener('click',()=>{
      if (add.disabled) return;
      rows.append(template.content.cloneNode(true));
      update();
      rows.lastElementChild.querySelector('input').focus();
    });
    rows.addEventListener('click',event=>{
      const button=event.target.closest('[data-appearance-action]');
      if(!button||button.disabled)return;
      const row=button.closest('[data-appearance-row]');
      if(button.dataset.appearanceAction==='up'&&row.previousElementSibling) rows.insertBefore(row,row.previousElementSibling);
      if(button.dataset.appearanceAction==='down'&&row.nextElementSibling) rows.insertBefore(row.nextElementSibling,row);
      if(button.dataset.appearanceAction==='remove') {const next=row.nextElementSibling||row.previousElementSibling;row.remove();(next?.querySelector('input')||add).focus();}
      update();
      if(button.isConnected) (button.disabled?row.querySelector('input'):button).focus();
    });
    update();
  }
  const dropdowns=[...document.querySelectorAll('[data-appearance-dropdown], #ai-profile-menu')];
  for(const menu of dropdowns) {
    menu.addEventListener('toggle',()=>{if(menu.open) for(const other of dropdowns) if(other!==menu)other.open=false;});
  }
  document.addEventListener('pointerdown',event=>{for(const menu of dropdowns) if(menu.open&&!menu.contains(event.target))menu.open=false;});
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const menu=dropdowns.find(item=>item.open);
    if(menu){menu.open=false;menu.querySelector('summary')?.focus();event.stopImmediatePropagation();}
  },true);
})();
