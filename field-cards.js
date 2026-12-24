/* The extra contact fields are rebuilt with every audience tab: give each one its icon and a wrapped name,
   and a blank example text so the stylesheet can tell an empty field from a filled one. */
(()=>{'use strict';
 const box=document.querySelector('#audience-extra');if(!box)return;
 const icons={system_type:'home',company:'building',project_stage:'calendar',building_address:'location',apartment_count:'building',trade_products:'list',trade_quantity:'calculator',business_type:'building'};
 function dress(){box.querySelectorAll('.form-field:not([data-icon])').forEach(field=>{
  const control=field.querySelector('input,select'),text=field.firstChild;if(!control)return;
  field.dataset.icon=icons[control.name]||'edit';
  if(text&&text.nodeType===3){const name=document.createElement('span');text.before(name);name.append(text);}
  if(control.matches('input'))control.placeholder=' ';
 })}
 dress();new MutationObserver(dress).observe(box,{childList:true});
})();
