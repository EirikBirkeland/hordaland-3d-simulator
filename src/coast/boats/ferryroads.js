import {Vector3,CatmullRomCurve3,MathUtils} from '../../../vendor/three/three.module.js'
import {northLandingGate,southLandingGate,halfLength,halfPeriod} from './crossing.js'

const {sin,cos,atan2,hypot,min,max}=Math

// Both slips use the ship's X axis. Distance d is positive up the bank.
function slip(south){
 const {x,z,yaw}=south?southLandingGate:northLandingGate
 const s=sin(yaw),c=cos(yaw),grade=south?.55/12.5:.8/28.32
 const height=d=>1.55+grade*max(0,south?min(d,12.5):d)
 const point=(u,d,h=height(d))=>{
  const v=south?d:-d
  return new Vector3(x+c*u+s*v,h,z+c*v-s*u)
 }
 // A spline across a change of grade can dip below the flat apron.
 // Correct the actual tyre and shoe contacts on both sides of the joint.
 function ground(v){
  const d=(south?1:-1)*(s*(v.x-x)+c*(v.z-z))
  if(d<(south?24:14))v.y=height(d)
 }
 return {point,ground}
}

// The queue and service loop use the same sampled pavement elevations as
// the village. A fleet-only scene can also run without a village mesh.
function northRoads(village){
 const roads=village?.roads?.filter(r=>[7,44,116].includes(r.id))??[]
 return (x,z,h)=>{
  let best=Infinity,y=h
  for(const {points,ys} of roads)for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b
   const t=MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
   const d=(x-a-t*dx)**2+(z-b-t*dz)**2
   if(d<best){best=d;y=MathUtils.lerp(ys[i-1],ys[i],t)}
  }
  return new Vector3(x,y,z)
 }
}

// Depart through the service lane behind the terminal and rejoin the
// marked queue from its inland end. Leave the west approach for bikes.
function duesund(p,slot,road){
 const queue=[
  road(344.47,121.3,2.39),road(343.27,117.55,2.58),
  road(341.35,111.48,3.09),road(338.29,105.73,3.45),
  road(335.55,103.34,3.65)
 ]
 const approach=queue.slice(0,slot+2).reverse()
 return {
  exit:[p(2,8),p(2.39,17),p(3.1,22.1),road(347.31,127.55,2.39),
   road(350.1,126.1,2.4),road(353.9,126.2,2.57),road(357,124.9,2.69),
   road(358.9,121.1,2.79),road(359.3,116.8,3.14),road(359.1,113.1,3.27),
   road(357.9,108.9,3.38),road(355.4,105.4,3.48),road(352.4,102.6,3.57),
   road(346,98.3,3.78),road(340.67,96.17,3.77),road(337.2,94.96,3.92),
   road(334.83,94.98,4.02),road(333.02,96.2,4.06),road(332.15,98.05,3.96),
   road(332.34,100.09,3.86),road(333.31,101.58,3.75),...queue.slice(slot+1).reverse()],
  entry:[...approach,road(345.06,125.4,2.35),p(1.36,21),p(1.76,13),p(2,6)]
 }
}

// Circle the holding area on the through road. The hairpin at the west
// entrance lines up with the northernmost of the painted queue lanes.
function masfjordnes(p,slot){
 const lot=(x,z,y=2.1)=>new Vector3(x,y,z)
 const queue=Array.from({length:3},(_,i)=>lot(96.9-i*6.35,916.62+i*.337))
 return {
  exit:[p(2,7),p(1.7,12.5),lot(116.87,912),lot(114.52,921),
   lot(112.55,926),lot(108.22,929.12,2.16),lot(102.6,929.6,2.17),
   lot(93.8,928,2.17),lot(86.4,926.55,2.17),lot(80.5,924.6,2.17),
   lot(75.74,923.8,2.17),lot(74.25,922.87,2.16),lot(73.25,921.18,2.15),
   lot(73.16,919.52),lot(73.98,917.75),lot(75.61,916.57),lot(77.85,916.42),lot(81,916.95),
   ...queue.slice(slot).reverse()],
  entry:[...queue.slice(0,slot+1).reverse(),lot(102.5,916.32),
   lot(109.43,915.8),lot(114.31,913.35),p(1.37,16),p(1.86,12.5),p(2,7)]
 }
}

function walkers(p,south,i){
 const bay=south?[
  p(-.55,12.5),new Vector3(109,2.1,910),new Vector3(102,2.1,913.07),
  new Vector3(94,2.1,913.64),new Vector3(90.6+1.42*i,2.1,913.8-.84*i)
 ]:[
  p(.22,9.2),p(.35,10.9),p(1.33,13.4),p(4.72,13.4,1.98),p(6.37,14.36,2.18),
  p(7.29-1.04*i,15.58+1.44*i,2.28-.1*i)
 ]
 const wait=p(.34,6.45+1.33*i)
 return {
  exit:[p(-.55,6),...bay],
  approach:[...bay].reverse().concat(south?[p(.34,9.5),wait]:[wait]),
  entry:[wait,p(.34,2),p(.34,-7),p(-.38,-14)]
 }
}

