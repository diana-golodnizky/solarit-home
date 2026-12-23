/* A decorative shell preserves native input labels, validation and tab order. */
(()=>{'use strict';
 const selector='form input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]),form textarea,form select';
 const selectArrow=document.querySelector('#contact .service-picker > .ph-icon');
 function wrap(){document.querySelectorAll(selector).forEach(input=>{
  if(input.parentElement.classList.contains('field-surface'))return;
  const shell=document.createElement('span');shell.className='field-surface';
  if(input.tagName==='TEXTAREA')shell.classList.add('field-surface-area');
  input.before(shell);shell.append(input);
  // The additional audience fields are rebuilt each time the contact tab changes.
  if(selectArrow && input.matches('#contact select')){
   shell.classList.add('service-picker');
   shell.append(selectArrow.cloneNode(true));
  }
 })}
 wrap();const contact=document.querySelector('.contact-form');
 if(contact)new MutationObserver(wrap).observe(contact,{childList:true,subtree:true});
})();
