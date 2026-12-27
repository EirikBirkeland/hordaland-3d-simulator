import * as T from '../../../vendor/three/three.module.js'
import {current} from '../../fjord/current.js'
import {waveGLSL} from '../../fjord/weather/waves.js'
import {waveLevel} from '../water/waves.js'
import {eiders} from './eider.js'

const {sin,cos,min,max,hypot,exp,atan2,PI}=Math
const clamp=T.MathUtils.clamp

// Match the wave slope over the width of the bird. Resolve its tilt
// along the breast and across the shoulders.
function swell(b,t,wind){
 const x=5*(waveLevel(b.x+.1,b.z,t,wind)-waveLevel(b.x-.1,b.z,t,wind))
 const z=5*(waveLevel(b.x,b.z+.1,t,wind)-waveLevel(b.x,b.z-.1,t,wind))
 b.heave=waveLevel(b.x,b.z,t,wind)
 b.trim=x*cos(b.yaw)+z*sin(b.yaw)
 b.heel=x*sin(b.yaw)-z*cos(b.yaw)
}

// A pair of instance buffers per distinct piece. Even a large mixed flock
// shares a single draw for all feet, with their own stroke transforms.
function batches(ctx,count){
 const cache=new Map(),meshes=[],wet=ctx.water.material(0)
 if(wet.isShaderMaterial)wet.fragmentShader=waveGLSL+wet.fragmentShader.replace(
  'void main(){','void main(){\n if(P.y>weatherHeight(P.xz,clock,weatherWind))discard;')
 function batch(part){
  let pair=cache.get(part.geometry)
  if(pair)return pair
  function make(parent,material){
   const m=new T.InstancedMesh(part.geometry,material,2*count)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.name='Common eiders'
   m.visible=false
   m.count=0
   parent.add(m)
   meshes.push(m)
   return m
  }
  pair={air:make(ctx.coast,part.material),water:make(ctx.subsea,wet)}
  cache.set(part.geometry,pair)
  return pair
 }
 return {
  batch,
  begin(){for(const m of meshes)m.count=0},
  end(){
   for(const m of meshes){
    m.visible=m.count>0
    if(m.visible){
     m.instanceMatrix.needsUpdate=true
     m.computeBoundingSphere()
    }
   }
  }
 }
}

const available=({a})=>!a||(!a.dead&&!a.absent&&a.alive!==false&&!a.pilot)

function feedingSites({items,shellBeds,valid,height},x,z){
 const sites=[]
 function add(p,q,a){
  const floor=height(p,q)
  if(floor< -10||!valid(p,-.7,q,.35))return
  // Check the whole water column once, including the bottom approach.
  for(let y=floor+.27;y<-.7;y+=.3)if(!valid(p,y,q,.16))return
  sites.push({pos:a?.pos??new T.Vector3(p,floor,q),a,last:-Infinity})
 }
 for(const a of items??[]){
  if(a.id==='mussel'&&hypot(a.pos.x-x,a.pos.z-z)<2)add(a.pos.x,a.pos.z,a)
 }
 if(!sites.length){
  // Beyond the mapped shell beds search adjacent pieces of the shelf.
  const bed=shellBeds?.find(p=>hypot(p.x-x,p.z-z)<2)??{x,z}
  for(let i=0;i<8;i++)add(bed.x+.46*cos(i*PI/4),bed.z+.46*sin(i*PI/4))
 }
 return sites
}

// Approach the near edge of the bed, then favour a cluster just ahead
// of the bill. Recently worked shells lose priority for the next dive.
function chooseSite(f,b,t,alongBed){
 let best=null,cost=Infinity
 const ux=cos(b.yaw),uz=sin(b.yaw)
 for(const site of f.sites){
  const age=t-site.last
  if(!available(site)||age<10)continue
  const dx=site.pos.x-b.x,dz=site.pos.z-b.z,d=hypot(dx,dz)
  if(alongBed&&(d<.13||d>.8))continue
  const turn=d-(dx*ux+dz*uz)
  const score=d+(alongBed?1.5:.15)*turn+.018*max(0,38-age)
  if(score<cost){cost=score;best=site}
 }
 return best
}

