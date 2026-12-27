/* Reviews and contact, on the charcoal of solarit.co.il (#323232): the slow steam the hero had first, in cool grey,
   and in front of it drops of water running slowly down. Nothing else: no lines, no solar panel (Diana, 2026-12-27).
   Runs on its own, never with the pointer. Reduced motion gets one still frame; without WebGL2 the flat charcoal stays. */
(()=>{
 'use strict';
 if(!window.IntersectionObserver)return;
 const PACE=.19;     // as in sky-drift.js: the steam rises about 13px a second
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const VERTEX=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform vec2 res;uniform float T,D,contact,phone;const float DROPS=.24,pace=.38;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*noise(p);p=m*p*2.03+3.1;a*=.5;}return s;}
// one layer of drops: xy = lens offset, z = cover, w = wiped trail
vec4 layer(vec2 q,float s,float seed){vec2 g=q*vec2(s,s*.42);float col=floor(g.x);g.y-=D*pace*(.055+.05*hash(vec2(col,seed)))+hash(vec2(col,seed+4.))*9.;
 vec2 id=vec2(col,floor(g.y)),f=fract(g)-vec2(.5,0.);float n=hash(id+seed),n2=hash(id+seed+8.);
 float t=fract(D*pace*(.05+.04*n)+n2);float x=(n-.5)*.55;float wob=sin(q.y*s*2.6+n*30.)*.07;
 float slip=t<.62?t/.62*.18:.18+smoothstep(.62,1.,t)*.62;float y=.12+slip;
 vec2 d=(f-vec2(x+wob*.6,y))*vec2(1.,1./.42);float rr=.13+.07*n2;float r=length(d*vec2(1.,.86-.20*step(d.y,0.)));
 float on=step(.45,n2)*smoothstep(0.,.08,t)*smoothstep(1.,.94,t);
 float m=smoothstep(rr,rr*.80,r)*on;
 float tr=smoothstep(rr*.85,rr*.35,abs(f.x-x-wob*.6))*smoothstep(y,y-.03,f.y)*smoothstep(.02,.12,f.y)*on;
 // beads left behind in the trail
 vec2 bq=vec2(f.x-x-wob*.6,(fract(g.y*7.)-.5)/7./.42);float br=rr*.34*hash(vec2(floor(g.y*7.),n));float bead=smoothstep(br,br*.6,length(bq))*tr;
 return vec4(d/rr*m+bq/max(br,.01)*bead,max(m,bead),tr);}
vec4 bead(vec2 q,float s,float seed){vec2 g=q*s,id=floor(g),f=fract(g)-.5;float n=hash(id+seed),n2=hash(id.yx+seed*2.);vec2 d=f-(vec2(n,n2)-.5)*.6;float life=fract(D*pace*.03+n*7.);
 float rr=(.05+.17*n2*n2)*smoothstep(0.,.25,life);float r=length(d);float m=smoothstep(rr,rr*.72,r)*step(.30,n)*smoothstep(1.,.85,life);return vec4(d/max(rr,.01)*m,m,0.);}
