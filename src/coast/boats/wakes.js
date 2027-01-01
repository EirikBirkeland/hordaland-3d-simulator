import * as T from '../../../vendor/three/three.module.js'
import {hullWaves} from './hull-waves.js'
import {waveLevel} from '../water/waves.js'
import {rockRange} from '../../fjord/rock-range.js'

const {abs,sin,cos,exp,min,max}=Math
const step=.125,lifetime=12,rows=1+lifetime/step
const smooth=T.MathUtils.smoothstep

// Sample on simulation ticks. Keep the live end against the moving hull, but
// leave each older crest in the water where that hull actually passed.
function record(path,boat,clock){
 const last=path[0],dt=clock-last.t
 const {x,z,yaw,speed}=boat
 const delta=Math.atan2(sin(yaw-last.yaw),cos(yaw-last.yaw))
 if(!Number.isFinite(dt)||dt<0||dt>1.5||abs(delta)>.25+dt||
   Math.hypot(x-last.x,z-last.z)>.7+dt*1.6*max(abs(last.speed),abs(speed))){
  path.length=1
  // An analytic route can already have a wake on arrival or after a seek.
  if(boat.pose){
   for(let t=Math.floor(clock/step)*step;t>clock-lifetime;t-=step)path.push({...boat.pose(t),t})
  }else path.push({x,z,yaw,speed,t:clock})
 }else if(dt>0){
  for(let t=(Math.floor(last.t/step)+1)*step;t<=clock;t+=step){
   const f=(t-last.t)/dt
   const pose=boat.pose?boat.pose(t):{
    x:last.x+(x-last.x)*f,z:last.z+(z-last.z)*f,
    yaw:last.yaw+delta*f,speed:last.speed+(speed-last.speed)*f
   }
   path.splice(1,0,{...pose,t})
  }
  if(path.length>rows)path.length=rows
 }
 last.t=clock
 last.x=x
 last.z=z
 last.yaw=yaw
 last.speed=speed
}

const vertexShader=`
attribute vec4 wash;
varying vec4 plume;
varying vec3 point;
void main(){
 plume=wash;
 point=position;
 // Match the displacement envelope and the slope limit in seaRange.
 float eye=abs(cameraPosition.y);
 float range=max(.001,length(cameraPosition-vec3(point.x,0.,point.z)));
 point.y*=min(1.,eye/(.16*range))*(1.-smoothstep(55.,155.,range));
 point.y=clamp(point.y,-.82*eye,.82*eye);
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`

const fragmentShader=`
uniform highp sampler2D shoreDepth;
uniform sampler2D field;
uniform float elapsed,detail,weatherDirect,weatherDiffuse;
varying vec4 plume;
varying vec3 point;
void main(){
 // The main depth buffer contains the hulls, landing ramps and shoreline.
 float depth=texelFetch(shoreDepth,ivec2(gl_FragCoord.xy),0).x;
 if(gl_FragCoord.z>=depth)discard;
 float range=length(point-cameraPosition);
 vec2 p=point.xz-vec2(.065,-.043)*elapsed;
 vec3 patchNoise=texture2D(field,p*.094).rgb;
 vec3 lace=texture2D(field,p.yx*.39+.05*patchNoise.rb).rgb;
 float fine=1.-smoothstep(detail*.6,detail,range);
 float drift=.56*(patchNoise.r-.5)+.18*(lace.r-.5);
 float across=abs(plume.x+drift);
 float core=1.-smoothstep(.06,.87,across);
 float edge=1.-smoothstep(.53,1.,abs(plume.x));
 // A breaking lip along each divergent arm, a softer turbulent centre
 // behind the propeller. World-space noise lets the vessel pass through it.
 float rib=.5+.5*sin(plume.y*1.62+plume.x*4.3+3.2*patchNoise.r);
 float crest=mix(.56+.44*core,.22+.78*core*(.48+.52*rib),plume.w);
 float cells=.55*patchNoise.r+.45*lace.r+fine*(.26*lace.g+.19*(lace.b-.5));
 float white=smoothstep(.36,.71,cells+.08*core);
 float opacity=plume.z*edge*crest*(.22+.78*white);
 vec3 tint=mix(vec3(.18,.46,.45),vec3(.62,.75,.76),white)*weatherDiffuse;
 tint+=vec3(.18,.16,.13)*weatherDirect*white;
 gl_FragColor=vec4(tint,opacity);
 #include <colorspace_fragment>
}`

