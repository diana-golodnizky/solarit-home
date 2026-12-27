/* Measured from Flexis /our-vehicles/: shuffled word opacity (600ms, 400ms
   spread), short body fades (300ms), and 25ms/10-frame shuffled labels.
   Hero title + subtitle share one word sequence, as in its editorial header. */
(()=>{
 'use strict';if(!window.IntersectionObserver||!Element.prototype.animate)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),records=new Map();let observer,lateObserver,ready=false;
 const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 function register(el,kind,delay=0,scene=null){
  const r={el,kind,delay,scene,played:false,visible:false,original:null,animations:[],timers:[]};
  records.set(el,r);
  if(!scene&&!reduced.matches&&!el.querySelector('.open-word'))el.dataset.enterState='pending';
  return r;
 }
 function add(selector,kind,delay=0){document.querySelectorAll(selector).forEach(el=>{if(!records.has(el)&&!el.closest('dialog,[aria-hidden=true]'))register(el,kind,delay);});}
 // The hero opens with the page, in hero-opening.css. Its words play here only when someone comes back up to them.
 add('.hero h1,.hero-subtitle,#callback-title,#about-title,#services-title,#reviews-title,#work-title,#faq-title,#contact-title,.newsletter-copy>h2','words');
 add('.hero-copy>.eyebrow,.about-heading>.eyebrow,.conviction-kicker,.review-intro>.eyebrow,.field-title .eyebrow,.faq-intro>.eyebrow,.contact-intro>.eyebrow','shuffle');
 add('.callback-intro>p,.callback-form,.callback-phone,.about-intro>p,.about-intro>.cta,.partners,.conviction-intro,.conviction-title,.callout h3,.callout p,.review-body,.review-controls,.field-title>p,.field-viewport,.field-thumbnails,.field-controls,.field-selection-hint,.faq-help,.faq-intro>.cta,.faq-item','opacity');
 add('.contact-intro>p,.contact-intro>.phone-note,.audience-label,.audience-tabs,.contact-form .form-grid>.form-field,.contact-extra,.contact-submit','opacity');
 add('.newsletter-copy>p,.newsletter-row,.newsletter-consent,.footer-column h3,.footer-column>a,.footer-column>address,.footer-hours,.footer-policies,.footer-social,.copyright','opacity');
 const cue=document.querySelector('.hero-scroll-cue>span:last-child');
 if(cue)register(cue,'opacity');
 // Only the active apartment card is visible in the pinned scroll sequence.
 const cards=new Map();
 document.querySelectorAll('.sj-page').forEach(card=>{
  cards.set(card,[...card.querySelectorAll('h2,h3,p')].map(el=>register(el,el.matches('h2,h3')?'words':'opacity')));
 });
 const opening=[...records.values()].filter(r=>r.el.closest('.hero'));
 const heroGroup=opening.filter(r=>r.el.matches('h1,.hero-subtitle'));
 // Both captions live in the pinned viewport even when their scene is hidden.
 // Use the actual scroll fade for entry, never their intersection with the page.
 const scenes=new Map();
 document.querySelectorAll('.hero-panel-copy,.hero-model-caption').forEach(scene=>{
  scenes.set(scene,[...scene.querySelectorAll('h2,p')].map(el=>register(el,'words',0,scene)));
 });
 const wordFade=600,wordSpread=400;
 let activeScene=null,entry=0,openingVisible=true;
 function heroText(scene,phase=0,showOpening=true){
  if(openingVisible!==showOpening){
   openingVisible=showOpening;
   if(ready)opening.forEach(sync);
  }
  if(!ready||reduced.matches||!scenes.size)return;
  if(scene!==activeScene){
   if(activeScene)scenes.get(activeScene).forEach(item=>{finish(item);item.played=false;});
   activeScene=scene;
   entry=phase;
   if(scene)play(scenes.get(scene)[0]);
   return;
  }
  if(!scene)return;
  // Let the site animation finish on its own when scrolling stops. During a
  // fast pass in either direction, keep the back half of the scene readable.
  const minimum=(wordFade+wordSpread)*Math.min(1,Math.abs(phase-entry)*2);
  for(const item of scenes.get(scene)){
   for(const animation of item.animations){
    if(animation.currentTime<minimum)animation.currentTime=minimum;
   }
  }
 }
 document.querySelector('.conviction-heading')?.classList.add('entrance-managed');
 document.querySelectorAll('.collector-pair,.hero-model,.sj-viewport,.sj-pages').forEach(el=>el.dataset.entranceOwner='existing-scroll');
 const save=r=>{if(r.original===null){if(r.el.querySelector('.open-word'))r.el.textContent=r.el.textContent;r.original=document.createDocumentFragment();[...r.el.childNodes].forEach(n=>r.original.append(n.cloneNode(true)));}};
 function finish(r,restore=true){
  r.timers.forEach(clearTimeout);r.timers=[];
  r.animations.forEach(a=>{a.onfinish=null;a.cancel();});r.animations=[];
  r.played=true;r.el.removeAttribute('data-enter-state');
  if(restore&&r.original!==null){r.el.replaceChildren(r.original.cloneNode(true));r.original=null;}
 }
 function sync(r){
  const hidden=r.el.closest('.sj-page[aria-hidden="true"]')||(!openingVisible&&opening.includes(r));
  if(r.visible&&!hidden){
   if(r.el.contains(document.activeElement)&&!r.el.matches('h1,h2,h3'))finish(r);
   else play(r);
  }else if(r.played){
   finish(r);r.played=false;r.el.dataset.enterState='pending';
  }
 }
 function split(r,chars=false){save(r);const walker=document.createTreeWalker(r.el,NodeFilter.SHOW_TEXT),texts=[];while(walker.nextNode())if(walker.currentNode.textContent.trim())texts.push(walker.currentNode);const nodes=[];
  for(const text of texts){const fragment=document.createDocumentFragment();for(const token of text.textContent.split(/(\s+)/).filter(Boolean)){
   if(/^\s+$/.test(token)){fragment.append(document.createTextNode(token));continue;}
   const word=document.createElement('span');word.className=chars?'entrance-mask':'entrance-word';
   if(chars){for(const char of Array.from(token)){const span=document.createElement('span');span.className='entrance-letter';span.textContent=char;word.append(span);nodes.push(span);}}else{word.textContent=token;nodes.push(word);}fragment.append(word);
  }text.replaceWith(fragment);}return nodes;
 }
 function play(r){
  if(!r||r.played||!ready)return;if(reduced.matches){finish(r);return;}
  if(r.kind==='words'){
   const group=(r.scene?scenes.get(r.scene):heroGroup.includes(r)?heroGroup:[r]).filter(item=>!item.played);
   const all=group.flatMap(item=>{item.played=true;return split(item).map(node=>({node,item}));});
   shuffle(all).forEach(({node,item},i)=>item.animations.push(node.animate([{opacity:0},{opacity:1}],{duration:wordFade,delay:i*wordSpread/Math.max(1,all.length),easing:'ease',fill:'both'})));
   group.forEach(item=>{item.el.removeAttribute('data-enter-state');Promise.all(item.animations.map(a=>a.finished)).then(()=>finish(item)).catch(()=>{});});return;
  }
  r.played=true;const delay=r.delay;
  if(r.kind==='words'||r.kind==='chars'){
   const chars=r.kind==='chars',nodes=split(r,chars),ordered=chars?nodes:shuffle(nodes),spread=chars?0:400,duration=chars?500:600;
   // Split and install the first hidden animation frame before revealing its parent.
   ordered.forEach((node,i)=>r.animations.push(node.animate(chars?[{transform:'translateY(100%)'},{transform:'translateY(0)'}]:[{opacity:0},{opacity:1}],{duration,delay:delay+i*spread/Math.max(1,nodes.length),easing:'ease',fill:'both'})));
   r.el.removeAttribute('data-enter-state');Promise.all(r.animations.map(a=>a.finished)).then(()=>finish(r)).catch(()=>{});
  }else if(r.kind==='shuffle'){
   save(r);const text=r.el.textContent,visual=document.createElement('span'),accessible=document.createElement('span');visual.setAttribute('aria-hidden','true');accessible.className='sr-only';accessible.textContent=text;
   const nodes=Array.from(text).map(char=>{const span=document.createElement('span');span.className='entrance-char';span.textContent=char;visual.append(span);return {span,char};});r.el.replaceChildren(accessible,visual);
   nodes.forEach(({span,char})=>{if(char.trim()){span.style.width=span.getBoundingClientRect().width+'px';span.textContent='\u00a0';}});r.el.removeAttribute('data-enter-state');
   const symbols='&~#"{([-|_\\@)°]=+}^¨¤*!§:/;.,?<>',order=shuffle(nodes.filter(x=>x.char.trim())),spread=400,frames=10;
   order.forEach(({span,char},i)=>{const wait=i*spread/Math.max(order.length,1);for(let frame=0;frame<=frames;frame++)r.timers.push(setTimeout(()=>{span.textContent=frame===frames?char:symbols[Math.floor(Math.random()*symbols.length)];},wait+(frame+1)*25));});r.timers.push(setTimeout(()=>finish(r),spread+(frames+1)*25+40));
  }else{const a=r.el.animate([{opacity:0},{opacity:1}],{duration:300,delay,easing:'ease',fill:'both'});r.animations.push(a);r.el.removeAttribute('data-enter-state');a.onfinish=()=>finish(r,false);}
 }
 const cardObserver=new MutationObserver(entries=>{
  if(ready)entries.forEach(e=>cards.get(e.target).forEach(sync));
 });
 function showAll(){
  ready=false;observer?.disconnect();lateObserver?.disconnect();cardObserver.disconnect();activeScene=null;
  records.forEach(r=>finish(r));document.documentElement.dataset.contentEntrances='reduced';
 }
 function initialize(){
  if(ready)return;
  if(reduced.matches){showAll();return;}
  ready=true;
  // Observe both directions. Only re-arm after leaving the viewport completely.
  observer=new IntersectionObserver((entries,source)=>entries.forEach(e=>{
   if(!ready||source!==observer)return;
   const r=records.get(e.target);
   r.visible=e.isIntersecting;sync(r);
  }));
  cards.forEach((_,card)=>cardObserver.observe(card,{attributes:true,attributeFilter:['aria-hidden']}));
  // Flexis starts an entrance once the text has climbed a quarter of the screen, and plays it once.
  // The hero, the services and the footer keep the edge trigger.
  lateObserver=new IntersectionObserver((entries,source)=>entries.forEach(e=>{
   if(!ready||!e.isIntersecting)return;
   const r=records.get(e.target);r.visible=true;sync(r);source.unobserve(e.target);
  }),{rootMargin:'0% 0% -25% 0%'});
  records.forEach(r=>{
   r.played=!!r.el.querySelector('.open-word');r.visible=false;
   if(!r.scene)(r.el.closest('#about,#reviews,#faq,#work,#contact')?lateObserver:observer).observe(r.el);
  });
  document.documentElement.dataset.contentEntrances='flexis';
 }
 Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,900))]).then(initialize).catch(showAll);
 // The menu focuses a heading before scrolling. Let it enter with its section.
 function revealControl(e){
  if(e.target.matches('h1,h2,h3'))return;
  records.forEach(r=>{if(r.el.contains(e.target))finish(r);});
 }
 document.addEventListener('focusin',revealControl);
 document.addEventListener('beforematch',revealControl);
 addEventListener('beforeprint',showAll);
 addEventListener('afterprint',initialize);
 reduced.addEventListener('change',()=>reduced.matches?showAll():initialize());
 window.SolaritEntrances={finish:showAll,heroText,inspect:()=>[...records.values()].map(r=>({tag:r.el.tagName,section:r.el.closest('section,footer')?.id,kind:r.kind,played:r.played,active:r.animations.length}))};
})();
