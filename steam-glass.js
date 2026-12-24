/* Reviews and contact: a steamed shower glass across the whole section. Drops run down and wipe the steam,
   and over it plays the whole About animation: the turning sun rays and the breathing ring of fine lines.
   The water itself is only white and sky blue, deliberately very faint (WASH: glass and light, DROPS: the drops themselves).
   Runs on its own, never with the pointer. Reduced motion gets one still frame; without WebGL2 the picture stays. */
(()=>{
 'use strict';
 if(!window.IntersectionObserver)return;
 const WASH=.065,DROPS=.17,PACE=.38; // PACE slows the drops only, not the ring
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const VERTEX=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform vec2 res;uniform float T,contact,phone,wash,dropWash,pace;
uniform float uAspect,uPhase,uSpread,uLines,uSpin,uTime,uBase;uniform vec2 uCentre;uniform vec4 uText[3];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3)*.08;}
// Distance to the ring: same uneven edge and same breath as in About (32% either way, 11.6 s).
float mean(){return phone>.5?.66*res.x/res.y:contact>.5?.58:.62;}
float ringD(vec2 p){
 float a=atan(p.y,p.x)+T*.013,e=sin(a*11.+T*.54)*.010+sin(a*7.-T*.81)*.009+sin(a*3.+T*.27)*.010;
 return length(p)-mean()*(1.+.316*sin(T*.54)+e*1.2);
}
// The light behind the glass; b is how blurred the steam makes it.
vec3 scene(vec2 p,float b){
 float d=ringD(p),cl=smoothstep(.3,.8,fbm(p*1.4+vec2(T*.03,T*.01)));
 vec3 c=mix(vec3(.36,.70,.95),vec3(.64,.86,.99),cl);
 c=mix(c,vec3(1.),exp(-d*d*mix(9.,6.,b))*.95);
 return mix(c,vec3(1.),exp(-d*d*mix(70.,17.,b))*.92);
}
// one layer of drops: xy = lens offset, z = cover, w = wiped trail
vec4 layer(vec2 q,float s,float seed){vec2 g=q*vec2(s,s*.42);float col=floor(g.x);g.y-=T*pace*(.055+.05*hash(vec2(col,seed)))+hash(vec2(col,seed+4.))*9.;
 vec2 id=vec2(col,floor(g.y)),f=fract(g)-vec2(.5,0.);float n=hash(id+seed),n2=hash(id+seed+8.);
 float t=fract(T*pace*(.05+.04*n)+n2);float x=(n-.5)*.55;float wob=sin(q.y*s*2.6+n*30.)*.07;
 float slip=t<.62?t/.62*.18:.18+smoothstep(.62,1.,t)*.62;float y=.12+slip;
 vec2 d=(f-vec2(x+wob*.6,y))*vec2(1.,1./.42);float rr=.13+.07*n2;float r=length(d*vec2(1.,.86-.20*step(d.y,0.)));
 float on=step(.45,n2)*smoothstep(0.,.08,t)*smoothstep(1.,.94,t);
 float m=smoothstep(rr,rr*.80,r)*on;
 float tr=smoothstep(rr*.85,rr*.35,abs(f.x-x-wob*.6))*smoothstep(y,y-.03,f.y)*smoothstep(.02,.12,f.y)*on;
 // beads left behind in the trail
 vec2 bq=vec2(f.x-x-wob*.6,(fract(g.y*7.)-.5)/7./.42);float br=rr*.34*hash(vec2(floor(g.y*7.),n));float bead=smoothstep(br,br*.6,length(bq))*tr;
 return vec4(d/rr*m+bq/max(br,.01)*bead,max(m,bead),tr);}
vec4 still(vec2 q,float s,float seed){vec2 g=q*s,id=floor(g),f=fract(g)-.5;float n=hash(id+seed),n2=hash(id.yx+seed*2.);vec2 d=f-(vec2(n,n2)-.5)*.6;float life=fract(T*pace*.03+n*7.);
 float rr=(.05+.17*n2*n2)*smoothstep(0.,.25,life);float r=length(d);float m=smoothstep(rr,rr*.72,r)*step(.30,n)*smoothstep(1.,.85,life);return vec4(d/max(rr,.01)*m,m,0.);}
