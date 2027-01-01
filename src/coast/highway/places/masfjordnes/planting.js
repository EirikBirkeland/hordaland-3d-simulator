import * as T from '../../../../../vendor/three/three.module.js'
import {random} from '../../../../sites.js'
import {southRoad} from './land.js'
import {occupied,parcel} from './town.js'
import {laneClearance} from './paths.js'
import {southApron,serviceLoop,moleRoad,pierRoad} from './slip.js'

// Reserve the full breadth of boats being hauled ashore. Take terminal
// road centres from the paired edges of the paving, including the fork.
const strips=[]
function reserve(points,r){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i],dx=X-x,dz=Z-z
  strips.push({x,z,dx,dz,r,inv:1/(dx*dx+dz*dz)})
 }
}
reserve(southRoad.points,southRoad.w/2+.9)
for(const edges of [serviceLoop,moleRoad,pierRoad]){
 reserve(edges.map(([[x,z],[X,Z]])=>[(x+X)/2,(z+Z)/2]),2.65)
}
// The west slip turns slightly away from the boathouse axis. Allow the
// swinging bow to pass between the ramp and its straight approach.
reserve([[-78.55,896.4],[-87.02,889.35]],3)
reserve([[-78.4,896.49],[-85.52,888.35]],3)
reserve([[-31.66,879.3],[-28.72,868.65]],3)
reserve([[-.1,876.75],[.43,861.1]],3)
reserve([[166.54,883.1],[196.87,859.62]],3.2)

const church=parcel(381751140),office=parcel(677827292)
function open(x,z,r){
 if(Math.hypot(x-174.23,z-897.13)<2.5+r||Math.hypot(x-133.68,z-901.04)<2.35+r||Math.hypot(x+22.6,z-930.9)<2.1+r)return false
 if(occupied(x,z,Math.max(3,r))||laneClearance(x,z)<r||southApron(x,z))return false
 for(const s of strips){
  const a=x-s.x,b=z-s.z,t=Math.min(1,Math.max(0,(a*s.dx+b*s.dz)*s.inv))
  if((a-t*s.dx)**2+(b-t*s.dz)**2<(s.r+r)**2)return false
 }
 // Include the west gate, memorials and stone wall in the open yard.
 const u=church.c*(x-church.x)-church.s*(z-church.z)
 const v=church.s*(x-church.x)+church.c*(z-church.z)
 if(u> -40.5-r&&u<19+r&&v> -52-r&&v<13+r)return false
 if(Math.abs(x+63)<6+r&&Math.abs(z-884)<5+r)return false
 if(z<912+r&&x>104-r&&x<131+r)return false
 if(x>32-r&&x<55+r&&z>850-r&&z<867+r)return false
 return true
}

// Horizontal reach of both variants at unit scale, including the far
// silhouettes. A ledge can project several metres beyond its centre.
const radius={birch:3.2,rowan:3.34,pine:3.11,oak:4.6,juniper:1.47,fern:.8,
 grass:.43,flowers:.26,heather:.65,outcrop:2.96,boulder:.73}