// Where words stand the drops step back.
float still(vec2 w){
 if(phone>.5)return .55;
 if(contact>.5)return smoothstep(.60,.72,w.x)*.6;
 float q=smoothstep(.0,.26,w.x)*smoothstep(.84,.58,w.x)*smoothstep(-.02,.34,w.y)*smoothstep(.86,.48,w.y);
 return max(q*.65,smoothstep(.78,.84,w.x)*smoothstep(.75,.6,w.y)*.5);
}
// Where words stand the steam is a little thinner.
float quiet(vec2 w){
 if(phone>.5)return .6;
 if(contact>.5)return smoothstep(.60,.72,w.x);
 float q=smoothstep(.0,.26,w.x)*smoothstep(.84,.58,w.x)*smoothstep(-.02,.34,w.y)*smoothstep(.86,.48,w.y);
 return max(q,smoothstep(.78,.84,w.x)*smoothstep(.75,.6,w.y));
}
void main(){
 // The hero's first steam (saved-sections/sky-drift-steam-flat.js): same scale, same folding, same slow rise
 vec2 px=v*res,p=px/520.+contact*vec2(3.7,1.9),q=vec2(p.x,p.y+T*.13);
 vec2 w=vec2(fbm(q*1.2+vec2(0.,T*.05)),fbm(q*1.2+vec2(5.2,1.3-T*.04)));
 vec2 w2=vec2(fbm(q*1.5+w*2.1+vec2(1.7,9.2+T*.06)),fbm(q*1.5+w*2.1+vec2(8.3,2.8)));
 float s=fbm(vec2(q.x*1.5,q.y*.85)+w2*1.9);
 float wisp=smoothstep(.36,.78,s),edge=pow(1.-abs(2.*fract(s*3.2+.1)-1.),5.)*smoothstep(.36,.6,s);
 float thin=1.-.22*quiet(v);
 // On the charcoal of solarit.co.il (#323232): a breath darker between the wisps, soft cool grey where the steam is thick
 vec3 c=vec3(.178)+(wisp*.215+edge*.035)*thin*vec3(.95,1.,1.05);
 // Drops of water run down in front of the steam: each is a small lens, a dark rim above, light below, a tiny glint
 vec2 u=px/760.;float k=still(v);
 vec4 A=layer(u,6.5,1.),B=layer(u+3.7,11.,7.),C=bead(u,24.,3.),E=bead(u+9.1,44.,5.);
 vec2 n=A.xy;float m=A.z;if(B.z>m){n=B.xy;m=B.z;}float wipe=max(A.w,B.w*.8);
 if(C.z>m&&wipe<.4){n=C.xy;m=C.z;}if(E.z>m&&wipe<.4){n=E.xy;m=E.z;}
 if(m>.002){
  float r2=clamp(dot(n,n),0.,1.);vec3 sky=vec3(.80,.91,.98),lens=sky;
  vec3 rim=mix(vec3(.90,.965,1.),vec3(.40,.72,.94),smoothstep(.25,1.,r2)*smoothstep(.5,-.8,n.y));
  lens=lens*mix(vec3(1.),rim,DROPS*2.2)+vec3(.55)*DROPS*smoothstep(.2,.9,n.y)*r2;
  lens=mix(lens,vec3(1.),smoothstep(.10,.03,length(n-vec2(-.34,-.40)))*.8);
  c+=dot(min(lens,1.)-sky,vec3(.25,.60,.15))*.66*m*(.85-.4*k)+m*.035;
  c+=(.45-wisp)*.05*m*(1.-.5*k); // seen through a drop the steam turns over: lighter on dark, darker on light
 }
 o=vec4(c+(hash(px)-.5)/255.,1.);
}`;
 const scenes=[];let clock=0;
 function create(host,contact){
  const canvas=document.createElement('canvas');canvas.className='sky-drift steam-glass';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.warn('steam-glass',gl.getProgramInfoLog(program));return;}
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const at=name=>gl.getUniformLocation(program,name),uT=at('T'),uD=at('D');
  gl.uniform1f(at('contact'),contact?1:0);
  const scene={visible:false,lost:false,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.25);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   gl.uniform2f(at('res'),w,h);gl.uniform1f(at('phone'),w<=900?1:0);
   scene.draw();
  },draw(){if(scene.lost)return;gl.uniform1f(uT,clock*PACE+20);gl.uniform1f(uD,clock+(contact?5:0));gl.drawArrays(gl.TRIANGLES,0,3);}};
  canvas.addEventListener('webglcontextlost',()=>{scene.lost=true;canvas.remove();host.classList.remove('has-steam');});
  host.prepend(canvas);host.classList.add('has-steam');scene.size();
  new ResizeObserver(()=>scene.size()).observe(canvas);
  new IntersectionObserver(list=>{scene.visible=list[list.length-1].isIntersecting;},{rootMargin:'80px'}).observe(canvas);
  scenes.push(scene);requestAnimationFrame(()=>canvas.classList.add('is-on'));
 }
 for(const [selector,contact] of [['.reviews-panel',false],['#contact',true]]){
  const host=document.querySelector(selector);if(host)create(host,contact);
 }
 if(calm)return;
 let last=0;
 requestAnimationFrame(function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<30)return;
  const step=Math.min((now-last)/1000,.1);last=now;clock+=step;
  for(const s of scenes)if(s.visible)s.draw();
 });
})();
