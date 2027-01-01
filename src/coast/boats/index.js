import * as T from '../../../vendor/three/three.module.js'
import {Builder} from './build.js'
import {yard,world,steer} from './yard.js'
import {ferryhull} from './ferryhull.js'
import {ferrydeck} from './ferrydeck.js'
import {ferryhouse} from './ferryhouse.js'
import {commuters} from './commuters.js'
import {sjarkhull} from './sjarkhull.js'
import {sjarkhouse} from './sjarkhouse.js'
import {sjarkgear} from './sjarkgear.js'
import {dinghy} from './dinghy.js'
import {motorboat} from './motorboat.js'
import {buoys,weight,lines} from './buoys.js'
import {pots} from './pots.js'
import {ferryRun,ferryPeriod,halfPeriod,boardingTime,halfLength,northLandingGate} from './crossing.js'
import {cables} from './cables.js'
import {gates} from './gate.js'
import {courses} from './courses.js'
import {wakes} from './wakes.js'
import {wash} from './wash.js'
import {helms} from './helms.js'
import {carry,onRamp,occupied} from './ride.js'
import {engineSound,shaftAngle} from './sound.js'
import {clearTraffic} from '../nav/traffic.js'

// +X starboard, -Z forward. Origin at the still waterline on each vessel.
function cableFerry(ctx,{install,obstacle,deck}){
 const {x:x0,z:z0,yaw}=northLandingGate
 const [x,z]=world(x0,z0,yaw,0,halfLength)
 const b=new Builder()
 ferryhull(b)
 ferrydeck(b)
 ferryhouse(b)
 const ferry=install('Masfjordnes car ferry',b,x,z,yaw,1550)
 Object.assign(ferry,{kind:'ferry',beam:11,length:35,contacts:[],vehicles:[],service:0})
 deck(ferry,0,0,10.94,35,-1.06,1.55)
 obstacle(ferry,4.425,0,2.15,11,1.55,7)
 obstacle(ferry,-4.84,0,1.32,11,1.55,3.7)
 for(const side of [-1,1]){
  obstacle(ferry,5.34*side,0,.1,34,1.55,2.55)
  for(const end of [-1,1])obstacle(ferry,side*4.57,end*15.35,1.55,4.3,1.55,3)
 }
 const [px,pz]=world(x,z,yaw,-2.85,11.7)
 const spot={id:'ferry-deck',name:'Aboard the cable ferry',x:px,y:3.2,z:pz,heading:32,tilt:3}
 ctx.spots.push(spot)
 return {ferry,spot}
}

function netterContacts(boat,obstacle){
 obstacle(boat,0,.5,3.28,7.8,-.86,1.15)
 obstacle(boat,0,-3.85,1.47,1.35,-.63,1.65)
 obstacle(boat,0,.47,.36,7.6,-1.38,-.8)
 obstacle(boat,0,-1.34,2.1,3.1,1.15,3.18)
}

function launchContacts(cabin,obstacle){
 obstacle(cabin,0,.49,2.32,5.61,-.44,.86)
 obstacle(cabin,0,-2.81,1.18,1.02,-.22,.98)
 obstacle(cabin,0,-.25,1.84,3.4,.86,2.35)
 obstacle(cabin,0,3.61,.55,.7,-.92,1.06)
}

// Passing variants stow the fenders. Turn the separate wheels about their
// own shafts so the submerged twin follows both the vessel and the drive.
function passing({install,obstacle},route){
 const {kind,pose}=route,spin=shaftAngle(route)
 const b=new Builder(),wheel=new Builder(),launch=kind==='launch'
 let outline
 if(launch)outline=motorboat(b,wheel)
 else{
  sjarkhull(b,wheel)
  sjarkhouse(b)
  outline=b.indices.length
  sjarkgear(b)
 }
 const {x,z,yaw,speed}=pose(0)
 const ship=install(launch?'Passing cabin launch':'Passing netter',b,x,z,yaw,launch?710:840,launch?.64:.4)
 Object.assign(ship,{kind,pose,speed,beam:launch?2.4:3.35,length:launch?6.7:9.2,contacts:[]})
 if(launch)launchContacts(ship,obstacle)
 else netterContacts(ship,obstacle)
 const axis=launch?-.621:-.86,zHub=launch?3.903:3.67
 const geometry=wheel.geometry().translate(0,-axis,-zHub)
 const rotors=[ship.main,ship.dive].map(parent=>{
  const rotor=new T.Mesh(geometry,parent.material)
  rotor.name='Propeller'
  rotor.position.set(0,axis,zHub)
  parent.add(rotor)
  return rotor
 })
 ship.turn=({clock=0,camera,detailMeters=50})=>{
  const {main,dive}=ship
  if(!main.visible&&!dive.visible)return
  // A small running trim and heel. Use the heading change across one
  // second so changes of frame rate never affect how a boat banks.
  const turn=pose(clock+.5).yaw-pose(clock-.5).yaw
  main.rotation.x+=(launch?.0015:.0008)*ship.speed**2
  main.rotation.z+=(launch?.38:-.12)*Math.sin(turn)*ship.speed/9.81
  dive.quaternion.copy(main.quaternion)
  const {x,y,z}=camera.position
  // Keep the hull, cabin, mast and engine in the distance. Skip deck
  // furniture and fishing tackle when they occupy only a few pixels.
  const full=(x-ship.x)**2+(z-ship.z)**2+y*y<(80+detailMeters*2)**2
  main.geometry.setDrawRange(0,full?Infinity:outline)
  const near=(x-ship.x-zHub*ship.sin)**2+(z-ship.z-zHub*ship.cos)**2+(y-axis)**2<detailMeters**2
  const angle=spin(clock)
  for(const rotor of rotors){
   rotor.visible=near
   if(near)rotor.rotation.z=angle
  }
 }
 return ship
}

