import {MathUtils} from '../../../vendor/three/three.module.js'

const {max,min,hypot,ceil,sqrt,floor}=Math
const {clamp}=MathUtils

// The rendered apron extends past the playable patch by the optical horizon.
// Keep the original island chart in charge everywhere outside this survey.
export function offshore(field,terrain){
 const [x0,z0,x1,z1]=field.bounds
 const west=x0+116,north=z0+116,east=x1-116,south=z1-116
 const bounds=[west,north,east,south]
 const center={x:(west+east)/2,z:(north+south)/2}
 const covered=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1
 const contains=(x,z,r=0)=>x>=west+r&&x<=east-r&&z>=north+r&&z<=south-r
 const {height,normal}=terrain
 terrain.height=(x,z)=>covered(x,z)?field.height(x,z):height(x,z)
 terrain.normal=(x,z)=>covered(x,z)?field.normal(x,z):normal(x,z)

 // Keep habitat spacing separate from the solid rock underneath. A reserved
 // feeding patch has no height. A dropstone occupies its own rounded volume.
 const cells=new Map()
 function reserve(x,z,r,h=0){
  const item={x,z,r,h,y:field.height(x,z)}
  for(let i=floor((x-r)/4);i<=floor((x+r)/4);i++)
   for(let j=floor((z-r)/4);j<=floor((z+r)/4);j++){
    const k=i+j*256
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(item)
   }
 }
 function clear(x,z,r=0){
  if(!contains(x,z,r))return false
  for(let i=floor((x-r)/4);i<=floor((x+r)/4);i++)
   for(let j=floor((z-r)/4);j<=floor((z+r)/4);j++){
    const nearby=cells.get(i+j*256)
    if(nearby)for(const b of nearby)if((x-b.x)**2+(z-b.z)**2<(r+b.r)**2)return false
   }
  return true
 }
 function bed(x,z){
  let y=field.height(x,z)
  const nearby=cells.get(floor(x/4)+floor(z/4)*256)
  if(nearby)for(const b of nearby){
   if(b.h<=0)continue
   const q=((x-b.x)**2+(z-b.z)**2)/(b.r*b.r)
   if(q<1)y=max(y,b.y+b.h*sqrt(1-q))
  }
  return y
 }

 function navigation(island){
  function constrain(p,previous,dt,options={}){
   // The survey limits apply under water. They must not pull a camera
   // flying over the outer basin down to diving depth.
   if(previous.y>=0||!covered(previous.x,previous.z))return island.constrain(p,previous,dt,options)
   const clearance=options.clearance??.21
   const dx=p.x-previous.x,dy=p.y-previous.y,dz=p.z-previous.z
   const count=min(96,max(1,ceil(hypot(dx,dy,dz)/.12)))
   p.copy(previous)
   for(let i=0;i<count;i++){
    const x=p.x,z=p.z
    p.x=clamp(x+dx/count,west+clearance,east-clearance)
    p.z=clamp(z+dz/count,north+clearance,south-clearance)
    p.y+=dy/count
    // Match the coastal collision response. A diagonal approach to the
    // wall can slide sideways. Pure ascent remains possible everywhere.
    if(!options.inspection&&bed(p.x,p.z)>p.y+.04){
     if(bed(x,p.z)<=p.y+.04)p.x=x
     else if(bed(p.x,z)<=p.y+.04)p.z=z
     else{p.x=x;p.z=z}
    }
    const y=bed(p.x,p.z)
    // Steep faces need clearance along the surface normal. A fixed vertical
    // offset alone would allow the lens to poke through a nearly sheer wall.
    const sx=bed(p.x+.12,p.z)-bed(p.x-.12,p.z)
    const sz=bed(p.x,p.z+.12)-bed(p.x,p.z-.12)
    const up=clearance*hypot(.24,sx,sz)/.24
    p.y=clamp(p.y,y+up,-.30)
   }
   return p
  }
  return {...island,constrain,
   floor:(x,z)=>covered(x,z)?bed(x,z):island.floor(x,z),
   subBed:(x,z)=>covered(x,z)?bed(x,z):island.subBed(x,z)}
 }
 return {...field,bounds,center,contains,reserve,clear,bed,navigation}
}
