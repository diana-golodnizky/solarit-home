/* Interactive project gallery with matching carousel and lightbox order. */
(() => {
 'use strict';
 const section=document.querySelector('.field-stream');if(!section)return;
 const selected=JSON.parse(document.querySelector('#field-selected-data').textContent), gallery=JSON.parse(document.querySelector('#field-gallery-data').textContent);
 const viewport=section.querySelector('.field-viewport'),slides=[...section.querySelectorAll('.field-slide')],thumbs=[...section.querySelectorAll('.field-thumb')],rail=section.querySelector('.field-thumbnails'),dialog=document.querySelector('#photo-dialog'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const count=selected.length,wrap=n=>((n%count)+count)%count;
 const initial=Number(section.dataset.initialSlide)||0,labels=[...section.querySelectorAll(".field-panel-ui")],zoom=section.querySelector("[data-field-enlarge]");
 let lastThumb=-1;
 let position=initial,thumbPosition=initial,target=initial,active=initial,raf=0,lastTime=0,visible=false,drag=null,layout,webgl=null,loading=false,failed=false,index=0,previousOverflow='',opener=null,wheelTimer=0,announcePending=false;

 function measure(){
  lastThumb=-1;
  const {width,height}=viewport.getBoundingClientRect(),mobile=innerWidth<=580,gap=3,sides=mobile?2:3;
  const standard=width*(mobile?.76:2/3),preview=(width-standard)/sides-gap;
  // Fit the subject at the existing strip height and reserve space for the side controls.
  const frames=selected.map(({minAspect=0,maxAspect=Infinity})=>{
   const wide=Math.min(Math.max(standard,height*minAspect),height*maxAspect,width-sides*(24+gap));
   return {wide,narrow:(width-wide)/sides-gap};
  });
  layout={width,height,frames,gap,mobile,step:(standard+preview)/2+gap,panels:[]};
  paint(0);
 }
 function updateSelection(announce=false){active=wrap(Math.round(position));thumbs.forEach((t,i)=>{t.tabIndex=i===active?0:-1;if(i===active)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');});section.querySelector('[data-field-count]').textContent=String(active+1).padStart(2,'0');if(lastThumb!==active){lastThumb=active;const t=thumbs[active].getBoundingClientRect(),r=rail.getBoundingClientRect();if(t.left<r.left)rail.scrollBy({left:t.left-r.left,behavior:'instant'});else if(t.right>r.right)rail.scrollBy({left:t.right-r.right,behavior:'instant'});}if(announce)section.querySelector('[data-field-status]').textContent=`צילום ${active+1} מתוך ${count}: ${selected[active].title}`;}
 function slot(d,center){
  const {gap:g,mobile,frames}=layout,{narrow:n,wide:w}=frames[wrap(center)],origin=(mobile?1:2)*(n+g);
  if(d===0)return {x:origin,w};
  if(d<0)return {x:origin+d*(n+g),w:n};
  return {x:origin+w+g+(d-1)*(n+g),w:n};
 }
 function paint(velocity){if(!layout)return;layout.panels=slides.map((slide,i)=>{let d=wrap(i-position);if(d>count/2)d-=count;
  // Interpolate both neighbouring layouts so changing the crop never snaps the strip.
  const lo=Math.floor(d),t=d-lo,s0=slot(lo,i-lo),s1=slot(lo+1,i-lo-1),w=s0.w+(s1.w-s0.w)*t,x=layout.width-(s0.x+(s1.x-s0.x)*t)-w,focus=1-Math.min(1,Math.abs(d)),shown=x+w>0&&x<layout.width;
  for(const node of [slide,labels[i]]){node.style.width=w+'px';node.style.transform=`translateX(${x}px)`;node.style.visibility=shown?'visible':'hidden';node.style.setProperty('--panel-focus',focus);node.classList.toggle('is-current',i===wrap(Math.round(position)));}const photo=slide.firstElementChild,wide=Math.max(w,layout.frames[i].wide);photo.style.maxWidth='none';photo.style.width=wide+'px';photo.style.marginLeft=-(wide-w)*selected[i].focusX+'px';slide.style.opacity='1';slide.style.setProperty('--photo-opacity','1');return {left:x,width:w,height:layout.height,top:0,focus};});updateSelection();
  const current=layout.panels[active];zoom.style.left=(current.left+(layout.mobile?10:18))+'px';zoom.style.opacity=String(Math.max(0,(current.focus-.65)/.35));zoom.style.pointerEvents=current.focus>.9?'auto':'none';
  try{webgl?.render(layout,position,reduce.matches?0:Math.max(-1,Math.min(1,velocity)));}catch{webgl?.dispose();webgl=null;failed=true;}
  section.dataset.slide=String(active);section.dataset.sliderPosition=position.toFixed(4);
 }
 function select(i){let d=wrap(i-wrap(Math.round(target)));if(d>count/2)d-=count;go(Math.round(target)+d);}
 function frame(time){raf=0;if(!visible||document.hidden||dialog.open)return;const dt=lastTime?Math.min(40,time-lastTime):16.67;lastTime=time;const previous=position;position=reduce.matches?target:position+(target-position)*(1-Math.exp(-dt/(drag?55:155)));if(Math.abs(position-target)<.0002)position=target;thumbPosition=reduce.matches?position:thumbPosition+(position-thumbPosition)*(1-Math.exp(-dt/55));if(Math.abs(thumbPosition-position)<.0002)thumbPosition=position;paint((position-previous)*16.67/dt*9);
  if(position!==target||thumbPosition!==position)raf=requestAnimationFrame(frame);else{lastTime=0;paint(0);if(!drag&&Number.isInteger(target)){position=thumbPosition=target=wrap(target);paint(0);updateSelection(announcePending);announcePending=false;if(rail.contains(document.activeElement))thumbs[active].focus({preventScroll:true});}}
 }
 function wake(){if(!raf&&visible&&!document.hidden&&!dialog.open)raf=requestAnimationFrame(frame);}
 function go(next,announce=true){target=next;section.dataset.sliderTarget=String(target);announcePending=announce;if(reduce.matches){position=thumbPosition=target;paint(0);updateSelection(announce);announcePending=false;if(rail.contains(document.activeElement))thumbs[active].focus({preventScroll:true});}else wake();}
 async function initGL(){if(webgl||loading||failed||reduce.matches)return;loading=true;try{const{createFieldSlider}=await import('./field-slider-webgl.js?v=ab86428c');const instance=await createFieldSlider(viewport,selected,()=>{webgl=null;failed=true;paint(0);});if(reduce.matches){instance.dispose();}else{webgl=instance;paint(0);}}catch{failed=true;viewport.classList.remove('has-webgl');}finally{loading=false;}}
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){initGL();wake();}else{cancelAnimationFrame(raf);raf=0;lastTime=0;}},{rootMargin:'150px'});observer.observe(section);
 const resizeObserver=new ResizeObserver(measure);resizeObserver.observe(viewport);resizeObserver.observe(section);
 section.querySelector('[data-field-next]').addEventListener('click',()=>go(Math.round(target)+1));
 section.querySelector('[data-field-prev]').addEventListener('click',()=>go(Math.round(target)-1));
 thumbs.forEach((button,i)=>button.addEventListener('click',()=>{let d=wrap(i-wrap(Math.round(target)));if(d>count/2)d-=count;go(Math.round(target)+d);}));
 rail.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();go(e.key==='Home'?0:e.key==='End'?count-1:Math.round(target)+(['ArrowLeft','ArrowDown'].includes(e.key)?1:-1));}});
 viewport.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='Enter'||e.key===' ')openPhoto(selected[active].index,viewport);else go(e.key==='Home'?0:e.key==='End'?count-1:Math.round(target)+(e.key==='ArrowLeft'?1:-1));}});
 viewport.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastTime:e.timeStamp,velocity:0,start:position,moved:false,horizontal:false};target=position;viewport.setPointerCapture(e.pointerId);});
 viewport.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.horizontal){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){endDrag(e,true);return;}if(Math.abs(dx)<6)return;drag.horizontal=true;viewport.classList.add('is-dragging');}const elapsed=Math.max(8,e.timeStamp-drag.lastTime);drag.velocity=drag.velocity*.45+(e.clientX-drag.lastX)/elapsed*.55;drag.lastTime=e.timeStamp;drag.lastX=e.clientX;drag.moved=true;target=drag.start+dx/layout.step;wake();});
 function endDrag(e,cancelled=false){if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;viewport.classList.remove('is-dragging');if(viewport.hasPointerCapture(e.pointerId))viewport.releasePointerCapture(e.pointerId);if(d.moved||cancelled){const coast=cancelled||reduce.matches||e.timeStamp-d.lastTime>100?0:Math.max(-2.2,Math.min(2.2,d.velocity*150/layout.step));go(Math.round(target+coast));return;}const x=e.clientX-viewport.getBoundingClientRect().left,hit=layout.panels.findIndex(p=>x>=p.left&&x<=p.left+p.width);if(hit<0)return;if(hit!==active)select(hit);else{go(Math.round(target),false);openPhoto(selected[active].index,viewport);}}
 viewport.addEventListener('pointerup',e=>endDrag(e));viewport.addEventListener('pointercancel',e=>endDrag(e,true));
 viewport.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||Math.abs(e.deltaX)<2)return;e.preventDefault();target-=e.deltaX/layout.step*.85;wake();clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>go(Math.round(target)),140);},{passive:false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;lastTime=0;}else wake();});
 reduce.addEventListener('change',()=>{cancelAnimationFrame(raf);raf=0;position=thumbPosition=target=Math.round(target);if(reduce.matches){webgl?.dispose();webgl=null;paint(0);if(rail.contains(document.activeElement))thumbs[active].focus({preventScroll:true});}else if(visible)initGL();});
 function show(delta=0){index=(index+delta+gallery.length)%gallery.length;const item=gallery[index],img=dialog.querySelector('.photo-display');img.onload=()=>{if(img.naturalWidth&&img.naturalHeight)dialog.style.setProperty('--photo-aspect',String(img.naturalWidth/img.naturalHeight));};img.src=item.src;img.alt=item.alt;if(img.complete)img.onload();dialog.querySelector('#photo-caption').textContent=item.title;dialog.querySelector('#photo-position').textContent=`${String(index+1).padStart(2,'0')} / ${gallery.length}`;}
 section.querySelector('[data-field-enlarge]')?.addEventListener('click',e=>{e.stopPropagation();openPhoto(selected[active].index,e.currentTarget)});
 viewport.addEventListener('pointerdown',e=>{if(e.target.closest('[data-field-enlarge]'))e.stopImmediatePropagation();},true);
 viewport.addEventListener('keydown',e=>{if(e.target.closest('[data-field-enlarge]'))e.stopImmediatePropagation();},true);
 function openPhoto(i,from){index=i;opener=from;show();previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();cancelAnimationFrame(raf);raf=0;}
 dialog.querySelector('[data-close-photo]').addEventListener('click',()=>dialog.close());dialog.querySelector('[data-photo-next]').addEventListener('click',()=>show(1));dialog.querySelector('[data-photo-prev]').addEventListener('click',()=>show(-1));
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(e.key==='ArrowLeft'?1:-1);}});
 dialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;opener?.focus({preventScroll:true});wake();});
 dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();});
 window.SolaritField={advance:()=>{if(!drag&&!dialog.open&&Math.abs(position-target)<.01)go(Math.round(target)+1,false);}};
 measure();updateSelection();
})();

