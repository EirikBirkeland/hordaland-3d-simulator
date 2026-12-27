import {MathUtils} from '../../../vendor/three/three.module.js'

const {abs,min,max,cos,sin,hypot,atan2}=Math
const {clamp,smoothstep}=MathUtils

// An animal displaced by the player or following a scent can be several
// turns away, even on the far side of the rock. Save its clear route out,
// including reversals, independently of the temporary pilot state.
function remember(c){
 const {den:d,L,x,z}=c,path=c.path??=[]
 if(d.inside(c)){path.length=0;return}
 if(!path.length)path.push({x:d.x+d.fx*L*1.4,z:d.z+d.fz*L*1.4})
 const p=path[path.length-1]
 if(hypot(x-p.x,z-p.z)<L*.26)return
 for(let k=path.length-2;k>=0;k--){
  if(hypot(path[k].x-x,path[k].z-z)<L*.23){path.length=k+1;return}
 }
 path.push({x,z})
}

// Keep a retreat tail-first. Turn at a bend before stepping, so the fan
// cannot cut across a corner or drive the carapace through the roof.
function back(c,pace){
 const {den:d,L,path}=c
 // Once across the open apron, skip loops the player made in front
 // of the shelter. Align with the mouth before backing through it.
 if(path&&d.inside(c))path.length=0
 else if(path?.length>1&&d.along(c)>.98&&hypot(c.x-path[0].x,c.z-path[0].z)<1.6*L)path.length=1
 while(path?.length){
  const {x,z}=path[path.length-1],dx=c.x-x,dz=c.z-z
  if(hypot(dx,dz)<.16*L){path.pop();continue}
  c.goal=atan2(-dz,dx)
  c.turn=3.4
  if(cos(c.goal-c.yaw)>.98)c.speed=-L*pace
  return
 }
 const u=d.along(c),v=d.across(c)
 c.goal=d.yaw-atan2(v,max(.31,u))
 if(u<.04&&abs(v)<.19)return true
 c.turn=3.1
 if(cos(c.yaw-c.goal)>.96||d.inside(c))c.speed=-L*min(pace,max(.14,u*4))
}

// The clear lane ends before the antennae reach the next obstacle. Only
// remember a spot after finishing a meal there. A scare limits the next
// outing to part of the distance actually travelled beyond the lip.
const lip=1.39,feelers=1.3,firstMeal=4.8
function interrupt(c,u){
 const s=c.state
 if(!s.reach)return
 s.limit=lip+.44*max(0,u-lip)
 s.window=max(1.8,.46*s.window)
 s.reach=0
}

function venture(c){
 const {den:d,state:s,recall:m}=c
 const span=d.end-feelers-lip
 const range=lip+span*(1-.8*(m?.caution??0))
 const limit=min(s.limit??range,range)
 // Use an established patch first, occasionally sampling another one
 // after a successful visit. Position is relative to this den, in lengths.
 const known=m?.reach>0&&(!s.visited||c.rand()>=.18)
 const target=known?m.reach+.07*(c.rand()-.5):lip+(limit-lip)*c.rand()
 s.reach=clamp(target,lip,limit)
 s.window??=firstMeal
 s.short=known&&m.reach>limit&&m.reach<=d.end-feelers
 s.phase='emerge'
 s.note=limit<lip+.86*span?'Staying close to the den after a scare.':
  known?'Returning to a familiar feeding spot.':null
}

export function resident(c,wave){
 const {den:d,state:s,L}=c,u=d.along(c)
 const disturbed=c.threat>.21||s.pressed
 if(disturbed)interrupt(c,u)
 if(disturbed||c.path?.length&&!c.scent||!s.phase||s.phase==='watch'&&!d.inside(c)){
  if(s.phase!=='shelter'||u>.06)s.phase='back'
 }
 // When forage is interrupted, first finish (or relinquish) the same
 // carrion claim. A fresh alarm always takes priority.
 if(c.scent&&!disturbed&&!c.tool&&!c.blocked){
  s.phase='feed';s.hide=0
  return
 }
 s.hide=1
 if(s.phase==='back'){
  c.response=15
  c.action=s.pressed?-.78:-min(.78,1.9*c.threat)
  if(!back(c,disturbed?1.28:.59))return
  s.phase='shelter'
  s.left=5+10*c.rand()+3*(c.recall?.caution??0)+max(0,firstMeal-(s.window??firstMeal))
 }
 if(s.phase==='watch'||s.phase==='shelter'){
  c.goal=d.yaw+.055*sin(.32*wave)
  c.action=s.pressed?-.57:-min(.57,c.threat)
  if(s.left>0||disturbed)return
  venture(c)
 }
 if(s.phase==='emerge'){
  if(c.blocked){
   s.reach=0
   s.phase='back'
   return
  }
  c.goal=d.yaw+.026*sin(wave*.48)+.31*d.across(c)
  c.speed=L*min(.38,max(.1,2.7*(s.reach-u)))
  if(u>=s.reach){
   s.phase='feed'
   s.left=s.window*(.75+.5*c.rand())*(1-.45*(c.recall?.caution??0))
  }
 }
 if(s.phase==='feed'){
  s.hide=u<1.35?1:0
  c.goal=d.yaw+.14*sin(.47*wave)
  c.action=.65+.35*sin(wave)
  if(s.left<=0){
   if(s.reach&&!c.blocked){
    // A short probe needn't replace the known patch. Gradually open
    // the lane and linger longer after each uninterrupted meal.
    if(c.recall&&!s.short)c.recall.reach=s.reach
    s.visited=true
    s.window=min(7.2,s.window+.8)
    if(s.limit!=null)s.limit=min(d.end-feelers,s.limit+.32*(d.end-feelers-lip))
   }
   s.reach=0
   s.phase='back'
  }
 }
 if(s.reach&&s.note)c.a.memoryNote=s.note
}

export function denMotion(c,scent){
 const d=c.den,u=d.along(c)
 c.scent=!!scent
 if(c.a.pilot||scent){
  c.state.reach=0
  remember(c)
 }else if(c.state.reach&&c.state.phase!=='emerge'&&c.state.phase!=='feed'){
  // A guard stance or a parry can pre-empt resident() entirely.
  interrupt(c,u)
 }
 if(!d.inside(c))return
 // A raised crusher still fits underneath the lip. Keep tail strokes low
 // while the abdomen is under stone and unfold the turn on the way out.
 const room=smoothstep(u,.58,1.34),swing=.12+.31*room
 const diff=c.goal-d.yaw
 c.goal=d.yaw+clamp(atan2(sin(diff),cos(diff)),-swing,swing)
 c.lift=min(c.lift,(.041+.24*room)*c.L)
}

export function againstWall(c,x,z){
 const d=c.den
 const u=((x-d.x)*d.fx+(z-d.z)*d.fz)/d.L
 const drift=abs(((z-d.z)*d.fx-(x-d.x)*d.fz)/d.L)
 // A lobster that approached obliquely must still be able to straighten
 // out, even if its outside legs are already at the side of the gap.
 return u<-.09||drift>.135+.26*smoothstep(u,.57,1.34)&&drift>=abs(d.across(c))
}
