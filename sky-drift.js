/* The light-blue backgrounds (hero, FAQ; reviews and contact have steam-glass.js): their own cloud texture drifts, calmly and without end.
   Each picture is split into its broad colour (which stays exactly where it is, so every fade keeps its place)
   and the cloud detail over it. Only the detail travels. Two copies of it, half a cycle apart, take turns:
   a copy jumps back only while it is fully faded out, so there is no seam and no visible loop.
   Runs on its own, never with the pointer. Without WebGL2, or with reduced motion, the still picture remains. */
(()=>{
 'use strict';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return;
 const SPEED=36;     // px a second
 const TRAVEL=.30;   // of the picture's width, per cycle
 const VERTEX=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D sky,broad;uniform vec2 fit,broadSize;uniform float time,clock,travel,mirror;
// Smooth (B-spline) reading of the tiny broad-colour picture.
vec3 base(vec2 uv){
 vec2 st=uv*broadSize-.5,i=floor(st),f=st-i,f2=f*f,f3=f2*f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)/broadSize,b=(i+1.5+w3/g1)/broadSize;
 return (texture(broad,a).rgb*g0.x+texture(broad,vec2(b.x,a.y)).rgb*g1.x)*g0.y+(texture(broad,vec2(a.x,b.y)).rgb*g0.x+texture(broad,b).rgb*g1.x)*g1.y;
}
vec3 detail(vec2 uv){return texture(sky,uv).rgb-base(uv);}
void main(){
 vec2 uv=(v-.5)*fit+.5;if(mirror>.5)uv.x=1.-uv.x;
 // Neighbouring areas are at slightly different moments, so the sky never changes all at once.
 float moment=time+.09*sin(uv.x*5.1+uv.y*2.3)+.06*sin(uv.y*6.7-uv.x*1.9);
 float a=fract(moment),b=fract(moment+.5);
 vec2 way=vec2(mirror>.5?-1.:1.,.16)*travel;
 float wa=.5-.5*cos(a*6.2831853),wb=1.-wa;
 // The clouds also swell and fold a little on their way, as real ones do.
 vec2 fold=.013*vec2(sin(uv.y*11.+uv.x*3.+clock*.55),sin(uv.x*10.-uv.y*4.-clock*.45));
 vec3 d=detail(uv+fold-way*(a-.5))*wa+detail(uv+fold.yx-way*(b-.5))*wb;
 d*=pow(wa*wa+wb*wb,-.5); // keeps the texture's strength while the two copies overlap
 vec3 still=base(uv);
 d*=smoothstep(.05,.2,1.-still.r); // where the sky fades to white there are no clouds, only faint picture banding
 o=vec4(clamp(still+d,0.,1.),1.);
}`;
 const scenes=[];
 let clock=0;
 const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
 const small=(img,w,h)=>{ // halve step by step: a clean average, not a sparse sample
  let from=img,cw=img.naturalWidth,ch=img.naturalHeight;
  for(;;){
   const nw=Math.max(w,Math.ceil(cw/2)),nh=Math.max(h,Math.ceil(ch/2)),c=document.createElement('canvas');
   c.width=nw;c.height=nh;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(from,0,0,nw,nh);
   from=c;cw=nw;ch=nh;if(nw===w&&nh===h)return c;
  }
 };
 async function create(host,src,mirror){
  const img=await load(src);
  const canvas=document.createElement('canvas');canvas.className='sky-drift';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  const iw=img.naturalWidth,ih=img.naturalHeight,bw=9,bh=Math.max(4,Math.round(bw*ih/iw));
  [[img,'sky',gl.MIRRORED_REPEAT],[small(img,bw,bh),'broad',gl.CLAMP_TO_EDGE]].forEach(([source,name,wrap],unit)=>{
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(unit)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   else{gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}
   gl.uniform1i(gl.getUniformLocation(program,name),unit);
  });
  const at=name=>gl.getUniformLocation(program,name),uFit=at('fit'),uTime=at('time'),uClock=at('clock');
  gl.uniform2f(at('broadSize'),bw,bh);gl.uniform1f(at('travel'),TRAVEL);gl.uniform1f(at('mirror'),mirror?1:0);
  const scene={canvas,visible:false,lost:false,moment:.25,cycle:30,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.25);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   const cover=Math.max(w/iw,h/ih);gl.uniform2f(uFit,w/(iw*cover),h/(ih*cover));
   scene.cycle=iw*cover*TRAVEL/(innerWidth<700?SPEED*.75:SPEED);scene.draw();
  },draw(){if(scene.lost)return;gl.uniform1f(uTime,scene.moment);gl.uniform1f(uClock,clock);gl.drawArrays(gl.TRIANGLES,0,3);}};
  canvas.addEventListener('webglcontextlost',()=>{scene.lost=true;canvas.remove();});
  host.prepend(canvas);scene.size();
  new ResizeObserver(()=>scene.size()).observe(canvas);
  new IntersectionObserver(list=>{scene.visible=list[list.length-1].isIntersecting;},{rootMargin:'80px'}).observe(canvas);
  scenes.push(scene);requestAnimationFrame(()=>canvas.classList.add('is-on'));
 }
 let last=0;
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<30)return;
  const step=Math.min((now-last)/1000,.1);last=now;clock+=step;
  for(const s of scenes)if(s.visible){s.moment=(s.moment+step/s.cycle)%1;s.draw();}
 }
 requestAnimationFrame(frame);
 for(const [selector,file,mirror] of [['.hero>.live-bg','hero'],['.about-product','about-sky'],['.faq-intro','faq']]){
  const host=document.querySelector(selector);
  if(host)create(host,`assets/light/${file}.jpg`,mirror).catch(()=>{});
 }
})();
