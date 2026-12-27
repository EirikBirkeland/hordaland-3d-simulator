import {MathUtils,Vector3} from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {abs,max,min,sin,cos,atan2,hypot,PI,floor}=Math

// The waypoint follows the centre of the shoal. Approach from the side,
// just below the fish, so turning flanks catch light from the surface.
function lookout({ctx,valid},group){
 const spot={id:'herring-run',name:'Herring run'}
 const centre=new Vector3(),direction=new Vector3()
 function frame(){
  centre.setScalar(0)
  direction.setScalar(0)
  let count=0
  for(const a of group.fish){
   if(a.dead||a.absent)continue
   centre.add(a.pos)
   direction.add(a.vel)
   count++
  }
  if(!count)return
  centre.divideScalar(count)
  const yaw=atan2(direction.z,direction.x)
  for(const side of [1,-1]){
   const x=centre.x+side*3.9*sin(yaw),z=centre.z-side*3.9*cos(yaw)
   const y=centre.y-.94
   if(!valid(x,y,z,.8))continue
   spot.x=x;spot.y=y;spot.z=z
   spot.heading=(atan2(centre.x-x,z-centre.z)*MathUtils.RAD2DEG+360)%360
   spot.tilt=atan2(.94,3.9)*MathUtils.RAD2DEG
   return
  }
 }
 frame()
 if(spot.x!=null)ctx.spots.push(spot)
 return ()=>{if(group.active)frame()}
}

export function passage(env){
 const {ctx,height,valid,shoals,seedSchool}=env
 const rand=random(702139)
 const [west,north,east,south]=ctx.terrain.bounds
 // Sample the full depth chart. The benthic habitat grid stops at 111 m,
 // leaving much of the water column in the western basin unsampled.
 const pool=[]
 for(let i=west+19;i<east-19;i+=14)for(let j=north+19;j<south-19;j+=14){
  const x=i+rand()*9,z=j+rand()*9
  if(max(abs(x),abs(z))<74||x>east-18||z>south-18)continue
  const depth=-height(x,z)
  if(depth>=14)pool.push({x,z,depth,gap:Infinity})
 }
 function reserve({x,z}){
  for(const q of pool)q.gap=min(q.gap,(q.x-x)**2+(q.z-z)**2)
 }
 for(const g of shoals)reserve(g)
 function clear(x,y,z,r){
  if(!valid(x,y,z,2))return false
  for(let i=0;i<16;i++){
   const a=i*PI/8
   if(!valid(x+r*cos(a),y-2,z+r*sin(a),2))return false
  }
  return true
 }
 // Long runs alternate with tighter bends. The moving target leads the
 // shoal, while each fish still steers for neighbours, obstacles and threats.
 function run(x,y,z,radius,id,count){
  const size=id==='saithe' ? .49+rand()*.25 : .79+rand()*.18
  const g=seedSchool({x,y,z,radius,id,count,size,rand,habitat:'passage'})
  if(!g)return
  reserve(g)
  const dx=cos(g.phase),dz=sin(g.phase)
  const width=(.34+rand()*.32)*radius*(rand()<.5?-1:1)
  const rate=g.fish[0].profile.cruise/radius
  const climb=min(-y*.26,1.4+rand()*2.4)
  g.course=t=>{
   const a=t*rate,along=radius*cos(a),across=width*sin(a)
   g.target.set(x+along*dx-across*dz,y+climb*sin(1.52*a+g.phase),z+along*dz+across*dx)
  }
  return g
 }
 // Open water between the old pier and the boathouses.
 let featured
 if(clear(55,-4.8,-330,13)&&shoals.every(g=>hypot(g.x-55,g.z+330)>28))
  featured=run(55,-4.8,-330,8.4,'herring',36)

 // Prefer the largest remaining gap in each depth band. Store the squared
 // distance to the closest route, updating it only when a route is added.
 for(let i=0;i<30;i++){
  const deep=i%3===0,upper=i%3===1
  const id=deep?(i%2?'herring':'saithe'):i%2?'mackerel':upper?'herring':'saithe'
  const depth=deep?44+rand()*57:upper?4+rand()*8:15+rand()*19
  const radius=8+rand()*5
  let best=36**2,site
  for(const q of pool){
   if(q.depth<depth+8||q.gap<=best||!clear(q.x,-depth,q.z,radius+3))continue
   best=q.gap
   site=q
  }
  if(!site)continue
  const count=floor((id==='herring'?26:id==='mackerel'?17:12)+9*rand())
  const group=run(site.x,-depth,site.z,radius,id,count)
  if(!featured&&id==='herring'&&upper)featured=group
 }
 if(featured)return lookout(env,featured)
}
