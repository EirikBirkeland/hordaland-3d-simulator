import {getJSON} from '../../../../sites.js'
import {chainage} from '../masfjordnes/verge.js'

const regions=['sotra','bergen-city','osteroy','nordhordland']
export async function loadRegions(unpack){
 const surveys=await Promise.all(regions.map(async name=>{
  const [mainland,land,askoy]=await Promise.all([name,name+'-terrain',...(name==='nordhordland'?['askoy']:[])]
   .map(id=>getJSON('public/data/'+id+'.json')))
  // Askøy is a separate road survey on shared regional terrain.
  const network=askoy?{roads:mainland.roads.concat(askoy.roads),
   destinations:mainland.destinations.concat(askoy.destinations)}:mainland
  const [xyz,index]=await Promise.all([unpack(land.xyz,Int32Array,land.delta??true),unpack(land.index,Uint32Array,land.delta??true)])
  for(const road of network.roads){
   road.distances=chainage(road.points)
   road.length=road.distances.at(-1)
  }
  return {name,network,xyz,index,tiles:land.tiles,remove:land.remove}
 }))
 return {roads:surveys.flatMap(s=>s.network.roads),destinations:surveys.flatMap(s=>s.network.destinations),surveys}
}

// Use the new survey's edge as the common profile for the old E39
// triangles. The two DEMs have different resolutions and road cuttings.
function edge(points){
 points.sort((a,b)=>a[0]-b[0])
 function first(x){
  let l=0,h=points.length
  while(l<h){
   const m=(l+h)>>1
   if(points[m][0]<x)l=m+1
   else h=m
  }
  return l
 }
 function height(x){
  const i=first(x)
  if(i===0)return points[0][1]
  if(i===points.length)return points.at(-1)[1]
  const [a,y]=points[i-1],[b,v]=points[i]
  return y+(v-y)*(x-a)/(b-a)
 }
 return {first,points,height}
}

function clip(poly,axis,limit,sign){
 const out=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length]
  const u=(a[axis]-limit)*sign,v=(b[axis]-limit)*sign
  if(u<=0)out.push(a)
  if((u<0&&v>0)||(u>0&&v<0)){
   const t=u/(u-v)
   const p=a.map((n,j)=>n+t*(b[j]-n))
   p[axis]=limit
   out.push(p)
  }
 }
 return out
}

