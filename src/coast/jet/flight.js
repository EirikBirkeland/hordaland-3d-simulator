import * as T from '../../../vendor/three/three.module.js'
import {jetModel} from './model.js'

const {sin,cos,tan,atan2,min,max,PI}=Math
const {clamp,damp}=T.MathUtils
const rad=PI/180,topSpeed=1200/3.6,minSpeed=260/3.6,boostSpeed=3600/3.6
const wrap=a=>atan2(sin(a),cos(a))
const limits=[-33400,-29300,29300,75600]

// Yaw is clockwise from north, distances are in metres, speed in m/s.
// Let the pilot bank into a turn without needing to manage lift or trim.
export function flight(scene,coast,origin,saved){
 const model=jetModel()
 const state={jet:true,x:0,y:0,z:0,heading:0,bank:0,pitch:0,speed:0,throttle:0,clearance:0}
 const view={yaw:0,pitch:0,zoom:1,nose:false}
 let course=0,climb=0,returning=0
 const [west,north,east,south]=limits
 function floor(x,z){
  const h=coast.highway.height(x,z)
  return max(0,h,coast.lake.near({x,z})?coast.lake.level:0)
 }
 function reset(start=origin){
  const x=clamp(start.x,west+1800,east-1800),z=clamp(start.z,north+1800,south-1800)
  // Start towards Bergen from the fjords and up the coast from the airport.
  course=start.bearing==null?atan2(1100-x,z-(z>42500?0:45900)):start.bearing*rad
  climb=returning=0
  Object.assign(view,{yaw:0,pitch:0,zoom:1,nose:false})
  Object.assign(state,{x,z,y:max(1400,floor(x,z)+850),heading:course,
   pitch:0,bank:0,speed:720/3.6,throttle:.57,turningBack:false,afterburner:false})
  state.clearance=state.y-floor(x,z)
 }
 function snapshot(){
  const {x,y,z,heading,pitch,bank,speed,throttle}=state
  return {x,y,z,heading,pitch,bank,speed,throttle,view:{...view}}
 }
 reset()
 if(saved&&['x','y','z','heading','pitch','bank','speed','throttle'].every(k=>Number.isFinite(saved[k]))){
  for(const k of ['x','y','z','heading','pitch','bank','speed','throttle'])state[k]=saved[k]
  state.speed=clamp(state.speed,minSpeed,boostSpeed)
  course=state.heading;climb=state.pitch
  if(saved.view&&['yaw','pitch','zoom'].every(k=>Number.isFinite(saved.view[k])))Object.assign(view,saved.view)
 }
 scene.add(model.root)
 function advance(dt,keys,drag){
  const held=(a,b)=>+(keys.has(a)||keys.has(b))
  let turn=clamp((drag?.steer??0)+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),-1,1)
  const lift=clamp((drag?.lift??0)+held('Space','ArrowUp')-held('KeyC','ArrowDown'),-1,1)
  const s=state,brake=keys.has('KeyS')
  s.afterburner=!brake && (keys.has('ShiftLeft') || keys.has('ShiftRight'))
  const gas=brake?-1:s.afterburner||keys.has('KeyW')?1:0
  if(s.afterburner)s.speed=min(boostSpeed,s.speed+160*dt)
  else if(s.speed>topSpeed)s.speed=max(topSpeed,s.speed-(brake?240:140)*dt)
  else s.speed=clamp(s.speed+gas*dt*(gas<0?42:27),minSpeed,topSpeed)
  const cruise=(min(s.speed,topSpeed)-minSpeed)/(topSpeed-minSpeed)
  s.throttle=damp(s.throttle,gas?+(gas>0):.12+.77*cruise,3,dt)
  // Retain full-speed bank response on boost. Use the same turn radius
  // for the boundary guard so it doesn't take control 23 km inland.
  const turnSpeed=min(s.speed,topSpeed)
  const margin=900+s.speed*turnSpeed/44
  const dx=sin(s.heading),dz=-cos(s.heading)
  if(!returning&&(s.x<west+margin&&dx<0||s.x>east-margin&&dx>0||
    s.z<north+margin&&dz<0||s.z>south-margin&&dz>0)){
   const inward=atan2(-s.x,s.z-26000)
   returning=Math.sign(wrap(inward-s.heading))||1
  }
  if(returning){
   if(Math.abs(wrap(atan2(-s.x,s.z-26000)-s.heading))<.38)returning=0
   else turn=returning
  }
  s.turningBack=!!returning
  s.bank=damp(s.bank,turn*1.39,3.5,dt)
  s.heading=wrap(s.heading+clamp(9.81*tan(s.bank)/turnSpeed,-.68,.68)*dt)
  const u=sin(s.heading),v=-cos(s.heading)
  // Look through the next two seconds of terrain. Raise the nose before
  // the crest, then release gently. The floor also catches very thin ridges.
  let pitch=lift*.81
  // Keep the terrain samples at most 87 m apart even on afterburner.
  const probes=Math.ceil(8*(s.speed/turnSpeed))
  for(let i=1;i<=probes;i++){
   const reach=s.speed*2.08*i/probes
   const rise=floor(s.x+u*reach,s.z+v*reach)+78-s.y
   pitch=max(pitch,atan2(rise,reach))
  }
  pitch=min(pitch,.98,atan2(3900-s.y,s.speed))
  s.pitch=damp(s.pitch,pitch,pitch>lift*.81?5.3:3.3,dt)
  const travel=s.speed*dt*cos(s.pitch)
  s.x=clamp(s.x+travel*u,west,east)
  s.z=clamp(s.z+travel*v,north,south)
  const ground=floor(s.x,s.z)
  s.y=clamp(s.y+dt*s.speed*sin(s.pitch),ground+55,3900)
  s.clearance=s.y-ground
  course=wrap(course+wrap(s.heading-course)*(1-Math.exp(-6*dt)))
  climb=damp(climb,s.pitch,5,dt)
 }
 function step(camera,keys,dt,drag,clock){
  // Bounded substeps keep bank and pull-up response consistent at low FPS.
  const steps=Math.ceil(dt*60)
  for(let i=0;i<steps;i++)advance(dt/steps,keys,drag)
  const {x,y,z,heading,bank,pitch,throttle}=state
  camera.userData.flightNear=view.nose?2:Math.min(7,view.zoom*6)
  model.root.position.set(x,y,z)
  model.root.rotation.set(pitch,-heading,-bank,'YXZ')
  model.root.visible=!view.nose
  model.update(throttle,bank,pitch,clock,state.afterburner)
  const yaw=(view.nose?heading:course)+view.yaw
  let angle
  if(view.nose){
   camera.position.set(x+sin(heading)*3,y+1.15,z-cos(heading)*3)
   angle=pitch+view.pitch
  }else{
   const arm=20*view.zoom*max(1,.83/camera.aspect)
   const lift=clamp(.29+.21*T.MathUtils.smoothstep(state.clearance,140,1300)+view.pitch-.80*climb,-1.19,1.36)
   camera.position.set(x-arm*sin(yaw)*cos(lift),y+1.12+arm*sin(lift),z+arm*cos(yaw)*cos(lift))
   camera.position.y=max(camera.position.y,floor(camera.position.x,camera.position.z)+7)
   angle=atan2(y+2.72-camera.position.y,arm*cos(lift))
  }
  camera.rotation.set(angle,-yaw,-bank*(view.nose?.72:.12),'YXZ')
  camera.updateMatrixWorld()
  return {heading:yaw/rad,tilt:angle/rad}
 }
 function changeView(){
  view.nose=!view.nose
  view.yaw=view.pitch=0
 }
 return {root:model.root,state,view,snapshot,reset,step,changeView,dispose:model.dispose}
}
