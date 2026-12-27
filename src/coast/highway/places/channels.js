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
  for(const k of data.hills.remove)indices[k+1]=indices[k+2]=indices[k]
 }
 return mountains(riverbeds(base,indices,data),data.hills,south)
}

function riverbeds(base,indices,{tiles,destinations,roads}){
 if(!tiles)return {pos:base,idx:indices,tiles}
 const extra=[],faces=[],ranges=tiles.slice()
 const vertices=new Map(),halves=new Map()
 const approach=roads?.find(r=>r.id===660)
 const station=approach&&stationGround(approach)
 for(const pin of station?[...destinations,station]:destinations){
  const path=channels[pin.name]
  const special=pin===station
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
    if(special?!station.split(x,z,length):bank(path,x-pin.x,z-pin.z)>length*.5+4)continue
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
   if(hypot(x-pin.x,z-pin.z)>r+(special?station.radius:100))continue
   for(let i=from;i<to;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(!special&&(abs(base[3*a]-pin.x)>130||abs(base[3*a+2]-pin.z)>130))continue
    if(special&&(max(base[3*a],base[3*b],base[3*c])<15535||min(base[3*a],base[3*b],base[3*c])>15820||
     max(base[3*a+2],base[3*b+2],base[3*c+2])< -7375||min(base[3*a+2],base[3*b+2],base[3*c+2])> -6800))continue
    split(a,b,c,i)
   }
  }
  for(const [id,[X,y,Z]] of vertices){
   if(special){
    const h=station.grade(X,y,Z)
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
