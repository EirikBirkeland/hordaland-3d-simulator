import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const capacity=8192, roofs=6
const vertexShader=`
attribute vec4 seed;
uniform float elapsed, intensity, wind, screenHeight;
uniform int roofCount;
uniform vec3 roofCentre[${roofs}];
uniform vec4 roofShape[${roofs}];
varying vec2 streak;
varying float opacity,sky;

void main(){
 gl_Position=vec4(2.,2.,2.,1.);
 float level=float(gl_InstanceID)/${capacity}.;
 float radius=(gl_InstanceID%8==0)?4.25:10.5;
 // The periodic volume follows the eye, but the individual drops are
 // anchored in world space. Looking around while paused preserves parallax.
 float speed=5.7+2.8*seed.w;
 float drift=1.05+3.5*level+.54*seed.x;
 vec2 surge=vec2(.8,-.6);
 float phase=.84*elapsed+seed.z*.82;
 vec3 p=(seed.xyz-.5)*2.*radius-cameraPosition;
 p.y-=elapsed*speed;
 p.xz+=surge*(drift*elapsed+wind*sin(phase));
 p=mod(p+radius,2.*radius)-radius;
 float dist=length(p);
 float height=p.y+cameraPosition.y;
 vec3 eye=mat3(viewMatrix)*p;
 if(dist>=radius||dist<=.46||height<=-.08||eye.z>=-.18)return;

 vec2 gust=surge*(drift+.84*wind*cos(phase));
 // Trace the path back to nearby bridge spans, roofs and dock slabs.
 for(int i=0;i<roofCount;i++){
  float rise=roofCentre[i].y-height;
  if(rise<=0.)continue;
  vec2 d=p.xz+cameraPosition.xz-roofCentre[i].xz-gust*(rise/speed);
  vec4 s=roofShape[i];
  vec2 local=mat2(s.x,s.y,-s.y,s.x)*d;
  if(all(lessThan(abs(local),s.zw)))return;
 }

 // Project the fall direction before widening the exposure into a streak.
 // Keep a pixel-wide core for the fine drops and reduce their contrast.
 vec3 velocity=mat3(viewMatrix)*vec3(gust.x,-speed,gust.y);
 vec2 motion=velocity.xy-velocity.z*eye.xy/eye.z;
 vec2 side=vec2(motion.y,-motion.x)*inversesqrt(max(1.e-6,dot(motion,motion)));
 float pixels=.5*screenHeight*projectionMatrix[1][1]/(-eye.z);
 float width=pixels*mix(.00054,.00115,seed.w);
 float halfWidth=clamp(width,1.12,3.6);
 float timeOffset=position.y*(.005+.003*seed.y);
 eye+=velocity*timeOffset;
 eye.xy+=position.x*side*(halfWidth/pixels);
 gl_Position=projectionMatrix*vec4(eye,1.);

 float fade=smoothstep(.46,1.25,dist)*(1.-smoothstep(.56*radius,radius,dist));
 fade*=smoothstep(.012,.16,height-speed*timeOffset)*smoothstep(0.,.045,intensity-level);
 float coverage=clamp(.22+width/halfWidth,.30,.86);
 opacity=fade*coverage*(.15+.19*seed.w)*(.62+.38*intensity);
 sky=smoothstep(.02,.17,p.y/dist);
 streak=position.xy;
}`

const fragmentShader=`
uniform highp sampler2D rainDepth;
uniform vec3 tint;
varying vec2 streak;
varying float opacity,sky;
void main(){
 // The water compositor has already drawn the sea on the output canvas.
 // Test the opaque scene's depth here to keep rain behind land and boats.
 float depth=texelFetch(rainDepth,ivec2(gl_FragCoord.xy),0).x;
 if(gl_FragCoord.z>=depth)discard;
 float profile=1.-streak.x*streak.x;
 float taper=smoothstep(-1.,.05,streak.y)*(1.-smoothstep(.57,1.,streak.y));
 // Each drop reflects a little sky against dark water and refracts
 // a darker strip of shore when silhouetted against the open sky.
 vec3 light=mix(tint,vec3(.13,.17,.21),sky*step(.999999,depth));
 gl_FragColor=vec4(light,opacity*profile*profile*taper);
 #include <colorspace_fragment>
}`

function shelters(ctx){
 const list=[...(ctx.decks??[]),...(ctx.blocks??[]).filter(b=>b.bottom>.6&&b.top-b.bottom<2.)]
 // Ignore the sloping road and car park collision surfaces.
 return list.filter(b=>!b.height&&b.w>1&&b.d>1).map(b=>({
  slab:b,reach:.5*Math.hypot(b.w,b.d),distance:0
 }))
}

export function precipitation(ctx,state){
 const rng=random(703422),seeds=new Float32Array(capacity*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=rng()
 const geometry=new T.InstancedBufferGeometry()
 geometry.instanceCount=0
 geometry.setIndex([0,1,2,0,2,3])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const size=new T.Vector2(),canopies=shelters(ctx),nearby=[]
 const centres=Array.from({length:roofs},()=>new T.Vector3())
 const shapes=Array.from({length:roofs},()=>new T.Vector4())
 const uniforms={
  elapsed:{value:0},intensity:{value:0},wind:{value:0},screenHeight:{value:1080},
  roofCentre:{value:centres},roofShape:{value:shapes},roofCount:{value:0},
  tint:{value:new T.Color()},rainDepth:{value:null}
 }
 const material=new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false
 })
 const rain=new T.Mesh(geometry,material)
 rain.name='Duesund rain'
 rain.layers.set(29)
 rain.frustumCulled=false
 rain.visible=false
 ctx.coast.add(rain)
 ctx.coast.userData.rain=rain
 function update({air,clock,camera}){
  rain.visible=air&&state.rain>0
  geometry.instanceCount=rain.visible?Math.ceil(capacity*state.rain):0
  if(!rain.visible)return
  uniforms.elapsed.value=clock
  uniforms.intensity.value=state.rain
  uniforms.wind.value=state.wind
  uniforms.tint.value.setRGB(.67,.76,.84).lerp(state.horizon,.48)
  const {x,y,z}=camera.position
  nearby.length=0
  for(const shelter of canopies){
   const {slab:b,reach}=shelter
   const h=b.y??b.top
   if(h<y-10.5||h<0)continue
   const dx=x-b.x,dz=z-b.z,r=reach+11+Math.max(0,h-y)
   if(dx*dx+dz*dz>r*r)continue
   shelter.distance=Math.hypot(dx,dz)-reach
   nearby.push(shelter)
  }
  if(nearby.length>roofs)nearby.sort((a,b)=>a.distance-b.distance)
  const count=Math.min(roofs,nearby.length)
  for(let n=0;n<count;n++){
   const b=nearby[n].slab
   const angle=b.yaw??0
   centres[n].set(b.x,b.y??b.top,b.z)
   shapes[n].set(Math.cos(angle),Math.sin(angle),b.w*.5,b.d*.5)
  }
  uniforms.roofCount.value=count
 }
 rain.onBeforeRender=renderer=>{uniforms.screenHeight.value=renderer.getDrawingBufferSize(size).y}
 function dispose(){
  uniforms.rainDepth.value=null
  delete ctx.coast.userData.rain
 }
 return {update,dispose}
}
