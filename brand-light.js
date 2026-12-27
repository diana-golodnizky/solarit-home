/* Adds the faint moving light of brand-light.css to the white parts of the page and runs it only while in view. */
(()=>{
 'use strict';
 const watch=window.IntersectionObserver&&new IntersectionObserver(list=>list.forEach(e=>e.target.classList.toggle('is-on',e.isIntersecting)));
 // Each part starts at another hour of the day (seconds into the cycle).
 for(const [selector,over,from] of [['.about-story',1,-9],['.conviction-heading',0,-30],['.partners-band',1,-16],['.faq-answers',1,-38],['#work',0,-6],['.footer',0,-24]]){
  const host=document.querySelector(selector);if(!host)continue;
  const layer=document.createElement('div');layer.className='brand-light'+(over?' is-over':'');layer.setAttribute('aria-hidden','true');layer.style.setProperty('--from',from+'s');
  for(const name of ['water','sun']){const light=document.createElement('i');light.className=name;layer.append(light);}
  host.append(layer);watch?.observe(layer);
 }
})();
