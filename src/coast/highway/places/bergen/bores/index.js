import {section,isOpen} from '../../../roadside/registry.js'
import {signs} from './signs.js'
import {fans} from './fans.js'
import {cabinet} from './sos.js'
import {escapeDoor} from './refuge.js'
import {collar} from './cladding.js'
import {brow} from './mesh.js'
import {scree} from './scree.js'
import {wings} from './wings.js'
import {gauge} from './gauge.js'
import {control} from './control.js'
import {arrows} from './lane.js'

// Road 662 follows the southbound carriageway through the paired bores.
// Highway/tunnels.js supplies the actual lining, lighting and headwalls.
const updated=/^(Hordvik|Mundalsberg|Eikefet|Bjørsvik)tunnelen$/
const width=(road,i)=>road.halfWidths?.[i]??road.w*.5

// Match the bisector used by the generic headwall, also at the far end.
function atMouth(g,road,k,dir){
 const [x,z]=road.points[k]
 const bearing=i=>{
  const [a,b]=road.points[i],[c,d]=road.points[i+1]
  return Math.atan2(c-a,d-b)
 }
 const a=bearing(Math.max(0,k-1)),b=bearing(Math.min(k,road.points.length-2))
 const yaw=Math.atan2(Math.sin(a)+Math.sin(b),Math.cos(a)+Math.cos(b))
 return g.local(x,road.ys[k],z,yaw+(dir<0?Math.PI:0))
}

// Keep stop lamps clear of the blue name panel and other structures.
function barrier(g,road,{k,dir,height}){
 const info=section(road)
 let dist=0
 for(let i=k;dist<48;i-=dir){
  const j=i-dir
  if(!road.points[j]||road.flags[Math.min(i,j)])return
  const [x,z]=road.points[i],[u,v]=road.points[j]
  const d=Math.hypot(x-u,z-v)
  dist+=d
  if(dist<31||!d||isOpen(road,j))continue
  if(info?.signs.some(a=>a.side===dir&&Math.abs(a.s-info.s[j])<5))continue
  const p=atMouth(g,road,j,dir),half=width(road,j)
  const foot=p.local(-half-1.15,0,0)
  if(Math.abs(height(foot.x,foot.z)-foot.y)>.49)continue
  control({p,half,grade:(road.ys[i]-road.ys[j])/d})
  return
 }
}

// Fit equipment in travelled metres along each curved bore. Spacing and
// counts are illustrative, as the mapped centreline has no fittings.
function interior(g,road,{start,end},oneway){
 const {points,ys}=road,meters=[0]
 let length=0
 for(let i=start;i<end;i++){
  const [x,z]=points[i],[u,v]=points[i+1]
  length+=Math.hypot(u-x,v-z)
  meters.push(length)
 }
 function frame(s){
  let lo=0,hi=meters.length-1
  while(hi-lo>1){
   const m=(lo+hi)>>1
   if(meters[m]>s)hi=m
   else lo=m
  }
  const i=start+lo,d=Math.max(.001,meters[hi]-meters[lo]),t=(s-meters[lo])/d
  const [x,z]=points[i],[u,v]=points[i+1],dy=ys[i+1]-ys[i]
  const p=g.local(x+t*(u-x),ys[i]+t*dy,z+t*(v-z),Math.atan2(u-x,v-z))
  return {p,half:width(road,i)*(1-t)+width(road,i+1)*t,grade:dy/d}
 }
 const count=Math.round(length/135)
 for(let i=0;i<count;i++)cabinet(frame(length*(i+.5)/count),oneway||i%2===0?-1:1)
 if(length>450){
  const pairs=Math.ceil(length/550)
  for(let i=0;i<pairs;i++)fans(frame(length*(i+.5)/pairs))
  if(oneway)for(let s=240;s<length-95;s+=240)escapeDoor(frame(s),1)
 }
 return length
}

export function build({ctx,g,height,road}){
 const portals=[]
 for(const bore of road.structures){
  const {name,flag,start,end}=bore
  if(flag!==1||end<=start)continue
  const lanes=road.lanes[start],oneway=lanes>0,modern=oneway||updated.test(name)
  const length=interior(g,road,bore,oneway)
  for(const dir of [1,-1]){
   const k=dir===1?start:end,p=atMouth(g,road,k,dir)
   const portal={p,height,half:width(road,k),k,dir,name,length}
   collar(portal,modern)
   brow(portal,!modern||name==='Eikefettunnelen')
   const flank=oneway?wings:scree
   for(const side of [-1,1])flank(portal,side)
   if(oneway&&dir<0)continue
   portals.push(portal)
   if(lanes>1&&length>450)arrows(portal,true)
   else if(!modern||name==='Mundalsbergtunnelen')gauge(portal)
  }
 }
 signs({ctx,g,road,portals})
 for(const portal of portals)if(portal.length>450)barrier(g,road,portal)
}
