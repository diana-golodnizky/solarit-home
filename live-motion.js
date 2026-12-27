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
 window.solaritScroll=lenis;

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

 /* Years of experience count up once, as their box comes in (hero-opening.css). After that the number stays. */
 const years=$('.hero-experience bdi'),coming=years?.closest('p').getAnimations?.()[0];
 if(coming){
  const text=years.textContent,total=parseInt(text,10),start=performance.now()+Math.max(0,coming.effect.getTiming().delay-coming.currentTime);
  years.style.minWidth=years.getBoundingClientRect().width+'px';
  const step=now=>{const t=clamp((now-start)/1300),v=Math.round(total*(1-(1-t)**3));years.textContent=t<1?v+'+':text;if(t<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);
 }

 /* The sun rays of the dark hero (saved-sections/hero-thermal-bundle.js) and, over them, a wavy ring of sunlight
    breathing through fine upright filaments, all around the collectors. As in that hero, both arrive together on scroll.
    The ring's idea follows horizonx.so/shaders/shader-lines; the code and the colours are our own. */
 function createRays(host){
  const canvas=document.createElement('canvas');canvas.className='live-rays';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
  const vertex='attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;
  varying vec2 vUv;uniform float uAspect,uPhase,uSpread,uReveal,uLines,uSpin,uTime,uCell,uBuses;uniform vec2 uCentre,uSize;uniform vec4 uText[3];
  const float BREATH=.54;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  // The face of a solar panel, the same as in sky-drift.js (hero and questions). x: thin silver lines inside a cell,
  // y: gaps between cells, z: the little diamond where four cut corners meet, w: this cell's own shade.
  vec4 panel(vec2 px){
   vec2 g=(px-vec2(.5*uSize.x,0.))/uCell,f=(fract(g)-.5)*uCell;
   float bus=abs(fract(f.x/uCell*uBuses+.5*mod(uBuses+1.,2.))-.5)*uCell/uBuses,thin=1.-smoothstep(.35,1.15,bus);
   vec2 e=.5*uCell-abs(f);float gap=1.-smoothstep(.6,1.5,min(e.x,e.y)),cut=1.-smoothstep(-.7,.7,e.x+e.y-uCell*.034);
   return vec4(thin*(1.-max(gap,cut)),gap,cut,hash(floor(g)+3.7)-.5);
  }
  void main(){
   vec2 q=(vUv-uCentre)*vec2(uAspect,1.);
   // Fine upright filaments that never move. Each one bends the light a little, like a glass rod,
   // so the ring breaks into short slanted strokes where it crosses them.
   float x=q.x*uLines,cell=fract(x)-.5;
   float thread=exp(-cell*cell*26.),core=exp(-cell*cell*90.);
   vec2 p=vec2(q.x+cell*2.6/uLines,q.y);
   // The ring breathes in and out as in the reference: a plain sine, 32% either way, 11.6 seconds; its uneven edge turns slowly clockwise.
   float radial=length(p),angle=radial>.0001?atan(p.y,p.x):0.,turn=angle+uSpin;
   float base=clamp(uAspect*.43,.24,.47);
   float edge=sin(turn*11.+uTime*BREATH)*.010+sin(turn*7.-uTime*BREATH*1.5)*.009+sin(turn*3.+uTime*BREATH*.5)*.010;
   // It stays close around the collectors, never quite hidden by them at its smallest.
   float radius=base*.68*(1.+.316*sin(uTime*BREATH)+edge*1.2);
   float d=abs(radial-radius)/base;
   float stroke=exp(-d*d*1900.),light=.055/(d+.055),wide=exp(-d*4.2);
   float plain=length(q),sun=exp(-plain*plain/(base*base)*1.15);

   // The rays: angles, widths, envelope, soft discs and scroll phase are those of the dark hero.
   float co=cos(uSpin),si=sin(uSpin);vec2 turned=mat2(co,si,-si,co)*q;
   float rayAngle=plain>.0001?atan(turned.y,turned.x):0.,rim=base*(1.+.025*sin(uTime*BREATH))+uSpread*.05;
   float first=max(0.,sin(rayAngle*13.+uPhase*.14)),second=max(0.,sin(rayAngle*7.-uPhase*.09+.8));
   float rays=pow(first,18.)*.55+pow(second,9.)*.45,soft=pow(first,7.)*.55+pow(second,4.)*.45;
   float envelope=smoothstep(rim*.63,rim*1.04,plain)*exp(-max(plain-rim,0.)*1.8);
   float bokeh=0.;
   for(int i=0;i<6;i++){
    float f=float(i),a=f*1.047+.32+uPhase*.025,size=.045+.035*(.5+.5*sin(f*3.1));
    float away=length(turned-vec2(cos(a),sin(a))*(rim+.08+sin(f*2.)*.08));
    bokeh+=(1.-smoothstep(size*.35,size*1.65,away))*.055+exp(-abs(away-size)*120.)*.024;
   }
   // Their look: bundles of finer beams of uneven strength, lit and exposed like a photograph of real sunlight.
   vec2 dir=turned/max(plain,.0001);
   float fibres=.50*noise(dir*13.+3.)+.32*noise(dir*34.+11.)+.18*noise(dir*80.+29.);
   float far=clamp((plain-rim*.8)/(rim*1.2),0.,1.);
   float beam=mix(rays*.72+soft*.34,soft*.62+rays*.22,far)*(.12+1.75*smoothstep(.18,.80,fibres))*(.30+1.4*noise(dir*3.1+7.))*(.78+.44*noise(q*4.5+uPhase*.08));
   float shaft=beam*envelope*.27,veil=1.-exp(-shaft*1.5);
   vec3 air=mix(vec3(.86,.95,1.),vec3(.36,.70,1.12),smoothstep(base*.45,base*1.30,plain));
   vec3 lit=air*mix(vec3(1.),vec3(1.,.97,.62),veil)+(shaft+bokeh*.12)*vec3(1.25,.92,.36)+pow(sun,1.5)*vec3(2.7,2.45,2.3);
   vec3 exposed=1.-exp(-lit*1.6);float grey=dot(exposed,vec3(.2126,.7152,.0722));
   vec3 colour=pow(clamp(grey+(exposed-grey)*1.35,0.,1.),vec3(1./2.2));
   // The light steps back behind the captions, so they stay easy to read.
   float quiet=0.;
   for(int i=0;i<3;i++){vec2 away=max(abs(vUv-uText[i].xy)-uText[i].zw,0.)*vec2(uAspect,1.);quiet=max(quiet,exp(-dot(away,away)*420.));}
   float lamp=1.-.66*quiet;
   // The panel: silver lines and a slightly different shade per cell. They step back where the sunlight passes.
   vec2 px=vec2(vUv.x,1.-vUv.y)*uSize;vec4 face=panel(px);
   float blue=smoothstep(.02,.22,1.-colour.r),calm=(1.-.6*clamp(veil*1.2+sun*.8,0.,1.))*(1.-.5*wide)*(1.-.35*quiet);
   float sheen=smoothstep(.34,.80,noise(vec2((px.x+px.y*.55)/620.-uTime*.057,(px.y-px.x*.2)/1700.)));
   colour-=.5*face.w*vec3(.085,.038,.014)*blue;
   vec3 silver=mix(colour-vec3(.17,.075,.025),min(colour+vec3(.20,.12,.07),1.),smoothstep(.15,.7,1.-smoothstep(.80,1.,colour.r)));
   colour=mix(colour,silver,clamp(face.x*(.20+.22*sheen)+face.y*.34+face.z*.30,0.,1.)*blue*calm);
   // Near the ring the light turns white first, then sun gold.
   colour=mix(colour,vec3(1.),wide*.42*(1.-.9*veil));
   colour=mix(colour,vec3(1.,.965,.86),wide*wide*.10*lamp);
   colour=mix(colour,vec3(1.,.83,.40),thread*clamp(light*1.15,0.,1.)*.08*smoothstep(.10,.55,wide)*lamp);
   colour=mix(colour,vec3(1.,.72,.16),core*clamp(light*light*1.6,0.,1.)*.07*lamp);
   colour=mix(colour,vec3(1.,.645,.03),stroke*thread*.06*lamp);
   colour+=(hash(gl_FragCoord.xy)-.5)/255.;
   gl_FragColor=vec4(colour,uReveal);
  }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const u=Object.fromEntries(['uAspect','uPhase','uSpread','uReveal','uLines','uSpin','uTime','uCentre','uText','uCell','uBuses','uSize'].map(n=>[n,gl.getUniformLocation(program,n)]));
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
   // One full turn in about eight minutes, clockwise. The breathing starts over with it, seamlessly (42 of them).
   const lap=42*2*Math.PI/.54,seconds=performance.now()/1000%lap;
   gl.uniform1f(u.uSpin,seconds/lap*2*Math.PI);gl.uniform1f(u.uTime,seconds);gl.uniform1f(u.uReveal,ease(progress,.08,.36));
   gl.uniform1f(u.uPhase,progress*8);gl.uniform1f(u.uSpread,ease(progress,.6,.76)*(1-ease(progress,.8,.91)));
   // One filament every 9px, 7px on phones.
   gl.uniform1f(u.uLines,h/(w<600?7:9));
   // The panel's cells and inner lines, as in sky-drift.js.
   gl.uniform2f(u.uSize,w,h);gl.uniform1f(u.uCell,w<600?150:264);gl.uniform1f(u.uBuses,w<600?6:11);
   gl.drawArrays(gl.TRIANGLES,0,3);
  }};
 }
 const product=$('.about-product');let rays=product&&pair?createRays(product):null;
 requestAnimationFrame(frame);
 reduce.addEventListener('change',()=>location.reload());
})();
