import {MathUtils} from '../../../vendor/three/three.module.js'

const {lerp,smoothstep}=MathUtils
const {abs,max,min,floor,hypot,sqrt}=Math
const setback=1.2

// The Hosteland and Bergen surveys were baked with a cutting even at
// tunnel spans. Retain the measured centre heights, and recover both banks
// from the outer rows of the survey, beyond the flattened shoulders.
// Matre and Romarheim still have the original terrain available at load.
function banks(id,rows){
 if(id===660||id===661||id>=10000)return
 const south=id===662
 const width=south?10:12,apron=south?6.1:rows[0].half+1.4
 const sides=[[],[]]
 function survey(i,t,u,h,y){
  const d=abs(u)
  if(abs(d-width)>.4)return
  const f=smoothstep(d,apron,apron+(south?4:7))
  const bed=h-(south?.17:.19)
  sides[u<0?0:1][i+Math.round(t)]=bed+(y-bed)/f
 }
 function fill(){
  for(const bank of sides){
   let last=-1
   for(let i=0;i<rows.length;i++){
    if(bank[i]===undefined)continue
    for(let k=last+1;k<i;k++)bank[k]=last<0?bank[i]:
     lerp(bank[last],bank[i],(rows[k].s-rows[last].s)/(rows[i].s-rows[last].s))
    last=i
   }
   for(let k=last+1;k<rows.length;k++)bank[k]=bank[last]??rows[k].top
  }
 }
 function restore(i,t,u,y){
  const d=abs(u)
  if(d>width+.4)return y
  const edge=sides[u<0?0:1]
  return lerp(lerp(rows[i].top,rows[i+1].top,t),lerp(edge[i],edge[i+1],t),d/width)
 }
 return {survey,fill,restore}
}

// Index just the tunnel spans. The station, grade and lateral distance
// refer to the nearest road chord even on tight turns and on flared lanes.
function corridor(bores,roads){
 const cells=new Map(),cell=x=>floor(x/32),key=(a,b)=>a*4096+b
 const mouths=[null],banksByRoad=[]
 for(const {road,rows} of bores){
  const bank=banks(road.id,rows)
  if(bank)banksByRoad.push(bank)
  const mouth=mouths.length,length=rows.at(-1).s
  const urban=road.id>=200000
  mouths.push(rows[0].joined?null:portal(rows[0],1,urban),
   rows.at(-1).joined?null:portal(rows.at(-1),-1,urban))
  for(let i=0;i<rows.length-1;i++){
   const a=rows[i],b=rows[i+1],dx=b.x-a.x,dz=b.z-a.z
   const span={a,b,i,dx,dz,inv:1/(dx*dx+dz*dz),length,bank,mouth}
   for(let j=cell(min(a.x,b.x)-16);j<=cell(max(a.x,b.x)+16);j++)
    for(let k=cell(min(a.z,b.z)-16);k<=cell(max(a.z,b.z)+16);k++){
     const id=key(j,k)
     if(!cells.has(id))cells.set(id,[])
     cells.get(id).push(span)
    }
  }
 }
 // A city tunnel can pass immediately below a junction or beside a
 // slip road. Keep the surveyed roadbed there when lifting the crown.
 // Store just the surface spans which touch an existing tunnel cell.
 for(const {points,flags,w,ys} of roads){
  if(!ys||!w)continue
  for(let i=1;i<points.length;i++){
   if(flags?.[i-1])continue
   const [x,z]=points[i-1],[X,Z]=points[i]
   const r=w*.5+8
   let edge
   for(let j=cell(min(x,X)-r);j<=cell(max(x,X)+r);j++)
    for(let k=cell(min(z,Z)-r);k<=cell(max(z,Z)+r);k++){
     const spans=cells.get(key(j,k))
     if(!spans)continue
     edge??={x,z,dx:X-x,dz:Z-z,y:ys[i-1],rise:ys[i]-ys[i-1],radius:r*r,
      inv:1/((X-x)**2+(Z-z)**2||1)}
     const streets=spans.streets??=[]
     streets.push(edge)
    }
  }
 }
 function streetAbove(x,z,h,u,w){
  const streets=cells.get(key(cell(x),cell(z)))?.streets
  if(!streets)return false
  for(const s of streets){
   const a=x-s.x,b=z-s.z,t=min(1,max(0,(a*s.dx+b*s.dz)*s.inv))
   if((a-t*s.dx)**2+(b-t*s.dz)**2>s.radius)continue
   // Exclude the connecting approach at each end of the bore.
   if(s.y+t*s.rise>h+1||abs(u)>w+1)return true
  }
  return false
 }
 function project(x,z){
  const spans=cells.get(key(cell(x),cell(z)))
  if(!spans)return
  let best=16**2,span,t
  for(const r of spans){
   const X=x-r.a.x,Z=z-r.a.z
   const f=min(1,max(0,(X*r.dx+Z*r.dz)*r.inv))
   const d=(X-f*r.dx)**2+(Z-f*r.dz)**2
   if(d<best){best=d;t=f;span=r}
  }
  if(!span)return
  const {a,b,i,dx,dz,bank,length,mouth}=span
  const s=lerp(a.s,b.s,t)
  const start=mouths[mouth]?s:Infinity,finish=mouths[mouth+1]?length-s:Infinity
  const end=start<finish?mouth:mouth+1
  const depth=min(start,finish)<12?mouths[end].depth(x,z):min(start,finish)
  const u=(dx*(z-a.z)-dz*(x-a.x)<0?-1:1)*sqrt(best)
  return {end,depth,u,i,t,bank,h:lerp(a.y,b.y,t),w:lerp(a.half,b.half,t)}
 }
 return {mouths,project,banksByRoad,streetAbove}
}

