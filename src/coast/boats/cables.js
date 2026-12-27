import * as T from '../../../vendor/three/three.module.js'
import {Builder} from './build.js'
import {crossingLength,halfLength} from './crossing.js'
import {world} from './yard.js'

// Stations along +Z, with the first sockets at Duesund. The fixed length
// between the two rollers is part of each machinery cover on the hull.
const centre=crossingLength/2,roller=16.23
const radius=.021,sides=8,steps=112
// Give the sockets and fairleads a closer spacing than the deep midspan.
const knots=Float64Array.from({length:steps+1},(_,i)=>{
 const t=i/steps
 return t*(.4+.6*t*(3-2*t))
})
const circle=Array.from({length:sides},(_,i)=>{
 const a=i*2*Math.PI/sides
 return {x:Math.cos(a),y:Math.sin(a)}
})

// Clip each longitudinal edge of the tube at the still waterline. Collapse
// the dry vertices onto the cut so both passes keep a fixed index buffer
// even as the short shore span dips below water and rises out again.
function clip(air,wet,deepest,end,step){
 for(let i=deepest;i!==end+step;i+=step){
  for(let j=i;j<i+sides;j++){
   const h=air.getY(j)
   let z=air.getZ(j)
   if(h>0&&i!==deepest){
    const k=j-step,prev=air.getY(k)
    z=prev>0?wet.getZ(k):z+(air.getZ(k)-z)*h/(h-prev)
   }
   wet.setXYZ(j,air.getX(j),Math.min(0,h),z)
  }
 }
}

export function cables(ctx,yard,ferry){
 const {yaw}=ferry,c=Math.cos(yaw),s=Math.sin(yaw)
 const [x,z]=world(ferry.x,ferry.z,yaw,0,centre-halfLength-(ferry.distance??0))
 const [xmin,zmin,xmax,zmax]=ctx.terrain.bounds??[-Infinity,-Infinity,Infinity,Infinity]
 const template=new Builder(),runs=[]
 // Reserve one batch per pass. A dry template avoids the yard's static
 // waterline cut, which would discard the short span at either berth.
 for(const south of [false,true]){
  for(const dx of [-5.83,5.83]){
   runs.push({south,dx,first:template.xyz.length/3})
   const line=Array.from({length:steps+1},(_,i)=>[dx,1,i])
   template.line(line,radius,0x625e54,sides)
  }
 }
 const above=yard.install('Ferry cables',template,x,z,yaw,285)
 const below=yard.install('Ferry cables',template,x,z,yaw,285,0,true)
 above.cullHalfLength=below.cullHalfLength=centre
 const {main}=above,{dive}=below
 dive.userData.submergedOnly=true
 const {position:air,normal}=main.geometry.attributes
 const wet=dive.geometry.attributes.position
 dive.geometry.setAttribute('normal',normal)
 for(const attribute of [air,wet,normal])attribute.setUsage(T.DynamicDrawUsage)
 for(const mesh of [main,dive]){
  mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-15,0),centre+3)
 }

 const heights=new Float64Array(steps+1)
 let last
 function update(){
  const d=ferry.distance??0
  if(last===d||(!main.visible&&!dive.visible))return
  last=d
  const northSpan=halfLength+d-roller,southSpan=crossingLength-(halfLength+d+roller)
  // A shallow parabola has excess length ≈ span * slope² / 6. As either
  // short reach tightens, distribute that slack to the other reach. The
  // south half of the modeled channel is only 12 m deep, so keep even
  // the longest reach just above its floor, about 11.3 m down at berth.
  const u=Math.tanh(northSpan/26),v=Math.tanh(southSpan/26)
  const slope=.0675*Math.sqrt((northSpan+southSpan)/(northSpan*u*u+southSpan*v*v))
  let northWet=false,southWet=false
  for(const {south,dx,first} of runs){
   const from=south?crossingLength-southSpan:0
   const span=south?southSpan:northSpan,drop=slope*span*(south?v:u)
   let low=0
   for(let i=0;i<=steps;i++){
    const t=knots[i],dz=from+span*t-centre
    const X=x+c*dx+s*dz,Z=z-s*dx+c*dz
    // Outside the chart, height() clamps to an unrelated coastal cell.
    const bed=X>=xmin&&X<=xmax&&Z>=zmin&&Z<=zmax?ctx.terrain.height(X,Z):-Infinity
    const y=1.25-.34*(south?1-t:t)-drop*t*(1-t)
    heights[i]=i===0||i===steps?y:Math.max(bed+.12,y)
    if(heights[i]<heights[low])low=i
   }
   // Rotate each ring into the tangent plane, preserving the wire gauge.
   for(let i=0;i<=steps;i++){
    const l=Math.max(0,i-1),r=Math.min(steps,i+1)
    const gradient=(heights[r]-heights[l])/((knots[r]-knots[l])*span)
    const up=1/Math.sqrt(1+gradient*gradient)
    for(let j=0;j<sides;j++){
     const k=first+i*sides+j,ax=circle[j].x,ay=circle[j].y*up,az=-ay*gradient
     normal.setXYZ(k,ax,ay,az)
     air.setXYZ(k,dx+radius*ax,heights[i]+radius*ay,from+span*knots[i]-centre+radius*az)
    }
   }
   const deepest=first+low*sides
   if(heights[low]<=radius){
    if(south)southWet=true
    else northWet=true
   }
   clip(air,wet,deepest,first,-sides)
   clip(air,wet,deepest,first+steps*sides,sides)
  }
  const half=dive.geometry.index.count/2,start=northWet?0:half
  dive.geometry.setDrawRange(start,(southWet?2*half:half)-start)
  air.needsUpdate=wet.needsUpdate=normal.needsUpdate=true
 }
 update()
 return {update}
}
