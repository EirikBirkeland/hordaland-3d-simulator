import * as T from '../../../vendor/three/three.module.js'
import {builder} from './parts/kit.js'
import {wheel} from './parts/wheel.js'
import {frontSuspension,rearSuspension} from './parts/suspension.js'
import {motor} from './parts/motor.js'
import {exhaust,plume} from './parts/exhaust.js'
import {fairing} from './parts/fairing.js'
import {nose} from './parts/nose.js'
import {tank} from './parts/tank.js'
import {tail} from './parts/tail.js'
import {cockpit} from './parts/cockpit.js'
import {pilot} from './parts/pilot.js'
import {tuck} from './parts/tuck.js'
import {helmet} from './parts/helmet.js'

// Distance from the bike origin to the supporting plane when pitched
// around one wheel, with 0.718 m half-wheelbase and 0.312 m tyre radius.
const tyreLift=angle=>.718*Math.sin(Math.abs(angle))+.312*(1-Math.cos(angle))

function group(parent,name,x=0,y=0,z=0){
 const part=new T.Group()
 part.name=name
 part.position.set(x,y,z)
 parent.add(part)
 return part
}

export function motorcycleModel(){
 const build=builder(),root=new T.Group()
 root.name='Fv570 · V4'
 const frame=group(root,'Chassis')
 const rider=group(frame,'Rider')
 const stand=group(frame,'Side stand')
 const rear=group(frame,'Rear wheel',0,.312,.718)
 // Rotate the complete fork around the steering axis. Discs spin on
 // the axle while calipers stay fixed relative to the fork legs.
 const steering=group(frame,'Steering',0,.312,-.718)
 const fork=group(steering,'Fork',0,-.312,.718)
 const front=group(steering,'Front wheel')
 const axis=new T.Vector3(0,.995-.312,.718-.424).normalize()
 build(front,'Twin rotors',kit=>wheel(kit,true))
 build(rear,'Rear drive',kit=>wheel(kit,false))
 build(fork,'Fork',frontSuspension)
 build(rider,'Race leathers',pilot)
 build(group(rider,'Helmet'),'Helmet',helmet)
 const setTuck=tuck(rider)
 build(stand,'Kickstand',({batch,paint})=>{
  const m=batch('metal')
  m.rod([-.142,.318,-.184],[-.273,.059,-.224],.012,paint.iron)
  m.rod([-.153,.306,-.18],[-.203,.15,-.195],.007,paint.alloy)
  m.box([-.274,.056,-.224],.071,.012,.066,paint.black)
 })
 let lamp,dash
 build(frame,'V4',kit=>{
  rearSuspension(kit)
  motor(kit);exhaust(kit)
  fairing(kit);tank(kit);nose(kit)
  lamp=tail(kit)
  dash=cockpit(kit)
 })
 const flame=plume(T,frame)
 function pose(bike,riding,firstPerson){
  const lean=riding?bike.lean:-.175
  // Keep the first tyre planted until the second one settles.
  const hit=bike.contact
  const tilt=hit?hit.angle*Math.max(0,1-hit.age/hit.settle)**2:0
  const lift=hit?tyreLift(tilt)/Math.cos(bike.pitch):0
  const reach=bike.reach??0
  root.position.set(bike.x+reach*Math.sin(bike.heading),bike.y+.005+lift+(bike.rise??0),
   bike.z-reach*Math.cos(bike.heading))
  root.rotation.set(bike.pitch-tilt,-bike.heading,0,'YXZ')
  flame.visible=!!(riding&&bike.nitro)
  if(flame.visible)flame.scale.z=.92+.1*Math.sin(bike.spin)+.06*Math.sin(5*bike.spin)
  frame.rotation.z=-lean
  frame.position.y=(1-Math.cos(lean))*.057
  rear.rotation.x=front.rotation.x=-bike.spin
  steering.quaternion.setFromAxisAngle(axis,-bike.steer*.24/(1+.14*bike.speed))
  stand.visible=!riding
  lamp.material.color.setHex(bike.braking?0xff422a:riding?0xf3120e:0x91090f)
  rider.visible=riding&&!firstPerson
  if(rider.visible)setTuck(T.MathUtils.smoothstep(bike.speed,14,58))
  dash(bike,riding&&firstPerson)
 }
 return {root,pose}
}
