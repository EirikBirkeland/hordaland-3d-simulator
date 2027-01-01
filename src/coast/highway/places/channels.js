import {valley} from './matre/flow.js'
import {mountains} from './romarheim/terrain.js'
import {stationGround} from './matre/terrain.js'
// In these three estuaries the terrain grid samples the river bed at
// isolated vertices. Join the soundings through the surveyed bridge
// openings so that the existing animated fjord can run between them.
// Centreline bends and half widths between observations are inferred.
const channels={
 Brekke:[[-52,2,.55],[-50,13,1.1],[-43,24.6,1.18],[-39,29,1.7],[-30,29,2.1],[-19,23,2.3],
  [-8,19,3.5],[1,14,6],[13,12,4],[22,13,5],[29,10,6.4],[36,9,4],[43,6.5,3.2],[55,1,5.5],[70,-3,7]],
 Dalsøyra:[[-57,45,5.6],[-46,43.5,4.4],[-34,41,4.2],[-23,39,5],[-14,40,4.3],[-6,43,4],
  [0,44,4.6],[9,45,3.8],[15,42,2.7],[21,39,1.5]],
 Instefjord:[[16,-62,8],[19,-53,7],[20,-46,7.7],[21,-40,7.5],[23,-35,6],[24,-31,4.8]]
}
const {min,max,hypot,abs}=Math

// Return signed horizontal distance from the waterline.
function bank(path,x,z){
 let edge=Infinity
 for(let i=1;i<path.length;i++){
  const [a,b,r]=path[i-1],[c,d,s]=path[i]
  const u=c-a,v=d-b
  const t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  edge=min(edge,Math.sqrt((x-a-u*t)**2+(z-b-v*t)**2)-r-t*(s-r))
 }
 return edge
}

export function estuaries(base,indices,data){
 const south=data.roads?.find(r=>r.id===661)
 if(south&&data.hills){
  // Remove replaced survey faces before local edge subdivision.
  // The extension skips a bend on the Matre cliff. Its straight edge
  // bridges two old edges, leaving a triangular opening. Reuse one
  // discarded face and the three original vertices for both meshes.
  let seam,west,bend,east
  const at=(id,x,z)=>abs(base[3*id]-x)<.02&&abs(base[3*id+2]-z)<.02
  for(const k of data.hills.remove){
   const b=indices[k+1],c=indices[k+2]
   if(at(c,15934.3,-7052.2)&&at(b,15979.7,-7024.3)){
    seam=k
    bend=c
    east=b
   }
   if(at(b,15934.3,-7052.2)&&at(c,15902.4,-7045.8))west=c
   indices[k+1]=indices[k+2]=indices[k]
  }
  if(seam!==undefined&&west!==undefined)indices.set([west,east,bend],seam)
 }
 const joined=mountains(riverbeds(base,indices,data),data.hills,south)
 if(!south||!data.hills)return joined
 // The school headland crosses the join. Shape the same bank on
 // both surveys, keeping the Romarheim start for later tile removal.
 const offset=joined.idx.length-data.hills.idx661.length
 return {...riverbeds(joined.pos,joined.idx,{tiles:joined.tiles,destinations:[valley]}),offset}
}

function riverbeds(base,indices,{tiles,destinations,roads}){
 if(!tiles)return {pos:base,idx:indices,tiles}
 const extra=[],faces=[],ranges=tiles.slice()
 const vertices=new Map(),halves=new Map()
 const approach=roads?.find(r=>r.id===660)
 const station=approach&&stationGround(approach)
 for(const pin of station?[...destinations,station]:destinations){
  const path=channels[pin.name]
  const special=pin===station||pin===valley
  const [xmin,xmax,zmin,zmax]=pin.bounds??[15535,15820,-7375,-6800]
  if(!path&&!special)continue
  const start=faces.length
  function point(id){
   if(!vertices.has(id))vertices.set(id,[base[3*id],base[3*id+1],base[3*id+2]])
   return vertices.get(id)
  }
  // Both sides of an edge use the same subdivision rule and midpoint.
  // Reuse the original face slot to preserve the forest seeds elsewhere.
  function split(a,b,c,k){
   let longest=0,pair
   for(const [i,j,h] of [[a,b,c],[b,c,a],[c,a,b]]){
    const p=point(i),q=point(j)
    const length=hypot(q[0]-p[0],q[2]-p[2])
    if(length<=max(.94,longest))continue
    const x=(p[0]+q[0])*.5,z=(p[2]+q[2])*.5
    if(special?!pin.split(x,z,length):bank(path,x-pin.x,z-pin.z)>length*.5+4)continue
    longest=length
    pair=[i,j,h,x,(p[1]+q[1])*.5,z]
   }
   if(pair){
    const [i,j,h,x,y,z]=pair,key=min(i,j)*0x1000000+max(i,j)
    let id=halves.get(key)
    if(id===undefined){
     id=(base.length+extra.length)/3
     halves.set(key,id)
     extra.push(x,y,z)
     vertices.set(id,[x,y,z])
    }
    split(i,id,h,k)
    split(id,j,h)
   }else if(k===undefined)faces.push(a,b,c)
   else {indices[k]=a;indices[k+1]=b;indices[k+2]=c}
  }
  for(const [from,to,x,,z,r] of tiles){
   if(hypot(x-pin.x,z-pin.z)>r+(special?pin.radius:100))continue
   for(let i=from;i<to;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    // Patches are disjoint, but can share a tile. A slot already
    // split for a previous patch indexes the extra buffer, not base.
    if(3*max(a,b,c)>=base.length)continue
    if(!special&&(abs(base[3*a]-pin.x)>130||abs(base[3*a+2]-pin.z)>130))continue
    if(special&&(max(base[3*a],base[3*b],base[3*c])<xmin||min(base[3*a],base[3*b],base[3*c])>xmax||
     max(base[3*a+2],base[3*b+2],base[3*c+2])<zmin||min(base[3*a+2],base[3*b+2],base[3*c+2])>zmax))continue
    split(a,b,c,i)
   }
  }
  for(const [id,[X,y,Z]] of vertices){
   if(special){
    const h=pin.grade(X,y,Z)
    if(3*id<base.length)base[id*3+1]=h
    else extra[id*3+1-base.length]=h
    continue
   }
   const x=X-pin.x,z=Z-pin.z
   const d=bank(path,x,z)+.23*Math.sin(.87*x+.31*z)+.13*Math.cos(z*2-x)
   if(d>4)continue
   const edge=max(0,min(1,1-d*.25))
   const bed=max(-1.9,d*.64)
   const h=y+min(0,bed-y)*edge*edge*(3-2*edge)
   if(3*id<base.length)base[id*3+1]=h
   else extra[id*3+1-base.length]=h
  }
  if(faces.length>start)ranges.push([indices.length+start,indices.length+faces.length,pin.x,0,pin.z,pin.radius??117])
  vertices.clear()
  halves.clear()
 }
 if(!extra.length)return {pos:base,idx:indices,tiles}
 const pos=new Float32Array(base.length+extra.length),idx=new Uint32Array(indices.length+faces.length)
 pos.set(base);pos.set(extra,base.length)
 idx.set(indices);idx.set(faces,indices.length)
 return {pos,idx,tiles:ranges}
}
