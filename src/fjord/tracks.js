import * as T from '../../vendor/three/three.module.js'
import {asset} from '../library.js'
import {crustMode} from './crustaceans.js'
import {softBottom} from './silt.js'
import {driftLine} from './geology/drift.js'

const {abs,cos,sin,hypot,floor,min,max,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const tau=2*PI

// Multiply the actual bed colour by the shading of a little hollow and
// the ridge of displaced grains. This preserves shell flecks, ripple
// lighting, torch colour and the silhouettes of passing animals.
const vertexShader=`
uniform float now;
attribute vec2 stamp;
varying vec2 coord,bed;
varying float fade,fin;
void main(){
 float age=now-stamp.x;
 fin=step(0.,stamp.y);
 float u=age/abs(stamp.y);
 float dist=distance(cameraPosition,position);
 float range=mix(4.,8.,fin);
 fade=smoothstep(0.,.065+.16*fin,age)*(1.-smoothstep(.18,1.,u));
 fade*=1.-smoothstep(.5*range,range,dist);
 coord=uv;
 bed=position.xz;
 gl_Position=u>=1.?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D field;
varying vec2 coord,bed;
varying float fade,fin;
void main(){
 vec2 p=coord;
 vec3 sand=texture2D(field,bed*2.17).rgb;
 float noise=(sand.r-.5)*.16+(sand.b-.5)*.096;
 // A tapered toe puncture. The much wider flatfish hollow narrows
 // towards the tail, with scallops where the fin rays swept the sand.
 p.y*=1.-p.x*mix(-.21,.26,fin);
 float r=length(p)+noise+fin*.032*sin(29.*p.x+4.*p.y);
 float hollow=1.-smoothstep(.08,.6,r);
 float bank=1.-smoothstep(.02,.22,abs(r-.7));
 bank*=mix(.78+.22*p.x,smoothstep(.07,.61,abs(p.y))*(.45+.85*sand.r),fin);
 float trough=1.-smoothstep(.04,.19,abs(r-.48));
 float strength=fade*(.78+.44*sand.g);
 float edge=strength*bank*mix(.42,.24,fin);
 float shade=strength*(mix(.55,.12,fin)*hollow+mix(.16,.21,fin)*trough);
 gl_FragColor=vec4(vec3(1.08,1.,.89)*edge,shade);
}`

// Two small circular buffers. Each impression follows the local floor,
// including the relief under a large halibut crossing a grid edge.
function impressions(site,group,material,capacity,cols,rows){
 const geometry=new T.BufferGeometry(),mesh=new T.Mesh(geometry,material)
 const stride=(cols+1)*(rows+1),count=capacity*stride,indices=[],uv=[]
 const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const stamp=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
 for(let k=0;k<capacity;k++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const v=k*stride+j*(cols+1)+i
  uv.push(2*i/cols-1,2*j/rows-1)
  if(i<cols&&j<rows)indices.push(v,v+cols+1,v+1,v+1,v+cols+1,v+cols+2)
 }
 geometry.setAttribute('position',position)
 geometry.setAttribute('stamp',stamp)
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 geometry.setDrawRange(0,0)
 mesh.name=cols===1?'Walking tracks':'Fin impressions'
 mesh.visible=mesh.frustumCulled=false
 mesh.renderOrder=-1
 group.add(mesh)
 let next=0,used=0,until=0
 function press(t,x,z,dx,dz,length,width,duration){
  const start=next*stride
  for(let v=start;v<start+stride;v++){
   const u=uv[2*v]*length,w=uv[2*v+1]*width
   const px=x+dx*u-dz*w,pz=z+dz*u+dx*w
   position.setXYZ(v,px,site.floor(px,pz)+.00035,pz)
   // The sign distinguishes small punctures from fin impressions.
   stamp.setXY(v,t,cols===1?-duration:duration)
  }
  next=(next+1)%capacity
  used=min(used+1,capacity)
  until=max(until,t+abs(duration))
  position.needsUpdate=stamp.needsUpdate=mesh.visible=true
  geometry.setDrawRange(0,used*6*cols*rows)
 }
 function expire(t){
  if(t>=until){
   next=used=until=0
   mesh.visible=false
   geometry.setDrawRange(0,0)
  }
 }
 return {press,expire,dispose(){mesh.removeFromParent();geometry.dispose()}}
}

// The low meshes have a single y=0 vertex per walking tip. Read those
// once per species rather than maintaining another table of leg lengths.
// At mid-stance the gait shader cancels travel and the tip passes through
// this rest coordinate, in reverse as well as in forward motion.
export function walkingTips(id,mode){
 const {parts,size}=asset(id,'low'),p=parts[0].geometry.attributes.position
 const tips=[]
 for(const side of [-1,1]){
  const feet=[]
  for(let i=0;i<p.count;i++){
   if(abs(p.getY(i))<.000001&&p.getZ(i)*side>0)
    feet.push({x:p.getX(i),z:p.getZ(i)})
  }
  feet.sort((a,b)=>mode<=13?a.x-b.x:b.x-a.x)
  for(const [leg,foot] of feet.entries()){
   // Mid-stance offsets in cycles, matching claws.js, gait.js and spindles.js.
   if(mode<=13)foot.offset=.44*leg+.25*side
   else if(mode===14||mode===19){
    const stance=mode===19?.63:id==='edible-crab'?.66:id==='harbour-crab'?.57:.60
    foot.offset=.443*leg+.25*(1-side)-.5*stance
   }else{
    const x=foot.x/size,z=abs(foot.z)/size
    const pair=mode===16?smoothstep(x,.175,.335):
     smoothstep(x,.188*z,.466*z+.001)-smoothstep(x,-.43*z,-.24*z+.001)+smoothstep(x,-1.41*z,-.98*z+.001)
    foot.offset=.25+.25*side*(2*pair-1)-.28
   }
   tips.push(foot)
  }
 }
 return tips
}

export function tracks(site,ground,animals,water,dust){
 const now={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{field:water.uniforms.field,now},vertexShader,fragmentShader,
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1,
  blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
 })
 const toes=impressions(site,ground.group,material,224,1,1)
 const fins=impressions(site,ground.group,material,10,12,6)
 const walkers=[],fish=[],tips=new Map()
 for(const a of animals){
  if(a.profile?.style==='flat'){
   fish.push({a,cover:a.sandCover,previous:a.pos.clone(),heading:a.heading})
   continue
  }
  const mode=crustMode(a.id)
  if(!mode||mode===17||mode===18)continue
  if(!tips.has(a.id))tips.set(a.id,walkingTips(a.id,mode))
  walkers.push({a,mode,tips:tips.get(a.id),phase:a.pose[0]/tau,previous:a.mat.clone()})
 }
 function step(w,t){
  const {a,mode}=w,m=a.mat.elements,b=w.previous.elements,L=a.length
  const phase=a.pose[0]/tau,advance=phase-w.phase
  if(!advance||a.pose[1]<.06||a.pose[1]>1||a.pos.y-site.floor(a.pos.x,a.pos.z)>.09*L)return
  // The roof is support for other animals, but the resident's feet
  // still move on the gravel below it.
  const bed=a.den?.inside(a.pos)?ground.swimBed??ground.bed:ground.bed
  for(const foot of w.tips){
   const end=phase+foot.offset
   if(floor(w.phase+foot.offset)===floor(end))continue
   // Interpolate to the plant time even when one frame spans several feet.
   const f=(advance>0?end-floor(end):floor(end)+1-end)/abs(advance)
   const dx=foot.x*lerp(m[0],b[0],f)+foot.z*lerp(m[8],b[8],f)
   const dz=foot.x*lerp(m[2],b[2],f)+foot.z*lerp(m[10],b[10],f)
   const x=lerp(m[12],b[12],f)+dx,z=lerp(m[14],b[14],f)+dz
   if(softBottom(site,bed,x,z)===null)continue
   const r=hypot(dx,dz)||1
   if(mode<=13){
    ground.nudge?.(x,z,dx/r,dz/r,L,t)
   }else{
    // Coarse patches retain fewer punctures. Vary the depth and size
    // in world space, without consuming the animal's random sequence.
    const grain=.5+.5*sin(528*x+371*z)
    if(grain<.15+.52*driftLine(x,z))continue
    const size=min(.009,L*.052)*(.78+.29*grain)
    toes.press(t,x,z,dx/r,dz/r,size*1.52,size,5.6+2.7*grain)
   }
  }
 }

 function sweep(f,t){
  const {a,cover}=f,L=a.length,dig=a.sandCover>cover
  const c=dig?a.pos:f.previous,yaw=dig?a.heading:f.heading
  if(c.y-site.floor(c.x,c.z)>.16*L||softBottom(site,ground.bed,c.x,c.z)===null)return
  const u=cos(yaw),v=-sin(yaw)
  const width=(a.id==='halibut'?.16:.21)*L
  for(let k=0;k<4;k++){
   const level=dig?.09+k*.24:.94-k*.26
   if(dig?cover>=level||a.sandCover<level:cover<=level||a.sandCover>level)continue
   if(!k)fins.press(t,c.x,c.z,u,v,.56*L,1.45*width,dig?4.2:7)
   // Sweep inward across the back while burying, outward on takeoff.
   const side=k%2?1:-1,back=(.21-.16*k)*L
   const x=c.x+back*u-side*width*v,z=c.z+back*v+side*width*u
   const y=softBottom(site,ground.bed,x,z)
   if(y===null)continue
   const push=side*width*(dig?-.91:1.29)
   dust.emit(x,y+.003,z,dig?.15:.31,-v*push-.067*L*u,u*push-.067*L*v,min(.82,.56*L))
  }
 }

 const hull=new T.Vector3()
 let lastHull=null,jet=0
 function wash(t,diver,radius){
  if(!diver||!(radius>0)){lastHull=null;return}
  if(lastHull===null||t<lastHull){
   hull.copy(diver);lastHull=t
   return
  }
  const h=t-lastHull
  if(h<.065)return
  const dx=diver.x-hull.x,dz=diver.z-hull.z,d=hypot(dx,dz)
  const speed=hull.distanceTo(diver)/h
  hull.copy(diver);lastHull=t
  if(t<jet||speed>12)return
  const r=min(1.5,radius),gap=diver.y-radius-site.floor(diver.x,diver.z)
  const close=1-smoothstep(gap,.06,.29+.53*r)
  if(gap<-.1||close<=0)return
  const flow=min(1,speed/1.6)
  const ux=d>.001?dx/d:cos(2.7*t),uz=d>.001?dz/d:sin(2.7*t)
  const offset=.29*r*sin(5.1*t)
  const x=diver.x-.57*r*ux-offset*uz,z=diver.z-.57*r*uz+offset*ux
  const y=softBottom(site,ground.swimBed??ground.bed,x,z)
  if(y===null||diver.y-radius-y>.38+.6*r)return
  dust.emit(x,y,z,close*(.027+.103*flow),-.33*r*ux,-.33*r*uz,.51+.51*r)
  jet=t+.83-.53*flow
 }

 function update(t,eye,diver,vehicleRadius=0){
  const rewind=t<now.value
  toes.expire(rewind?Infinity:t);fins.expire(rewind?Infinity:t)
  if(rewind)jet=0
  now.value=t
  wash(t,diver,vehicleRadius)
  for(const w of walkers){
   const {a}=w
   if(!eye||a.dead||a.absent||a.alive===false||a.visibility===0||a.pos.distanceToSquared(eye)>16){
    w.phase=null
    continue
   }
   if(w.phase!==null&&!rewind)step(w,t)
   w.phase=a.pose[0]/tau
   w.previous.copy(a.mat)
  }
  for(const f of fish){
   const {a}=f
   if(!rewind&&eye&&!a.absent&&!a.dead&&a.alive!==false&&a.visibility!==0&&
      a.sandCover!==f.cover&&a.pos.distanceToSquared(eye)<64)sweep(f,t)
   f.cover=a.sandCover
   f.heading=a.heading
   f.previous.copy(a.pos)
  }
 }
 function dispose(){
  toes.dispose();fins.dispose();material.dispose()
 }
 return {update,dispose}
}
