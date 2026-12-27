import * as T from './assets/vendor/three.module.js';
/* On-demand WebGL film strip. The photographic colour is unchanged at rest. */
export async function createFieldSlider(host, images, onFailure) {
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.className='field-webgl';renderer.domElement.setAttribute('aria-hidden','true');
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=2;
 const geometry=new T.PlaneGeometry(1,1,32,8),textures=[];let disposed=false;
 const vertex=`varying vec2 vUv; uniform float uVelocity;
 void main(){vUv=uv;vec3 p=position;p.xy*=1.-min(abs(uVelocity),1.)*.08;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
 const fragment=`precision highp float;
 varying vec2 vUv;uniform sampler2D uImage;uniform vec2 uCover;uniform vec2 uCenter;uniform vec2 uSize;uniform float uVelocity;uniform float uFocus;
 vec2 cover(vec2 p,vec2 factor){return p*factor+(1.-factor)*uCenter;}
 void main(){
   vec2 uv=vUv;float speed=min(abs(uVelocity),1.);
   vec3 base=texture2D(uImage,cover(uv,uCover)).rgb;
   vec2 offset=vec2(uVelocity*(2.+speed*5.)/uSize.x,0.);
   vec2 pixel=vec2(.8/uSize.x,0.);
   vec3 softened=(texture2D(uImage,cover(uv-pixel,uCover)).rgb+texture2D(uImage,cover(uv+pixel,uCover)).rgb)*.5;
   vec3 echo=(texture2D(uImage,cover(uv+offset-pixel,uCover)).rgb+texture2D(uImage,cover(uv+offset+pixel,uCover)).rgb)*.5;
   vec3 difference=max(abs(softened-echo)-vec3(.025),vec3(0.))*2.8;
   difference=mix(vec3(dot(difference,vec3(.2126,.7152,.0722))),difference,.55);
   vec3 colour=mix(base,base*.025+difference,smoothstep(.06,.8,speed)*.97);
   // Dimming uses the same CSS scrim in GPU and HTML fallback.
   vec2 q=abs((vUv-.5)*uSize)-(uSize*.5-6.);float dist=length(max(q,0.))+min(max(q.x,q.y),0.)-6.;
   gl_FragColor=vec4(colour,1.);
   #include <colorspace_fragment>
   // The colour layer of the services (charcoal #323232), lighter here (0, .46, .52 going down), lies on every photograph but the chosen one.
   float down=1.-vUv.y;float layer=down<.57?.46*clamp((down-.3)/.27,0.,1.):.46+.06*clamp((down-.57)/.32,0.,1.);
   // As with the services: a photograph that is not the chosen one sinks a little into the dark ground (#323232).
   gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(50.)/255.,.35*(1.-clamp(uFocus,0.,1.)));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(50.)/255.,layer*(1.-clamp(uFocus,0.,1.)));
 }`;
 let meshes=[];
 function dispose(){if(disposed)return;disposed=true;for(const m of meshes)m.material.dispose();for(const t of textures)t?.dispose();geometry.dispose();renderer.dispose();renderer.domElement.remove();host.classList.remove('has-webgl');}
 try {
  const loader=new T.TextureLoader();
  const loaded=await Promise.allSettled(images.map(async(item,i)=>{const texture=await loader.loadAsync(item.src);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;textures[i]=texture;}));
  if(loaded.some(result=>result.status==='rejected'))throw new Error('Field photograph unavailable');
  // WebGL UVs start at the bottom left. Mirror CSS object-position vertically.
  meshes=textures.map((texture,i)=>{const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:vertex,fragmentShader:fragment,uniforms:{uImage:{value:texture},uCenter:{value:new T.Vector2(images[i].focusX, 1-images[i].focusY)},uCover:{value:new T.Vector2(1,1)},uSize:{value:new T.Vector2(1,1)},uVelocity:{value:0},uFocus:{value:1}}});const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);return mesh;});
  host.append(renderer.domElement);
 }catch(error){dispose();throw error;}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();dispose();onFailure();},{once:true});
 const cover=(texture,w,h)=>{const imageAspect=texture.image.width/texture.image.height,aspect=w/h;return aspect>imageAspect?new T.Vector2(1,imageAspect/aspect):new T.Vector2(aspect/imageAspect,1);};
 let lastW=0,lastH=0;
 return {dispose,render(layout,position,velocity){
  if(disposed)return;
  const {width,height,photoWidth,photoHeight,step,top}=layout;
  if(width!==lastW||height!==lastH){renderer.setSize(width,height,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();lastW=width;lastH=height;}
  meshes.forEach((mesh,i)=>{const p=layout.panels[i];mesh.visible=p.left+p.width>0&&p.left<width;if(!mesh.visible)return;mesh.scale.set(p.width,p.height,1);mesh.position.set(p.left+p.width/2-width/2,height/2-p.top-p.height/2,0);const u=mesh.material.uniforms;u.uSize.value.set(p.width,p.height);u.uVelocity.value=velocity;u.uFocus.value=p.focus;// One zoom for all: a photograph always has the size it has when chosen, and moving to it only opens the frame around it.
   const wide=Math.max(p.width,layout.frames[i].wide),c=cover(textures[i],wide,p.height);u.uCover.value.set(c.x*p.width/wide,c.y);});
  renderer.render(scene,camera);host.classList.add('has-webgl');
 }};
}
