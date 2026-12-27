import {concrete} from '../../../../village/finishes.js'

const cast=color=>({color,layer:concrete})
const pier=cast(0x92948f),web=cast(0x848682),shade=cast(0x626866)
const centre=.55 // The shared slab includes the footway on the left.

// Prestressed box section below the slab (SNL, Haglsundet bru).
// Follow the same grade breaks as the slab, ending at each tower.
function girder(g,span,start,end){
 const section=[[3.95,-.24],[2.7,-.62],[2.12,-2.42],[-2.12,-2.42],[-2.7,-.62],[-3.95,-.24]]
 let previous
 function slice(s){
  const f=span.frame(s)
  const ring=section.map(([x,y])=>[f.x+(x+centre)*f.c,f.y+y,f.z-(x+centre)*f.s])
  if(previous)for(let i=0;i<5;i++){
   g.quad(previous[i],ring[i],ring[i+1],previous[i+1],i===1||i===3?web:shade)
  }
  previous=ring
 }
 slice(start)
 for(const {s} of span.rows)if(s>start&&s<end)slice(s)
 slice(end)
}

function support(f,height,end){
 const seat=f.local(centre,0,0,end<0?Math.PI:0)
 const width=end?9.35:3.65
 const foot=x=>{
  const p=seat.local(x,0,0)
  return height(p.x,p.z)-p.y-1.1
 }
 const base=Math.min(-4.5,foot(0),foot(-width/2),foot(width/2))
 seat.box(0,(base-3)*.5,0,width,-base-3,1.88,pier)
 seat.box(0,-2.96,0,end?9.5:5.35,.74,2.16,web)
 for(const sign of [-1,1]){
  seat.box(sign*1.55,-2.5,0,.78,.22,.95,0x343d40)
  if(end)seat.box(sign*4.39,(base-.18)*.5,-1.5,.46,-base-.18,3.35,web)
 }
 if(end)seat.box(0,-1.39,-.56,8.52,2.49,1.12,shade)
 else seat.box(0,base+.75,0,5.1,1.5,3.25,shade)
}

export function build({g,span,height}){
 // Approximate the eight approach bays, leaving Hagellia clear below
 // the first bay on the long Knarvik approach.
 for(const [start,end,count] of [[0,span.a,6],[span.b,span.length,2]]){
  girder(g,span,start,end)
  for(let i=1;i<count;i++)support(span.frame(start+(end-start)*i/count),height,false)
  for(const s of [start,end]){
   const f=span.frame(s)
   if(s===0||s===span.length)support(f,height,s===0?1:-1)
   const joint=f.near(170)
   joint.box(0,.004,0,7.2,.012,.14,0x303639)
   for(const sign of [-1,1])joint.box(0,.006,sign*.085,7.2,.014,.031,0x898e8c)
  }
 }
}
