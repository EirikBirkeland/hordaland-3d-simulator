import {canKill,isFish,isPrawn,familiarity} from './ecology/diet.js'
import {Vector3} from '../../vendor/three/three.module.js'

// Share the jaw position with pursuit and the short swallowing animation.
// Model coordinates run along local +X, in fractions of total body length.
export function mouthFraction(a){
 const style=a.profile?.style
 if(typeof style==='number')return .47
 if(style==='angler')return .46
 return style==='shark'?.414:.434
}

export function mouthPoint(a,out){
 const m=a.mat?.elements
 if(!m)return out.copy(a.pos)
 const size=(a.length??a.size)/(a.scale??1)
 const x=mouthFraction(a)*size,y=a.profile?.style==='shark'?-.03*size:0
 return out.set(a.pos.x+x*m[0]+y*m[4],a.pos.y+x*m[1]+y*m[5],a.pos.z+x*m[2]+y*m[6])
}

const gap=new Vector3()
function atMouth(a,prey){
 if(!a.mat)return false
 const style=a.profile?.style,radius=.093*a.length+.19*prey.length
 mouthPoint(a,gap).sub(prey.pos)
 if(style!=='angler'&&typeof style!=='number')return gap.lengthSq()<=radius*radius
 // The angler has a broad horizontal gape. Marine pursuits break off a
 // short distance ahead of the nose. Allow that lead only along the pass.
 const m=a.mat.elements,i=style==='angler'?8:0
 const axial=-(gap.x*m[i]+gap.y*m[i+1]+gap.z*m[i+2])/(a.scale??1)
 const reach=style==='angler'?radius+.075*a.length:
  axial>0?Math.max(radius,.24+.19*prey.length):radius
 return (axial/reach)**2+(gap.lengthSq()-axial*axial)/(radius*radius)<=1
}

// Remember the catch at contact. Both animals keep moving afterwards,
// and a returning prey slot represents a different individual.
function rememberCatch(a,prey,t,ratio,seed){
 const meal=a.meal??={},group=prey.shoal,p=prey.pos
 // Dive time is compressed. Large meals and captures close together
 // prolong the break between chases. Carry over only the previous meal.
 const remaining=meal.until>t-18 ? .3*meal.bulk*(1-(t-meal.until)/18) : 0
 meal.bulk=Math.min(20,110*ratio*ratio)
 meal.familiarity=.65+(meal.id===prey.id ? .35*familiarity(meal,t) : 0)
 meal.id=prey.id
 meal.length=prey.length
 meal.time=a.lastMeal=group.lastKill=t
 meal.until=a.fedUntil=t+8+10*seed+meal.bulk+remaining
 meal.x=group.killX=p.x
 meal.y=group.killY=p.y
 meal.z=group.killZ=p.z
 group.hunterX=a.pos.x
 group.hunterY=a.pos.y
 group.hunterZ=a.pos.z
}

// Group free swimmers by school, or by species for solitary routes.
// Limit losses per group and keep one active resident even during visits.
export function feeding(fish,discard=()=>{},caught=()=>{}){
 const groups=new Map(),members=new Map(),waiting=new Set()
 let substantial=0
 for(const a of fish){
  if(a.guest||!(isFish(a)||isPrawn(a)))continue
  const id=a.schoolId>=0?a.id+'/'+a.schoolId:a.id
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(a)
 }
 for(const stock of groups.values()){
  const group={size:stock.length,out:0}
  for(const a of stock){
   a.shoal=group
   members.set(a,stock)
  }
 }
 function strike(a,prey,t,focus){
  const group=prey?.shoal,stock=members.get(prey)
  if(!stock||group.size<2||group.out>=Math.max(1,Math.floor(group.size*.12))||
    !(a?.hunt>=.32)||a.fear>.12||a.fedUntil>t||
    (prey.arrivedAt!=null&&t-prey.arrivedAt<2)||
    !canKill(a,prey,focus)||!atMouth(a,prey))return false
  if(!stock.some(b=>b!==prey&&!b.dead&&!b.absent&&b.alive!==false&&
    b.awake!==false&&(b.visibility??1)>0))return false
  const ratio=prey.length/a.length,seed=a.seed??.5,individual=prey.seed??.5
  rememberCatch(a,prey,t,ratio,seed)
  a.hunt=0
  a.activity='Feeding'
  prey.dead=true
  group.out++
  prey.returnAt=t+38+36*individual
  waiting.add(prey)
  // Small prey go down whole. Larger captures can shed pieces for scavengers.
  // Use the first substantial capture, then sample subsequent meals by seed.
  const large=isFish(prey)&&prey.length>=.2&&ratio>=.25
  if(large)substantial++
  if(large&&(substantial===1||(seed+individual+substantial*.618034)%1<.36))
   discard(prey,a,t)
  else caught(prey,a,t)
  return true
 }
 // Vacant fish slots keep moving with the group, while shrimp return to
 // their local patch. Recruit when the diver is clear of the area.
 function update(t,diver){
  for(const a of waiting){
   if(t<a.returnAt||(diver&&a.pos.distanceToSquared(diver)<144))continue
   // Recruitment in Observer mode follows the clock wherever the camera goes.
   a.arrivedAt=t
   a.dead=false
   a.meal=null
   a.lastMeal=a.fedUntil=undefined
   a.shoal.out--
   waiting.delete(a)
  }
 }
 return {strike,update}
}
