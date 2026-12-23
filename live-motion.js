/* Live page motion for the light homepage (see live-motion.css).
   Scroll values were measured on flexis-mobility.com: a panel starts growing when its top
   enters the viewport and is full size once the top has climbed 40% of the screen. */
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

 /* Pointer: photographs follow with a soft delay. */
 const pointer={x:0,y:0,tx:0,ty:0};
 if(matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>{pointer.tx=e.clientX/innerWidth-.5;pointer.ty=e.clientY/innerHeight-.5;},{passive:true});

 /* Panels that grow with the scroll */
 const growing=['.about-product','.faq-intro','.reviews-panel','.field-lookbook','.contact-form'].map($).filter(Boolean);
 const footer=$('.footer'),suns=[...document.querySelectorAll('.sun-watermark')],visible=new Set();
 const watcher=new IntersectionObserver(list=>list.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)),{rootMargin:'120px'});
 [...growing,footer,...drifting.map(d=>d.host),...suns].forEach(el=>el&&watcher.observe(el));
 const cache=new WeakMap();
 function set(el,name,value){let c=cache.get(el);if(!c)cache.set(el,c={});if(c[name]!==value){c[name]=value;el.style.setProperty(name,value);}}

 const track=$('.partners-track');let lastY=scrollY,speed=0;
 function frame(){
  requestAnimationFrame(frame);if(document.hidden)return;
  const vh=innerHeight,y=scrollY,limit=root.scrollHeight-vh;
  speed+=(Math.min(60,Math.abs(y-lastY))-speed)*.12;lastY=y;
  pointer.x+=(pointer.tx-pointer.x)*.06;pointer.y+=(pointer.ty-pointer.y)*.06;
  set(root,'--page',limit>0?clamp(y/limit).toFixed(4):'0');
  for(const el of growing){
   if(!visible.has(el)&&cache.has(el))continue;
   const top=el.getBoundingClientRect().top;
   // Anything being typed in stays at full size.
   set(el,'--grow',el.contains(document.activeElement)?'1':clamp((vh-top)/(vh*.4)).toFixed(4));
  }
  if(footer&&visible.has(footer))set(footer,'--grow',clamp((vh-footer.getBoundingClientRect().top)/Math.min(vh,footer.offsetHeight)).toFixed(4));
  for(const {host,targets,range} of drifting){
   if(!visible.has(host))continue;
   const r=host.getBoundingClientRect(),p=Math.max(-1,Math.min(1,(r.top+r.height/2-vh/2)/((vh+r.height)/2)));
   for(const t of targets){set(t,'--drift',(-p*range).toFixed(1)+'px');set(t,'--mx',(-pointer.x*26).toFixed(1)+'px');set(t,'--my',(-pointer.y*16).toFixed(1)+'px');}
  }
  for(const sun of suns)if(visible.has(sun))set(sun,'--turn',(y*.09).toFixed(1)+'deg');
  // The logo strip is livelier and speeds up a little while the page moves.
  if(track)for(const a of track.getAnimations()){const rate=Math.round((2.2+speed*.09)*20)/20;if(a.playbackRate!==rate)a.playbackRate=rate;}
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
