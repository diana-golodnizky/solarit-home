/* Reviews and contact: the slow steam the hero had first, here in cool grey on the charcoal of solarit.co.il (#323232),
   and over it the face of a solar panel as faint silver lines. Runs on its own, never with the pointer.
   Reduced motion gets one still frame; without WebGL2 the flat charcoal stays.
   (With running water drops instead of steam: saved-sections/steam-glass-drops-panel.js.) */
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
uniform vec2 res;uniform float T,contact,phone,cellSize,buses;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*noise(p);p=m*p*2.03+3.1;a*=.5;}return s;}
// The face of a solar panel. x: thin silver lines inside a cell, y: gaps between cells, z: the little diamond where four
// cut corners meet, w: this cell's own shade (every cell catches the light a little differently).
vec4 panel(vec2 px){
 vec2 g=(px-vec2(.5*res.x,0.))/cellSize,f=(fract(g)-.5)*cellSize,id=floor(g);
 float bus=abs(fract(f.x/cellSize*buses+.5*mod(buses+1.,2.))-.5)*cellSize/buses;
 float thin=1.-smoothstep(.35,1.15,bus);
 vec2 e=.5*cellSize-abs(f);float gap=1.-smoothstep(.6,1.5,min(e.x,e.y));
 float cut=1.-smoothstep(-.7,.7,e.x+e.y-cellSize*.034);
 return vec4(thin*(1.-max(gap,cut)),gap,cut,hash(id+3.7)-.5);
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
 // The solar panel lies over it as lines only, a little clearer where the steam lights them
 vec4 face=panel(px);
 c+=(face.x*(.024+.045*wisp)+face.y*(.038+.055*wisp)+face.z*(.036+.05*wisp))*vec3(.95,1.,1.05);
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
  const at=name=>gl.getUniformLocation(program,name),uT=at('T');
  gl.uniform1f(at('contact'),contact?1:0);
  const scene={visible:false,lost:false,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.25);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   gl.uniform2f(at('res'),w,h);gl.uniform1f(at('phone'),w<=900?1:0);gl.uniform1f(at('cellSize'),w<600?150:264);gl.uniform1f(at('buses'),w<600?6:11);
   scene.draw();
  },draw(){if(scene.lost)return;gl.uniform1f(uT,clock+20);gl.drawArrays(gl.TRIANGLES,0,3);}};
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
  const step=Math.min((now-last)/1000,.1);last=now;clock+=step*PACE;
  for(const s of scenes)if(s.visible)s.draw();
 });
})();
