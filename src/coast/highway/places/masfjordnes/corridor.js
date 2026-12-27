import {chainage,station} from './verge.js'
import {austfjordvegen,andvikvegen} from './alignment.js'
import {gradeFarm,farmClearance,farmSpacing} from './austfjord.js'
import {gradeHope,hopeClearance,hopeSpacing} from './hope.js'
import {gradeBrook} from './hope-bridge.js'
import {gradeEast,eastClearance} from './andvik.js'

const {min,max,floor,sqrt}=Math

function road(data,id,ref,w,name){
 const points=data.map(([x,z])=>[x,z]),ys=data.map(p=>p[2])
 const distances=chainage(points)
 return {id,paved:true,ref,w,name,points,ys,distances,length:distances.at(-1)}
}

export const branches=[
 road(austfjordvegen,441,'570',6.1,'Austfjordvegen'),
 road(andvikvegen,442,'5434',5.6,'Andvikvegen')
]

// Both mapped stream crossings have their own rail and abutments.
for(const [bridge,start,end] of [[branches[0],1202.7,1211.8],[branches[1],923.6,932.8]]){
 const first=bridge.points.findIndex(([x])=>x===start)
 const last=bridge.points.findIndex(([x])=>x===end)
 bridge.flags=new Uint8Array(bridge.points.length-1)
 bridge.flags.fill(2,first,last)
}

export const southDestinations=branches.map(road=>{
 // Keep the original map pins at Hope and just before the Andvikvegen works.
 const {id,name,distances,length}=road
 const s=distances.find(d=>d>=length-20)
 const {x,z,yaw}=station(road,s)
 return {id,way:id,name,x,z,s,sign:1,heading:Math.atan2(Math.sin(yaw),-Math.cos(yaw))}
})

// One short list per 16 m square near a road. For outer terrain edges a
// coarser lookup also catches triangles large enough to straddle the road.
const fine=new Map(),coarse=new Map()
const key=(i,j)=>i+j*4096
function insert(table,x,z,size,radius,value){
 for(let a=floor((x-radius)/size);a<=floor((x+radius)/size);a++)
  for(let b=floor((z-radius)/size);b<=floor((z+radius)/size);b++){
   const k=key(a,b)
   let list=table.get(k)
   if(!list)table.set(k,list=[])
   list.push(value)
  }
}
for(const data of [austfjordvegen,andvikvegen]){
 for(let i=0;i<data.length-1;i++){
  const a=data[i],b=data[i+1],[x,z]=a,dx=b[0]-x,dz=b[1]-z
  const segment={x,z,dx,dz,a,b,inv:1/(dx*dx+dz*dz),i}
  insert(fine,x,z,16,46,segment)
  if(i%6===0)insert(coarse,x,z,64,165,segment)
 }
}

function project(x,z,maxD){
 const segments=fine.get(key(floor(x/16),floor(z/16)))
 if(!segments)return
 let d=maxD*maxD,best,t
 for(const seg of segments){
  const u=x-seg.x,v=z-seg.z,k=min(1,max(0,(u*seg.dx+v*seg.dz)*seg.inv))
  const gap=(u-k*seg.dx)**2+(v-k*seg.dz)**2
  if(gap<d){d=gap;best=seg;t=k}
 }
 if(best)return {best,t,d:sqrt(d)}
}

export function pasture(x,z){
 return z>=1160&&(farmClearance(x,z)||hopeClearance(x,z))
}

export function roadClearing(x,z){
 if(x< -1870||x>2110||z< -790||z>6550)return false
 return pasture(x,z)||eastClearance(x,z)||!!project(x,z,10)
}

function mix(a,b,d,lo,hi){
 const t=min(1,max(0,(d-lo)/(hi-lo)))
 return a+(b-a)*t*t*(3-2*t)
}