function harbour({install,obstacle,tie}){
 const pier=Math.atan2(-6,32)
 const [x,z]=world(60,-461,pier,4.64,24)
 const b=new Builder()
 sjarkhull(b)
 sjarkhouse(b)
 sjarkgear(b)
 const boat=install('Inshore netter',b,x,z,pier,610,.29)
 netterContacts(boat,obstacle)
 for(const [p,d] of [[[-1.29,1.5,-2.75],20],[[-1.43,1.18,3.43],29]]){
  const [sx,sz]=world(60,-461,pier,2.17,d)
  tie(boat,p,[sx,1.44,sz],.015,0xc4b38d,d===20 ? .075 : .047)
 }

 const a=new Builder()
 dinghy(a)
 const small=install('Aluminium skiff',a,-29.85,-266, -Math.PI/2,295,.83)
 obstacle(small,0,.43,1.59,3.37,-.18,.4)
 obstacle(small,0,-1.65,.85,.9,-.12,.44)
 obstacle(small,0,2.32,.33,.43,-.55,.77)
 tie(small,[-.397,.486,-1.66],[-27.28,.80,-267.28],.009,0xb8ac88,.067)
 tie(small,[-.651,.428,1.97],[-31,.817,-267.28],.009,0xb8ac88,.014)

 const m=new Builder()
 motorboat(m)
 const cabin=install('Cabin launch',m,144.5,-232,Math.atan2(4,14),435,.52)
 launchContacts(cabin,obstacle)
 tie(cabin,[.64,.95,-2.4],[145.38,.78,-235.53],.011,0x998c75,.083)
 tie(cabin,[1.025,.77,2.92],[147.23,.78,-229.07],.011,0x998c75,.07)
}

function floats(ctx,{install,tie,obstacle}){
 const {height}=ctx.terrain
 const up=new T.Vector3(0,1,0)
 for(const [x,z,variant,yaw,model] of [
  [71,-43,'pot',.19,0],[-40,-236,'pot',-.74,1],[126,-229,'mooring',.7],
  [62,-411,'mooring',.33],[88,-436,'dive',-.6]
 ]){
  const y=height(x,z)
  if(y>-1.7)continue
  ctx.terrain.reserve?.(x,z,1.65)
  const n=new T.Vector3(height(x-.3,z)-height(x+.3,z),.6,height(x,z-.3)-height(x,z+.3)).normalize()
  const q=new T.Quaternion().setFromUnitVectors(up,n).multiply(new T.Quaternion().setFromAxisAngle(up,yaw))
  const euler=new T.Euler().setFromQuaternion(q)
  const b=new Builder()
  buoys(b,variant,model)
  const float=install('Float • '+variant,b,x,z,yaw,245,1.3)
  const trap=variant==='pot'
  const base=new Builder()
  base.at([0,y-.012,0],[euler.x,euler.y,euler.z],()=>trap?pots(base,model):weight(base,variant))
  const bottom=install(trap?'Shellfish pot':'Mooring sinker',base,x,z,0,80,0,true)
  const heavy=variant==='mooring',width=heavy ? .79 : .30
  const block=obstacle(bottom,0,0,trap ? .92 : width,trap ? .6 : width,y-.14,y+(trap ? .45 : heavy ? .24 : .13))
  if(trap){
   block.pot=true
   block.yaw=yaw
  }
  const end=n.multiplyScalar(trap ? .67 : .55).add(new T.Vector3(x,y-.012,z))
  const [colour,radius]=lines[variant]
  tie(float,[0,-.55,0],end.toArray(),radius,colour,0,true)
  if(trap&&model===0){
   ctx.spots.push({id:'crab-pot',name:'Below the pot buoy',x:x-1.25,y:y+.86,z:z+1.48,heading:40,tilt:-18})
  }
 }
}

