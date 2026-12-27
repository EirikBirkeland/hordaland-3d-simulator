import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'
import {random} from '../../sites.js'
import {waveLevel} from '../water/waves.js'

const {sin,cos,abs,min}=Math
const {lerp,smoothstep}=T.MathUtils
const rate=24,history=4*rate,batch=12

// A soft patch represents the finest entrained air. Individual, larger
// bubbles resolve into a dim centre, silver rim and a small sky reflection.
const vertexShader=`
attribute vec4 drop;
attribute float opacity;
uniform float extinction,screenHeight;
varying vec2 p;
varying float alpha,patchSize;
void main(){
 vec4 eye=viewMatrix*vec4(drop.xyz,1.);
 float distanceM=length(eye.xyz);
 float radius=abs(drop.w);
 float footprint=2.5*max(0.,-eye.z)/(screenHeight*projectionMatrix[1][1]);
 float coverage=radius/max(radius,footprint);
 p=position.xz;
 patchSize=drop.w;
 // Fade large, diffuse patches before the camera passes through them.
 float cutoff=max(.045,2.2*radius);
 alpha=opacity*coverage*coverage*smoothstep(cutoff,2.*cutoff,-eye.z)
       *exp(-extinction*distanceM);
 if(alpha<.001){
  gl_Position=vec4(2.,2.,2.,1.);
  return;
 }
 eye.xy+=p*max(radius,footprint)*vec2(1.,.9);
 gl_Position=projectionMatrix*eye;
}`
const fragmentShader=`
uniform float light;
varying vec2 p;
varying float alpha,patchSize;
void main(){
 float r2=dot(p,p);
 if(r2>=1.)discard;
 vec3 silver=vec3(.66,.87,.89)*light;
 if(patchSize<0.){
  float soft=1.-r2;
  gl_FragColor=vec4(silver,alpha*soft*soft);
 }else{
  float rim=smoothstep(.28,.77,r2);
  float sky=1.-smoothstep(.03,.29,length(p-vec2(-.26,.49)));
  float gleam=.23+.72*smoothstep(.05,.94,p.y+.24*p.x);
  vec3 c=mix(vec3(.014,.10,.12)*light,silver,rim*gleam+sky);
  gl_FragColor=vec4(c,alpha*(.13+.47*rim+.55*sky)*(1.-smoothstep(.77,1.,r2)));
 }
 #include <colorspace_fragment>
}`

// Leave a short record of each screw's path even when the camera is in
// the air. After release, a packet moves with the jet and the local current,
// independently of the vessel's subsequent turns, braking or reversal.
function trail(boat,index){
 const ferry=boat.kind==='ferry',netter=boat.kind==='netter'
 const packets=Array.from({length:history},()=>({born:-Infinity}))
 const flow={}
 const hub=new T.Vector3()
 const depth=netter?-.86:-.621,stern=netter?3.82:4
 let x,y,z,yaw,speed
 function record(t,previous){
  const dt=t-previous
  const jump=previous==null||dt<0||dt>.5||(x-boat.x)**2+(z-boat.z)**2>(.5+12*dt)**2
  // Follow the actual running trim and wave pitch at the propeller.
  const level=!ferry&&boat.main?
   hub.set(0,depth,stern).applyQuaternion(boat.main.quaternion).y+boat.main.position.y:depth
  if(jump){
   for(const b of packets)b.born=-Infinity
   y=level
   ;({x,z,yaw,speed}=boat)
  }
  const turn=Math.atan2(sin(boat.yaw-yaw),cos(boat.yaw-yaw))
  const end=Math.floor(t*rate)
  const first=jump?(boat.pose?end-history+1:end):Math.floor(previous*rate)+1
  for(let k=first;k<=end;k++){
   const born=k/rate,f=jump?1:1-(t-born)/dt
   // Analytic routes can have an existing trail on arrival, even at t=0.
   const pose=boat.pose?.(born)
   const b=packets[(k%history+history)%history],v=pose?.speed??lerp(speed,boat.speed,f)
   b.born=-Infinity
   if(abs(v)<.25)continue
   const angle=pose?.yaw??yaw+f*turn
   b.s=sin(angle)
   b.c=cos(angle)
   // The cable ferry has no screw. Its two trailing chines entrain a
   // little air just below the waterline, at either end of the crossing.
   const aft=ferry?Math.sign(v)*(boat.length*.5-.8):stern
   b.x=(pose?.x??lerp(x,boat.x,f))+b.s*aft
   b.z=(pose?.z??lerp(z,boat.z,f))+b.c*aft
   b.y=ferry?-.22:lerp(y,level,f)
   b.born=born
   b.offset=(k*37+index*107)&511
   b.jet=v*(ferry?.08:.46)
   b.strength=smoothstep(abs(v),.25,ferry||netter?2.6:4)*(ferry?.38:netter?.72:1)
   current(b.x,b.y,b.z,born,flow)
   b.vx=flow.x
   b.vz=flow.z
  }
  y=level
  ;({x,z,yaw,speed}=boat)
 }
 return {record,packets,shoulder:ferry?boat.beam*.41:0,radius:ferry?.11:netter?.32:.17}
}

