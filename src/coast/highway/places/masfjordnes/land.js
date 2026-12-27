import {branches,roadClearing} from './corridor.js'
export {southDestinations} from './corridor.js'
import {townClearance,townGrade} from './town.js'
// X/Z from the regional OSM snapshot, rounded to decimetres. The third
// component is a fitted pavement grade in metres over the fjord datum.
// This local stretch ends on the south bank. No road crosses the water.
const alignment=[
 [-85.4,1099.4,9],[-84.4,1089.9,9],[-84.5,1081.9,8.6],[-86,1071.5,8],
 [-88.5,1062,7.1],[-102,1024.4,3.8],[-104.8,1013.5,3.15],[-105.5,1001.1,2.92],
 [-103.5,984.7,2.92],[-99.6,971.7,3.06],[-95.1,961.3,3.17],[-87.2,948.4,3.35],
 [-72.7,929.5,3.92],[-54.3,910.3,4.4],[-42.8,903.3,4.37],[-29.9,899.3,4.33],
 [-18.3,898,4.23],[-4.9,898.9,4.23],[6.1,901.2,4.17],[25.7,907.5,3.72],
 [62.8,920.1,2.17],[86.4,928.1,2.17],[93.8,929.5,2.17],[102.6,931.1,2.17],
 [114.2,932.3,2.17],[123.1,932.7,2.17],[143.3,930.7,2.17],[152.7,929.2,2.17],
 [171.9,925.3,2.48],[175.2,924.5,2.55],[204.8,917,4.46],[212.4,915.5,4.92],
 [217.9,914.9,5.28],[229.1,915,6.12],[236.4,915.9,6.84],[244.1,917.9,7.62],
 [253,921.2,8.51]
]
export const southRoad={id:440,paved:true,w:6.1,ref:'570',points:alignment.map(([x,z])=>[x,z]),
 ys:alignment.map(p=>p[2]),refs:alignment.slice(1).map(([x])=>x<=102.6?'570':'5434')}
export const southRoads=[southRoad,...branches]

const {min,max,abs}=Math
const segments=alignment.slice(1).map(([X,Z,Y],i)=>{
 const [x,z,y]=alignment[i],dx=X-x,dz=Z-z
 return {x,z,y,dx,dz,dy:Y-y,inv:1/(dx*dx+dz*dz)}
})
function blend(a,b,d,lo,hi){
 const t=min(1,max(0,(d-lo)/(hi-lo)))
 return a+(b-a)*t*t*(3-2*t)
}
export function cleared(x,z){
 if(roadClearing(x,z))return true
 if(x> -193&&x<310&&z>843&&z<1175&&townClearance(x,z))return true
 if(x< -157||x>268||z<845||z>1114)return false
 if((z<987&&x> -140&&x<77)||(x< -90&&z<1054)||(x>=53&&x<=175&&z<942))return true
 for(const s of segments){
  const a=x-s.x,b=z-s.z,t=min(1,max(0,(a*s.dx+b*s.dz)*s.inv))
  if((a-t*s.dx)**2+(b-t*s.dz)**2<71)return true
 }
 return false
}
function grade(x,z,h){
 // Retain the mapped rock and underwater relief between interventions.
 if(x< -193||x>310||z<843||z>1175)return h
 if(x< -53){
  const u=.62*(x+113)-.785*(z-931),v=.785*(x+113)+.62*(z-931)
  const quay=max(-31-u,u-44,v-19)
  const apron=blend(-3,2.1,v,-13,-8)
  h=blend(apron,h,max(quay,-24-v),0,8)
  const terrace=max(x+111,abs(z-1010)-14)
  h=blend(blend(-3,2.1,x,-139,-134),h,max(terrace,-150-x),0,10)
 }
 // Churchyard slopes gently up from the road. Keep the higher shoulder
 // behind it and let the west path follow the same grade as the gate.
 if(x> -49&&x<86&&z>892&&z<1013){
  const edge=max(-21-x,x-62,904-z,z-984,.48*(z-984)+x-42)
  h=blend(5+.082*(z-910),h,edge,0,23)
 }
 if(x>42&&x<193&&z<954){
  // A shallow notch west of the linkspan, then the diagonal outer pier.
  const inner=max(60-x,x-171,z-936,903-z,.26*(80-x)+905-z)
  const outer=max(114-x,x-174,z-926,902-z-.58*(x-128))
  const r=min(inner,outer)
  h=blend(2.05,h,r,0,8)
  // Match the shoulder under the eastern parking apron.
  const tip=max(145-x,x-173,891-z-.8*(x-150),z-900+.8*(x-150))
  h=blend(2.05,h,tip,0,4)
  const seaward=min(902-z+.13*(91-x),max(116-x,900-z-.58*(x-128)))
  if(seaward>0)h=blend(h,min(h,-2.6),min(seaward,x-60,177-x),0,5)
  // Leave the full steel linkspan clear down to the foot of its
  // hinge. The short rise to the waiting area sits inside concrete.
  const u=.96*(x-121.1)+.28*(z-892),v=-.28*(x-121.1)+.96*(z-892)
  h=blend(min(h,-.7),h,max(abs(u)-5.43,v-12.6,-v-3),0,.65)
  h=blend(min(h,-1.6),h,max(abs(u)-9.65,v-9.55,-3-v),0,2)
 }
 h=townGrade(x,z,h)
 let d=1e6,y=0
 for(const s of segments){
  const a=x-s.x,b=z-s.z,t=min(1,max(0,(a*s.dx+b*s.dz)*s.inv))
  const dist=(a-t*s.dx)**2+(b-t*s.dz)**2
  if(dist<d){d=dist;y=s.y+t*s.dy}
 }
 return blend(y-.12,h,Math.sqrt(d),4.55,12)
}