export function raft(env){
 const {ctx,rand,near,height,valid}=env
 const make=eiders(),flow={},flocks=[],tip=new T.Vector3()
 const draw=batches(ctx,16)
 // Sheltered banks with a clear route between the surface and shell bed.
 for(const [x,z,count] of [[75,-43,5],[78,-231,4],[130,-444,3],[274,99,4]]){
  if(!valid(x,-.7,z,.35))continue
  const sites=feedingSites(env,x,z)
  const birds=[]
  for(let i=0;i<count;i++){
   const male=i%2===0&&i!==count-1
   const angle=i*2*PI/count+.27*rand(),r=1.2+rand()*.85
   const sx=x+r*cos(angle),sz=z+r*sin(angle)
   if(!valid(sx,-.7,sz,.35))continue
   const size=(male?1:.947)*(.96+.08*rand())
   const levels=[false,true].map(distant=>{
    const model=make(male,distant)
    model.group.scale.setScalar(size)
    return {model,parts:model.group.children.map(draw.batch)}
   })
   birds.push({levels,x:sx,z:sz,yaw:angle+1.1,pitch:0,speed:.19,
    phase:angle+rand(),stroke:angle,depth:0,mode:'float',left:3+i*9+3*rand(),
    fear:0,escape:0,site:null,probe:0,lastProbe:-Infinity})
  }
  if(!birds.length)continue
  flocks.push({x,z,birds,sites,diver:null,retry:0})
  if(x===75)ctx.spots.push({id:'eider-cove',name:'Eider cove',x:68.5,y:.62,z:-41,heading:73,tilt:-4})
 }

 function advance(f,b,t,dt,visitor,hull){
  b.fear=max(0,b.fear-dt*.37)
  if(visitor&&hypot(b.x-visitor.x,b.depth+visitor.y,b.z-visitor.z)<3.5+hull){
   b.fear=1
   b.escape=atan2(b.z-visitor.z,b.x-visitor.x)
   if(b.mode==='down'||b.mode==='feed'){
    b.mode='up'
    f.retry=t+9
   }
  }
  const h=t*.2+b.phase
  b.left-=dt
  if(b.mode==='float'&&b.left<=0&&!f.diver&&!b.fear&&t>=f.retry){
   b.site=chooseSite(f,b,t,false)
   if(!b.site)f.retry=t+3
   else{
    b.mode='down'
    f.diver=b
   }
  }
  if((b.mode==='down'||b.mode==='feed')&&!available(b.site)){
   b.site=chooseSite(f,b,t,b.mode==='feed')
   if(!b.site)b.mode='up'
  }
  const feeding=b.mode==='down'||b.mode==='feed'
  const food=b.site?.pos
  const tx=feeding?food.x:f.x+2.15*cos(h)+.85*sin(h*1.41)
  const tz=feeding?food.z:f.z+1.64*sin(h)+.57*cos(h*.74)
  let vx=tx-b.x,vz=tz-b.z,driftX=0,driftZ=0
  const target=hypot(vx,vz),d=max(.3,target)
  vx/=d
  vz/=d
  // Open space around neighbouring breasts, leaving the route down clear.
  for(const other of f.birds){
   if(other===b)continue
   const ox=b.x-other.x,oz=b.z-other.z
   const distance=hypot(ox,b.depth-other.depth,oz)
   const k=max(0,1.25-distance)*3/max(.1,distance)
   vx+=k*ox
   vz+=k*oz
   const pressure=max(0,.68-distance)*4/max(.1,distance)
   driftX+=pressure*ox
   driftZ+=pressure*oz
  }
  if(b.fear){
   vx+=5*b.fear*cos(b.escape)
   vz+=5*b.fear*sin(b.escape)
  }
  const radius=hypot(b.x-f.x,b.z-f.z)
  if(radius>3.6){
   vx+=(f.x-b.x)*(radius-3.6)
   vz+=(f.z-b.z)*(radius-3.6)
  }
  const turn=atan2(vz,vx)-b.yaw
  b.yaw+=clamp(atan2(sin(turn),cos(turn)),-1,1)*dt*(1.25+1.55*b.fear)
  // Brake a bill's reach short of the shells, turning before closing in.
  const cruise=b.mode==='float' ? .26+.08*cos(.6*t+b.phase) : .41
  const speed=feeding?clamp(target-.21,0,b.mode==='down' ? .52 : .34)*max(.08,cos(turn))
   :cruise*clamp(target-.24,.16,1)
  b.speed+=(speed+.95*b.fear-b.speed)*(1-exp(-dt*3.2))
  current(b.x,-b.depth,b.z,t,flow)
  const drift=b.mode==='feed' ? .12 : 1
  const x=b.x+dt*(cos(b.yaw)*b.speed+drift*flow.x+driftX)
  const z=b.z+dt*(sin(b.yaw)*b.speed+drift*flow.z+driftZ)
  if(hypot(x-f.x,z-f.z)<5.7&&valid(x,-.7,z,.35)&&
   (b.depth<.7||valid(x,-b.depth,z,.16))){
   b.x=x
   b.z=z
  }else{
   b.yaw+=2.4*dt
   b.speed*=.85
  }

  // Eiders dive head first, level off and work along the bed. The feet
  // paddle on descent and relax during the last buoyant glide back up.
  const floor=height(b.x,b.z)
  const ahead=height(b.x+.29*cos(b.yaw),b.z+.29*sin(b.yaw))
  // Let the breast settle slightly when reaching downhill while keeping
  // clearance ahead of the bill on an uphill approach.
  const bed=max(0,-max(floor-.046*b.probe,ahead-.008*b.probe)-.272)
  if(feeding&&!valid(b.x,-min(bed,b.depth+.20),b.z,.16))b.mode='up'
  let pitch=0,probe=0
  if(b.mode==='down'){
   pitch=-.74-.55*clamp((bed-b.depth)*1.4,0,1)
   b.depth+=dt*1.13*clamp(-b.pitch,.1,1)
   if(b.depth>=bed){
    b.mode='feed'
    b.left=4+2.5*(1+sin(h))
   }
  }else if(b.mode==='feed'){
   // Swim level between probes, then dip the head as the target comes
   // within reach. The posed bill below determines actual contact.
   const reach=hypot(food.x-b.x-.2*cos(b.yaw),food.z-b.z-.2*sin(b.yaw))
   const dip=sin(t*4.5)
   probe=1-T.MathUtils.smoothstep(reach,.09,.28)
   pitch=-.23-probe*(.51+.15*dip)
   b.depth=bed
   if(b.left<0)b.mode='up'
  }else if(b.mode==='up'){
   pitch=1.01*min(1,b.depth*1.65)
   b.depth=max(0,b.depth-dt*1.09*clamp(b.pitch+.19,.18,1))
   if(b.depth===0){
    b.mode='float'
    f.diver=null
    b.left=29+4*sin(h)
   }
  }
  b.depth=min(b.depth,bed)
  b.probe+=(probe-b.probe)*(1-exp(-dt*5))
  b.pitch+=(pitch-b.pitch)*(1-exp(-dt*4.1))
  b.stroke+=dt*(b.mode==='up'?2:b.mode==='down'?14:4+10*b.speed)
 }

 return frame=>{
  const eye=frame.camera.position,t=frame.clock
  const visitor=frame.sub?.pos??(frame.diving?eye:null)
  const dt=frame.paused?0:clamp(frame.dt,0,.1)
  const range=frame.near==='low'?11:frame.near==='medium'?17:27
  draw.begin()
  for(const f of flocks){
   if(!frame.fullRange&&(!near(f.x,f.z,frame.air?135:80)||Math.abs(eye.y)>96))continue
   const level=hypot(f.x-eye.x,eye.y,f.z-eye.z)<range?0:1
   for(const b of f.birds){
    if(dt)advance(f,b,t,dt,visitor,frame.sub?.radius??0)
    swell(b,t,frame.weather?.roughness??0)
    const {depth,phase}=b,{model,parts}=b.levels[level],group=model.group
    const surface=max(0,1-2.6*depth)
    const bob=sin(3.1*t+phase)
    group.position.set(b.x,-depth+surface*(b.heave+.005*bob),b.z)
    group.rotation.set(surface*(b.heel+.021*sin(t+phase)),-b.yaw,b.pitch+surface*(b.trim+.021*bob),'YZX')
    const feeding=b.mode==='feed'
    const glance=.7*sin(t*.76+phase)+.22*sin(2.55*t+phase)
    const rest=feeding ? -.29 : b.mode==='down' ? -.42 : -.07+.065*bob
    const dip=rest-b.probe*(rest+.94+.15*sin(4.5*t))
    model.pose(glance*(feeding ? .38 : surface),dip,b.mode==='float' ? .16+.69*b.fear : .91,b.stroke)
    group.updateMatrixWorld(true)
    if(dt&&feeding&&b.probe>.8&&b.pitch<-.72&&t-b.lastProbe>1&&
       model.billTip(tip).distanceToSquared(b.site.pos)<.12**2){
     if(b.site.a)b.site.a.lastProbe=t
     b.site.last=b.lastProbe=t
     const next=chooseSite(f,b,t,true)
     if(next)b.site=next
     else b.left=0
    }
    for(let i=0;i<parts.length;i++){
     const {air,water}=parts[i],matrix=group.children[i].matrixWorld
     if(depth<.48)air.setMatrixAt(air.count++,matrix)
     if(!frame.air||depth>=.48)water.setMatrixAt(water.count++,matrix)
    }
   }
  }
  draw.end()
 }
}