export function wash(ctx,vessels){
 const paths=vessels.map(trail),rand=random(64573)
 const seeds=Array.from({length:512},()=>({
  phase:rand()*6.283,spread:Math.sqrt(rand()),drift:rand(),size:rand()**2
 }))
 const capacity=history*batch*paths.length
 const drops=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 const opacity=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1, 1,0,-1, 1,0,1, -1,0,1],3))
 geometry.setIndex([0,1,2,0,2,3])
 geometry.setAttribute('drop',drops.setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('opacity',opacity.setUsage(T.DynamicDrawUsage))
 geometry.instanceCount=0
 const uniforms={light:{value:1},extinction:{value:.05},screenHeight:{value:1080}}
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false
 }))
 const size=new T.Vector2()
 mesh.onBeforeRender=renderer=>{uniforms.screenHeight.value=renderer.getDrawingBufferSize(size).y}
 mesh.name='Entrained air'
 mesh.userData.submergedOnly=true
 mesh.renderOrder=2 // After the underwater hulls and before regulator bubbles.
 mesh.visible=mesh.frustumCulled=false
 ctx.subsea.add(mesh)
 let last
 function update({clock=0,paused,camera,near,air,weather,detailMeters=rockRange.initial}){
  const t=paused&&last!=null?last:clock
  if(t!==last){
   for(const path of paths)path.record(t,last)
   last=t
  }
  const eye=camera.position,reach=detailMeters,limit=reach*reach
  geometry.instanceCount=0
  mesh.visible=false
  if(air||eye.y>=0||eye.y< -reach-3)return
  const count=near==='low'?4:near==='medium'?8:batch,wind=weather?.roughness??0
  let n=0
  for(const {packets,shoulder,radius} of paths){
   for(const b of packets){
    const age=t-b.born
    if(age>=4||age<0)continue
    if((eye.x-b.x)**2+(eye.z-b.z)**2>(reach+shoulder+5)**2)continue
    const relaxation=1-Math.exp(-1.7*age)
    const opacityScale=b.strength*(1-smoothstep(age,1.4,4))
    const spread=radius+(.36*relaxation+.12*age)*b.strength
    for(let j=0;j<count;j++){
     const a=seeds[(b.offset+j)&511],mist=j<2
     // A tight initial roll opens out and slows. A spent plume drifts
     // rather than continuing to churn as vigorously as at the shaft.
     const swirl=a.phase+3.6*relaxation+age*(.08+.1*a.drift)
     const width=spread*a.spread
     const side=(j%2?shoulder:-shoulder)+width*cos(swirl)
     const jet=b.jet*(.65*relaxation+.08*age)*(.65+.7*a.drift)+.12*(a.drift-.5)
     const x=b.x+b.vx*age+b.c*side+b.s*jet
     const z=b.z+b.vz*age-b.s*side+b.c*jet
     const y=b.y+width*.61*sin(swirl)+age*(.12+.17*a.size)
     const d2=(eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2
     if(y>=0||d2>=limit)continue
     const depth=y<-.45?-y:min(0,waveLevel(x,z,t,wind))-y
     if(depth<=.01)continue
     const r=mist?min(depth,.1+.13*a.drift+.1*relaxation):.002+.006*a.size
     const fade=smoothstep(depth,.01,.1)*(1-smoothstep(d2,fadeStart2*limit,limit))
     drops.setXYZW(n,x,y,z,mist?-r:r)
     opacity.setX(n++,opacityScale*fade*(mist?.096:.94))
    }
   }
  }
  if(!n)return
  const u=ctx.water?.uniforms
  uniforms.light.value=(u?.day?.value??1)*(.74*(u?.weatherDiffuse?.value??1)+.26*(u?.weatherDirect?.value??1))
  uniforms.extinction.value=(.155-.134*(u?.clarity?.value??.8))/(u?.weatherVisibility?.value??1)
  for(const attr of [drops,opacity]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,n*attr.itemSize)
   attr.needsUpdate=true
  }
  mesh.visible=true
  geometry.instanceCount=n
 }
 return {update}
}
