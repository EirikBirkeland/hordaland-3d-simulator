import {MathUtils} from '../../../vendor/three/three.module.js'
const {abs,asin,cos,sin,min,max,exp}=Math
const {smoothstep,clamp}=MathUtils

// Retain the body, stroke clock and momentum of the animal being inhabited.
// The helm replaces its goal rather than moving it independently of physics.
export function helm(a,h,bed,near){
 const p=a.profile,c=a.pos,d=a.dive,u=a.pilot,L=a.length
 const seal=p.style<0,dolphin=p.style===1,sound=p.style===3
 const rise=clamp(u.rise||0,-1,1),turn=clamp(u.turn||0,-1,1),drive=clamp(u.drive||0,-1,1)
 const active=!!u.act
 u.label=seal?'Belly roll':dolphin?'Porpoise':sound?'Fluke dive':p.style===4?'Flipper bank':'Side roll'
 if(!active)d.strokeTime=0
 else d.strokeTime=(d.strokeTime||0)+h

 // S sheds momentum by increasing drag. Long rorquals take appreciably
 // longer to accelerate and turn than a porpoise or a seal.
 const braking=drive<0,amount=max(abs(rise)*.8,drive,active?.86:0)
 const speed=braking?0:amount*(u.fast?p.burst:p.cruise)
 const gain=clamp(3.2/(1+.17*L),.7,3)
 a.speed+=(speed-a.speed)*(1-exp(-h*gain*(braking?1.95:speed<a.speed?.57:1)))
 const yaw=-turn*p.turn*(1-.22*smoothstep(a.speed,p.cruise,p.burst))
 a.yaw+=(yaw-a.yaw)*(1-exp(-h*(gain+2.5)))
 a.heading+=a.yaw*h

 // Head and tail need room to swing through an ascent. Lead the beach
 // or a steep ledge with the nose, then level off before the surface.
 const fx=cos(a.heading),fz=-sin(a.heading),look=.49*L+.7*a.speed
 const shelf=max(bed(c.x,c.z),bed(c.x+look*fx,c.z+look*fz))
 const room=c.y-shelf-.25*L-.15
 const water=-c.y-d.contact
 let pitch=rise*(drive>0?.79:1.24),roll=0
 if(active){
  if(seal)roll=2.99
  else if(dolphin)pitch+=.54*cos(d.strokeTime*(1.46+.38*p.beat))
  else if(sound)pitch-=.98
  else roll=p.style===4?1.14:1.46
 }
 const nearBottom=1-smoothstep(room,0,.21*L+.21)
 // Keep the head and flukes submerged. Residual heave lets a level
 // animal reach the surface or sound from a stationary breathing pose.
 const roomAngle=asin(clamp(room/(.49*L),0,.957))
 const waterAngle=asin(clamp(water/(.56*L),0,.957))
 const heave=near*clamp(pitch,-1,1)*.22
 pitch=clamp(max(-roomAngle,pitch)+nearBottom*(1-near)*.51,-waterAngle,waterAngle)
 a.pitch+=(pitch-a.pitch)*(1-exp(-h*(gain+1.35)))
 // A seal can show its belly at depth. Level out to breathe and when
 // passing close over rock. Keep the same side through the hold.
 roll*=1-nearBottom
 const effort=clamp(.1+amount*.92+.44*a.speed/p.burst+.18*abs(turn),.1,1.49)
 if(water<.015*L)d.remaining=p.dive
 else d.remaining=max(0,d.remaining-h)
 d.air=0
 d.returning=false
 a.hunt=a.fear=0
 a.prey=null
 a.activity=water<.015*L&&rise>=0&&!active?'Breathing at the surface':
  braking?'Braking':active?u.label:rise>0?'Surfacing':rise<0?'Diving':
  drive>0?(u.fast?'Burst swimming':'Swimming'):abs(turn)>.1?'Turning':'Gliding'
 return {effort,roll,heave}
}
