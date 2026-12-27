import {alignment,structures} from './alignment.js'
import {chainage} from '../masfjordnes/verge.js'

// Survey chainage runs south from the end of the existing Hope section.
// Both end vertices are shared with their neighbours, including elevation.
export function austfjordRoad(){
 const points=[],ys=[],cover=[],flags=[],limits=[]
 for(const [x,z,y,ground,flag,limit] of alignment){
  points.push([x,z])
  ys.push(y)
  cover.push(ground??y)
  if(flag!==undefined){flags.push(flag);limits.push(limit)}
 }
 const distances=chainage(points),length=distances.at(-1)
 const halfWidths=distances.map(s=>3.05+2.45*Math.max(0,1-(length-s)/15))
 // NVDB bridge deck widths in the same order as the six OSM crossings.
 // Blend at the abutments rather than stepping sideways at a vertex.
 const widths=[4.8,5.68,5.58,3.85,6.2,6.03]
 structures.forEach(({start,end},i)=>{
  const radius=widths[i]/2,span=10+10*Math.abs(radius-3.05)
  for(let j=Math.max(0,start-16);j<=Math.min(points.length-1,end+16);j++){
   const d=Math.max(0,distances[start]-distances[j],distances[j]-distances[end])
   const u=Math.min(1,d/span)
   halfWidths[j]=radius+(3.05-radius)*u*u*(3-2*u)
  }
 })
 return {id:663,ref:'570',kind:'secondary',paved:true,name:'Austfjordvegen',w:6.1,halfWidths,
  points,ys,flags,limits,cover,structures,distances,length}
}

export function destinations(road){
 // Keep the bridge pin on the north approach to allow a safe turnaround.
 return [['Mjanger',412],['Nordkvingo',1315],['Sørkvingo',2001],['Kjekallevågen bru',3098],
  ['Dyrdal',3866],['Andåskrysset',road.points.length-1]].map(([name,i])=>{
   const [x,z]=road.points[i],[a,b]=road.points[i-1]
   return {id:road.id,way:road.id,name,x,z,sign:1,s:road.distances[i],heading:Math.atan2(x-a,b-z)}
  })
}
