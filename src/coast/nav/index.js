import * as T from '../../../vendor/three/three.module.js'
import {bed} from './bed.js'
import {index} from './grid.js'
import {support,ceiling} from './decks.js'
import {clampVertical,slide,top} from './obstacles.js'
import {slope} from './slopes.js'
import {inChannel,limitChannel} from './channel.js'
import {southRoad} from '../highway/places/masfjordnes/land.js'
import {southApron} from '../highway/places/masfjordnes/slip.js'

const {min,max,abs,hypot,ceil}=Math,{clamp}=T.MathUtils
const eye=1.65,surface=.4,radius=.23,head=.15,step=.31
const dockReach=1.31,skyLimit=350

// Positions are eye coordinates. A walker follows the ground downhill, while
// an observer who has lifted clear of it can hold a fixed flying height.
export function nav(ctx){
 // Keep the chart extent intact for maps and reef sampling. Both modes
 // use the full collision pass along the cable route and on the far quay.
 const crossing=!!(ctx.ferry||ctx.boats?.ferry)
 const [west,north,east,south]=ctx.terrain.bounds
 const floor=bed(ctx,crossing),decks=index(ctx.decks)
 // Fixed decks have side faces too. Treat a quay wall like a building
 // so an approaching diver slides alongside it instead of dropping under it.
 const solids=ctx.blocks.slice(),ramps=[]
 for(const d of ctx.decks){
  if(d.height||d.dynamic)ramps.push(d)
  else solids.push({...d,bottom:d.y-(d.thickness??.25),top:d.y})
 }
 const blocks=index(solids),overhead=index(ramps)
 const before=new T.Vector3(),shown=new T.Vector3()
 let falling=0,lift=0

 // The sub probes several points under its hull. Include solid submerged
 // structures, but leave the water beneath bridges and floating boats open.
 const sunken=index(solids.filter(b=>!b.dynamic&&(b.top<0||
  b.bottom<0&&b.bottom<=floor(b.x,b.z)+.3)))
 function subBed(x,z){
  return max(floor(x,z),top(x,z,Infinity,sunken(x,z),.08,0),
    ctx.wreck?.roof?.(x,z)??-Infinity,ctx.habitat?.roof?.(x,z)??-Infinity)
 }
 function walkway(x,z,feet,platforms){
  const deck=support(x,z,feet,platforms,0,radius)
  if(!crossing||z<880)return deck
  // Treat the paved lip as a step. Leave the water open underneath the
  // sloping linkspan, which has its own deck and overhead contacts.
  const road=ctx.motorcycle?.surface?.(x,z)
  const y=road?.seg?.id===southRoad.id?road.y:southApron(x,z)
  return y<=feet+1e-6?max(deck,y):deck
 }
 function standing(x,z,feet=Infinity){
  const land=floor(x,z),road=walkway(x,z,feet,decks(x,z))
  const block=top(x,z,feet,blocks(x,z),radius,0)
  return max(surface,eye+max(land,road,block))
 }
 function contains(x,z,r=0){
  return x>=west+r&&x<=east-r&&z>=north+r&&
   (z<=south-r||crossing&&inChannel(x,z,r))
 }
 function inBounds(p,old){
  p.x=clamp(p.x,west+radius,east-radius)
  if(crossing&&p.z>south-radius){
   if(inChannel(p.x,p.z,radius))return
   // Slide along the side of the extension instead of snapping a
   // swimmer hundreds of metres back to the original chart edge.
   if(old.z>south-radius&&inChannel(old.x,old.z))return limitChannel(p,radius)
  }
  p.z=clamp(p.z,north+radius,south-radius)
 }

 function advance(p,old,dt,{diving,ascend,descend,inspection,clearance=.21}){
  inBounds(p,old)
  const distance=hypot(p.x-old.x,p.z-old.z)
  const feet=old.y-eye,atSurface=old.y>=surface-.001
  const grounded=atSurface&&old.y<=standing(old.x,old.z,feet+.025)+.025
  const follow=grounded||falling>0
  let land=floor(p.x,p.z)

  if(!inspection&&distance){
   if(atSurface){
    const grade=feet<0?1.4:1
    if(land>feet+max(.008,distance*grade))
     land=slope(p,old,floor,.008,grade)
   }else if(land>p.y+.04){
    // Retain the reef's axis slide, including its small inspection clearance.
    if(floor(old.x,p.z)<=p.y+.04)p.x=old.x
    else if(floor(p.x,old.z)<=p.y+.04)p.z=old.z
    else {p.x=old.x;p.z=old.z}
    land=floor(p.x,p.z)
   }
  }

  const nearby=blocks(p.x,p.z),platforms=decks(p.x,p.z)
  const air=atSurface||p.y>=surface||land>=-.14
  const body=air?radius:clearance
  const swimDown=descend&&old.y<=surface+.001&&land+eye<=surface
  let base=land+clearance,boarding=false
  if(air&&!swimDown){
   // A surface swimmer can haul out onto a low pier from its edge. Under
   // the pier Space still meets the underside, so there is no trapdoor.
   const board=distance&&atSurface&&feet<0&&!descend&&
    support(old.x,old.z,dockReach,platforms,0,radius)===-Infinity
   const reach=board?dockReach:max(feet,land)+step
   const deck=walkway(p.x,p.z,reach,platforms)
   const ledge=top(p.x,p.z,feet,nearby,radius,step)
   boarding=board&&deck>feet+step
   base=max(land,deck,ledge)+eye
   const target=max(surface,base)
   // A drop from a quay takes time. Keep following the landing surface
   // until contact unless the observer explicitly takes off.
   if(follow&&(!ascend||diving)&&old.y-target>(falling?0:step)){
    falling=min(35,falling+9.81*dt)
    p.y=max(target,old.y-falling*dt)
    if(p.y===target)falling=0
   }else{
    falling=0
    p.y=(follow&&!ascend)||diving?target:max(base,p.y)
   }
  }else{
   falling=0
   p.y=max(base,p.y)
  }

  // Resolve head and foot contacts before horizontal sliding. A bridge
  // several metres above a swimmer must not count as a walkable support.
  const below=p.y>surface?eye:clearance
  const cap=ceiling(p.x,p.z,max(old.y,base-eye+.001),overhead(p.x,p.z),radius)-head
  if(cap<base||cap<old.y-.12&&cap<p.y)return p.copy(old)
  p.y=min(p.y,cap)
  if(clampVertical(p,old,nearby,body,below,head))falling=0
  if(slide(p,old,nearby,body,below,head)){
   inBounds(p,old)
   if(air&&!swimDown&&!falling&&(diving||grounded&&!ascend))
    p.y=standing(p.x,p.z,max(feet,p.y-eye)+step)
   else p.y=max(p.y,floor(p.x,p.z)+(p.y>surface?eye:clearance))
  }
  if(abs(p.x)<51&&abs(p.z)<51)
   ctx.ground.caverns?.constrain(p,old,clearance,floor)
  ctx.wreck?.constrain?.(p,old,clearance,floor)
  ctx.habitat?.constrain?.(p,old,clearance,floor)
  p.y=min(p.y,skyLimit)
  if(boarding&&p.y>old.y)lift=p.y-old.y
  inBounds(p,old)
 }

 function constrain(p,previous,dt=1/60,options={}){
  // Continue in Observer after parking outside the original dive chart.
  // The road profile carries observers over bridges and along tunnel floors.
  const outside=!contains(p.x,p.z,radius)
  // A high observer can also cross the local chart after leaving a jet.
  // Preserve altitude until the observer descends into the local airspace.
  if(ctx.highway&&(outside||previous.y>skyLimit)&&previous.y>=0&&!options.diving){
   const road=ctx.motorcycle?.surface(p.x,p.z,previous.y-eye)
   const deck=road?.y??ctx.highway.height(p.x,p.z)
   p.y=max(surface,deck+eye,p.y)
   if(road?.flag===1){
    // Slide along the lining and keep the observer below the curved roof.
    const w=road.width+.58,u=clamp(road.offset,-w+radius,w-radius)
    p.x-=road.seg.dz*(u-road.offset)
    p.z+=road.seg.dx*(u-road.offset)
    p.y=min(p.y,deck+2.15+3.35*Math.sqrt(1-(u/w)**2)-head)
   }
   falling=lift=0
   shown.copy(p)
   return p
  }
  // Short displacements prevent crossing thin piles and railings when
  // sprinting diagonally, even on frames that reach the game's dt cap.
  const n=clamp(ceil(p.distanceTo(previous)/.14),1,96)
  const dx=(p.x-previous.x)/n,dy=(p.y-previous.y)/n,dz=(p.z-previous.z)/n
  if(!shown.equals(previous))falling=lift=0
  before.copy(previous)
  before.y+=lift
  for(let i=0;i<n;i++){
   p.set(before.x+dx,before.y+dy,before.z+dz)
   advance(p,before,dt/n,options)
   before.copy(p)
  }
  // Support transfers at the deck edge. Ease the view up over the gunwale
  // while keeping the eyes clear of the boards, including on a fast approach.
  if(lift>0){
   const deck=support(p.x,p.z,p.y-eye,decks(p.x,p.z),0)
   const room=p.y-max(surface,max(deck,floor(p.x,p.z))+.16)
   lift=min(max(0,room),max(0,Math.sqrt(lift)-5.9*dt)**2)
   p.y-=lift
  }
  shown.copy(p)
  return p
 }
 return {floor,standing,subBed,constrain,blocks,contains}
}
