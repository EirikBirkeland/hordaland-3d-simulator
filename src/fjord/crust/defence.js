// A staged interaction with Homarus only. Distances are in metres and the
// short parry is driven by simulation time, including when paused.
import {MathUtils} from '../../../vendor/three/three.module.js'
const {smoothstep}=MathUtils
const {abs,atan2,cos,hypot,min}=Math

export function engage(c,eye,t){
 const s=c.state
 if(!eye||t<(s.ready??0)||c.a.pos.distanceTo(eye)>1.17)return null
 const facing=atan2(c.z-eye.z,eye.x-c.x)
 // Remember the bearing of an actual reach separately from the diver's
 // moving position. If yielding failed to open a gap, prepare to intercept
 // another reach along the same line. A flank approach breaks the pattern.
 const recent=t-(s.contact??-Infinity)<4
 const familiar=recent&&cos(facing-s.contactYaw)>.85
 const front=cos(c.yaw-facing)>.26
 const chance=(familiar?.9:.49)-.28*(c.recall?.caution??0)
 const yields=familiar?s.gaveWay:0
 const parry=front&&!(recent&&s.parried)&&(yields>=2||c.rand()<chance)
 if(c.recall)c.recall.caution=min(1,c.recall.caution+.12)
 s.gaveWay=parry||!front?0:yields+1
 s.parried=parry
 s.familiar=familiar
 s.contact=t
 s.contactYaw=facing
 s.ready=t+.83
 s.face=facing
 s.phase=parry?'parry':'yield'
 s.left=parry?.73:.87
 s.alert=true
 return parry?'parry':'yield'
}

export function defend(c,t){
 const s=c.state
 c.counter=0
 // The first response is a guard. A wary resident turns earlier and
 // gives up the exposed position sooner if the diver stays close.
 const e=c.tool,caution=c.recall?.caution??0
 const near=e&&abs(e.y-c.a.pos.y)<=1.1&&hypot(e.x-c.x,e.z-c.z)<=.99+.18*caution
 if(near){
  s.guardSince??=t
  s.pressed=t-s.guardSince>=2.6-1.4*caution
 }else{
  s.guardSince=undefined
  s.pressed=false
 }
 if(s.phase==='parry'||s.phase==='yield'){
  const u=t-s.contact
  c.goal=s.face
  c.action=-1;c.turn=3.6;c.response=22
  if(s.familiar)c.a.memoryNote=s.parried?'Intercepting a repeated reach.':'Giving ground after a repeated reach.'
  if(s.phase==='parry'){
   c.counter=smoothstep(u,.07,.315)*(1-smoothstep(u,.39,.72))
   c.speed=c.L*(.39*smoothstep(u,.12,.25)*(1-smoothstep(u,.3,.42))-.19*smoothstep(u,.43,.58))
  }else{
   // Turn first when approached from behind. Backing up immediately
   // would carry the animal towards the diver.
   c.speed=-c.L*.55*smoothstep(cos(s.face-c.yaw),0,.6)*smoothstep(u,.21,.34)*(1-smoothstep(u,.54,.83))
  }
  if(s.left<=0){s.phase='watch';s.heading=c.goal;s.left=1.8}
  return true
 }
 // The resident controller knows the clear route back into its den.
 if(!near||s.pressed&&c.den)return false
 s.alert=true
 s.face=atan2(c.z-e.z,e.x-c.x)
 s.heading=s.face
 s.phase='watch';s.left=1.35
 c.turn=3.65;c.response=13
 c.goal=s.face
 c.action=-.82
 if(s.pressed){
  c.speed=-c.L*.42*smoothstep(cos(s.face-c.yaw),0,.6)
  c.a.memoryNote='Making space while keeping its claws raised.'
 }else if(caution>.45)c.a.memoryNote='On guard after earlier disturbances.'
 return true
}
