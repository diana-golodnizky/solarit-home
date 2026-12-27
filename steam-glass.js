/* Reviews and contact: three quiet layers across the whole section.
   1. The sky picture, whose clouds drift exactly as in sky-drift.js (same speed, same two-copy blend, no seam).
   2. Fine upright lines, one every 9px. Like glass rods they bend the clouds that pass behind them, and a broad
      soft light wanders along them.
   3. Drops of water running slowly down; very faint (DROPS, PACE).
   4. The face of a solar panel: cells with cut corners, thin silver lines and a sliding reflection (reeded glass instead:
      saved-sections/steam-glass-reeded-glass.js; neither: saved-sections/steam-glass-drops-flat.js).
   All of it in the charcoal grey of solarit.co.il (#323232).
   Runs on its own, never with the pointer. Reduced motion gets one still frame; without WebGL2 the picture stays. */
(()=>{
 'use strict';
 if(!window.IntersectionObserver)return;
 const DROPS=.24,PACE=.38,LINES=.6,SPEED=36,TRAVEL=.30;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const VERTEX=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
 const FRAGMENT=`#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform vec2 res,fit,broadSize;uniform float T,contact,phone,dropWash,pace,lines,moment,travel,pitch,cellSize,buses;uniform sampler2D sky,broad;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3)*.08;}
// Smooth (B-spline) reading of the tiny broad-colour picture.
vec3 base(vec2 uv){
 vec2 st=uv*broadSize-.5,i=floor(st),f=st-i,f2=f*f,f3=f2*f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)/broadSize,b=(i+1.5+w3/g1)/broadSize;
 return (texture(broad,a).rgb*g0.x+texture(broad,vec2(b.x,a.y)).rgb*g1.x)*g0.y+(texture(broad,vec2(a.x,b.y)).rgb*g0.x+texture(broad,b).rgb*g1.x)*g1.y;
}
vec3 detail(vec2 uv){return texture(sky,uv).rgb-base(uv);}
vec3 clouds(vec2 px){
 vec2 uv=(px/res-.5)*fit+.5;if(contact>.5)uv.x=1.-uv.x;
 float at=moment+.09*sin(uv.x*5.1+uv.y*2.3)+.06*sin(uv.y*6.7-uv.x*1.9);
 float a=fract(at),b=fract(at+.5),wa=.5-.5*cos(a*6.2831853),wb=1.-wa;
 vec2 way=vec2(contact>.5?-1.:1.,.16)*travel;
 vec2 fold=.013*vec2(sin(uv.y*11.+uv.x*3.+T*.55),sin(uv.x*10.-uv.y*4.-T*.45));
 vec3 d=(detail(uv+fold-way*(a-.5))*wa+detail(uv+fold.yx-way*(b-.5))*wb)*pow(wa*wa+wb*wb,-.5),still=base(uv);
 return clamp(still+d*smoothstep(.05,.2,1.-still.r),0.,1.);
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
vec4 bead(vec2 q,float s,float seed){vec2 g=q*s,id=floor(g),f=fract(g)-.5;float n=hash(id+seed),n2=hash(id.yx+seed*2.);vec2 d=f-(vec2(n,n2)-.5)*.6;float life=fract(T*pace*.03+n*7.);
 float rr=(.05+.17*n2*n2)*smoothstep(0.,.25,life);float r=length(d);float m=smoothstep(rr,rr*.72,r)*step(.30,n)*smoothstep(1.,.85,life);return vec4(d/max(rr,.01)*m,m,0.);}
// Where words stand the drops step back.
float quiet(vec2 w){
 if(phone>.5)return .55;
 if(contact>.5)return smoothstep(.60,.72,w.x)*.6;
 float q=smoothstep(.0,.26,w.x)*smoothstep(.84,.58,w.x)*smoothstep(-.02,.34,w.y)*smoothstep(.86,.48,w.y);
 return max(q*.65,smoothstep(.78,.84,w.x)*smoothstep(.75,.6,w.y)*.5);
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
void main(){
 vec2 px=v*res,q=px/760.;float k=quiet(v);
 // Lines
 float cell=fract((px.x-.5*res.x)/pitch)-.5,thread=exp(-cell*cell*26.),core=exp(-cell*cell*90.);
 vec3 c=clouds(px+vec2(cell*pitch*2.6,0.));
 vec2 m0=px/760.;float light=smoothstep(.34,.72,noise(vec2(m0.x*1.9-T*.16,m0.y*.8+T*.05))*.7+noise(vec2(m0.x*4.1+T*.11,m0.y*1.3-T*.07))*.3);
 float show=lines*(1.-.45*k);
 c=mix(c,vec3(.36,.68,.94),core*(.09+.20*(1.-light))*show);
 c=mix(c,vec3(1.),thread*light*.34*show);
 // Drops
 vec4 A=layer(q,6.5,1.),B=layer(q+3.7,11.,7.),C=bead(q,24.,3.),D=bead(q+9.1,44.,5.);
 vec2 n=A.xy;float m=A.z;if(B.z>m){n=B.xy;m=B.z;}float wipe=max(A.w,B.w*.8);
 if(C.z>m&&wipe<.4){n=C.xy;m=C.z;}if(D.z>m&&wipe<.4){n=D.xy;m=D.z;}
 c*=mix(vec3(1.),vec3(.955,.982,1.),wipe*.45*(1.-k));
 float ground=dot(c,vec3(.25,.60,.15));
 if(m>.002){ // a drop is a small lens: the sky upside down, a blue rim above, light below
  float r2=clamp(dot(n,n),0.,1.);vec3 lens=clouds(px-n*(60.+90.*r2));
  vec3 rim=mix(vec3(.90,.965,1.),vec3(.40,.72,.94),smoothstep(.25,1.,r2)*smoothstep(.5,-.8,n.y));
  lens=lens*mix(vec3(1.),rim,dropWash*2.2)+vec3(.55)*dropWash*smoothstep(.2,.9,n.y)*r2;
  lens=mix(lens,vec3(1.),smoothstep(.10,.03,length(n-vec2(-.34,-.40)))*.8);
  c=mix(c,min(lens,1.),m*(.85-.4*k));
 }
 // The charcoal of solarit.co.il (#323232), with the clouds a breath lighter and darker around it
 float grey=dot(c,vec3(.25,.60,.15));// the drops keep their shading on it
 c=vec3(mix(.172,.212,smoothstep(.66,1.,ground))+(grey-ground)*.5+(m>.002?m*.035:0.));
 // The face of a solar panel: each cell in its own shade, silver lines lit by a soft cool reflection that slides slowly over the glass
 vec4 face=panel(px);
 vec2 g=vec2(px.x+px.y*.45,px.y-px.x*.12)/900.+contact*vec2(2.35,.6);
 vec2 bend=vec2(noise(g*1.3+vec2(T*.021,3.)),noise(g*1.3+vec2(8.,-T*.026)));
 float glow=noise(g*vec2(1.6,.8)+bend*1.3+vec2(-T*.034,T*.012));
 glow=smoothstep(.40,.86,glow)*(1.-.3*k);
 c+=glow*.13*vec3(.93,1.,1.07)+face.w*(.011+.018*glow);
 c+=(face.x*(.018+.055*glow)+face.y*(.030+.070*glow)+face.z*(.028+.060*glow))*vec3(.95,1.,1.05)*(1.-.35*k)*(1.-m*.75);
 o=vec4(c+(hash(px)-.5)/255.,1.);
}`;
 const scenes=[];let clock=0;
 const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
 const small=(img,w,h)=>{ // halve step by step: a clean average, not a sparse sample
  let from=img,cw=img.naturalWidth,ch=img.naturalHeight;
  for(;;){
   const nw=Math.max(w,Math.ceil(cw/2)),nh=Math.max(h,Math.ceil(ch/2)),c=document.createElement('canvas');
   c.width=nw;c.height=nh;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(from,0,0,nw,nh);
   from=c;cw=nw;ch=nh;if(nw===w&&nh===h)return c;
  }
 };
 async function create(host,file,contact){
  const img=await load(`assets/light/${file}.jpg`);
  const canvas=document.createElement('canvas');canvas.className='sky-drift steam-glass';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s);}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.warn('steam-glass',gl.getProgramInfoLog(program));return;}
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
  const at=name=>gl.getUniformLocation(program,name),uT=at('T'),uMoment=at('moment');
  gl.uniform2f(at('broadSize'),bw,bh);gl.uniform1f(at('travel'),TRAVEL);gl.uniform1f(at('contact'),contact?1:0);
  gl.uniform1f(at('dropWash'),DROPS);gl.uniform1f(at('pace'),PACE);gl.uniform1f(at('lines'),LINES);
  const scene={visible:false,lost:false,moment:.25,cycle:30,size(){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio||1,1.5);
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);gl.viewport(0,0,canvas.width,canvas.height);
   const cover=Math.max(w/iw,h/ih);gl.uniform2f(at('fit'),w/(iw*cover),h/(ih*cover));
   gl.uniform2f(at('res'),w,h);gl.uniform1f(at('phone'),w<=900?1:0);gl.uniform1f(at('pitch'),w<600?7:9);gl.uniform1f(at('cellSize'),w<600?150:264);gl.uniform1f(at('buses'),w<600?6:11);
   scene.cycle=iw*cover*TRAVEL/(w<700?SPEED*.75:SPEED);scene.draw();
  },draw(){if(scene.lost)return;gl.uniform1f(uT,clock+(contact?5:0));gl.uniform1f(uMoment,scene.moment);gl.drawArrays(gl.TRIANGLES,0,3);}};
  canvas.addEventListener('webglcontextlost',()=>{scene.lost=true;canvas.remove();host.classList.remove('has-steam');});
  host.prepend(canvas);host.classList.add('has-steam');scene.size();
  new ResizeObserver(()=>scene.size()).observe(canvas);
  new IntersectionObserver(list=>{scene.visible=list[list.length-1].isIntersecting;},{rootMargin:'80px'}).observe(canvas);
  scenes.push(scene);requestAnimationFrame(()=>canvas.classList.add('is-on'));
 }
 for(const [selector,file,contact] of [['.reviews-panel','reviews',false],['#contact','contact',true]]){
  const host=document.querySelector(selector);if(host)create(host,file,contact).catch(()=>{});
 }
 if(calm)return;
 let last=0;
 requestAnimationFrame(function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<30)return;
  const step=Math.min((now-last)/1000,.1);last=now;clock+=step;
  for(const s of scenes)if(s.visible){s.moment=(s.moment+step/s.cycle)%1;s.draw();}
 });
})();
