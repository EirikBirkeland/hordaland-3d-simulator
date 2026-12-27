import * as T from '../../../../vendor/three/three.module.js'
import {auto,distantCar} from '../../boats/auto.js'
import {finishes} from '../../boats/ferrycars.js'
import {coastalShadowReceiver} from '../../sky/shadows.js'
import {routes} from './routes.js'

const {min,max,round,sin,cos,hypot}=Math
const {smoothstep,euclideanModulo}=T.MathUtils

function enamel(){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
  specular:0x212528,shininess:38,alphaHash:true})
 m.onBeforeCompile=coastalShadowReceiver
 return m
}

function service(route,index,shapes,group){
 const {duration,rows,gap}=route
 const count=round(duration/gap),cars=[]
 const box=new T.Box3()
 for(const p of rows)box.expandByPoint(p)
 for(const dir of [-1,1])for(let i=0;i<count;i++){
  // A bounded stagger keeps long, irregular gaps even across the wrap.
  const phase=(i+(dir<0?.66:.33)+.16*sin(35*i+index*61+dir))*duration/count
  const type=(index*3+2*i+(dir<0?1:0))%shapes.length
  const mesh=new T.Mesh(shapes[type],enamel())
  mesh.name='Regional traffic · '+(type%2?'crossover':'estate')
  mesh.visible=false
  mesh.receiveShadow=true
  group.add(mesh)
  cars.push({dir,phase,type,mesh})
 }
 return {route,cars,box,active:false}
}

// A walker or a parked bike can occupy the lane. Only cross the centre
// when the opposing stream has a gap. At the same station, the difference
// between two arrival times is independent of the current simulation tick.
function passBy(p,s,car,cars,duration){
 if(!p||p.height>2.1||p.height<-.4||p.d>6||Math.abs(p.s-s)>60)return
 const offset=p.offset*car.dir-p.right,room=p.right-1.04
 if(Math.abs(offset)>1.65)return
 if(offset+1.65<=room)return {s:p.s,shift:(offset+1.65)/p.right}
 for(const other of cars){
  if(other.dir===car.dir)continue
  const gap=euclideanModulo(2*p.t-car.phase-other.phase,duration)
  if(min(gap,duration-gap)<14)return
 }
 return {s:p.s,shift:(offset-1.65)/p.right}
}

// In observer mode the road carries traffic both ways. On a ride leave
// the rider's lane free, including on the way home. Never register a
// vehicle as a barrier or change the rider's position or speed.
export function traffic(ctx,roads){
 const group=new T.Group()
 group.name='Masfjorden · regional traffic'
 const shapes=finishes.map((_,i)=>distantCar(i))
 const lines=routes(roads).map((route,i)=>service(route,i,shapes,group))
 // One rolling, steering mesh per finish is enough for nearby traffic.
 // Distant cars share static geometry and need no buffer uploads.
 const details=shapes.map((_,i)=>{
  const car=auto(enamel(),i)
  car.mesh.visible=false
  group.add(car.mesh)
  return car
 })
 ctx.coast.add(group)
 let previous,elapsed=0
 function update({camera,clock=0,paused,near,fullRange,weather,motorcycle}){
  // Integrate only the change in pace. A squall shouldn't scrub the
  // traffic back along the road, and pause must freeze wheel rotation too.
  if(previous===undefined||clock<previous)elapsed=clock
  else if(!paused)elapsed+=(clock-previous)*(1-.13*(weather?.rain??0))
  previous=clock
  const eye=camera.position,full=fullRange||camera.userData?.fullRange
  const reach=full?6500:near==='low'?570:near==='medium'?780:1050
  for(const car of details)car.mesh.visible=false
  for(const line of lines){
   const {route,cars,box}=line
   const {length,duration,rows}=route
   // Don't materialise at the ends of an open stretch in front of a
   // stationary observer. Keep the fade well beyond a passing distance.
   const clearance=min(eye.distanceTo(rows[0]),eye.distanceTo(rows.at(-1)))
   if(box.distanceToPoint(eye)>reach+4||clearance<=330){
    if(line.active)for(const car of cars)car.mesh.visible=false
    line.active=false
    continue
   }
   const entering=!line.active
   line.active=true
   const available=smoothstep(clearance,330,540)
   const rider=motorcycle&&route.locate(motorcycle)
   const walker=!motorcycle&&route.locate(eye)
   const parked=ctx.motorcycle?.drive
   const bike=!motorcycle&&parked&&eye.distanceToSquared(parked)<reach**2&&route.locate(parked)
   for(const car of cars){
    const {dir,phase,type}=car
    car.mesh.visible=false
    const occupied=rider?smoothstep(dir*rider.alignment,0,.55)*(1-smoothstep(rider.d,70,245)):0
    if(occupied===1)continue
    const s=route.station(euclideanModulo(phase+dir*elapsed,duration))
    const margin=min(s,length-s)
    if(margin<5)continue
    const at=route.lane(s,dir)
    const d=eye.distanceTo(at)
    if(d>reach)continue
    // Commit to the passing side before steering out. A walker taking
    // one step across the lane mustn't snap the car sideways mid-turn.
    if(entering||car.pass&&Math.abs(car.pass.s-s)>55)car.pass=null
    if(!car.pass){
     const pass=passBy(bike,s,car,cars,duration)??passBy(walker,s,car,cars,duration)
     if(pass&&(entering||Math.abs(pass.s-s)>48))car.pass=pass
    }
    const p=route.pose(s,dir,car.pass)
    let opacity=(1-occupied)*available*smoothstep(margin,5,165)*(1-smoothstep(d,.72*reach,reach))
    // A free camera or a rider crossing the centre line may move directly
    // into a bonnet. Keep their view clear without moving the player.
    for(const body of [eye,motorcycle??parked]){
     if(!body||body.y>p.y+2||body.y<p.y-.5)continue
     const dx=body.x-p.x,dz=body.z-p.z
     if(dx*dx+dz*dz>16**2)continue
     const across=Math.abs(dx*cos(p.yaw)-dz*sin(p.yaw))
     opacity*=max(smoothstep(across,1.15,1.55),smoothstep(hypot(dx,dz),4,16))
    }
    if(!opacity)continue
    const detail=details[type]
    let mesh=car.mesh
    if(d<90&&!detail.mesh.visible){
     mesh=detail.mesh
     detail.pose(s*dir,p.brake,p.steer,d)
    }
    mesh.visible=true
    mesh.position.set(p.x,p.y,p.z)
    mesh.rotation.set(p.pitch,p.yaw,0,'YXZ')
    mesh.material.opacity=opacity
    // Ease out of full daylight under the same portals as the asphalt.
    mesh.material.color.setRGB(1-.61*p.dark,1-.67*p.dark,1-.71*p.dark)
   }
  }
 }
 return {update}
}
