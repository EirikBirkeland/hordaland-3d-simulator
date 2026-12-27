// A feint is an encounter, never a feeding event. Both animals keep using
// their species' locomotion, turn limits, bottom clearance and animation.
import {Vector3} from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {min,max,cos,sin,atan2,hypot,PI}=Math
const clamp=x=>max(-1,min(1,x))
const length=a=>a.length||a.size*a.scale
const visible=a=>!a.absent&&!a.dead&&a.alive!==false&&(a.visibility??1)>.28
const plant=a=>a.kind==='kelp'||a.kind==='wrack'
const jelly=a=>a.kind==='jelly'||a.kind==='medusa'
const carapace=a=>a.kind==='decapods'||a.kind==='spidercrabs'||a.kind==='troll'||a.kind==='squat'||a.kind==='littoral'
const lateral=new Set(['shore-crab','edible-crab','harbour-crab','long-clawed-porcelain-crab'])
const timid=new Set(['northern-shrimp','rockpool-prawn','brown-shrimp','striped-shrimp','hermit-crab','prideaux-hermit-crab','long-clawed-porcelain-crab'])
const chela=a=>a.id==='lobster'||a.id==='langoustine'
const axis=(v,a,side=false)=>v.setFromMatrixColumn(a.mat,side?2:0).normalize()

