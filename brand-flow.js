/* Water on its way through the collector, behind the white parts of the page: a ribbon of fine lines that turns slowly
   on itself, sky blue where it is cool and sun yellow where it has been warmed. The warm stretch travels along it.
   Drawn on its own time, never with the pointer; runs only while in view; reduced motion gets one still picture.
   (The soft patches of light that were here before: saved-sections/brand-light.*) */
(()=>{
 'use strict';
 if(!window.IntersectionObserver)return;
 const STRENGTH=.27;  // how visible the lines are, 0 to 1
 const PACE=1;        // speed of the whole current
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const COOL=[99,183,233],WARM=[255,185,67];
 const parts=[];
 const mix=k=>COOL.map((c,i)=>Math.round(c+(WARM[i]-c)*k)).join();
 const smooth=k=>{k=Math.min(1,Math.max(0,k));return k*k*(3-2*k);};

 function draw(part,time){
  const {canvas,pen,width:w,height:h,seed,rise}=part;if(!w||!h)return;
  const small=w<700,count=small?22:38,step=small?10:14,t=time*PACE+seed;
  pen.clearRect(0,0,w,h);pen.lineWidth=1;
  // Colour along the ribbon: one warm stretch moving with the current.
  const at=.5-.62*Math.sin(t*.11),shade=pen.createLinearGradient(0,0,w,0);
  for(let i=0;i<=12;i++){const x=i/12,k=smooth(1-Math.abs(x-at)/.34);shade.addColorStop(x,`rgb(${mix(k)})`);}
  pen.strokeStyle=shade;
  const spread=Math.min(h*.3,small?90:150),sway=h*.13,long=Math.max(w,820);
  for(let i=0;i<count;i++){
   const u=i/(count-1)*2-1; // -1 to 1 across the ribbon
   pen.globalAlpha=STRENGTH*(.35+.65*Math.pow(1-Math.abs(u),.7));
   pen.beginPath();
   for(let x=-step;x<=w+step;x+=step){
    const s=x/long;
    const middle=h*.5+rise*h*(s-.5*w/long)+sway*Math.sin(s*4.1-t*.16)+sway*.5*Math.sin(s*7.3+t*.09+1.3);
    // Where the width passes through zero, the ribbon turns over.
    const turn=Math.sin(s*3.3-t*.12+.8)*.78+.3*Math.sin(s*6.1+t*.07);
    const y=middle+u*spread*turn+spread*.3*Math.sin(s*5.2-t*.2+u*2.6);
    x<0?pen.moveTo(x,y):pen.lineTo(x,y);
   }
   pen.stroke();
  }
 }
 function measure(part){
  const box=part.layer.getBoundingClientRect(),dense=Math.min(devicePixelRatio||1,2);
  part.width=box.width;part.height=box.height;
  part.canvas.width=Math.round(box.width*dense);part.canvas.height=Math.round(box.height*dense);
  part.pen.setTransform(dense,0,0,dense,0,0);draw(part,clock);
 }
 let clock=0,last=0,frame=0;
 const run=now=>{
  frame=0;if(!parts.some(p=>p.visible))return;
  if(now-last>30){clock+=Math.min(now-last,60)/1000;last=now;for(const p of parts)if(p.visible)draw(p,clock);}
  frame=requestAnimationFrame(run);
 };
 const seen=new IntersectionObserver(list=>{for(const e of list){const p=parts.find(p=>p.layer===e.target);p.visible=e.isIntersecting;}if(!calm&&!frame)frame=requestAnimationFrame(run);});
 const sized=window.ResizeObserver&&new ResizeObserver(list=>{for(const e of list)measure(parts.find(p=>p.layer===e.target));});
 // [part, drawn from above, its place in the current, how much the ribbon climbs from left to right]
 for(const [selector,over,seed,rise] of [['.about-story',1,3,-.25],['.conviction-heading',0,19,.1],['.partners-band',1,34,0],['.faq-answers',1,52,.25],['#work',0,71,-.3],['.footer',0,90,.2]]){
  const host=document.querySelector(selector);if(!host)continue;
  const layer=document.createElement('div'),canvas=document.createElement('canvas');
  layer.className='brand-flow'+(over?' is-over':'');layer.setAttribute('aria-hidden','true');layer.append(canvas);host.append(layer);
  const part={layer,canvas,pen:canvas.getContext('2d'),seed,rise,visible:false};
  parts.push(part);measure(part);seen.observe(layer);sized?.observe(layer);
 }
})();