// Integrated smoothstep, with unit velocity after the acceleration ramp.
function roll(t,d){
 if(t<=0)return 0
 if(t>=d)return t-d/2
 const u=t/d
 return d*u*u*u*(1-.5*u)
}

function path(points){
 const curve=new CatmullRomCurve3(points)
 curve.arcLengthDivisions=points.length*16
 return {curve,length:curve.getLength()}
}

function move(route,start,end,ramp){
 const speed=route.length/(end-start-ramp)
 const brake=end-ramp
 const at=t=>speed*(roll(t-start,ramp)-roll(t-brake,ramp))
 return {...route,start,end,brake,at}
}

// Cars clear the ramp in single file, easing off before the shore bends.
function offload(route,i,south){
 const start=.35+.66*i,ramp=2.7,fast=south?5.5:6.12,slow=3.28
 const coast=start+ramp/2+(29+6.35*i)/fast
 const brake=(route.length+fast*(start+ramp/2)-(fast-slow)*(coast+1))/slow-ramp/2
 const at=t=>fast*roll(t-start,ramp)-(fast-slow)*roll(t-coast,2)-slow*roll(t-brake,ramp)
 return {...route,start,end:brake+ramp,brake,at}
}

export function itinerary(south,i,foot,village){
 const {point:p,ground}=slip(south),crossing=halfPeriod*2
 const lanes=foot?walkers(p,south,i):south?masfjordnes(p,i):duesund(p,i,northRoads(village))
 const bay=foot?3.4-1.55*i:9.4-6.35*i
 const x=foot?-.38:2
 const exit=path([p(x,bay-halfLength),p(x,-13),p(foot?-.55:x,-6),p(foot?-.55:x,0),...lanes.exit])
 const entry=path([...lanes.entry,...(foot?[]:[p(x,0),p(x,-7)]),p(x,-halfLength-bay)])
 const legs=[]
 if(foot){
  const approach=path(lanes.approach)
  const wait=crossing-8+2.4*i
  legs.push(move(exit,.7+.54*i,1.4+.54*i+exit.length/1.48,.7),
   move(approach,wait-.7-approach.length/1.38,wait,.7),
   move(entry,crossing+1.3+.97*i,crossing+25.7+.87*i,.85))
 }else{
  legs.push(offload(exit,i,south),move(entry,crossing+(south?10.6:12.1)+.63*i,crossing+27.4+.78*i,2.65))
  // Align the car with the next leg before it stops in the queue.
  const a=entry.curve.getPointAt(0),b=entry.curve.getPointAt(1.38/entry.length)
  legs[0].yaw=atan2(a.x-b.x,a.z-b.z)
  legs[0].pitch=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
 }
 let length=0
 for(const leg of legs){
  leg.offset=length
  length+=leg.length
 }
 return {legs,length,south,ground}
}

const back=new Vector3(),front=new Vector3()

// Span a wheelbase across the grade changes at the apron. Both the heading
// of the car and the steering angle are computed from the travelled curve.
export function travel(route,t,foot,mesh,pose){
 const legs=route.legs
 let leg=legs[0]
 for(let i=1;i<legs.length;i++)if(t>=legs[i].start)leg=legs[i]
 const {curve,start,end,length}=leg
 const d=t<=start?0:t>=end?length:MathUtils.clamp(leg.at(t),0,length)
 const reach=foot?.16:1.38
 const p=curve.getPointAt(d/length,mesh.position)
 curve.getPointAt(max(0,(d-reach)/length),back)
 curve.getPointAt(min(1,(d+reach)/length),front)
 route.ground(p)
 route.ground(back)
 route.ground(front)
 const dx=front.x-back.x,dz=front.z-back.z
 let yaw=atan2(-dx,-dz),pitch=0
 if(foot){
  // Passengers turn in the waiting bay before setting out for the gate.
  if(leg===legs[0])yaw+=Math.PI*MathUtils.smoothstep(t,end,end+1.7)
  // Once aboard they look across the port rail, then turn back as the
  // other berth approaches. Keep the bike lane clear throughout.
  if(leg===legs[2]){
   const remaining=3*halfPeriod-t
   yaw+=(route.south?1:-1)*1.38*MathUtils.smoothstep(t,end+1,end+3)*MathUtils.smoothstep(remaining,3,6)
  }
  pose.speed=t>start&&t<end?(leg.at(t+.02)-leg.at(t-.02))/.04:0
 }else{
  pitch=atan2(front.y-back.y,hypot(dx,dz))
  const rear=min(d,reach),nose=min(length-d,reach)
  p.y=(rear*front.y+nose*back.y)/(rear+nose)
  if(leg===legs[0]&&length-d<4){
   const u=MathUtils.smoothstep(d,length-4,length)
   yaw+=u*atan2(sin(leg.yaw-yaw),cos(leg.yaw-yaw))
   pitch=MathUtils.lerp(pitch,leg.pitch,u)
  }
  const a=atan2(p.x-front.x,p.z-front.z)-atan2(back.x-p.x,back.z-p.z)
  pose.steer=d<.1||length-d<.1?0:MathUtils.clamp(2*sin(a),-.44,.44)
  pose.brake=t>=leg.brake&&t<end+1.25
 }
 mesh.rotation.set(pitch,yaw,0,'YXZ')
 pose.metres=d+leg.offset
}
