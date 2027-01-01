import * as T from '../../../vendor/three/three.module.js'
import {motorcycleDrive,roadNetwork,top} from './drive.js'
import {rampSurface,rampStart} from './jump.js'
import {gliderModel} from './wing.js'
import {paraglider} from './glide.js'
import {ramps} from './ramps.js'
import {motorcycleModel} from './model.js'
import {ferryRide} from './ferry.js'

const {sin,cos,exp,atan2,PI}=Math
const rad=PI/180

export function motorcycle(ctx){
 // Bergen loads after the motorcycle, so resolve its surface at ride time.
 const cityHeight=ctx.bergen?(x,z,level)=>ctx.highway.rideHeight?.(x,z,level):undefined
 const network=roadNetwork(ctx.highway.roads,ctx.highway.height,ctx.highway.destinations,cityHeight)
 if(ctx.bergen)network.barrier=(x,z,y)=>ctx.highway.rideBarrier?.(x,z,y)
 let course,glider,wing,retry=false
 const ship=ctx.ferry??ctx.boats?.ferry
 if(ship)network.ferry=ferryRide(ship,network.surface)
 const roadSurface=network.ferry?.surface??network.surface
 network.surface=(x,z,level,falling,heading)=>
  (course&&rampSurface(x,z,level))??roadSurface(x,z,level,falling,heading)
 const drive=motorcycleDrive(network)
 const {root,pose}=motorcycleModel()
 const spot={id:'motorcycle',name:'Motorcycle · Fv570'}
 const position=new T.Vector3()
 const view={yaw:0,pitch:0,zoom:1,cockpit:false}
 let mounted=false,follow,grade
 ctx.coast.add(root)
 ctx.spots.push(spot)

 function deploy(){
  if(!mounted||glider||drive.flag===1)return
  if(!wing){
   wing=gliderModel()
   ctx.coast.add(wing.root)
  }
  glider=paraglider(drive,network.surface)
  view.zoom=1
  center()
 }
 function stow(keepLanding=true){
  if(!glider)return
  const b=glider.bike
  wing.root.visible=false
  glider=null
  view.zoom=1
  if(!keepLanding)return
  // Leave the V4 where it stopped on dry land. Over water or during
  // an early exit keep the usual last safe parking point.
  drive.stop()
  const p=b.settled&&!b.wet&&network.surface(b.x,b.z,b.y,true)
  if(p&&Math.abs(b.pitch)<.8)Object.assign(drive,{x:b.x,y:b.y,z:b.z,heading:b.heading,
    pitch:b.pitch,offroad:!!p.offroad,assisted:false,deadEnd:false,offset:p.offset??0,flag:p.flag??0,ref:p.ref,speedLimit:p.speedLimit})
 }
 // The jump is a reset point. Changing the bookmark never switches
 // controllers or removes the surface from under a moving bike.
 function reset(){
  stow()
  drive.reset()
  if(retry)Object.assign(drive,rampStart(),{speedLimit:null})
  center()
 }
 // Keep the existing far-shore bookmark on the through road.
 function southStart(){
  retry=false
  reset()
  const p=network.surface(123.1,932.7)
  Object.assign(drive,{x:p.x,y:p.y,z:p.z,heading:p.heading+Math.PI,pitch:0,merging:false,offset:0,ref:p.ref,speedLimit:p.speedLimit})
  drive.arrive(p)
  center()
 }
 function spawn(point,destination){
  if(!drive.spawn(point,destination))return false
  stow(false)
  retry=false
  center()
  return true
 }
 function challenge(on){
  retry=on
  if(!on)return
  if(!course){
   course=ramps(ctx.highway.height)
   ctx.coast.add(course)
  }
  reset()
 }
 function park(){
  stow()
  retry=false
  mounted=false
  drive.stop()
  pose(drive,false,false)
  // A side view from the road, with room to see the entire bike.
  const side=drive.offset*drive.direction<0?1:-1
  let yaw=drive.heading+side*1.08
  // Beside the cars the free standing room is behind or ahead of
  // the bike. Keep the observer on the same deck as the kickstand.
  if(drive.aboard){
   for(const angle of [PI+.5,PI-.5,PI,.5,-.5,0,side*1.08,-side*1.08]){
    const a=drive.heading+angle,x=drive.x+sin(a)*2.15,z=drive.z-cos(a)*2.15
    if(network.ferry.aboard(x,z,true)&&!network.ferry.obstructed(drive,x,z)){yaw=a;break}
   }
  }
  Object.assign(spot,{x:drive.x+sin(yaw)*2.15,y:drive.y+1.65,z:drive.z-cos(yaw)*2.15,
   heading:yaw/rad+180,tilt:-26.5})
  position.copy(drive)
 }
 function center(){
  follow=glider?.heading??drive.heading;grade=drive.airborne&&!view.cockpit?drive.flightPitch:drive.pitch
  view.yaw=view.pitch=0
 }
 function mount(){
  mounted=true
  view.zoom=1;view.cockpit=false
  center()
 }
 function glideCamera(camera,keys,dt){
  const p=glider
  network.ferry?.carry(p.bike)
  p.step(dt,keys)
  pose(p.bike,!p.bike.settled,true)
  wing.pose(p,view.cockpit)
  position.set(p.x,p.y,p.z)
  follow+=(p.heading-follow)*(1-exp(-dt*7))
  const yaw=(view.cockpit?p.heading:follow)+view.yaw
  let pitch
  if(view.cockpit){
   camera.position.set(p.x+sin(p.heading)*.32,p.y+1.41,p.z-cos(p.heading)*.32)
   pitch=-.23+view.pitch
  }else{
   const fit=Math.max(7.6,7/camera.aspect)/Math.tan(camera.fov*rad*.5)
   const arm=(5+p.open*(fit-5))*view.zoom
   const target=p.y+1.1+2.8*p.open
   camera.position.set(p.x-arm*sin(yaw),target+arm*(.27+sin(view.pitch)),p.z+arm*cos(yaw))
   camera.position.y=Math.max(camera.position.y,ctx.highway.height(camera.position.x,camera.position.z)+.5)
   pitch=atan2(target-camera.position.y,arm)
  }
  camera.rotation.set(pitch,-yaw,-p.bank*(view.cockpit?.32:.07),'YXZ')
  camera.updateMatrixWorld()
  return {heading:yaw/rad,tilt:pitch/rad}
 }
 function step(camera,keys,dt,mouseSteer){
  if(glider)return glideCamera(camera,keys,dt)
  drive.step(dt,keys,mouseSteer)
  pose(drive,true,view.cockpit)
  position.set(drive.x,drive.y,drive.z)
  const speed=drive.speed/top
  const turn=drive.heading-follow
  follow+=atan2(sin(turn),cos(turn))*(1-exp(-dt*(view.cockpit?18:10)))
  // Leave a stable horizon in chase view so pitch adjustments are visible.
  const slope=drive.airborne&&!view.cockpit?drive.flightPitch:root.rotation.x
  // The helmet rotates with the rider. Take the short way back to the
  // deck angle on touchdown even after several complete turns.
  if(drive.airborne&&view.cockpit)grade=slope
  else grade+=atan2(sin(slope-grade),cos(slope-grade))*(1-exp(-dt*9))
  const yaw=follow+view.yaw
  let pitch
  if(view.cockpit){
   camera.position.set(0,1.42,.06).applyEuler(new T.Euler(slope,-drive.heading,-drive.lean*.7,'YXZ')).add(root.position)
   pitch=grade-.194+view.pitch
  }else{
   let arm=(3.55+1.17*speed)*view.zoom
   // The camera can be inside a portal while the bike is already outside.
   // Sample its own position on the deck, including when looking backwards.
   const dx=-sin(yaw),dz=cos(yaw)
   const at=d=>network.closest(drive.x+d*dx,drive.z+d*dz,false,true,drive.y)
   let deck=at(arm)
   if(drive.flag===1&&(!deck||deck.flag===1&&deck.d>deck.width)){
    // A zoomed-out side view may reach beyond the road lookup entirely.
    // Shorten the arm at the lining instead of lifting it onto the summit.
    let lo=0,hi=arm
    for(let i=0;i<6;i++){
     const mid=(lo+hi)*.5,p=at(mid)
     if(p&&(p.flag!==1||p.d<=p.width))lo=mid
     else hi=mid
    }
    arm=Math.max(.35,lo)
    deck=at(arm)
   }
   const eye=camera.position.set(drive.x+arm*dx,
    drive.y+.83+arm*(.355+sin(view.pitch)-grade),drive.z+arm*dz)
   // Sample from the rider's level so an overhead road never lifts
   // the chase camera into the ceiling of a city underpass.
   const floor=cityHeight?.(eye.x,eye.z,drive.y)
   if(floor!=null)eye.y=Math.max(eye.y,floor+.42)
   else if(deck?.flag===1&&Math.abs(deck.y-drive.y)<3&&(drive.flag===1||deck.d<deck.width+.4)){
    const u=Math.min(1,deck.d/(deck.width+.58))
    const arch=2.15+3.35*Math.sqrt(1-u*u)
    eye.y=Math.min(deck.y+Math.min(4.1,arch-.35),Math.max(eye.y,deck.y+.42))
   }else eye.y=Math.max(eye.y,ctx.highway.height(eye.x,eye.z)+.42)
   pitch=Math.atan2(drive.y+1.37-camera.position.y,arm)
  }
  camera.rotation.set(pitch,-yaw,-drive.lean*(view.cockpit?.38:.075),'YXZ')
  camera.updateMatrixWorld()
  return {heading:yaw/rad,tilt:pitch/rad}
 }
 function update({camera,fullRange}){
  if(!mounted&&network.ferry?.carry(drive)){
   spot.x+=drive.x-root.position.x
   spot.z+=drive.z-root.position.z
   pose(drive,false,false)
   position.copy(drive)
  }
  root.visible=!glider?.bike.wet&&((mounted&&!glider)||fullRange||camera.position.distanceToSquared(root.position)<180**2)
 }
 function snapshot(){
  return {drive:drive.snapshot(),mounted,retry,course:!!course,view,follow,grade,glider:glider?.snapshot()}
 }
 function restore(saved){
  // Synchronize the ferry reference before replacing the parked bike.
  network.ferry?.carry(drive)
  if(saved.course)challenge(true)
  if(!drive.restore(saved.drive)){challenge(false);reset();park();return false}
  if(!saved.mounted){park();return false}
  retry=saved.retry
  mount()
  if(saved.glider){deploy();glider.restore(saved.glider)}
  Object.assign(view,saved.view)
  follow=saved.follow;grade=saved.grade
  return true
 }
 park()
 return {snapshot,restore,surface:network.surface,drive,reset,spawn,southStart,get retry(){return retry},get glider(){return glider},deploy,stow,challenge,view,position,mount,park,step,update,center,spot,root}
}