export function encounters(animals,nameOf,seed=1580){
 const moving=animals.filter(a=>a.awake&&!plant(a))
 const ahead=new Vector3(),nose=new Vector3(),near=new Vector3(),spine=new Vector3()
 // Separate from the population RNG so encounters cannot reseed a shoal.
 const roll=random(seed^Math.imul(animals.length,2654435761))
 let owner,controls,target,response,remaining=0,elapsed=0,angry=false,peel=0
 let until=0,ready=0,pulse=0

 function release(){
  if(target&&target.pilot===response)delete target.pilot
  target=response=null
 }
 function clear(){
  release()
  if(controls){
   if(controls.manualAct!==undefined||pulse>0)controls.act=!!controls.manualAct
   controls.encounter=''
   controls.encounterTarget=null
  }
  owner=controls=null
  ready=until=pulse=0
 }

 // Test the forward reach against a capsule along the other animal's
 // spine. A fish alongside a whale's flank needn't reach its centre.
 function closest(a){
  const l=length(a),reach=(chela(a)?.86:.45)*l
  axis(ahead,a,a.pilot.sideways)
  nose.copy(a.pos).addScaledVector(ahead,reach)
  const gap=min(.48,.06+.49*l)
  let pick=null,score=Infinity
  for(const b of moving){
   if(b===a||!visible(b)||(b.pilot&&b.pilot!==response))continue
   const L=length(b)
   if(b.pos.distanceToSquared(nose)>(gap+.66*L)**2)continue
   const wide=carapace(b)||jelly(b)
   const radius=L*(wide?.36:b.profile?.style==='ray'?.27:.14)
   axis(spine,b)
   const segment=(wide?.13:.36)*L
   const along=clamp(near.subVectors(nose,b.pos).dot(spine)/segment)*segment
   near.copy(b.pos).addScaledVector(spine,along)
   const dist=near.distanceTo(nose)-radius
   if(dist>gap)continue
   near.sub(a.pos)
   const aim=near.dot(ahead)/max(1e-6,near.length())
   if(aim<.26&&near.length()>radius)continue
   const cost=max(0,dist)+gap*(1-aim)*.45
   if(cost<score){pick=b;score=cost}
  }
  return pick
 }

 function disturb(a,b,t){
  const L=length(b),ratio=L/length(a)
  // Larger animals are more likely to stand their ground. Repeated close
  // passes raise the chance. A jelly only pulses away, regardless of size.
  const shy=jelly(b)||timid.has(b.id)||b.profile?.style==='flat'
  const chance=min(.93,.05+.77*ratio*ratio/(2.5+ratio*ratio)+(b===target?.18:0))
  angry=!shy&&roll()<chance
  if(target!==b){
   release()
   target=b
   response=b.pilot={defensive:true,turn:0,drive:0,rise:0,fast:false,act:false}
  }
  elapsed=0
  remaining=angry?min(4.7,2.65+.3*L+.57*roll()):1.05+.66*roll()
  peel=roll()<.5?-1:1
  until=t+2
  controls.encounterTarget=b.id
  const name=nameOf?.(b.id)
  controls.encounter=name?name+(angry?' turned on you':' pulled away'):
   angry?'Turning on you':'Pulling away'
 }

 function react(h,a){
  const b=target,u=response
  remaining-=h;elapsed+=h
  const L=length(b),d=b.pos.distanceTo(a.pos)
  if(remaining<=0||b.pilot!==u||!visible(b)||d>max(2,3*L+length(a))){
   release();return
  }
  // Briefly track the intruder, then peel off before body centres meet.
  // Large cetaceans have room for a warning turn, not an instant U-turn.
  const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,dy=a.pos.y-b.pos.y
  const across=lateral.has(b.id),claws=carapace(b)
  axis(spine,b,across)
  const heading=atan2(-spine.z,spine.x)
  const escape=angry?0:PI
  const margin=.48*L+.33*length(a)
  const yaw=heading-atan2(-dz,dx)-escape
  const align=cos(yaw)
  u.turn=clamp(1.95*atan2(sin(yaw),align))
  u.fast=elapsed>.12&&remaining>.46
  u.rise=clamp(dy/max(.1,hypot(dx,dz)))*(angry?1:-.46)
  if(claws&&angry){
   // A planted crab pivots its pincers towards the threat.
   if(across){
    const angle=yaw+PI/2
    u.turn=clamp(2*atan2(sin(angle),cos(angle)))
   }
   u.drive=across?0:align>.64&&d>margin?.75:0
   u.rise=0
   u.act=elapsed>.12
  }else{
   // Slow before contact. An animal caught side-on can still complete its
   // turn, and a retreat starts with a pivot instead of crossing the attacker.
   const retreat=a.vel?(dx*a.vel.x+dy*a.vel.y+dz*a.vel.z)/max(.01,d):0
   const brake=.15*max(0,(b.speed||0)-retreat)
   const room=d-margin-brake
   const power=max(0,clamp(room/max(.04,.135*L)))
   u.drive=angry?.97*max(0,align)*power:.96*max(.08,align)
   u.act=(jelly(b)||timid.has(b.id))?elapsed<.36:
    angry&&b.profile?.style==='angler'&&align>.68&&room>.12*L&&elapsed<.55
   if(angry&&align>.52&&room<.08*L){
    // Stay on the tail of a retreating attacker for a short chase.
    if(room<0)u.drive=b.dive?-1:max(-.24,room/max(.06,.18*L))
    if(retreat<.09*L&&elapsed>.45&&align>.76)remaining=min(remaining,.66)
   }
   if(angry&&remaining<.66){
    u.turn=peel
    u.drive=room<0?(b.dive?-1:-.18):.32*power
   }
  }
 }
 function update(t,h,a){
  if(!a?.pilot||a!==owner||a.pilot!==controls){
   if(controls)clear()
   if(!a?.pilot||a.pilot.defensive)return
   owner=a;controls=a.pilot
  }
  if(!(h>0))return
  if(t>=until&&controls.encounter){
   controls.encounter='';controls.encounterTarget=null
  }
  if(controls.attack&&t>=ready&&!plant(a)){
   ready=t+1.05
   pulse=t+.41
   const b=closest(a)
   if(b)disturb(a,b,t)
   else{
    until=t+.74
    controls.encounterTarget=null
    controls.encounter='Out of reach'
   }
  }
  if(controls.manualAct!==undefined||pulse>0)controls.act=!!controls.manualAct||t<pulse
  if(t>=pulse)pulse=0
  if(target)react(h,a)
 }
 return {update,dispose:clear}
}
