/* Live page motion for the light homepage (see live-motion.css).
   Scroll values were measured on flexis-mobility.com: a panel starts growing when its top
   enters the viewport and is full size after a scroll of 65% of its own height; photographs
   shift by up to 4.5% sideways and 4.75% vertically with the pointer. */
(()=>{
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduce.matches||!window.IntersectionObserver)return;
 const root=document.documentElement,$=s=>document.querySelector(s),clamp=v=>Math.max(0,Math.min(1,v));
 const make=(cls,parent,first=true)=>{const el=document.createElement('div');el.className=cls;el.setAttribute('aria-hidden','true');parent[first?'prepend':'append'](el);return el;};
 root.classList.add('live');

 // Smooth wheel scrolling, as on the reference site. Dialogs keep their own scroll.
 const lenis=window.Lenis?new Lenis({autoRaf:true,allowNestedScroll:true,prevent:node=>!!node.closest?.('dialog')}):null;

 make('live-progress',$('.site-header'),false);

 /* Layers */
 const drifting=[];
 for(const [selector,file] of [['.hero','hero'],['.reviews-panel','reviews'],['#contact','contact']]){
  const host=$(selector);if(!host)continue;
  const bg=make('live-bg',host);bg.style.backgroundImage=`url('assets/light/${file}.jpg')`;
  drifting.push({host,targets:[bg],range:28});
 }
 const strip=$('.hero-strip');
 if(strip){
  const glass=make('live-glass',strip);strip.querySelector('img').after(glass);
  drifting.push({host:strip,targets:[strip.querySelector('img'),glass],range:46});
 }
 document.querySelectorAll('.faq-item').forEach((item,i,all)=>item.style.zIndex=all.length-i);
 const pair=$('.collector-pair');if(pair)pair.after(make('live-shine',pair.parentElement));

 /* Pointer: a photograph shifts by its own size while the pointer is over its section. */
 const hover=matchMedia('(hover:hover)').matches;
 for(const d of drifting){
  d.x=d.y=d.tx=d.ty=0;
  if(hover)d.host.addEventListener('pointermove',e=>{const r=d.host.getBoundingClientRect();d.tx=-9*((e.clientX-r.left)/r.width-.5);d.ty=9.5*((e.clientY-r.top)/r.height-.5);},{passive:true});
 }

 /* A panel's button follows the pointer up and down inside the free space under its text. */
 const followers=[];
 if(hover)for(const [area,panel] of [['.about-grid','.about-intro'],['.faq','.faq-intro']]){
  const host=$(area),box=$(panel),button=box?.querySelector(':scope>.cta');if(!button)continue;
  const f={host,box,button,y:0,pointer:null};followers.push(f);
  host.addEventListener('pointermove',e=>{f.pointer=e.clientY;},{passive:true});
 }

 /* Panels that grow with the scroll */
 const growing=['.about-product','.faq-intro','.field-lookbook'].map($).filter(Boolean);
 const newsletter=$('.footer .newsletter'),suns=[...document.querySelectorAll('.sun-watermark')],visible=new Set();
 const watcher=new IntersectionObserver(list=>list.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)),{rootMargin:'120px'});
 [...growing,newsletter,...followers.map(f=>f.host),...drifting.map(d=>d.host),...suns].forEach(el=>el&&watcher.observe(el));
 const cache=new WeakMap();
 function set(el,name,value){let c=cache.get(el);if(!c)cache.set(el,c={});if(c[name]!==value){c[name]=value;el.style.setProperty(name,value);}}

 /* Footer: eight rays and a core, thin-lined boxes turning into place (Flexis does this with its logo). */
 let sun=null;
 if(newsletter){
  sun=make('live-sun',newsletter,false);
  const box=(w,h,d,z,extra='')=>`<b style="--w:calc(var(--u)*${w});--h:calc(var(--u)*${h});--d:calc(var(--u)*${d});--z:${z}deg;${extra}">${'<i></i>'.repeat(6)}</b>`;
  sun.innerHTML=box(2.1,2.1,.7,45,'--rx:-135deg;--ry:45deg')+Array.from({length:8},(_,i)=>box(1.25,.62,.62,i*45,`--r:calc(var(--u)*2.75);${i%2?'--rx:-135deg;--ry:60deg':'--rx:135deg;--ry:-60deg'}`)).join('');
  const place=()=>{
   const n=newsletter.getBoundingClientRect(),a=newsletter.querySelector('form').getBoundingClientRect(),range=document.createRange();
   range.selectNodeContents(newsletter.querySelector('.newsletter-copy'));const text=range.getBoundingClientRect();
   sun.style.display=innerWidth>900&&text.left-a.right>190?'':'none';
   sun.style.left=((a.right+text.left)/2-n.left)+'px';sun.style.setProperty('--u',Math.min(24,(text.left-a.right)/9,n.height/7)+'px');
  };
  new ResizeObserver(place).observe(newsletter);document.fonts.ready.then(place);
 }

 const header=$('.site-header'),track=$('.partners-track');
 function frame(){
  requestAnimationFrame(frame);if(document.hidden)return;
  const vh=innerHeight,y=scrollY,limit=root.scrollHeight-vh;
  set(root,'--page',limit>0?clamp(y/limit).toFixed(4):'0');
  set(header,'--head',clamp(y/72).toFixed(3));
  for(const el of growing){
   if(!visible.has(el)&&cache.has(el))continue;
   // Anything in use stays at full size.
   set(el,'--grow',el.contains(document.activeElement)?'1':clamp((vh-el.getBoundingClientRect().top)/(el.offsetHeight*.65)).toFixed(4));
  }
  for(const d of drifting){
   if(!visible.has(d.host))continue;
   d.x+=(d.tx-d.x)*.16;d.y+=(d.ty-d.y)*.16;
   const r=d.host.getBoundingClientRect(),p=Math.max(-1,Math.min(1,(r.top+r.height/2-vh/2)/((vh+r.height)/2)));
   for(const t of d.targets){set(t,'--drift',(-p*d.range).toFixed(1)+'px');set(t,'--mx',d.x.toFixed(2)+'%');set(t,'--my',(d.y/100*r.height).toFixed(1)+'px');}
  }
  for(const f of followers){
   if(f.pointer===null||!visible.has(f.host))continue;
   if(innerWidth<901){set(f.button,'--follow','0px');continue;}
   const b=f.box.getBoundingClientRect(),h=f.button.offsetHeight,rest=b.top+f.button.offsetTop,room=Math.max(0,f.box.offsetHeight-f.button.offsetTop-h-28);
   const goal=f.button.contains(document.activeElement)?0:Math.max(0,Math.min(room,f.pointer-rest-h/2));
   f.y+=(goal-f.y)*.2;set(f.button,'--follow',f.y.toFixed(1)+'px');
  }
  for(const s of suns)if(visible.has(s))set(s,'--turn',(y*.09).toFixed(1)+'deg');
  if(sun&&visible.has(newsletter)){
   // Assembled once the row has fully entered the screen.
   const r=newsletter.getBoundingClientRect();set(sun,'--scrub',(1-clamp((vh-r.top)/(r.height*1.25))).toFixed(4));
  }
  // Logo strip at the measured pace: 217px a second, 86 on phones.
  if(track){const rate=innerWidth<=700?5.4:6.8;for(const a of track.getAnimations())if(a.playbackRate!==rate)a.playbackRate=rate;}
  rays?.draw(y);
 }

 /* Years of experience count up once. */
 const years=$('.hero-experience bdi');
 if(years){
  const text=years.textContent,total=parseInt(text,10),start=performance.now()+1300;
  years.style.minWidth=years.getBoundingClientRect().width+'px';
  const step=now=>{const t=clamp((now-start)/1300),v=Math.round(total*(1-(1-t)**3));years.textContent=t<1?v+'+':text;if(t<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
 }

 /* Sun rays around the collectors: the ray, halo and bokeh formulas of the dark site's
    hero shader (thermal bundle), without its strands and model, coloured for a light page. */
 function createRays(host){
  const canvas=document.createElement('canvas');canvas.className='live-rays';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return null;
  const vertex='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;varying vec2 v;uniform float uAspect,uPhase,uReveal;uniform vec2 uCentre;
  void main(){
   vec2 q=(v-uCentre)*vec2(uAspect,1.);q.x+=sin(uPhase*.65)*.012;
   float radius=max(.26,min(.40,uAspect*.36))+uReveal*.03;
   float radial=length(q),angle=radial>.00001?atan(q.y,q.x):0.;
   float rays=pow(max(0.,sin(angle*13.+uPhase*.85)),18.)*.58+pow(max(0.,sin(angle*7.-uPhase*.55+.8)),9.)*.46;
   rays*=.42+.58*pow(.5+.5*sin(angle*3.+uPhase*.4+1.),1.2);
   float envelope=smoothstep(radius*.25,radius*.95,radial)*exp(-max(radial-radius,0.)*2.1);
   float ring=abs(radial-radius);
   float halo=exp(-ring*7.)*.12,glow=exp(-radial*radial*7.);
   float bokeh=0.;
   for(int i=0;i<6;i++){float f=float(i),a=f*1.047+.32+uPhase*.12;
    vec2 c=vec2(cos(a),sin(a))*(radius+.08+sin(f*2.)*.08);float size=.045+.035*(.5+.5*sin(f*3.1)),d=length(q-c);
    bokeh+=(1.-smoothstep(size*.35,size*1.65,d))*.10;bokeh+=exp(-abs(d-size)*120.)*.05;}
   float reach=mix(.2,1.15,uReveal);
   float beams=rays*envelope*smoothstep(reach,reach*.45,radial)*(.92+.08*sin(uPhase*.55));
   float gold=clamp(beams*.98+halo*.8+bokeh*.8,0.,.62),white=clamp(glow*.9,0.,.9);
   // Pale light first, gold beams over it: blue sky never turns the gold to green.
   float haze=clamp(exp(-max(radial-radius,0.)*3.4)*.55,0.,1.);
   vec3 warm=vec3(1.,.965,.88),sun=mix(vec3(1.,.74,.22),vec3(1.,.86,.50),smoothstep(radius,radius*2.2,radial));
   float back=max(haze,white),alpha=gold+back*(1.-gold);
   gl_FragColor=vec4(mix(warm,sun,gold/max(alpha,.001)),alpha*uReveal);
  }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const u=Object.fromEntries(['uAspect','uPhase','uReveal','uCentre'].map(n=>[n,gl.getUniformLocation(program,n)]));
  host.prepend(canvas);let lost=false,shown=0,last=0;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});
  const layout={w:0,h:0,x:.5,y:.5};
  function measure(){
   layout.w=host.clientWidth;layout.h=host.clientHeight;
   const k=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(layout.w*k);canvas.height=Math.round(layout.h*k);gl.viewport(0,0,canvas.width,canvas.height);
   // Centre on the collectors at full size, whatever the scroll has scaled the panel to.
   const grow=host.style.getPropertyValue('--grow');host.style.setProperty('--grow','1');
   const h=host.getBoundingClientRect(),c=pair.getBoundingClientRect(),scale=h.width/Math.max(1,layout.w)||1;
   layout.x=(c.left+c.width/2-h.left)/scale/layout.w;layout.y=1-(c.top+c.height/2-h.top)/scale/layout.h;
   if(grow)host.style.setProperty('--grow',grow);
  }
  new ResizeObserver(measure).observe(host);addEventListener('load',measure);measure();
  return{draw(y){
   if(lost||!visible.has(host)||!layout.w)return;
   const target=host.getBoundingClientRect().top<innerHeight*.62?1:0;const now=performance.now();shown+=(target-shown)*(1-Math.exp(-Math.min(100,now-last)/420));last=now;
   gl.uniform1f(u.uAspect,layout.w/layout.h);gl.uniform1f(u.uPhase,performance.now()*.001+y*.006);gl.uniform1f(u.uReveal,shown);gl.uniform2f(u.uCentre,layout.x,layout.y);
   gl.drawArrays(gl.TRIANGLES,0,3);
  }};
 }
 const product=$('.about-product');let rays=product&&pair?createRays(product):null;
 requestAnimationFrame(frame);
 reduce.addEventListener('change',()=>location.reload());
})();