// Cut at a plane inside the projecting headwall. The two rims meet the
// concrete slab and the roadbed independently. Only the rock outside the
// jambs connects them vertically, leaving a real opening into the tunnel.
function portal({x,y,z,nx,nz,half},dir,urban){
 const scale=dir/hypot(nx,nz),a=nx*scale,b=nz*scale
 const depth=(X,Z)=>b*(X-x)-a*(Z-z)
 // Closely staggered urban portals can have a second lane running
 // beside the wing wall. End the rock fillet at the wall in town.
 const jamb=half+1.08,edge=half+(urban?1.72:5.5)
 const cuts=new Map(),adjacent=[]
 function cut(pos,idx,k,extra,faces){
  const level=i=>depth(pos[3*i],pos[3*i+2])-setback
  let i=idx[k],j=idx[k+1],l=idx[k+2]
  const p=level(i)>0,q=level(j)>0,r=level(l)>0
  if(p===q&&q===r)return
  // Rotate to put the isolated vertex first, preserving winding.
  if(p===q)[i,j,l]=[l,i,j]
  else if(p===r)[i,j,l]=[j,l,i]
  const inside=level(i)>0
  function crossing(m){
   const t=level(i)/(level(i)-level(m))
   const X=lerp(pos[3*i],pos[3*m],t),Z=lerp(pos[3*i+2],pos[3*m+2],t)
   let u=a*(X-x)+b*(Z-z)
   // Do not insert a second break within a centimetre of an existing
   // survey edge. At regional coordinates those slivers lose precision.
   for(const limit of [jamb,edge])if(abs(abs(u)-limit)<.01)u=Math.sign(u)*limit
   return {X,Z,u,h:lerp(pos[3*i+1],pos[3*m+1],t),
    key:min(i,m)*16777216+max(i,m)}
  }
  const left=crossing(j),right=crossing(l)
  const lo=min(left.u,right.u),hi=max(left.u,right.u)
  if(lo>=edge||hi<=-edge){
   adjacent.push({k,i,j,l,left:left.key,right:right.key})
   return
  }
  const add=(X,h,Z)=>(pos.length+extra.push(X,h,Z))/3-1
  const near=inside?'top':'bottom',far=inside?'bottom':'top'
  function pair({X,h,Z,u,key}){
   if(cuts.has(key))return cuts.get(key)
   const f=smoothstep(abs(u),jamb,edge)
   const bottom=add(X,lerp(y-.25,h,f),Z)
   const top=f===1?bottom:add(X,lerp(y+6.27,h,f),Z)
   const rim={u,top,bottom}
   if(key!==undefined)cuts.set(key,rim)
   return rim
  }
  const line=[left]
  for(const u of (left.u<right.u?[-edge,-jamb,jamb,edge]:[edge,jamb,-jamb,-edge])){
   if(u<=lo||u>=hi)continue
   line.push({u,X:x+u*a+setback*b,Z:z+u*b-setback*a,
    h:lerp(left.h,right.h,(u-left.u)/(right.u-left.u))})
  }
  line.push(right)
  let prev
  for(const point of line){
   const v=pair(point)
   if(prev){
    faces.push(i,prev[near],v[near],j,v[far],prev[far])
    if(min(abs(v.u),abs(prev.u))>=jamb&&v.u*prev.u>0){
     const [A,B]=v.u>prev.u?[prev,v]:[v,prev]
     if(B.bottom!==B.top)faces.push(A.bottom,B.bottom,B.top)
     if(A.bottom!==A.top)faces.push(A.bottom,B.top,A.top)
    }
   }
   prev=v
  }
  idx[k]=j;idx[k+1]=l;idx[k+2]=prev[far]
 }
 // At either end of the cut, split the next triangle on the same shared
 // edge too. Otherwise the insertion leaves a T-junction in the hillside.
 function join(idx,faces,ranges){
  const start=faces.length
  for(const {k,i,j,l,left,right} of adjacent){
   const A=cuts.get(left)?.top,B=cuts.get(right)?.top
   if(A===undefined&&B===undefined)continue
   if(A!==undefined)faces.push(i,A,B??l)
   if(B!==undefined){
    faces.push(A??i,j,B)
    idx[k]=j;idx[k+1]=l;idx[k+2]=B
   }else{
    idx[k]=A;idx[k+1]=j;idx[k+2]=l
   }
  }
  if(faces.length>start)ranges.push([idx.length+start,idx.length+faces.length,x,y,z,32])
 }
 return {depth,cut,join}
}

