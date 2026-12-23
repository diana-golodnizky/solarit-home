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

 /* Pointer: a photograph shifts by its own size while the pointer is over its section. Not in the hero. */
 const hover=matchMedia('(hover:hover)').matches;
 for(const d of drifting){
  d.x=d.y=d.tx=d.ty=0;
  if(hover&&!d.host.closest('.hero'))d.host.addEventListener('pointermove',e=>{const r=d.host.getBoundingClientRect();d.tx=-9*((e.clientX-r.left)/r.width-.5);d.ty=9.5*((e.clientY-r.top)/r.height-.5);},{passive:true});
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
 const suns=[...document.querySelectorAll('.sun-watermark')],visible=new Set();
 const watcher=new IntersectionObserver(list=>list.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)),{rootMargin:'120px'});
 [...growing,...followers.map(f=>f.host),...drifting.map(d=>d.host),...suns].forEach(el=>el&&watcher.observe(el));
 const cache=new WeakMap();
 function set(el,name,value){let c=cache.get(el);if(!c)cache.set(el,c={});if(c[name]!==value){c[name]=value;el.style.setProperty(name,value);}}

 const header=$('.site-header');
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

 /* Sunlight over the collectors: a sun in the panel's upper corner and wide, slow shafts
    of white light through the page's own sky blue. */
 function createRays(host){
  const canvas=document.createElement('canvas');canvas.className='live-rays';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return null;
  const vertex='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;varying vec2 v;uniform float uAspect,uPhase,uReveal;uniform vec2 uCentre;
  // Soft-edged shafts: three slow sets of different widths, so they never read as a drawn star.
  float shafts(float a){
   float wide=.5+.5*sin(a*9.+uPhase*.10),mid=.5+.5*sin(a*17.-uPhase*.16+1.7),fine=.5+.5*sin(a*31.+uPhase*.22+4.1);
   return smoothstep(.35,1.,wide)*.55+smoothstep(.45,1.,mid)*.34+smoothstep(.55,1.,fine)*.16;
  }
  void main(){
   vec2 q=(v-uCentre)*vec2(uAspect,1.);
   float d=length(q),a=atan(q.y,q.x);
   // The sky of the page: button blue above, almost white at the feet of the collectors.
   vec3 colour=mix(vec3(.875,.953,.992),vec3(.451,.757,.945),smoothstep(-.05,1.,v.y));
   float light=shafts(a)*smoothstep(.05,.3,d)*exp(-d*.62)*uReveal;
   colour=mix(colour,vec3(1.),clamp(light*.95,0.,.85));
   // The sun: white halo first, logo gold only at its heart, so blue never turns the gold green.
   colour=mix(colour,vec3(1.,.985,.94),clamp(exp(-d*d*9.)*1.05,0.,1.)*(.55+.45*uReveal));
   colour=mix(colour,vec3(1.,.765,.33),clamp(exp(-d*d*42.)*1.1,0.,1.)*(.4+.6*uReveal));
   gl_FragColor=vec4(colour,1.);
  }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const u=Object.fromEntries(['uAspect','uPhase','uReveal','uCentre'].map(n=>[n,gl.getUniformLocation(program,n)]));
  host.prepend(canvas);let lost=false,shown=0,last=0;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});
  const layout={w:0,h:0,x:.03,y:1.01};
  function measure(){
   layout.w=host.clientWidth;layout.h=host.clientHeight;
   const k=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(layout.w*k);canvas.height=Math.round(layout.h*k);gl.viewport(0,0,canvas.width,canvas.height);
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
