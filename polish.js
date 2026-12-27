/* Starts the one-time finishing touches of polish.css. Without this file the page is simply at rest. */
(()=>{
 'use strict';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return;
 const all=s=>[...document.querySelectorAll(s)];
 const seen=new IntersectionObserver(list=>list.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.bottom<0){seen.unobserve(e.target);e.target.classList.add('pl-in');}}),{rootMargin:'0px 0px -12% 0px'});
 // The last line of the page can never climb that high, so it starts as soon as it shows.
 const last=new IntersectionObserver(([e])=>{if(e.isIntersecting){last.disconnect();e.target.classList.add('pl-in');}});
 const watch=(el,cls,wait=0)=>{el.classList.add(cls);if(wait)el.style.setProperty('--pl-wait',wait+'ms');(el.matches('.footer-credits')?last:seen).observe(el);};
 const columns=innerWidth>1100?3:innerWidth>600?2:1;

 for(const el of all('.faq-item summary,.review figcaption,.newsletter,.footer-credits')){
  const c=getComputedStyle(el);el.style.setProperty('--pl-ink',parseFloat(c.borderTopWidth)?c.borderTopColor:c.borderBottomColor);
  watch(el,'pl-line');
  // Afterwards the plain border takes over again.
  el.addEventListener('transitionend',e=>{if(e.target===el&&e.propertyName==='--draw')el.classList.remove('pl-line');});
 }
 all('.conviction-title').forEach((el,i)=>watch(el,'pl-rule',i%columns*110));
 all('.conviction-image').forEach((el,i)=>watch(el,'pl-photo',i%columns*110));
 all('.about-heading>.eyebrow,.conviction-kicker,.review-intro>.eyebrow,.faq-intro>.eyebrow,.contact-intro>.eyebrow').forEach(el=>watch(el,'pl-dot'));

 all('.menu-primary a').forEach((a,i)=>a.style.setProperty('--i',i));
 const tabs=document.querySelector('.audience-tabs');
 tabs?.addEventListener('click',()=>tabs.classList.add('pl-ready'),{capture:true,once:true});
 tabs?.addEventListener('keydown',()=>tabs.classList.add('pl-ready'),{capture:true,once:true});

 // Counters: the new number rolls up into place.
 for(const el of all('[data-field-count],#review-position')){
  let last=el.textContent;el.style.display='inline-block';
  new MutationObserver(()=>{if(el.textContent===last)return;last=el.textContent;
   el.animate([{translate:'0 55%',opacity:0,clipPath:'inset(0 0 55% 0)'},{translate:'0 0',opacity:1,clipPath:'inset(0)'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
  }).observe(el,{childList:true,characterData:true,subtree:true});
 }
 // Buttons give way a little under the finger or the mouse button.
 let pressed=null;
 const release=()=>{pressed?.reverse();pressed=null;};
 document.addEventListener('pointerdown',e=>{
  const button=e.target.closest?.('.cta,.circle-button,.audience-tabs button,.to-top,.field-zoom,.menu-button');if(!button||e.button)return;
  release();pressed=button.animate([{scale:1},{scale:.965}],{duration:130,easing:'ease-out',fill:'both'});
 });
 for(const type of ['pointerup','pointercancel','dragend'])addEventListener(type,release);
 document.documentElement.classList.add('polish');
})();
