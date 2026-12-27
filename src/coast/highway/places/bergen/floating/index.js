import {tower} from './tower.js'
import {stays} from './stays.js'
import {floats} from './floats.js'
import {deck} from './deck.js'
import {viaduct} from './viaduct.js'
import {piers} from './piers.js'
import {walk} from './walk.js'
import {rails} from './rails.js'
import {lights} from './lights.js'
import {hardware} from './hardware.js'
import {ends} from './ends.js'

// Aas-Jakobsen design stations run from Flatøy to Klauvaneset. The map's
// projected centreline is slightly longer. Distribute that difference
// over the whole structure so each deck end meets its approach exactly.
function survey(road,g,height,{start,end}){
 const rows=[]
 let length=0
 for(let i=start;i<=end;i++){
  const [x,z]=road.points[i],prev=rows.at(-1)
  if(prev)length+=Math.hypot(x-prev.x,z-prev.z)
  rows.push({x,z,y:road.ys[i],s:length,w:road.halfWidths?.[i]??road.w/2})
 }
 for(let i=0;i<rows.length;i++){
  const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)]
  rows[i].s*=1608/length
  rows[i].yaw=Math.atan2(b.x-a.x,b.z-a.z)
 }
 const mix=(a,b,t)=>a+t*(b-a)
 function at(s){
  let lo=0,hi=rows.length-1
  while(lo+1<hi){
   const mid=(lo+hi)>>1
   if(rows[mid].s<=s)lo=mid
   else hi=mid
  }
  const a=rows[lo],b=rows[hi],t=(s-a.s)/(b.s-a.s||1)
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),
   w:mix(a.w,b.w,t),yaw:mix(a.yaw,b.yaw,t)}
 }
 const frame=s=>{
  const p=at(s)
  return g.local(p.x,p.y,p.z,p.yaw)
 }
 function point(s,x=0,y=0){
  const p=at(s)
  return [p.x+x*Math.cos(p.yaw),p.y+y,p.z-x*Math.sin(p.yaw)]
 }
 // +X is to the left when travelling south. The right-hand walkway
 // shifts the centre of the structural deck 1.4 m from the lane axis.
 const edge=(s,side)=>-1.4+side*(7.95-.4*Math.max(0,Math.min(1,(s-1226)/20)))
 return {road,g,height,at,frame,point,edge}
}

export function build({g,height,road}){
 const bridge=road?.structures?.find(span=>span.name==='Nordhordlandsbrua'&&span.flag===2)
 if(!bridge)return
 const site=survey(road,g.near(1600),height,bridge)
 for(const draw of [floats,deck,piers,viaduct,ends,tower,stays,walk,rails,lights,hardware])draw(site)
}
