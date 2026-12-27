/* The light-blue backgrounds (hero, questions): warm steam rising slowly, as from hot water, seen in the face of a solar panel:
   square cells with cut corners and thin silver lines. (Reeded glass instead: saved-sections/sky-drift-reeded-glass.js.)
   (Before the glass: saved-sections/sky-drift-steam-flat.js.)
   The section's own picture gives the broad colour, which stays where it is, so every fade keeps its place;
   the steam is white over it. Runs on its own, never with the pointer. Reduced motion gets one still frame;
   without WebGL2 the still picture remains. (The earlier drifting clouds: saved-sections/sky-drift-clouds.js.) */
(()=>{
 'use strict';
 if(!window.IntersectionObserver)return;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const STEAM=.74;    // how white the thickest steam gets
 const PACE=.19;     // the steam rises about 13px a second, as the drops in steam-glass.js run down
 const DEPTH=.13;    // how much deeper the blue is between the wisps
 const VERTEX=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D broad;uniform vec2 fit,broadSize,res;uniform float T,mirror,steam,depth,cellSize,buses,time;uniform vec3 sun;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<3;i++){s+=a*noise(p);p=m*p*2.03+3.1;a*=.5;}return s;}
// Smooth (B-spline) reading of the tiny broad-colour picture.
vec3 base(vec2 uv){
 vec2 st=uv*broadSize-.5,i=floor(st),f=st-i,f2=f*f,f3=f2*f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)/broadSize,b=(i+1.5+w3/g1)/broadSize;
 return (texture(broad,a).rgb*g0.x+texture(broad,vec2(b.x,a.y)).rgb*g1.x)*g0.y+(texture(broad,vec2(a.x,b.y)).rgb*g0.x+texture(broad,b).rgb*g1.x)*g1.y;
}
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
// Sunlight around the drawn sun of the questions panel, after the light of the About panel (live-motion.js): a wavy ring that
// breathes just outside the drawing, broken into short strokes by fine upright threads, and uneven beams spreading from it.
// x: beams, y: ring strokes, z: warmth near the ring.
vec3 sunlight(vec2 px){
 const float BREATH=.54;
 float base=sun.z*.62;vec2 q=(px-sun.xy)*vec2(1.,-1.)/base;
 float x=(px.x-.5*res.x)/(res.x<340.?7.:9.),cell=fract(x)-.5,thread=exp(-cell*cell*26.),core=exp(-cell*cell*90.);
 vec2 b=vec2(q.x+cell*23./base,q.y);
 float spin=time*.0129,radial=length(b),turn=atan(b.y,b.x)+spin;
 float edge=sin(turn*11.+time*BREATH)*.010+sin(turn*7.-time*BREATH*1.5)*.009+sin(turn*3.+time*BREATH*.5)*.010;
 float d=abs(radial-.76*(1.+.13*sin(time*BREATH)+edge*1.6));
 float stroke=exp(-d*d*1500.),light=.055/(d+.055),wide=exp(-d*4.6);
 float plain=length(q),co=cos(spin),si=sin(spin);vec2 t=mat2(co,si,-si,co)*q;float a=atan(t.y,t.x);
 float first=max(0.,sin(a*13.+.6)),second=max(0.,sin(a*7.+.8));
 float rays=pow(first,18.)*.55+pow(second,9.)*.45,soft=pow(first,7.)*.55+pow(second,4.)*.45;
 float envelope=smoothstep(.52,.95,plain)*exp(-max(plain-.95,0.)*.85);
 vec2 dir=t/max(plain,.0001);
 float fibres=.50*noise(dir*13.+3.)+.32*noise(dir*34.+11.)+.18*noise(dir*80.+29.),far=clamp((plain-.8)/1.2,0.,1.);
 float beam=mix(rays*.72+soft*.34,soft*.62+rays*.22,far)*(.12+1.75*smoothstep(.18,.80,fibres))*(.30+1.4*noise(dir*3.1+7.));
 return vec3(1.-exp(-beam*envelope*1.9),clamp(stroke*thread*.62+core*light*light*.42+thread*light*.16,0.,1.)*smoothstep(.05,.5,wide),wide);
}
void main(){
 vec2 uv=(v-.5)*fit+.5;if(mirror>.5)uv.x=1.-uv.x;
 vec3 still=base(uv);
 float blue=smoothstep(.02,.22,1.-still.r); // where the sky fades to white there is nothing to draw on
 vec2 px=v*res;
 vec2 p=px/760.+mirror*vec2(3.7,1.9),q=vec2(p.x,p.y+T*.13);
 // The steam folds into itself as it rises
 vec2 w=vec2(fbm(q*1.2+vec2(0.,T*.05)),fbm(q*1.2+vec2(5.2,1.3-T*.04)));
 vec2 w2=vec2(fbm(q*1.5+w*2.1+vec2(1.7,9.2+T*.06)),fbm(q*1.5+w*2.1+vec2(8.3,2.8)));
 float s=fbm(vec2(q.x*1.5,q.y*.85)+w2*1.9);
 float wisp=smoothstep(.26,.70,s),edge=pow(1.-abs(2.*fract(s*3.2+.1)-1.),5.)*smoothstep(.32,.5,s);
 vec3 c=still*(1.-depth*blue*vec3(1.35,.62,.18));
 c=mix(c,vec3(1.),clamp(wisp*steam+edge*.06,0.,1.));
 // The panel's lines step back where the sunlight passes
 vec3 ray=sun.z>0.?sunlight(px):vec3(0.);float calm=1.-.8*clamp(ray.x*1.4+ray.z*.8,0.,1.);
 // The panel: each cell in its own shade, silver lines, and a broad reflection sliding slowly across the glass
 vec4 cell=panel(px);
 float sheen=smoothstep(.34,.80,noise(vec2((px.x+px.y*.55)/620.-T*.30,(px.y-px.x*.2)/1700.)));
 vec2 in01=fract((px-vec2(.5*res.x,0.))/cellSize);
 c-=(.5+.5*cell.w+.2*(in01.y-.5))*vec3(.085,.038,.014)*blue;
 c+=sheen*vec3(.055,.035,.02)*blue;
 float ink=1.-smoothstep(.80,1.,c.r); // on the white steam the lines turn from silver to pale blue
 vec3 silver=mix(c-vec3(.17,.075,.025),min(c+vec3(.20,.12,.07),1.),smoothstep(.15,.7,ink));
 c=mix(c,silver,clamp(cell.x*(.20+.22*sheen)+cell.y*.34+cell.z*.30,0.,1.)*blue*calm);
 if(sun.z>0.){
  c=mix(c,vec3(1.,.993,.935),ray.x*.95*(.25+.75*blue));
  c=mix(c,vec3(1.,.965,.85),ray.z*.26*(.4+.6*blue));
  c=mix(c,vec3(1.,.83,.44),ray.y*.50);
 }
 o=vec4(clamp(c,0.,1.)+(hash(px)-.5)/255.,1.);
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
  [[small(img,bw,bh),'broad',gl.CLAMP_TO_EDGE]].forEach(([source,name,wrap],unit)=>{
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.uniform1i(gl.getUniformLocation(program,name),unit);
  });
  const at=name=>gl.getUniformLocation(program,name),uFit=at('fit'),uRes=at('res'),uT=at('T');
  gl.uniform2f(at('broadSize'),bw,bh);gl.uniform1f(at('steam'),STEAM);gl.uniform1f(at('depth'),DEPTH);gl.uniform1f(at('mirror'),mirror?1:0);
  const drawing=host.querySelector('.faq-watermark');
  const scene={canvas,visible:false,lost:false,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.25);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   const cover=Math.max(w/iw,h/ih);gl.uniform2f(uFit,w/(iw*cover),h/(ih*cover));
   gl.uniform2f(uRes,w,h);
   if(drawing){ // centre and size of the drawn sun, in the panel's own pixels whatever the scroll has scaled it to
    const grow=host.style.getPropertyValue('--grow');host.style.setProperty('--grow','1');
    const a=host.getBoundingClientRect(),b=drawing.getBoundingClientRect(),k=a.width?w/a.width:1;
    gl.uniform3f(at('sun'),(b.left+b.width/2-a.left)*k,(b.top+b.height/2-a.top)*k,b.width*k);
    if(grow)host.style.setProperty('--grow',grow);else host.style.removeProperty('--grow');
   }gl.uniform1f(at('cellSize'),w<600?150:264);gl.uniform1f(at('buses'),w<600?6:11);scene.draw();
  },draw(){if(scene.lost)return;gl.uniform1f(uT,clock+20);gl.uniform1f(at('time'),clock/PACE+4);gl.drawArrays(gl.TRIANGLES,0,3);}};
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
  const step=Math.min((now-last)/1000,.1);last=now;clock+=step*PACE;
  for(const s of scenes)if(s.visible)s.draw();
 }
 if(!calm)requestAnimationFrame(frame);
 for(const [selector,file,mirror] of [['.hero>.live-bg','hero'],['.faq-intro','faq']]){
  const host=document.querySelector(selector);
  if(host)create(host,`assets/light/${file}.jpg`,mirror).catch(()=>{});
 }
})();
