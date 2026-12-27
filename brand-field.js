/* Lays the light of brand-field.css behind the page, and over the white parts whose rows slide over one another. */
(()=>{
 'use strict';
 const sheet=()=>{const e=document.createElement('div');e.className='brand-field';e.setAttribute('aria-hidden','true');for(const name of ['tone','veil']){const i=document.createElement('i');i.className=name;e.append(i);}return e;};
 const all=[sheet()];document.body.prepend(all[0]);
 const watch=window.IntersectionObserver&&new IntersectionObserver(list=>list.forEach(e=>{e.target.style.visibility=e.isIntersecting?'':'hidden';}));
 for(const [selector,under] of [['.about-heading',1],['.about-intro',1],['.partners-band'],['.faq-answers']]){
  const host=document.querySelector(selector);if(!host)continue;
  const over=document.createElement('div');over.className='brand-field-over'+(under?' is-under':'');over.setAttribute('aria-hidden','true');
  const copy=sheet();all.push(copy);over.append(copy);host.append(over);watch?.observe(over);
 }
 // One clock for all the copies, so that they always show the same light.
 for(const e of all)for(const a of e.getAnimations?.({subtree:true})||[])a.startTime=0;
})();