export function boats(ctx){
 const y=yard(ctx),run=ferryRun()
 const {ferry,spot}=cableFerry(ctx,y)
 ctx.ferry=Object.assign(ferry,run(0),{waitTime})
 harbour(y)
 floats(ctx,y)
 const wire=cables(ctx,y,ferry),gate=gates(ctx,y,ferry)
 const traffic=commuters(ctx,y,ferry)
 traffic.update({camera:ctx.camera,clock:0,dt:0,ferrySkip:true})
 const routes=courses(ctx).map(route=>passing(y,route))
 const vessels=[ferry,...routes]
 const surface=wakes(ctx,vessels),bubbles=wash(ctx,vessels),crew=helms(ctx,vessels)
 const sound=engineSound()
 const {x,z,sin,cos,yaw}=ferry
 const sx=spot.x,sz=spot.z
 let last=-1,offset=0

 function motorcycle(frame){
  if(!ctx.motorcycle?.glider)return ctx.motorcycle?.drive??frame.motorcycle
 }
 function position(service,frame){
  const next=run(service),offsetX=sin*next.distance,offsetZ=cos*next.distance
  Object.assign(ferry,next,{service})
  steer(ferry,{x:x+offsetX,z:z+offsetZ,yaw,speed:next.speed})
  spot.x=sx+offsetX
  spot.z=sz+offsetZ
  gate.update()
  traffic.update(frame)
 }

 // Waiting at a terminal advances only the ferry service. Navigation,
 // wildlife, weather and the rest of the fleet retain the global clock.
 function waitTime(dock){
  if(ferry.open===dock)return 0
  const t=ferry.service%ferryPeriod
  if(dock==='duesund')return ferryPeriod-t
  if(dock==='masfjordnes')return halfPeriod-t+(t>halfPeriod?ferryPeriod:0)
  return 0
 }
 function canWaitForFerry(dock,frame={}){
  return waitTime(dock)>0&&!occupied({camera:ctx.camera,...frame},ferry,motorcycle(frame))
 }
 function waitForFerry(dock,frame={}){
  if(!canWaitForFerry(dock,frame))return false
  const clock=Math.max(0,last)
  const service=ferry.service+waitTime(dock)
  offset=service-clock
  position(service,{camera:ctx.camera,...frame,clock,dt:0,ferrySkip:true})
  wire.update()
  return true
 }

 // Run before the walker's previous position is sampled. Carrying the eye
 // after the nav pass would make a stationary rider walk into the cars.
 function beforeMove(frame){
  const {clock=0}=frame
  if(last===clock||frame.paused&&last>=0)return
  if(clock<last)offset=0
  let service=clock+offset
  // Hold the previous open berth until both ramps are clear. Use its
  // scheduled close time even if one long frame crosses a phase boundary.
  const closes=ferry.service-ferry.elapsed+boardingTime
  if(ferry.open&&service>closes&&onRamp(frame,ferry,motorcycle(frame))){
   offset=closes-clock
   service=closes
  }
  const prevX=ferry.x,prevZ=ferry.z
  position(service,frame)
  for(const ship of routes)steer(ship,ship.pose(clock))
  if(!frame.motorcycle){
   carry(frame,ferry,ferry.x-prevX,ferry.z-prevZ)
   clearTraffic(frame,vessels,ctx,last<0?0:Math.max(0,clock-last))
  }
  last=clock
 }
 function update(frame){
  beforeMove(frame)
  if(frame.paused&&frame.clock!==last)frame={...frame,clock:last}
  y.update(frame)
  for(const ship of routes)ship.turn(frame)
  wire.update(frame)
  crew.update(frame)
  surface.update(frame)
  bubbles.update(frame)
  sound.update(frame,vessels)
 }
 function dispose(){
  traffic.dispose?.()
  sound.dispose()
  surface.dispose?.()
 }
 function restoreService(service){
  offset=service
  // Reconstruct the last few seconds of water motion on a mid-crossing
  // start. Only sample route positions, never advance traffic or riders.
  if(run(service).speed){
   for(let i=96;i>0;i--){
    const clock=-i/24,{distance,speed}=run(service+clock)
    Object.assign(ferry,{x:x+sin*distance,z:z+cos*distance,speed})
    for(const ship of routes)Object.assign(ship,ship.pose(clock))
    surface.update({clock,camera:ctx.camera,air:false})
   }
   for(const ship of routes)Object.assign(ship,ship.pose(0))
  }
  position(service,{camera:ctx.camera,clock:0,dt:0,ferrySkip:true})
  wire.update()
 }
 return {vessels,ferry,restoreService,canWaitForFerry,waitForFerry,beforeMove,update,engineSound:sound.enable,dispose}
}
