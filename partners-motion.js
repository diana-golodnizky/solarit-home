/* A seamless three-copy ticker. Readable first list, decorative clones only. */
(() => {
 const section=document.querySelector('.partners-motion');if(!section)return;
 const track=section.querySelector('.partners-track'),set=section.querySelector('.partners-set'),button=section.querySelector('.partners-pause'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let animation,paused=false,visible=false;
 function sync(){if(!animation)return;const stop=paused||!visible||document.hidden||section.matches(':hover,:focus-within');stop?animation.pause():animation.play();section.dataset.motion=stop?'paused':'running';}
 function build(){
  const progress=animation?Number(animation.currentTime||0)/animation.effect.getTiming().duration:0;animation?.cancel();animation=null;
  track.querySelectorAll('[data-copy]').forEach(e=>e.remove());
  if(reduce.matches){section.dataset.motion='static';return;}
  const width=set.getBoundingClientRect().width;if(!width)return;
  const copies=Math.max(2,Math.ceil(section.clientWidth/width)+1);
  for(let i=0;i<copies;i++){const clone=set.cloneNode(true);clone.dataset.copy='';clone.setAttribute('aria-hidden','true');clone.querySelectorAll('img').forEach(img=>{img.alt='';img.loading='eager';});track.append(clone);}
  const speed=innerWidth<=700?16:32,duration=width/speed*1000;
  animation=track.animate([{transform:'translateX(0)'},{transform:`translateX(-${width}px)`}],{duration,iterations:Infinity,easing:'linear'});animation.currentTime=(progress%1)*duration;sync();
 }
 button.addEventListener('click',()=>{
  paused=!paused;
  button.setAttribute('aria-pressed',String(paused));
  const label=paused?'המשך תנועת הלוגואים':'השהיית תנועת הלוגואים';
  button.querySelector('span').textContent=label;
  button.title=label;
  const icon=button.querySelector('use');
  if(icon)icon.setAttribute('href',paused?'#ph-play':'#ph-pause');
  // Older generated pages use a single inline path.
  else button.querySelector('path')?.setAttribute('d',paused?'M5 3l7 5-7 5Z':'M5 3v10M11 3v10');
  sync();
 });
 for(const event of ['pointerenter','pointerleave','focusin'])section.addEventListener(event,sync);
 section.addEventListener('focusout',()=>requestAnimationFrame(sync));
 document.addEventListener('visibilitychange',sync);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(section);
 new ResizeObserver(build).observe(section);reduce.addEventListener('change',build);build();
})();