// The whole About animation, line for line as in live-motion.js (createRays): turning sun rays, soft discs and the
// breathing ring of fine lines, in its own colours. Only the size (uBase) differs, to suit a full-width section.
const float BREATH=.54;
vec3 about(vec2 vUv){
  vec2 q=(vUv-uCentre)*vec2(uAspect,1.);
  // Fine upright filaments that never move. Each one bends the light a little, like a glass rod,
  // so the ring breaks into short slanted strokes where it crosses them.
  float x=q.x*uLines,cell=fract(x)-.5;
  float thread=exp(-cell*cell*26.),core=exp(-cell*cell*90.);
  vec2 p=vec2(q.x+cell*2.6/uLines,q.y);
  // The ring breathes in and out as in the reference: a plain sine, 32% either way, 11.6 seconds; its uneven edge turns slowly clockwise.
  float radial=length(p),angle=radial>.0001?atan(p.y,p.x):0.,turn=angle+uSpin;
  float base=uBase;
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
  // Threads at rest: barely deeper than the sky. Near the ring they fill with light: white first, then sun gold.
  colour=mix(colour,vec3(.42,.72,.95),core*.17*(1.-.8*sun)*(1.-wide)*(1.-.75*veil));
  colour=mix(colour,vec3(1.),wide*.42*(1.-.9*veil));
  colour=mix(colour,vec3(1.,.965,.86),wide*wide*.10*lamp);
  colour=mix(colour,vec3(1.,.83,.40),thread*clamp(light*1.15,0.,1.)*.08*smoothstep(.10,.55,wide)*lamp);
  colour=mix(colour,vec3(1.,.72,.16),core*clamp(light*light*1.6,0.,1.)*.07*lamp);
  colour=mix(colour,vec3(1.,.645,.03),stroke*thread*.06*lamp);
  return clamp(colour,0.,1.);
}
// Where words stand the drops step back.
float quiet(vec2 w){
 if(phone>.5)return .55;
 if(contact>.5)return smoothstep(.60,.72,w.x)*.6;
 float q=smoothstep(.0,.26,w.x)*smoothstep(.84,.58,w.x)*smoothstep(-.02,.34,w.y)*smoothstep(.86,.48,w.y);
 return max(q*.65,smoothstep(.78,.84,w.x)*smoothstep(.75,.6,w.y)*.5);
}
void main(){
 vec2 px=v*res,p=(px-.5*res)/res.y,q=px/760.;float k=quiet(v);
 vec4 A=layer(q,6.5,1.),B=layer(q+3.7,11.,7.),C=still(q,24.,3.),D=still(q+9.1,44.,5.);
 vec2 n=A.xy;float m=A.z;if(B.z>m){n=B.xy;m=B.z;}float wipe=max(A.w,B.w*.8);
 if(C.z>m&&wipe<.4){n=C.xy;m=C.z;}if(D.z>m&&wipe<.4){n=D.xy;m=D.z;}
 float mist=.26+.20*fbm(p*2.2+vec2(T*.02,-T*.045));
 vec3 air=vec3(.988,.996,1.);
 vec3 c=mix(mix(scene(p,1.),vec3(.975,.99,1.),mist),scene(p,.25),wipe*.8);
 c=mix(air,c,wash*(1.+.35*wipe*(1.-k)));
 if(m>.002){ // a drop is a small lens: the scene upside down, a shaded rim above, light below
  float r2=clamp(dot(n,n),0.,1.);vec3 lens=scene(p-n*(.16+.22*r2),.15);
  lens*=mix(vec3(.90,.965,1.),vec3(.58,.82,.97),smoothstep(.25,1.,r2)*smoothstep(.5,-.8,n.y));lens+=.30*smoothstep(.2,.9,n.y)*r2;
  lens=mix(air,min(lens,1.),dropWash);
  lens=mix(lens,vec3(1.),smoothstep(.10,.03,length(n-vec2(-.34,-.40)))*.9);
  c=mix(c,lens,m*(1.-.6*k));
 }
 // About's light over the wet glass: the drops show through it.
 vec3 lit=about(vec2(v.x,1.-v.y));
 c=lit*c;
 o=vec4(c+(hash(px)-.5)/255.,1.);
}`;
 const scenes=[];let clock=0;
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
 function create(host,contact){
  const canvas=document.createElement('canvas');canvas.className='sky-drift steam-glass';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.warn('steam-glass',gl.getProgramInfoLog(program));return;}
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const at=name=>gl.getUniformLocation(program,name),uRes=at('res'),uT=at('T'),uPhone=at('phone');
  const u=Object.fromEntries(['uAspect','uPhase','uSpread','uLines','uSpin','uTime','uBase','uCentre','uText'].map(n=>[n,at(n)]));
  const words=new Float32Array(12);
  gl.uniform1f(at('contact'),contact?1:0);gl.uniform1f(at('wash'),WASH);gl.uniform1f(at('dropWash'),DROPS);gl.uniform1f(at('pace'),PACE);
  const scene={visible:false,lost:false,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.25);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   gl.uniform2f(uRes,w,h);gl.uniform1f(uPhone,w<=900?1:0);
   gl.uniform1f(u.uAspect,w/h);gl.uniform1f(u.uLines,h/(w<600?7:9));
   // Centre of the section; on narrow screens the form fills the contact section, so there the light stands behind its heading.
   const intro=contact&&w<=900&&host.querySelector('.contact-intro'),at0=canvas.getBoundingClientRect(),r=intro&&intro.getBoundingClientRect();
   gl.uniform2f(u.uCentre,.5,r&&at0.height?1-(r.top+r.height/2-at0.top)/at0.height:.5);
   gl.uniform1f(u.uBase,Math.min(contact?.47:.50,w/h*.60));scene.height=h;scene.draw();
  },draw(){
   if(scene.lost)return;gl.uniform1f(uT,clock+(contact?5:0));
   const box=canvas.getBoundingClientRect(),progress=clamp((innerHeight-box.top)/(innerHeight+scene.height));
   // The light steps back behind whatever is written there now.
   words.fill(-9);[...host.querySelectorAll(contact?'.contact-intro':'.review-intro,.review:not([hidden]) blockquote,.review:not([hidden]) figcaption')].slice(0,3).forEach((el,i)=>{
    const r=el.getBoundingClientRect();if(r.width)words.set([(r.left+r.width/2-box.left)/box.width,1-(r.top+r.height/2-box.top)/box.height,r.width/2/box.width,r.height/2/box.height],i*4);});
   for(let i=0;i<12;i+=4)if(words[i]===-9)words[i+2]=words[i+3]=0;
   const lap=42*2*Math.PI/.54,seconds=(clock+(contact?5:0))%lap; // a full turn of the rays in about eight minutes, as in About
   gl.uniform4fv(u.uText,words);gl.uniform1f(u.uSpin,seconds/lap*2*Math.PI);gl.uniform1f(u.uTime,seconds);
   gl.uniform1f(u.uPhase,progress*8);gl.uniform1f(u.uSpread,ease(progress,.6,.76)*(1-ease(progress,.8,.91)));
   gl.drawArrays(gl.TRIANGLES,0,3);}};
  canvas.addEventListener('webglcontextlost',()=>{scene.lost=true;canvas.remove();host.classList.remove('has-steam');});
  host.prepend(canvas);host.classList.add('has-steam');scene.size();
  new ResizeObserver(()=>scene.size()).observe(canvas);
  new IntersectionObserver(list=>{scene.visible=list[list.length-1].isIntersecting;},{rootMargin:'80px'}).observe(canvas);
  scenes.push(scene);requestAnimationFrame(()=>canvas.classList.add('is-on'));
 }
 for(const [selector,contact] of [['.reviews-panel',false],['#contact',true]]){const host=document.querySelector(selector);if(host)create(host,contact);}
 if(calm||!scenes.length)return;
 let last=0;
 requestAnimationFrame(function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<30)return;
  clock+=Math.min((now-last)/1000,.1);last=now;
  for(const s of scenes)if(s.visible)s.draw();
 });
})();