// Split shared edges only where extra samples are needed. Boundary faces
// use the same midpoints as their neighbours. The original ring vertices
// keep their indices for skyAccess, and deep faces remain at the end.
export function approachTerrain(base,index,air){
 const extra=[],local=[]
 const x=i=>i<base.length?base[i]:extra[i-base.length]
 const inside=i=>x(i*3)>-202&&x(i*3)<307&&x(i*3+2)>818&&x(i*3+2)<1183
 let cut=0,split=0
 for(let i=0;i<index.length;i+=3){
  if(i===air)split=cut
  const a=index[i],b=index[i+1],c=index[i+2]
  if(inside(a)||inside(b)||inside(c))local.push(a,b,c)
  else {index[cut++]=a;index[cut++]=b;index[cut++]=c}
 }
 if(air===index.length)split=cut
 let faces=local
 for(let level=0;level<5;level++){
  const edges=new Map(),next=[]
  function midpoint(a,b){
   if(!inside(a)&&!inside(b))return -1
   if(level>=3&&(abs((x(3*a)+x(3*b))*.5-119)>12||
                abs((x(3*a+2)+x(3*b+2))*.5-900)>12))return -1
   const key=min(a,b)*4294967296+max(a,b)
   let id=edges.get(key)
   if(id!==undefined)return id
   id=(base.length+extra.length)/3
   for(let j=0;j<3;j++)extra.push((x(3*a+j)+x(3*b+j))*.5)
   edges.set(key,id)
   return id
  }
  for(let i=0;i<faces.length;i+=3){
   const a=faces[i],b=faces[i+1],c=faces[i+2]
   const p=midpoint(a,b),q=midpoint(b,c),r=midpoint(c,a)
   if(p<0&&q<0&&r<0)next.push(a,b,c)
   else if(q<0&&r<0)next.push(a,p,c,p,b,c)
   else if(r<0&&p<0)next.push(b,q,a,q,c,a)
   else if(p<0&&q<0)next.push(c,r,b,r,a,b)
   else if(p<0)next.push(a,b,q,a,q,r,r,q,c)
   else if(q<0)next.push(b,c,r,b,r,p,p,r,a)
   else if(r<0)next.push(c,a,p,c,p,q,q,p,b)
   else next.push(a,p,r,b,q,p,c,r,q,p,q,r)
  }
  faces=next
 }
 const position=new Float32Array(base.length+extra.length),triangles=new Uint32Array(cut+faces.length)
 position.set(base);position.set(extra,base.length)
 for(let i=0;i<position.length;i+=3){
  if(position[i+2]>840&&position[i+2]<1176)position[i+1]=grade(position[i],position[i+2],position[i+1])
 }
 triangles.set(index.subarray(0,split));triangles.set(faces,split);triangles.set(index.subarray(split,cut),split+faces.length)
 return {position,triangles,air:split+faces.length}
}