// Keep the original triangle slots stable for the woodland seeds.
// Split only the interrupted faces, including any intermediate vertices
// along the detailed survey edge. Avoid a strip of overlapping roadbeds.
export function islandTerrain(mesh,surveys,horizon,rim){
 const xz=mesh.pos.length+surveys.reduce((n,s)=>n+s.xyz.length,0)
 const elements=mesh.idx.length+surveys.reduce((n,s)=>n+s.index.length,0)
 const extra=[],faces=[],tiles=[],east=[],left=[],right=[],bottom=[],border=[]
 const shared=new Map()
 let offset=mesh.pos.length,start=mesh.idx.length
 const added=[]
 for(const {name,xyz,index,tiles:groups,remove} of surveys){
  const north=name==='nordhordland'
  if(north&&remove)for(const i of remove)mesh.idx[i+1]=mesh.idx[i+2]=mesh.idx[i]
  const values=new Float32Array(xyz.buffer)
  for(let k=0;k<xyz.length;k+=3){
   const x=xyz[k]/100,z=xyz[k+2]/100
   let y=xyz[k+1]/100
   if((z===10978&&x>=9500&&x<=11298)||(x===11298&&z<=10978))y=horizon(x,z)
   if((x===9500||x===-8000)&&z>=14000){
    const key=x===9500?z:-z
    if(shared.has(key))y=shared.get(key)
    else shared.set(key,y)
   }
   if(north){
    if(x===9500&&z>=-800&&z<=10978){
     if(z> -800)y=horizon(x,z)
     border.push([z,y])
    }
    if(z>=-800&&z<=4500&&x>=-1488&&x<=2296){
     if(x===-1488)left.push([z,y])
     if(x===2296)right.push([z,y])
     if(z===4500)bottom.push([x,y])
    }
   }
   if(z===10300&&x>=11298)east.push([x,y])
   values[k]=x;values[k+1]=y;values[k+2]=z
  }
  for(let i=0;i<index.length;i++)index[i]+=offset/3
  for(const [a,b,x,y,z,r] of groups)tiles.push([a+start,b+start,x,y,z,r])
  added.push({values,index})
  offset+=xyz.length;start+=index.length
 }
 const seams=[[0,9500,edge(border)],[0,-1488,edge(left)],[0,2296,edge(right)],[2,4500,edge(bottom)],[2,10300,edge(east)]]
 const {idx,pos}=mesh
 function emit(poly){
  if(poly.length<3)return
  const ring=[]
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length]
   ring.push(p)
   for(const [axis,limit,profile] of seams){
    const u=p[2-axis],v=q[2-axis]
    if(p[axis]!==limit||!profile.points.length||u<profile.points[0][0]||u>profile.points.at(-1)[0])continue
    p[1]=profile.height(u)
    if(q[axis]!==limit||u===v)continue
    const j=profile.first(Math.min(u,v)),end=profile.first(Math.max(u,v))
    for(let k=j;k<end;k++){
     const [t,h]=profile.points[u<v?k:end-1-(k-j)]
     if(t!==u&&t!==v)ring.push(axis===0?[limit,h,t]:[t,h,limit])
    }
   }
  }
  // A centre fan can represent breaks on two different edges at once.
  const center=[0,0,0]
  for(const p of ring)for(let j=0;j<3;j++)center[j]+=p[j]/ring.length
  const a=(xz+extra.length)/3
  extra.push(...center)
  for(let i=0;i<ring.length;i++){
   extra.push(...ring[i])
   faces.push(a,a+1+i,a+1+(i+1)%ring.length)
  }
 }
 // Keep only the Duesund / Masfjordnes detail window, and the
 // mountains east of the new surveys. Both the original relief and
 // the Fv570 roadbed can intersect the same edge of that window.
 function trim(p,index,from,to,outer){
  const vertex=i=>[p[3*i],p[3*i+1],p[3*i+2]]
  let keep=false
  for(let k=from;k<to;k+=3){
   const a=index[k],b=index[k+1],c=index[k+2]
   if(a===b)continue
   const lo=Math.min(p[3*a+2],p[3*b+2],p[3*c+2])
   const hi=Math.max(p[3*a+2],p[3*b+2],p[3*c+2])
   if(!outer&&hi<=-800){keep=true;continue}
   const west=Math.min(p[3*a],p[3*b],p[3*c]),east=Math.max(p[3*a],p[3*b],p[3*c])
   if((west>9500&&(outer||hi<10300))||(west> -1488&&east<2296&&hi<4500)){keep=true;continue}
   if(east>9500&&(outer||lo<10300)){
    const poly=clip([vertex(a),vertex(b),vertex(c)],0,9500,-1)
    emit(outer?clip(poly,2,-800,-1):clip(poly,2,10300,1))
   }
   if(west<2296&&east> -1488&&lo<4500){
    const poly=clip(clip([vertex(a),vertex(b),vertex(c)],0,-1488,-1),0,2296,1)
    emit(clip(clip(poly,2,-800,-1),2,4500,1))
   }
   index[k+1]=index[k+2]=a
  }
  return keep
 }
 if(rim){
  const p=rim.attributes.position.array,index=rim.index.array
  trim(p,index,0,index.length,true)
  rim.index.needsUpdate=true
  if(faces.length)tiles.push([elements,elements+faces.length,4100,150,5000,8200])
 }
 for(const tile of mesh.tiles){
  const [from,to,x,y,z,r]=tile
  if(z+r<=-800){tiles.push(tile);continue}
  const before=faces.length
  if(trim(pos,idx,from,to,false))tiles.push(tile)
  if(faces.length>before)tiles.push([elements+before,elements+faces.length,x,y,z,r])
 }
 const points=new Float32Array(xz+extra.length),tris=new Uint32Array(elements+faces.length)
 points.set(pos);tris.set(idx)
 offset=pos.length;start=idx.length
 for(const {values,index} of added){
  points.set(values,offset);tris.set(index,start)
  offset+=values.length;start+=index.length
 }
 points.set(extra,xz);tris.set(faces,elements)
 return {pos:points,idx:tris,tiles}
}
