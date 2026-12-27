import {current} from '../current.js'
import {canScavenge} from './diet.js'

const {abs,atan2,cos,hypot,max,min,PI,sin}=Math
const defence=new Set(['brace','guard','dash','flip','back','yield','parry'])
const returning='Returning to a spot where it found food.'
const rewardDuration=90

// Keep just two locations per animal. A later fall can land on the same
// patch, while a carcass directly overhead can be on a different ledge.
function remember(site,p,until){
 site.x=p.x;site.y=p.y;site.z=p.z
 site.until=until
}
function nearby(site,p,r){
 return (site.x-p.x)**2+(site.y-p.y)**2+(site.z-p.z)**2<r*r
}

// The decapod controller still owns gait, turning limits, obstacles and
// shelter. Only borrow its movement commands between defensive bouts.
export function scavengers(remains){
 const tracks=new Map(),claims=new Map(),flow={}

 function release(s,next){
  const mask=claims.get(s.food)&~s.side
  if(mask)claims.set(s.food,mask)
  else claims.delete(s.food)
  s.food=null
  s.next=next
 }

 function abandon(c,s,t){
  // A resident must still remember the obstruction after a retreat
  // and a rest under cover. Others can approach from a new direction.
  remember(s.failed??={},s.food.pos,t+(c.den?36:14))
  release(s,t+1.6)
 }

 function discover(c,s,t){
  const {x,z,L,a}=c,y=a.pos.y
  const range=min(2.6,16*L,.78+6*L)
  let best=Infinity
  // Search the small pool of settled bodies at staggered intervals.
  // A cue carries farther downstream, even when the animal faces away.
  s.next=t+.64+.24*sin(c.seed)
  current(x,y,z,t,flow)
  const speed=max(.01,hypot(flow.x,flow.z))
  for(const food of remains){
   if(!food.settled||food.remaining<=0)continue
   const dx=x-food.pos.x,dz=z-food.pos.z,dy=y-food.pos.y
   const d=hypot(dx,dy,dz)
   if(d>=1.2*range)continue
   const downstream=(dx*flow.x+dz*flow.z)/(speed*max(.01,d))
   const distance=d/(1+.2*downstream)
   if(distance>=range)continue
   if(s.failed?.until>t&&nearby(s.failed,food.pos,.5*L))continue
   // A memory can rank real cues, never reveal a distant or missing meal.
   const recall=s.reward?.until>t&&nearby(s.reward,food.pos,1.6*L)?
    (s.reward.until-t)/rewardDuration:0
   const cost=distance*(1-.4*recall)*(1+.65*max(0,1-food.remaining/.3))
   if(cost>=best)continue
   // Leave room for at most one animal on each flank. Pick the nearest
   // point on the fleshy part of the trunk, away from the tail and head.
   const heading=food.heading??0,u=cos(heading),v=-sin(heading)
   const side=dz*u-dx*v<0?1:2
   if(claims.get(food)&side)continue
   const along=max(-.24*food.length,min(.24*food.length,dx*u+dz*v))
   s.x=food.pos.x+along*u
   s.z=food.pos.z+along*v
   s.outX=side===1?v:-v
   s.outZ=side===1?-u:u
   s.side=side
   s.food=food
   s.recall=recall
   best=cost
  }
  if(!s.food)return
  claims.set(s.food,claims.get(s.food)|s.side)
  const bearing=atan2(z-s.z,s.x-x)
  s.lead=c.lateral&&sin(c.yaw-bearing)<0?-1:1
  s.until=t+26
  s.fed=s.stranded=0
 }

 function steer(c,t,h){
  if(!(h>0))return
  const {a,L,mode,state}=c
  let s=tracks.get(c)
  if(a.memoryNote===returning)a.memoryNote=null
  if(a.dead||a.alive===false){
   if(s?.food)release(s,t)
   if(s)tracks.delete(c) // A recruited shrimp is a different individual.
   return
  }
  if(!s){
   if(!remains.length||!canScavenge(a))return
   s={food:null,next:t}
   tracks.set(c,s)
  }
  if(t<s.next&&!s.food)return
  if(c.blocked){
   if(s.food)abandon(c,s,t)
   return
  }
  if(a.pilot||a.absent||a.awake===false||a.visibility===0||
     c.threat>.12||c.action<-.1||state.hide>0||state.task==='hide'||
     defence.has(state.phase)){
   if(s.food)release(s,t+1.6)
   return
  }
  if(!s.food){
   if(!remains.length)return
   discover(c,s,t)
   if(!s.food)return
  }
  const food=s.food
  if(t>=s.until||!food.settled||food.remaining<=0||!remains.includes(food)){
   release(s,t+2)
   return
  }

  const dx=s.x-c.x,dz=s.z-c.z,d=hypot(dx,dz)
  const reach=L*(c.swimmer?.44:c.lateral?.7:mode===15||mode===13?1.04:.78)+.065*food.length
  // Give a swimmer time to settle. If the claws still cannot reach
  // across a step, free the flank and try another patch.
  const separated=abs(a.pos.y-food.pos.y)>.7*L+.08*food.length
  s.stranded=d<=reach&&c.height<=.16*L&&separated?s.stranded+h:0
  if(s.stranded>1.3){abandon(c,s,t);return}
  a.memoryNote=d>reach&&s.recall>.12?returning:null
  c.lift=c.action=c.speed=0
  if(d>reach){
   // Aim just off the trunk so the current cannot draw two arrivals
   // onto the same flank. Face the flesh itself once within reach.
   c.goal=atan2(-dz-.7*reach*s.outZ,dx+.7*reach*s.outX)
   // Approach the centre of a downstream plume, then turn up-current.
   // Near the meal, or on familiar ground, take a more direct bearing.
   current(c.x,a.pos.y,c.z,t,flow)
   const scale=d*max(.035,hypot(flow.x,flow.z))
   const along=max(0,-(dx*flow.x+dz*flow.z)/scale)
   const across=(dz*flow.x-dx*flow.z)/scale
   c.goal+=.8*along*across*(1-s.recall)*min(1,(d-reach)/(3*L))
   // A sidestepping crab keeps the same leading legs until it can plant
   // them and pivot its pincers towards the fish.
   if(c.lateral)c.goal+=s.lead*PI/2
   const pace=c.swimmer?1.65:c.lateral&&c.id!=='edible-crab'?1.25:mode===11?.58:.76
   c.speed=s.lead*min(L*pace,2.8*(d-.86*reach))*max(0,cos(c.goal-c.yaw))
   return 'Following scent'
  }
  // Do not take a bite while still pivoting, hovering or on another ledge.
  c.goal=d>1e-6?atan2(-dz,dx):c.yaw
  if(cos(c.yaw-c.goal)<.86||c.height>.16*L||separated)return 'Following scent'

  c.action=.68+.32*sin(t*(c.swimmer?8.3:c.lateral?4.6:3.45)+c.seed)
  const rate=min(.08,.061*L/food.length)
  food.remaining=max(0,food.remaining-h*rate*c.action)
  s.fed+=h
  if(s.fed>=.6)remember(s.reward??={},food.pos,t+rewardDuration)
  if(!food.remaining||s.fed>=11+3*sin(c.seed))release(s,t+8+3*cos(c.seed))
  return 'Scavenging'
 }
 return {steer,dispose(){tracks.clear();claims.clear()}}
}
