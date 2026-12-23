/* Solarit: a photographic curtain for reviews, with reading-aware auto advance. */
(()=>{
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const autoplayIntervalMs=3000;
 function autoplay(root,controls,next){
  if(!root||!controls)return;
  let timer=0,visible=false,hover=false,reading=false;
  const cancel=()=>{clearTimeout(timer);timer=0;};
  const eligible=()=>visible&&!hover&&!reading&&!reduce.matches&&!document.hidden&&!root.contains(document.activeElement)&&!document.querySelector('dialog[open]');
  function paint(){root.dataset.autoplay=reduce.matches?'reduced':'enabled';}
  function schedule(){cancel();if(eligible())timer=setTimeout(()=>{timer=0;if(eligible()){next();schedule();}},autoplayIntervalMs);}
  // Scrolling a photo under a stationary pointer should not stop the gallery.
  root.querySelectorAll('.field-arrows,.field-thumbnails,[data-field-enlarge]').forEach(control=>{
   control.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;cancel();}});
   control.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=false;schedule();}});
  });
  root.addEventListener('focusin',cancel);root.addEventListener('focusout',()=>setTimeout(schedule,0));
  root.addEventListener('pointerdown',e=>{if(root.id==='reviews'&&e.target.closest('.review-body'))reading=true;cancel();});root.addEventListener('pointerup',schedule);root.addEventListener('pointercancel',schedule);
  root.addEventListener('click',schedule);root.addEventListener('keydown',schedule);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=.25;if(!e.isIntersecting)reading=false;schedule();},{threshold:[0,.25]}).observe(root);
  document.addEventListener('visibilitychange',schedule);reduce.addEventListener('change',()=>{paint();schedule();});
  document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('close',schedule);new MutationObserver(schedule).observe(d,{attributes:true,attributeFilter:['open']});});
  paint();
 }
 const reviews=document.querySelector('#reviews'),body=reviews?.querySelector('.review-body');
 if(body){
  const items=[...body.querySelectorAll('.review')],counter=reviews.querySelector('#review-position');let index=0,animations=[];
  body.setAttribute('aria-live','off');body.classList.add('review-motion-stage');
  const status=document.createElement('span');status.className='sr-only';status.setAttribute('role','status');reviews.append(status);
  function settle(){animations.forEach(a=>a.cancel());animations=[];items.forEach((el,i)=>{el.hidden=i!==index;el.inert=i!==index;el.setAttribute('aria-hidden',String(i!==index));});}
  function show(delta,manual=true){
   settle();const previous=items[index];index=(index+delta+items.length)%items.length;const current=items[index];
   previous.inert=true;previous.setAttribute('aria-hidden','true');current.hidden=false;current.inert=false;current.setAttribute('aria-hidden','false');
   counter.textContent=`${String(index+1).padStart(2,'0')} / ${items.length}`;reviews.dataset.review=String(index);
   if(manual)status.textContent=`המלצה ${index+1} מתוך ${items.length}`;
   if(reduce.matches){settle();return;}
   const right=delta>0,empty=right?'inset(0 0 0 100%)':'inset(0 100% 0 0)',exit=right?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
   const duration=innerWidth<=580?520:760,easing='cubic-bezier(.22,1,.36,1)';
   animations=[previous.animate([{clipPath:'inset(0)',translate:'0 0',opacity:1},{clipPath:exit,translate:`${right?-28:28}px 0`,opacity:.2}],{duration,easing,fill:'both'}),current.animate([{clipPath:empty,translate:`${right?28:-28}px 0`,opacity:.4},{clipPath:'inset(0)',translate:'0 0',opacity:1}],{duration,easing,fill:'both'})];
   const token=index;animations[1].onfinish=()=>{if(index===token)settle();};
  }
  reviews.querySelector('[data-review-next]').addEventListener('click',()=>show(1));reviews.querySelector('[data-review-prev]').addEventListener('click',()=>show(-1));
  reduce.addEventListener('change',()=>{if(reduce.matches)settle();});settle();
  autoplay(reviews,reviews.querySelector('.review-controls'),()=>show(1,false));
 }
 const work=document.querySelector('#work');
 autoplay(work,work?.querySelector('.field-arrows'),()=>window.SolaritField?.advance());
})();