// Fit the sparse mountain mesh to the finer Kartverket strip. Fade back
// into the original terrain away from the road, preserving its sea bed.
function fit(x,z,y){
 if(x< -1870||x>2110||z< -790||z>6550)return {d:Infinity,y}
 const p=project(x,z,42)
 let d=Infinity
 if(p){
  const {best:b,t}=p
  d=p.d
  const side=((x-b.x)*b.dz-(z-b.z)*b.dx)<0?-1:1
  const edge=5+side*min(39.999,d)/8,i=floor(edge)
  const a=b.a,c=b.b
  const bank=row=>row[3+i]+(row[4+i]-row[3+i])*(edge-i)
  const h=.1*((1-t)*bank(a)+t*bank(c))
  // Retain the deep-water side of the old horizon. Surveyed banks are above
  // sea level and NHM cells over open water have zero elevation.
  const blend=mix(h,y,d,22,39)
  if(h>.1)y=mix(y,blend,b.i+t,1,10)
 }else{
  const bin=coarse.get(key(floor(x/64),floor(z/64)))
  if(!bin)return {d,y}
  for(const s of bin)d=min(d,(s.x-x)**2+(s.z-z)**2)
  d=sqrt(d)
 }
 y=gradeFarm(x,z,y)
 y=gradeHope(x,z,y)
 if(p){
  const {best:b,t}=p
  const grade=b.a[2]+(b.b[2]-b.a[2])*t-.18
  // Keep the first few metres of the original road at the splice on
  // the existing grade so a rounded extension cap cannot bury it.
  const behind=!b.i&&t===0
  if(!behind||grade<y)y=mix(grade,y,d,5.65,13.5)
 }
 y=gradeEast(x,z,y,d)
 y=gradeBrook(x,z,y)
 const campus=max(9,-368-x,x+230,1820-z,z-1974)
 const court=max(9,-498-x,x+420,2080-z,z-2150)
 const docks=min(max(8,363-x,x-485,860-z,z-955),max(8,815-x,x-985,1040-z,z-1150))
 return {d:min(farmSpacing(x,z,d),hopeSpacing(x,z,d),campus,court,docks),y}
}

// Conforming adaptive subdivision. Split decisions use the two endpoints
// of a shared edge only. At the outer seam, keep the original vertices.
export function roadTerrain({position:base,triangles:index,air}){
 const extra=[],surface=[],cache=new Map()
 const distances=new Float32Array(base.length/3),grade=new Float32Array(base.length/3)
 const outer=[],heights=[],levels=[]
 const read=i=>i<base.length?base[i]:extra[i-base.length]
 const first=base.length/3
 for(let j=0;j<first;j++){
  const x=base[3*j],y=base[3*j+1],z=base[3*j+2]
  const sample=fit(x,z,y)
  distances[j]=sample.d;grade[j]=sample.y
 }
 function midpoint(a,b){
  const level=1+max(a<first?0:levels[a-first],b<first?0:levels[b-first])
  // A very thin triangle near a grade boundary can keep bisecting
  // alternating sides indefinitely. Limit each edge by vertex depth.
  if(level>11)return -1
  const d=min(a<first?distances[a]:outer[a-first],b<first?distances[b]:outer[b-first])
  if(d>154)return -1
  const x=read(a*3),z=read(a*3+2),X=read(b*3),Z=read(b*3+2)
  if(min(z,Z)<=-789)return -1
  let size=max(4.12,d*.50)
  if(Z>5865&&z>5865&&Z<5955&&z<5955)
   size=min(size,max(1.22,Math.abs((x+X)*.5-1207)-11,Math.abs((z+Z)*.5-5909)-17)*.75)
  if((X-x)**2+(Z-z)**2<=size*size)return -1
  const k=min(a,b)*4294967296+max(a,b)
  let i=cache.get(k)
  if(i!==undefined)return i
  i=first+outer.length
  const u=(x+X)*.5,v=(z+Z)*.5,y=(read(a*3+1)+read(b*3+1))*.5
  const sample=fit(u,v,y)
  outer.push(sample.d);heights.push(sample.y);levels.push(level)
  extra.push(u,y,v)
  cache.set(k,i)
  return i
 }
 function visit(a,b,c){
  const p=midpoint(a,b),q=midpoint(b,c),r=midpoint(c,a)
  if(p<0&&q<0&&r<0){surface.push(a,b,c);return}
  if(q<0&&r<0){visit(a,p,c);visit(p,b,c)}
  else if(r<0&&p<0){visit(b,q,a);visit(q,c,a)}
  else if(p<0&&q<0){visit(c,r,b);visit(r,a,b)}
  else if(p<0){visit(a,b,q);visit(a,q,r);visit(r,q,c)}
  else if(q<0){visit(b,c,r);visit(b,r,p);visit(p,r,a)}
  else if(r<0){visit(c,a,p);visit(c,p,q);visit(q,p,b)}
  else {visit(a,p,r);visit(b,q,p);visit(c,r,q);visit(p,q,r)}
 }
 let cut=0,split=0
 for(let i=0;i<index.length;i+=3){
  if(i===air)split=cut
  const a=index[i],b=index[i+1],c=index[i+2]
  if(min(distances[a],distances[b],distances[c])<155)visit(a,b,c)
  else {index[cut++]=a;index[cut++]=b;index[cut++]=c}
 }
 if(air===index.length)split=cut
 const position=new Float32Array(base.length+extra.length),triangles=new Uint32Array(cut+surface.length)
 position.set(base);position.set(extra,base.length)
 for(let i=0;i<first;i++)position[i*3+1]=grade[i]
 for(let i=0;i<heights.length;i++)position[(first+i)*3+1]=heights[i]
 triangles.set(index.subarray(0,split));triangles.set(surface,split);triangles.set(index.subarray(split,cut),split+surface.length)
 return {position,triangles,air:split+surface.length,roadStart:split}
}
