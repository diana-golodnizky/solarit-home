/* Live page motion for the light homepage (see live-motion.css).
   Scroll values were measured on flexis-mobility.com: a panel starts growing when its top
   enters the viewport and is full size after a scroll of 65% of its own height.
   Nothing here follows the pointer. */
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
 for(const [selector,file] of [['.hero','hero'],['.reviews-panel','reviews']]){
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

 /* Panels that grow with the scroll */
 const growing=['.about-product','.faq-intro','.field-lookbook'].map($).filter(Boolean);
 const suns=[...document.querySelectorAll('.sun-watermark')],visible=new Set();
 const watcher=new IntersectionObserver(list=>list.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)),{rootMargin:'120px'});
 [...growing,...drifting.map(d=>d.host),...suns].forEach(el=>el&&watcher.observe(el));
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
   const r=d.host.getBoundingClientRect(),p=Math.max(-1,Math.min(1,(r.top+r.height/2-vh/2)/((vh+r.height)/2)));
   for(const t of d.targets){set(t,'--drift',(-p*d.range).toFixed(1)+'px');}
  }
  for(const s of suns)if(visible.has(s))set(s,'--turn',(y*.09).toFixed(1)+'deg');
  rays?.draw();
 }

 /* Years of experience count up once. */
 const years=$('.hero-experience bdi');
 if(years){
  const text=years.textContent,total=parseInt(text,10),start=performance.now()+1300;
  years.style.minWidth=years.getBoundingClientRect().width+'px';
  const step=now=>{const t=clamp((now-start)/1300),v=Math.round(total*(1-(1-t)**3));years.textContent=t<1?v+'+':text;if(t<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
 }

 /* A wavy ring of sunlight breathing through fine upright filaments, around the collectors.
    The idea follows horizonx.so/shaders/shader-lines; the code and the colours are our own. */
 function createRays(host){
  const canvas=document.createElement('canvas');canvas.className='live-rays';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
  const vertex='attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;
  varying vec2 vUv;uniform float uAspect,uReveal,uLines,uSpin,uTime;uniform vec2 uCentre;uniform vec4 uText[3];
  const float BREATH=.7853982;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  void main(){
   vec2 q=(vUv-uCentre)*vec2(uAspect,1.);
   // Fine upright filaments that never move. Each one bends the light a little, like a glass rod,
   // so the ring breaks into short slanted strokes where it crosses them.
   float x=q.x*uLines,cell=fract(x)-.5;
   float thread=exp(-cell*cell*26.),core=exp(-cell*cell*90.);
   vec2 p=vec2(q.x+cell*2.6/uLines,q.y);
   // The ring breathes in and out every eight seconds; its uneven edge turns slowly clockwise.
   float radial=length(p),angle=radial>.0001?atan(p.y,p.x):0.,turn=angle+uSpin;
   float base=clamp(uAspect*.43,.24,.47);
   float edge=sin(turn*11.+uTime*BREATH)*.010+sin(turn*7.-uTime*BREATH*1.5)*.009+sin(turn*3.+uTime*BREATH*.5)*.010;
   float radius=base*(1.+.17*sin(uTime*BREATH)+edge*2.);
   float d=abs(radial-radius)/base;
   float stroke=exp(-d*d*1900.),light=.055/(d+.055),wide=exp(-d*4.2);
   float plain=length(q),sun=exp(-plain*plain/(base*base)*1.15);

   // Pale sky, whitest behind the collectors.
   vec3 air=mix(vec3(.965,.985,1.),vec3(.66,.855,.975),smoothstep(base*.25,base*1.9,plain));
   vec3 colour=mix(air,vec3(1.),sun*.75);
   // The light steps back behind the captions, so they stay easy to read.
   float quiet=0.;
   for(int i=0;i<3;i++){vec2 away=max(abs(vUv-uText[i].xy)-uText[i].zw,0.)*vec2(uAspect,1.);quiet=max(quiet,exp(-dot(away,away)*420.));}
   float lamp=1.-.66*quiet;
   // Threads at rest: barely deeper than the sky. Near the ring they fill with light: white first, then sun gold.
   colour=mix(colour,vec3(.42,.72,.95),core*.34*(1.-.8*sun)*(1.-wide));
   colour=mix(colour,vec3(1.),wide*.62);
   colour=mix(colour,vec3(1.,.965,.86),wide*wide*.7*lamp);
   colour=mix(colour,vec3(1.,.83,.40),thread*clamp(light*1.15,0.,1.)*smoothstep(.10,.55,wide)*lamp);
   colour=mix(colour,vec3(1.,.72,.16),core*clamp(light*light*1.6,0.,1.)*lamp);
   colour=mix(colour,vec3(1.,.645,.03),stroke*thread*lamp);
   colour+=(hash(gl_FragCoord.xy)-.5)/255.;
   gl_FragColor=vec4(colour,uReveal);
  }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const u=Object.fromEntries(['uAspect','uReveal','uLines','uSpin','uTime','uCentre','uText'].map(n=>[n,gl.getUniformLocation(program,n)]));
  host.prepend(canvas);let lost=false,w=0,h=0,centre=[.5,.5];
  const captions=[...host.querySelectorAll('.callout')].slice(0,3),text=new Float32Array(12).fill(-9).map((v,i)=>i%4>1?0:v);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});
  const ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  function measure(){w=host.clientWidth;h=host.clientHeight;const k=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);gl.viewport(0,0,canvas.width,canvas.height);
   // Centre of the collectors, measured at full size whatever the scroll has scaled the panel to.
   const grow=host.style.getPropertyValue('--grow');host.style.setProperty('--grow','1');
   const a=host.getBoundingClientRect(),c=pair.getBoundingClientRect();
   if(a.width&&c.width)centre=[(c.left+c.width/2-a.left)/a.width,1-(c.top+c.height/2-a.top)/a.height];
   if(a.width)captions.forEach((el,i)=>{const r=el.getBoundingClientRect();text.set([(r.left+r.width/2-a.left)/a.width,1-(r.top+r.height/2-a.top)/a.height,r.width/2/a.width,r.height/2/a.height],i*4);});
   if(grow)host.style.setProperty('--grow',grow);
  }
  new ResizeObserver(measure).observe(host);addEventListener('load',measure);measure();
  return{draw(){
   if(lost||!visible.has(host)||!w)return;
   // The hero's 0-1 scroll progress, here over the panel's own way through the screen.
   const top=host.parentElement.getBoundingClientRect().top,progress=clamp((innerHeight-top)/(innerHeight+h));
   gl.uniform1f(u.uAspect,w/h);gl.uniform4fv(u.uText,text);gl.uniform2f(u.uCentre,centre[0],centre[1]);
   // One full turn in eight minutes, clockwise. The breathing starts over with it, seamlessly (60 of them).
   const seconds=performance.now()/1000%480;
   gl.uniform1f(u.uSpin,seconds/480*2*Math.PI);gl.uniform1f(u.uTime,seconds);gl.uniform1f(u.uReveal,ease(progress,.08,.36));
   // One filament every 9px, 7px on phones.
   gl.uniform1f(u.uLines,h/(w<600?7:9));
   gl.drawArrays(gl.TRIANGLES,0,3);
  }};
 }
 const product=$('.about-product');let rays=product&&pair?createRays(product):null;
 requestAnimationFrame(frame);
 reduce.addEventListener('change',()=>location.reload());
})();
