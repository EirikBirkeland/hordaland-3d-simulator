import {Vector3,Matrix4} from '../../../vendor/three/three.module.js'

const {abs,asin,atan2,cos,hypot,max,min,PI,sin,sqrt}=Math
const watchNote='Watching where the last danger came from.'
const free=(a,t)=>!a.pilot&&!a.absent&&!a.dead&&!a.sheltering&&a.alive!==false&&
 a.awake!==false&&(a.visibility??1)>.9&&(a.arrivedAt==null||t>=a.arrivedAt+2)&&!(a.fedUntil>t)&&
 a.fear<.02&&a.hunt<.06&&!a.dodge

// A ballan presents its near side to a smaller goldsinny. Only the two
// residents seeded together use this patch. Other wrasse keep their routes.
export function cleaning(site,ground,fish){
 ground.cleaningSpots=[]
 const client=fish.find(a=>a.station&&a.id==='ballan-wrasse')
 const cleaner=fish.find(a=>a.station&&a.id==='goldsinny')
 if(!client||!cleaner||site.index>1)return {update(){},steer(){return null}}
 const station=client.home.clone()
 station.x+=.09
 const dx=.88,dy=.4,dz=1.35
 ground.cleaningSpots.push(['Wrasse cleaning station',station.x+dx,station.z+dz,
  -atan2(dx,dz)*180/PI,-atan2(dy,hypot(dx,dz))*180/PI,0,-station.y-dy])

 const target=new Vector3(),tip=new Vector3(),inverse=new Matrix4()
 const clientAim={x:0,y:0,z:0,weight:1,hold:1},cleanerAim={...clientAim}
 const period=1.5+.4*cleaner.seed,rate=2*PI/period
 const L=client.length
 let next=0,deadline,peck,leave,settled,approaching,picked,dip,slope
 let familiar=false,alarmAt=-Infinity,alarms=0,watch=0,look=0,tilt=0
 client.cleaning=cleaner.cleaning=false
 client.parasites=4

 function release(t,danger){
  client.cleaning=cleaner.cleaning=false
  if(cleaner.memoryNote===watchNote)cleaner.memoryNote=undefined
  if(danger&&client.parasites){
   // Remember a direction without tracking a departed diver.
   const x=danger.x-cleaner.home.x,z=danger.z-cleaner.home.z
   look=atan2(-z,x)
   tilt=max(-.45,min(.5,atan2(danger.y-cleaner.home.y,hypot(x,z))))
   alarms=t-alarmAt<60?min(3,alarms+1):1
   alarmAt=t
  }
  // A few small bites buy a shorter pause than taking a shrimp. Let
  // the cleaner leave the client's patch before either competes again.
  if(!client.parasites)cleaner.fedUntil=cleaner.lastMeal+8
  next=t+(leave||!client.parasites?18+9*client.seed:5+(danger?alarms:0))
 }

 // Test the actual lips against the ballan's section near the lateral
 // line, in fractions of its length. Banking and pitch move that surface.
 function contact(){
  tip.set(.495*cleaner.size,0,0).applyMatrix4(cleaner.mat)
     .applyMatrix4(inverse.copy(client.mat).invert()).divideScalar(client.size)
  if(abs(tip.x)>.13||abs(tip.y)>.1)return false
  const breadth=(.077+.14*tip.x)*sqrt(1-(tip.y/.146)**2)
  return L*abs(tip.z-breadth)<.006
 }

 function update(t,h,diver,radius=0){
  if(!(h>0))return
  if(client.dead||cleaner.dead){
   familiar=false
   alarmAt=-Infinity
   if(client.cleaning)release(t)
   return
  }
  // A diver or vehicle can guard the meeting point even after both
  // wrasse have escaped its immediate reach.
  if(diver&&(station.distanceTo(diver)<radius+client.profile.alert*client.personal||
     client.pos.distanceTo(diver)<radius+client.profile.alert*client.personal||
     cleaner.pos.distanceTo(diver)<radius+cleaner.profile.alert*cleaner.personal)){
   if(client.cleaning)release(t,diver)
   next=max(next,t+2)
   return
  }
  if(t<next)return
  if(!free(client,t)||!free(cleaner,t)){
   if(client.cleaning)release(t)
   return
  }
  if(!client.cleaning){
   // A productive station draws the pair back from a longer excursion.
   // Budget for that extra swim, but still abandon a blocked approach.
   const distance=max(client.pos.distanceTo(station),cleaner.pos.distanceTo(station))
   if(distance>(familiar?3.5:2))return
   client.cleaning=cleaner.cleaning=true
   watch=t-alarmAt<60?1.25*alarms:0
   deadline=t+26+watch+max(0,distance-2)/cleaner.profile.cruise
   peck=leave=null
   settled=approaching=picked=false
   // Each new visit represents a later encounter on the dive clock.
   if(!client.parasites)client.parasites=3+Math.floor(3*cleaner.seed)
  }
  if(leave){
   if(t-leave>2.4)release(t)
   return
  }
  if(!peck){
   // Rejoin on the open side after a swim away. Let the client come
   // to rest before the smaller fish closes the final few centimetres.
   if(t>deadline)return release(t)
   if(client.pos.distanceTo(station)<.024&&client.speed<.04)settled=true
   target.copy(cleaner.home)
   if(settled&&cleaner.pos.distanceTo(target)<.09){
    watch=max(0,watch-h)
    if(!watch)approaching=true
   }
   if(!approaching)return
   target.set(client.pos.x-.11*L,client.pos.y+.047*L,client.pos.z+.073*L+.374*cleaner.length)
   if(cleaner.pos.distanceTo(target)>.005||cleaner.speed>.01)return
   peck=t
  }
  if(client.pos.distanceTo(station)>.1||cleaner.pos.distanceTo(target)>.04)return release(t)
  const phase=(t-peck)*rate
  dip=.5-.5*cos(phase)
  slope=.5*rate*sin(phase)
  if(dip<.2)picked=false
  if(!picked&&dip>.84&&client.parasites&&contact()){
   picked=true
   client.parasites--
   cleaner.lastMeal=t
   familiar=true
   alarmAt=-Infinity
  }
  if((!client.parasites&&dip<.2)||t-peck>7*period)leave=t
 }

 // Use the common swimmer's turn, speed, current and clearance limits.
 // Aim past the mouth so the heading remains defined even at a standstill.
 function face(a,o,yaw,pitch,speed){
  const aim=a===client?clientAim:cleanerAim
  aim.x=a.pos.x+cos(yaw)
  aim.z=a.pos.z-sin(yaw)
  aim.y=a.pos.y
  o.yaw=o.roll=0
  o.pitch=pitch
  o.speed=speed
  o.beat=.45+.56*speed
  o.bend=.24+.76*speed
  o.fin=1.4-.34*speed
  return aim
 }

 function approach(a,o,p){
  const x=p.x-a.pos.x,y=p.y-a.pos.y,z=p.z-a.pos.z
  const span=hypot(x,z),d=hypot(span,y),pitch=atan2(y,span)
  // At a steep angle the swimmer cannot pitch far enough to climb
  // directly. Swing wide early to leave room for a level final run.
  const arc=min(1,max(0,(1.65*abs(y)-span)/max(.09,.84*abs(y))))
  const yaw=atan2(-z,x)+(a.seed<.5?-1:1)*arc*2.35
  const forward=max(0,cos(yaw-a.heading))
  // Brake early enough for the exponential coast of the shared integrator.
  const drive=min(1.35,max(0,2.6*(d-.58*a.speed)/a.profile.cruise))
  return face(a,o,yaw,pitch,drive*forward)
 }

 function steer(a,t,h,o,danger){
  if(!a.cleaning||!(h>0)||(a!==client&&a!==cleaner))return null
  if(danger||!free(a,t)){release(t,danger);return null}
  if(a.memoryNote===watchNote)a.memoryNote=undefined
  if(leave){
   a.activity='Leaving cleaning station'
   if(a===client)return face(a,o,.13,.06,1.04)
   return face(a,o,-1.86,-.16,t-leave<.4?0:1.32)
  }
  if(a===client){
   a.activity=settled?'Presenting flank':'Approaching cleaning station'
   if(!settled)return approach(a,o,station)
   face(a,o,0,.12+.02*sin(t*1.5),0)
   o.roll=.07+.025*sin(t*1.2)
   return clientAim
  }
  if(!peck){
   a.activity=approaching?'Inspecting flank':'Approaching cleaning station'
   if(!approaching&&a.pos.distanceTo(target)<.09){
    if(!watch)return face(a,o,.84,-.02,0)
    a.activity='Checking the cleaning station'
    a.memoryNote=watchNote
    return face(a,o,look+.4*sin(3*t+a.phase),tilt,0)
   }
   return approach(a,o,target)
  }
  a.activity='Cleaning parasites'
  // Scull in place, then dip the lips to the flank and draw back. Lead
  // the swimmer's damped yaw and pitch to keep the two movements in phase.
  const reach=asin(min(.96,max(.55,(a.pos.z-client.pos.z-.072*L)/(.49*a.length))))
  const pitch=.14-.33*(dip+slope/3.4)+.085*sin(t*1.37+a.phase)
  face(a,o,.44+(reach-.44)*(dip+slope/2.4),pitch,0)
  o.beat+=.24*dip
  o.fin+=.18*(1-dip)
  return cleanerAim
 }
 return {update,steer}
}
