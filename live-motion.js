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

 /* Sun rays of the dark site's hero, taken as they are from saved-sections/hero-thermal-bundle.js:
    same rays, ring, bokeh, strands, spread and scroll timing, turning slowly around the collectors. Only the look of the light
    is new: soft uneven beams exposed like a photograph, on the pale sky of the light page. */
 function createRays(host){
  const canvas=document.createElement('canvas');canvas.className='live-rays';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
  const vertex='attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fragment=`precision highp float;
  varying vec2 vUv;uniform float uAspect,uPhase,uSpread,uReveal,uLineFrequency,uLineSharpness,uSpin,uTime;uniform vec2 uCentre;
  const float uLineOpacity=.12,BREATH=.7853982;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
   vec2 q=(vUv-uCentre)*vec2(uAspect,1.);
   float radius=max(.35,min(.52,uAspect*.36))+uSpread*.05;
   float distortion=sin(q.y*17.+uPhase)*.003+sin(q.x*11.-uPhase)*.002;
   float strandAxis=dot(q,normalize(vec2(1.,-.36)))+distortion;
   float filament=pow(.5+.5*cos(strandAxis*uLineFrequency+uPhase*.4),uLineSharpness);
   float distanceToRing=abs(length(q)-radius);
   float ring=exp(-distanceToRing*235.);
   float trails=exp(-abs(length(vec2(q.x,q.y*.86))-radius)*17.);
   float ink=(.72+ring*.20+trails*.08)*filament*uLineOpacity;
   float radial=length(q);
   // The rays, their fibres and the soft discs turn together around the collectors.
   float co=cos(uSpin),si=sin(uSpin);vec2 turned=mat2(co,-si,si,co)*q;
   float angle=radial>.00001?atan(turned.y,turned.x):0.;
   float rays=pow(max(0.,sin(angle*13.+uPhase*.14)),18.)*.55
             +pow(max(0.,sin(angle*7.-uPhase*.09+.8)),9.)*.45;
   float rayEnvelope=smoothstep(radius*.63,radius*1.04,radial)*exp(-max(radial-radius,0.)*1.8);
   float halo=exp(-distanceToRing*7.)*.10;
   float glow=exp(-length(q-vec2(radius*.61,radius*.55))*3.4)*.16;
   float bokeh=0.;
   for(int i=0;i<6;i++){
    float f=float(i),a=f*1.047+.32+uPhase*.025;
    vec2 centre=vec2(cos(a),sin(a))*(radius+.08+sin(f*2.)*.08);
    float size=.045+.035*(.5+.5*sin(f*3.1));
    float d=length(turned-centre);
    bokeh+=(1.-smoothstep(size*.35,size*1.65,d))*.055;
    bokeh+=exp(-abs(d-size)*120.)*.024;
   }
   float lowerShade=mix(.52,1.,smoothstep(.05,.38,vUv.y));

   // Appearance only, from here on: the same rays, lit and exposed like a photograph of real sunlight.
   vec2 dir=turned/max(radial,.0001);
   // Every beam is a bundle of finer beams, uneven in strength, with haze drifting through it.
   float fibres=.50*noise(dir*13.+3.)+.32*noise(dir*34.+11.)+.18*noise(dir*80.+29.);
   float strength=.30+1.4*noise(dir*3.1+7.);
   float haze=.78+.44*noise(q*4.5+vec2(uPhase*.10,-uPhase*.06));
   // A brighter heart inside a wide, faint penumbra replaces the even painted wedge; edges soften outwards.
   float soft=pow(max(0.,sin(angle*13.+uPhase*.14)),6.)*.55+pow(max(0.,sin(angle*7.-uPhase*.09+.8)),3.5)*.45;
   float far=clamp((radial-radius*.8)/(radius*1.2),0.,1.);
   float beam=mix(rays*.72+soft*.34,soft*.62+rays*.22,far)*(.12+1.75*smoothstep(.18,.80,fibres))*strength*haze;
   // The light breathes: every eight seconds a wavering ring of it runs out and back through the still fibres.
   float breath=sin(uTime*BREATH),wave=sin(angle*9.+uTime*BREATH*1.4)*.016+sin(angle*5.-uTime*BREATH)*.022+sin(angle*2.+uTime*BREATH*.5)*.014;
   float crestAt=radius*(1.14+.34*breath)+wave,reachTo=1.+.20*breath;
   float crest=exp(-pow((radial-crestAt)/(radius*.24),2.));
   float reach=smoothstep(radius*.15,radius*1.04,radial+wave)*exp(-max(radial+wave-radius*.8*reachTo,0.)*3.1/reachTo);
   beam*=.58+1.05*crest*(.45+1.1*fibres);
   float sun=exp(-radial*radial/(radius*radius)*1.5);
   // Light is only ever added, in linear light, and the whole is exposed like film: strong light burns
   // to white, thin light stays warm, and the air between the beams keeps the pale blue of the page.
   vec3 air=mix(vec3(.86,.95,1.),vec3(.38,.71,1.12),clamp(smoothstep(radius*.35,radius*1.35,radial),0.,1.));
   air=mix(air,air*vec3(.80,.90,.96),clamp(ink*4.,0.,.8));
   float shaft=beam*reach*2.7,veil=1.-exp(-shaft*1.5);
   vec3 lit=air*mix(vec3(1.),vec3(1.,.90,.50),veil)+(shaft+halo*.6+glow*.6+bokeh*.6)*vec3(1.25,.78,.42)+sun*vec3(2.9,2.5,2.0);
   vec3 exposed=1.-exp(-lit*1.6);
   float grey=dot(exposed,vec3(.2126,.7152,.0722));
   vec3 colour=pow(clamp(grey+(exposed-grey)*1.35,0.,1.),vec3(1./2.2));
   colour+=(hash(gl_FragCoord.xy)-.5)/255.;
   gl_FragColor=vec4(colour,uReveal*mix(.75,1.,lowerShade));
  }`;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const u=Object.fromEntries(['uAspect','uPhase','uSpread','uReveal','uLineFrequency','uLineSharpness','uSpin','uTime','uCentre'].map(n=>[n,gl.getUniformLocation(program,n)]));
  host.prepend(canvas);let lost=false,w=0,h=0,centre=[.5,.5];
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});
  const ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  function measure(){w=host.clientWidth;h=host.clientHeight;const k=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);gl.viewport(0,0,canvas.width,canvas.height);
   // Centre of the collectors, measured at full size whatever the scroll has scaled the panel to.
   const grow=host.style.getPropertyValue('--grow');host.style.setProperty('--grow','1');
   const a=host.getBoundingClientRect(),c=pair.getBoundingClientRect();
   if(a.width&&c.width)centre=[(c.left+c.width/2-a.left)/a.width,1-(c.top+c.height/2-a.top)/a.height];
   if(grow)host.style.setProperty('--grow',grow);
  }
  new ResizeObserver(measure).observe(host);addEventListener('load',measure);measure();
  return{draw(){
   if(lost||!visible.has(host)||!w)return;
   // The hero's 0-1 scroll progress, here over the panel's own way through the screen.
   const top=host.parentElement.getBoundingClientRect().top,progress=clamp((innerHeight-top)/(innerHeight+h));
   const spacing=66*Math.max(innerWidth/684,h/776)/Math.hypot(1,.54),frequency=2*Math.PI*h/spacing;
   gl.uniform1f(u.uAspect,w/h);gl.uniform2f(u.uCentre,centre[0],centre[1]);
   // One full turn in eight minutes, clockwise. The breathing starts over with it, seamlessly (60 of them).
   const seconds=performance.now()/1000%480;
   gl.uniform1f(u.uSpin,-seconds/480*2*Math.PI);gl.uniform1f(u.uTime,seconds);gl.uniform1f(u.uPhase,progress*8);gl.uniform1f(u.uReveal,ease(progress,.08,.36));
   gl.uniform1f(u.uSpread,ease(progress,.6,.76)*(1-ease(progress,.8,.91)));
   gl.uniform1f(u.uLineFrequency,frequency);gl.uniform1f(u.uLineSharpness,16*Math.log(2)*(h/(frequency*1.25))**2);
   gl.drawArrays(gl.TRIANGLES,0,3);
  }};
 }
 const product=$('.about-product');let rays=product&&pair?createRays(product):null;
 requestAnimationFrame(frame);
 reduce.addEventListener('change',()=>location.reload());
})();
