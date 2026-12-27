import {groundPose} from './ground.js'

const {atan2,abs,sin,cos,min,max,exp,hypot,PI}=Math
const gravity=9.81
const clamp=(x,a,b)=>max(a,min(b,x))

// Manual riding. The suspension can follow small dips, but the tyres
// cannot pull the chassis down after the ground falls away.
export function airtime(b,network){
 let pitchInput,rotation,hold,vx,vy,gap,grade,launch
 function reset(){
  // Parking in midair or splashing down returns to the last solid lip.
  if(b.airborne&&launch)Object.assign(b,launch)
  b.airborne=false
  b.contact=launch=null
  grade=gap=b.reach=b.rise=b.flight=b.flightPitch=0
 }
 function leavesGround(p,h,ds,tilt){
  if(b.flag===1||p?.flag===1||b.speed<4||(b.contact?.age<.10&&p&&p.y>b.y-.45)){
   gap=0
   grade=clamp(((p?.y??b.y)-b.y)/ds,-1,.85)
   return false
  }
  const fall=gravity*h/b.speed
  const separation=gap+ds*(grade-.5*fall)+b.y-(p?.y??0)
  if(p&&separation<.085){
   // Absorb survey noise; don't convert a curb into a launch ramp.
   const slope=clamp((p.y-b.y)/ds,-1,.85)
   grade=separation>0?grade-fall:grade+(slope-grade)*(1-exp(-ds/.85))
   gap=max(0,separation)
   return false
  }
  if(!p&&b.speed<14&&b.y<8)return false
  launch={x:b.x,y:b.y,z:b.z,heading:b.heading,pitch:b.pitch,lean:0}
  b.airborne=true
  b.nitro=b.braking=b.deadEnd=false
  pitchInput=tilt
  b.flight=rotation=hold=0
  b.y+=gap
  b.flightPitch=Math.atan(grade)
  vx=b.speed*cos(b.flightPitch)
  vy=b.speed*sin(b.flightPitch)
  gap=0
  return true
 }
 function fly(h,tilt,steer){
  const previous=b.y
  b.flight+=h
  // Small corrections are possible in the air. No engine thrust or
  // wheel braking, even if the throttle was held at takeoff.
  const drag=exp(-.00016*b.speed*h)
  vx*=drag
  b.y+=(vy-.5*gravity*h)*h
  vy=(vy-gravity*h)*drag
  const direction=steer*min(.68,21/max(vx,1))
  b.heading+=direction*h
  b.lean+=(steer*.31-b.lean)*(1-exp(-4*h))
  b.x+=sin(b.heading)*vx*h
  b.z-=cos(b.heading)*vx*h
  b.spin=(b.spin+h*vx/.312)%(2*PI)
  b.speed=hypot(vx,vy)
  b.flightPitch=atan2(vy,vx)
  if(tilt!==pitchInput)pitchInput=0
  const input=pitchInput?0:tilt
  hold=(hold*input>0?hold:0)+input*h
  const target=input*(1.04+2.57*clamp((abs(hold)-.25)/.6,0,1))
  rotation+=(target-rotation)*(1-exp(-14*h))
  b.pitch+=rotation*h
  // With the controls released, drift toward the flight path without
  // unwinding flips. Rotate about the rider and machine's centre of mass.
  const angle=b.flightPitch-b.pitch
  if(!input)b.pitch+=atan2(sin(angle),cos(angle))*(1-exp(-2.8*h))
  b.reach=.68*(sin(b.pitch)-sin(b.flightPitch))
  b.rise=.68*(cos(b.flightPitch)-cos(b.pitch))
  const surface=(x,z)=>network.surface(x,z,previous,true)
  const p=surface(b.x,b.z)
  if(!p){
   if(b.y<=0){b.stop();b.deadEnd=true}
   return
  }
  if(b.y>p.y+.8)return
  const pose=groundPose((x,z)=>surface(x,z)?.y,b.x,b.z,b.heading)
  if(!pose||b.y>pose.y)return
  // Let the wheels settle onto the local grade. Steep impacts and bad
  // rotations shed speed, never lock the controls or trigger a failed run.
  pose.pitch=clamp(pose.pitch,-1.18,1.18)
  const diff=pose.pitch-b.pitch
  const error=atan2(sin(diff),cos(diff))
  const incidence=max(0,pose.pitch-b.flightPitch)
  const awkward=clamp((abs(error)-.65)/1.8,0,1)
  b.contact={age:0,settle:.09+.13*awkward,angle:clamp(error,-.58,.58),incidence}
  b.speed*=max(.52,cos(min(PI/2,incidence)*.8))*(1-.49*awkward)
  b.airborne=false
  b.rise=b.reach=gap=0
  b.y=pose.y;b.pitch=pose.pitch
  b.offroad=!!p.offroad;b.flag=p.flag??0;b.ref=p.ref;b.speedLimit=p.speedLimit
  b.lean*=.5
  grade=clamp(Math.tan(pose.pitch),-1,.85)
  launch=null
 }
 function snapshot(){
  return {pitchInput,rotation,hold,vx,vy,gap,grade,launch}
 }
 function restore(saved){
  ;({pitchInput,rotation,hold,vx,vy,gap,grade,launch}=saved)
 }
 return {leavesGround,fly,reset,snapshot,restore}
}