export function tunnelGround(terrain,bores,roads=[]){
 if(!bores.length)return terrain
 const {pos,idx,tiles}=terrain
 const {project,mouths,banksByRoad,streetAbove}=corridor(bores,roads)
 const marked=new Uint16Array(pos.length/3),inside=[]
 for(let k=0;k<pos.length;k+=3){
  const p=project(pos[k],pos[k+2])
  if(!p)continue
  const {depth,end,bank,i,t,u,h,w}=p
  if(depth<12)marked[k/3]=end
  if(depth<=setback){
   if(depth>=0&&abs(u)<w+1.8)pos[k+1]=h-.19
   continue
  }
  bank?.survey(i,t,u,h,pos[k+1])
  p.k=k
  inside.push(p)
 }
 for(const bank of banksByRoad)bank.fill()
 for(const {k,bank,i,t,u,h,w,depth} of inside){
  const y=pos[k+1],hill=bank?bank.restore(i,t,u,y):y
  const shoulder=smoothstep(abs(u),w+1.9,w+6.3)
  const crown=lerp(h+6.7,max(hill,h+6.85),smoothstep(depth,setback,16))
  if(crown>y&&streetAbove(pos[k],pos[k+2],h,u,w))continue
  pos[k+1]=lerp(crown,hill,shoulder)
 }

 // Keep existing triangle offsets for the forest and local survey patches.
 // Only faces intersecting a headwall need new vertices and indices.
 const extra=[],faces=[],ranges=[]
 for(const tile of tiles){
  const [start,end,x,y,z,r]=tile,offset=faces.length
  for(let k=start;k<end;k+=3){
   const m=marked[idx[k]]||marked[idx[k+1]]||marked[idx[k+2]]
   if(m)mouths[m].cut(pos,idx,k,extra,faces)
  }
  if(faces.length>offset)ranges.push([idx.length+offset,idx.length+faces.length,x,y,z,r])
 }
 for(let i=1;i<mouths.length;i++)mouths[i]?.join(idx,faces,ranges)
 const vertices=new Float32Array(pos.length+extra.length),indices=new Uint32Array(idx.length+faces.length)
 vertices.set(pos);vertices.set(extra,pos.length)
 indices.set(idx);indices.set(faces,idx.length)
 // Bounds shipped in the survey describe the old excavation. Expand
 // them for peaks and new faces so culling cannot open up the surface.
 const all=tiles.concat(ranges)
 for(const tile of all){
  const [start,end,x,y,z,r]=tile
  let radius=r*r
  for(let k=start;k<end;k++){
   const i=indices[k]*3
   radius=max(radius,(vertices[i]-x)**2+(vertices[i+1]-y)**2+(vertices[i+2]-z)**2)
  }
  if(radius>r*r)tile[5]=sqrt(radius)+1
 }
 return {pos:vertices,idx:indices,tiles:all}
}
