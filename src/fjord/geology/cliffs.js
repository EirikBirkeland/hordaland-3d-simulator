import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {vault} from './cliffs/vault.js'
import {buttress} from './cliffs/buttress.js'
import {dome} from './cliffs/dome.js'
import {drop} from './cliffs/drop.js'
import {ravine} from './cliffs/ravine.js'
import {shelter} from './cliffs/shadow.js'
import {collisions} from './cliffs/collisions.js'

const {cos,sin,PI}=Math

// Traverse each formation along its local Z axis. The middle of each
// arch follows a contour so a level swim reaches daylight at both ends.
function orient(x,y,z,yaw){
 const c=cos(yaw),s=sin(yaw)
 return (u,v,w)=>new T.Vector3(x+c*u+s*w,y+v,z-s*u+c*w)
}

export function cliffs(site,ao,merge){
 const formations=[],meshes=[]
 function place(name,seed,frame,build){
  const parts=[]
  build({site,ao,frame,rand:random(seed),add:g=>parts.push(g)})
  const geometry=parts.length===1?parts[0]:merge(parts)
  geometry.name=name
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  formations.push(geometry.boundingBox)
  meshes.push(geometry)
 }

 const north=orient(7,-18.65,-36,-PI/18)
 place('Sea cave',42,north,args=>{
  args.add(vault(args))
  buttress(args)
  shelter(args)
 })

 // At the southern slope the bedding dips into deeper water. Shear
 // the lower, longer passage with the beds and curl its jambs inward.
 const south=(x,y,z)=>new T.Vector3(
  20+1.22*z+.4*sin(.5*x),-40+.87*y+.8*x-.045*z,
  30-1.13*x+.15*y+.66*sin(.5*z))
 place('Lower arch',113,south,args=>{
  args.add(vault(args))
  shelter(args)
 })

 const cleft=orient(31.5,0,-16,-.202)
 place('Split ridge',258,cleft,ravine)
 place('Glacial dome',259,orient(18,0,4,-2),dome)
 place('Glacial dome',260,orient(36,0,8,-1.7),dome)
 place('Glacial drop',917,null,drop)

 // Avoid generating the old small ledges through the passage or the
 // exposed wall. Their placement radius is 32% of the half length.
 function reserved(x,z,r){
  const margin=3.6*r+.4
  return formations.some(({min,max})=>x>=min.x-margin&&x<=max.x+margin&&
   z>=min.z-margin&&z<=max.z+margin)
 }
 const p=north(0,2.5,11),q=cleft(0,0,-9.5)
 const spot=['Sea cave',p.x,p.z,10,0,0,-p.y]
 const spots=[spot,
  ['Split ridge',q.x,q.z,-180+.202*180/PI,-19,3.1],
  ['Glacial drop',-48.7,.75,43,-6,0,55],
  ['Lower arch',33,30,-90,0,0,37.45]]

 // The first slide may leave the camera on the uphill side of a
 // boulder. Resolve that contact against the ceiling too, and keep
 // the last safe position if the two surfaces pinch shut.
 const slide=collisions(meshes),contact=new T.Vector3()
 function constrain(p,previous,radius=.35,bed=site.floor){
  const {x,y,z}=p
  slide(p,previous,radius)
  if(p.x===x&&p.y===y&&p.z===z)return p
  for(let i=0;i<3;i++){
   const floor=bed(p.x,p.z)+radius
   if(p.y>=floor-1e-5)return p
   contact.copy(p)
   p.y=floor
   slide(p,contact,radius)
  }
  return previous?p.copy(previous):p
 }
 return {meshes,reserved,spot,spots,constrain}
}
