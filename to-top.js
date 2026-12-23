/* Back-to-top button: appears after most of the first screen, steps aside on small
   screens while a form field sits under it. */
(()=>{
 'use strict';
 const button=document.querySelector('.to-top');if(!button)return;
 const forms=document.querySelectorAll('.contact-form,.newsletter form');
 const credits=document.querySelector('.footer-credits');
 let frame=0;
 const update=()=>{
  frame=0;
  button.classList.toggle('is-shown',scrollY>innerHeight*.7);
  // At the end of the page it rests above the copyright line instead of covering it.
  const lift=innerWidth>1100&&credits?Math.max(0,innerHeight-credits.getBoundingClientRect().top-8):0;
  button.style.setProperty('--lift',`${lift}px`);
  const top=innerHeight-90;
  button.classList.toggle('is-over-form',innerWidth<=1100&&[...forms].some(form=>{const r=form.getBoundingClientRect();return r.top<innerHeight&&r.bottom>top}));
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
 button.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(window.solaritScroll&&!calm)window.solaritScroll.scrollTo(0,{duration:1.4});
  else scrollTo({top:0,behavior:calm?'instant':'smooth'});
  document.querySelector('.site-header .brand')?.focus({preventScroll:true});
 });
})();
