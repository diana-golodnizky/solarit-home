/* The movement between sections (section-rise.css). Everything follows the scroll; nothing moves by itself. */
(()=>{
 'use strict';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const $=s=>document.querySelector(s),lim=v=>Math.max(0,Math.min(1,v)),soft=u=>1-(1-u)**2.2;
 const pageTop=el=>{let y=0;for(let x=el;x;x=x.offsetParent)y+=x.offsetTop;return y;};
 // wall, the section before it, the parts of that section that slow down, how much they slow, whether they fade.
 // The parts move and never the section itself, so links to a section still find its true place.
 const services=$('.conviction-heading'),work=$('#work');
 const walls=[
  ['.conviction-grid',services?.parentElement,services?[services]:[],.7,true],
  ['.reviews-panel',null,[],0,false],
  ['.contact',work,work?[...work.children].filter(el=>!el.matches('script,dialog,.brand-field')):[],.6,false]
 ].flatMap(([s,before,parts,slow,fade])=>{
  const wall=$(s);if(!wall)return[];
  if(getComputedStyle(wall).position==='static')wall.style.position='relative';
  wall.classList.add('rise-wall');
  if(before&&!fade&&getComputedStyle(before).position==='static')before.classList.add('rise-stay');
  if(fade)parts.forEach(el=>el.classList.add('rise-stay'));
  const edge=document.createElement('i');edge.className='rise-edge';edge.setAttribute('aria-hidden','true');wall.append(edge);
  return[{wall,before,parts,slow,fade,edge,top:0,from:0,last:''}];
 });
 const contact=$('.contact'),foot=$('.footer');
 const inner=foot?[...foot.children].filter(el=>!el.className.includes('brand')):[];
 foot?.classList.add('rise-under');
 let vh=0,width=0,phone=false,contactEnd=0,footHeight=1,queued=0,lastFoot='';

 const draw=()=>{
  queued=0;const at=scrollY,side=phone?5:9;
  for(const w of walls){
   const d=Math.max(0,at+vh-w.top),u=soft(lim(d/(vh*.72))),shift=Math.min(Math.max(0,d-w.from),vh*.8)*w.slow*(phone?.6:1);
   const key=u.toFixed(4)+shift.toFixed(1)+(d<vh);if(key===w.last)continue;w.last=key;
   w.wall.style.clipPath=d>0&&u<1?`inset(0 ${((1-u)*side).toFixed(3)}% 0 ${((1-u)*side).toFixed(3)}%)`:'';
   w.edge.style.transform=`scaleX(${lim(d/(vh*.5)).toFixed(3)})`;w.edge.style.opacity=(1-lim((d/vh-.6)/.25)).toFixed(3);
   for(const el of w.parts){el.style.translate=shift?`0 ${shift.toFixed(1)}px`:'';if(w.fade)el.style.opacity=shift?(1-.75*lim((d-w.from)/(vh*.42))).toFixed(3):'';}
  }
  if(foot){
   const v=lim((at+vh-contactEnd)/Math.min(vh,footHeight)),y=v<1?`0 ${(-(1-v)*(phone?110:230)).toFixed(1)}px`:'';
   if(y!==lastFoot){lastFoot=y;for(const el of inner)el.style.translate=y;}
  }
 };
 const ask=()=>{queued||=requestAnimationFrame(draw);};
 const measure=()=>{
  // On phones the address bar changes the height while scrolling; only a real change of width counts there.
  if(width!==innerWidth||innerWidth>900)vh=innerHeight;
  width=innerWidth;phone=width<=600;
  const head=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
  for(const w of walls){w.last='';w.top=pageTop(w.wall);
   // Slowing starts once the section stands at the top of the window: until then all of it can be read.
   w.from=Math.max(vh*.34,w.before?w.top>0?vh-(w.top-pageTop(w.before))-head:0:0);}
  if(contact)contactEnd=pageTop(contact)+contact.offsetHeight;
  if(foot)footHeight=foot.offsetHeight||1;
  ask();
 };
 measure();
 addEventListener('scroll',ask,{passive:true});addEventListener('resize',measure);addEventListener('load',measure);
 if(window.ResizeObserver)new ResizeObserver(measure).observe(document.body);
})();