// Keep the same wind, shadows, LOD and FPS controls as the opposite bank.
// Planting is interpretive. Keep the open burial ground and quay empty.
export function planting(add,height){
 const r=random(194581),m=new T.Matrix4(),scale=new T.Vector3()
 const {sin,cos,PI}=Math
 function place(name,x,z,s,y,rise=1,yaw=r()*2*PI){
  const depth=s*(.88+r()*.24),variant=r()<.5?0:1
  if(!open(x,z,Math.max(s,depth)*radius[name]))return
  m.makeRotationY(yaw).scale(scale.set(s,s*rise,depth))
  m.setPosition(x,y,z)
  add(name,variant,m)
 }
 const species=['birch','rowan','pine','oak']
 const clusters=[
  [-48,880,7,6,4],[-19,884,6,5,3],[10,878,5,6,3],[29,844,4,7,3],
  [-34,928,7,8,4],[-45,950,13,15,11],[-25,970,9,7,5],
  [-72,969,10,12,6],[-71,992,9,17,7],[-134,968,5,6,2],
  [62,967,5,9,4],[71,950,5,6,3],[27,992,9,4,3],
  [168,912,2,2,1],[180,899,5,5,2],
  [22,1031,5,5,2],[83,1021,5,7,3],[-41,1083,6,3,2]
 ]
 for(const [x,z,a,b,count] of clusters){
  for(let i=0;i<count;i++){
   const angle=i*2.4+z,u=x+cos(angle)*a*Math.sqrt(i/count),v=z+sin(angle)*b*Math.sqrt(i/count)
   const y=height(u,v)
   if(y<1.25)continue
   place(species[Math.floor(4*r())],u,v,.66+.56*r(),y-.15,.94+.23*r())
  }
  for(let i=0;i<24;i++){
   const u=x+(2*r()-1)*a,v=z+(2*r()-1)*b,y=height(u,v)
   if(y>1.3)place(i%3===0?'juniper':'fern',u,v,.55+r()*.87,y-.045)
  }
 }
 // Two crowns outside the grave rows, inside the yard exclusion.
 for(const [u,v,h,i] of [[-34,-24,1.25,0],[-27,8,1,1]]){
  const x=church.x+church.c*u+church.s*v,z=church.z-church.s*u+church.c*v
  m.makeRotationY(church.yaw).scale(scale.set(.73,h,.69))
  m.setPosition(x,height(x,z)-.15,z)
  add('birch',i,m)
 }
 // The two slender birches root in the raised hedge on the street side
 // of the municipal offices. Keep their crowns above the walkway.
 const civic=(u,v)=>[office.x+office.c*u+office.s*v,office.z-office.s*u+office.c*v]
 for(const [u,v,s,i] of [[-16,-14.1,.75,0],[-3,-12.25,.54,1]]){
  const [x,z]=civic(u,v)
  m.makeRotationY(office.yaw).scale(scale.set(s,1.16-.12*i,s*.85))
  m.setPosition(x,7.25,z)
  add('birch',i,m)
 }
 // Smaller rowans break up the seaward slope. Low heather and yarrow
 // flank the gap between them, leaving the view out over the fjord.
 for(const [u,v,name] of [[-5,16,'rowan'],[2,17,'birch'],[13,16,'rowan'],[31,8,'birch'],[34,12,'birch']]){
  const [x,z]=civic(u,v)
  place(name,x,z,.82+r()*.21,height(x,z)-.15)
 }
 for(const start of [-4,8,17]){
  for(let i=0;i<32;i++){
   const [x,z]=civic(start+r()*4,14.6+r()*1.4)
   place(i%4?'flowers':'heather',x,z,.77+.52*r(),height(x,z)-.036)
  }
 }
 // Two staggered orchard rows between the farmhouses on the upper shelf.
 for(let j=0;j<2;j++)for(let i=0;i<5;i++){
  const x=-45+5.4*i+1.65*j+.53*r(),z=1027.3-1.84*i+5.85*j+.78*r()
  place('rowan',x,z,.73+.17*r(),height(x,z)-.16,.93+r()*.2)
 }
 // A fractured sill has a few large ledges up high, falling to cobbles at
 // the tide line. Exclude the span, dock faces and small landing.
 for(let i=0;i<5500;i++){
  const x=r()*283-83,z=806+106*r()
  if(x>104&&x<131)continue
  const y=height(x,z)
  if(y< -1.3||y>1.42)continue
  const size=.28+1.95*r()**2
  if(r()<.122&&y>-.13)place('outcrop',x,z,.51+size*.54,y-.2,.58+.52*r(),.34+r()*.64)
  else place('boulder',x,z,size,y-.06,.62+1.1*r())
  if(y>.54){
   place('grass',x,z,.72+r()*.54,y-.035)
   if(i%6===0)place('heather',x,z,.49+r()*.7,y-.062)
  }
 }
 for(const [x,z,a,b] of [[-29,939,5,12],[5,917,3,5],[68,956,6,10],
    [38,872,6,5],[24,866,11,7],[11,881,6,4],[42,828,8,7],
    [-60,874,6,4],[-70,890,8,6],[-138,969,5,8],[77,910,6,2],[170,906,5,4],
    [-88,1021,6,9],[-81,1038,8,4],[-72,1012,8,6],[-63,1045,7,4],
    [-34,1026,13,7],[33,1035,11,4],[-18,1071,4,7]]){
  for(let i=0;i<117;i++){
   const t=r()*2*PI,d=Math.sqrt(r()),u=x+a*d*cos(t),v=z+b*d*sin(t)
   const y=height(u,v)
   if(y>.66)place(i%7?'grass':'flowers',u,v,.58+.77*r(),y-.041)
  }
 }
}