export function wakes(ctx,vessels){
 const waves=ctx.water?.wakes?.enabled?hullWaves(ctx.water.uniforms,vessels):null
 const tracks=vessels.map(boat=>({boat,path:[{}]}))
 const count=rows*tracks.length*4 // up to two bow and two stern strips
 const dynamic=(data,n)=>new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage)
 const position=dynamic(new Float32Array(count*9),3)
 const wash=dynamic(new Float32Array(count*12),4)
 const index=dynamic(new Uint16Array(count*12),1)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',position)
 geometry.setAttribute('wash',wash)
 geometry.setIndex(index)
 const water=ctx.water?.uniforms??{}
 const uniforms={
  elapsed:{value:0},detail:{value:rockRange.initial},shoreDepth:{value:null},field:water.field??{value:null},
  weatherDirect:water.weatherDirect??{value:1},weatherDiffuse:water.weatherDiffuse??{value:1}
 }
 const foam=new T.Mesh(geometry,new T.ShaderMaterial({
  vertexShader,fragmentShader,uniforms,transparent:true,depthTest:false,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true
 }))
 foam.name='Bow waves and stern wash'
 foam.layers.set(29)
 foam.frustumCulled=false
 foam.visible=false
 ctx.coast.add(foam)
 // As with rain, draw once over the finished sea, never into its reflection.
 function drawWakes(renderer,camera,depth){
  if(!foam.visible)return
  const mask=camera.layers.mask,clear=renderer.autoClear
  try{
   uniforms.shoreDepth.value=depth
   renderer.autoClear=false
   camera.layers.set(29)
   renderer.render(foam,camera)
  }finally{
   renderer.autoClear=clear
   camera.layers.mask=mask
   uniforms.shoreDepth.value=null
  }
 }
 ctx.coast.userData.drawWakes=drawWakes

 let vertices,indices
 function strip({boat,path},side,bow,clock,wind,fade){
  const {beam,length,kind}=boat,ferry=kind==='ferry'
  const end=bow&&kind==='launch'?.43:.47
  let previous=0
  for(const p of path){
   const age=clock-p.t,v=abs(p.speed),direction=Math.sign(p.speed)
   if(!age&&p!==path[0])continue
   if(v<.15){previous=0;continue}
   const d=v*age
   const along=(bow?-1:1)*direction*end*length
   // A cable ferry displaces water at its broad shoulders and leaves two
   // corner eddies. Only the powered small craft have a central prop wash.
   const lateral=ferry?beam*.42+(bow?.16:.083)*d+(bow?.9*(1-exp(-d)):0):
    bow?beam*(.05+.29*(1-exp(-1.35*d)))+.31*d:0
   const width=bow?min(1.85,.28+.028*beam+.055*d):min(3.2,.27*beam+.12*d)
   const c=cos(p.yaw),s=sin(p.yaw)
   const x=p.x+along*s+side*lateral*c,z=p.z+along*c-side*lateral*s
   const dx=width*c,dz=-width*s
   const height=ctx.highway?.height??ctx.terrain.height
   const bed=max(height(x,z),height(x+dx,z+dz),height(x-dx,z-dz))
   if(bed>-.18){previous=0;continue}
   const speed=smooth(v,.15,ferry?2.6:kind==='launch'?4.3:2.8)
   const decay=(1-smooth(age,2,lifetime))*(.27+.73*exp(-d*(bow?.135:.079)))
   const amount=fade*speed*decay*smooth(-bed,.18,.85)*(ferry&&!bow?.32:bow?.76:.69)
   for(let j=-1;j<=1;j++){
    const px=x+j*dx,pz=z+j*dz
    position.setXYZ(vertices,px,waveLevel(px,pz,clock,wind)+(waves?.height(px,pz)??0),pz)
    wash.setXYZW(vertices++,j,d,amount,bow?1:0)
   }
   if(previous===direction)for(let i=vertices-6;i<vertices-4;i++){
    index.setXYZ(indices,i,i+1,i+3)
    index.setXYZ(indices+3,i+1,i+4,i+3)
    indices+=6
   }
   previous=direction
  }
 }

 let lastClock
 function update({clock=0,paused,camera,air=true,weather={},near,detailMeters=rockRange.initial}){
  if(paused&&lastClock!=null)clock=lastClock
  // Keep recording foam paths, but skip the finite-difference grids when
  // the entire fleet is beyond the coast camera's far plane. A return
  // after a long absence already resets each grid on the clock jump.
  if(waves&&(!camera.far||vessels.some(b=>Math.hypot(b.x-camera.position.x,b.z-camera.position.z)<camera.far+100)))waves.update(clock)
  vertices=indices=0
  const {x,y,z}=camera.position,wind=weather.roughness??0
  for(const track of tracks){
   const {boat,path}=track
   if(lastClock!==clock)record(path,boat,clock)
   if(!air||y<=0||path.length<2)continue
   const range=camera.userData?.fullRange?Infinity:(boat.kind==='ferry'?640:360)*(near==='low'?.56:near==='medium'?.78:1)
   const distance=Math.hypot(x-path[0].x,z-path[0].z,y)
   if(distance>=range)continue
   const fade=(1-smooth(distance,range*.64,range))*smooth(y,0,.1)
   strip(track,-1,true,clock,wind,fade)
   strip(track,1,true,clock,wind,fade)
   if(boat.kind==='ferry'){
    strip(track,-1,false,clock,wind,fade)
    strip(track,1,false,clock,wind,fade)
   }else strip(track,0,false,clock,wind,fade)
  }
  lastClock=clock
  geometry.setDrawRange(0,indices)
  foam.visible=indices>0
  if(!foam.visible)return
  uniforms.elapsed.value=clock
  uniforms.detail.value=detailMeters
  for(const buffer of [position,wash,index]){
   buffer.clearUpdateRanges()
   buffer.addUpdateRange(0,buffer===index?indices:vertices*buffer.itemSize)
   buffer.needsUpdate=true
  }
 }
 function dispose(){
  waves?.dispose()
  if(ctx.coast.userData.drawWakes===drawWakes)delete ctx.coast.userData.drawWakes
 }
 return {update,dispose}
}
