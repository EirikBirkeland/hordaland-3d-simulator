import * as T from '../../../../../vendor/three/three.module.js'
import {barrier,pavement,rowsFor,strip} from '../../asphalt.js'

const {abs,floor,hypot,max,min}=Math
const clamp=x=>min(1,max(0,x))
const tileSize=1450
const sides=[-1,1]
const localStreets=new Set(['residential','living_street','service'])

// Urban streets and gravel tracks retain aggregate and wheel paths but
// no paint. A divided road has white lane stripes instead of opposing
// traffic's yellow warning line. Other narrow roads have broken edges.
function paint(road,i){
 if(!road.paved)return 6
 if(localStreets.has(road.kind))return 5
 if(road.oneway)return road.count>=2||road.w>=6.2?7:3
 if(road.w<5.8||road.count===1)return road.kind==='unclassified'&&!road.ref?5:0
 return road.limits?.[i]<=50?2:1
}

// The survey graph already splits ways at intersections. Work only on
// endpoints so adding an urban grid never needs a search over every span.
function join(ways){
 const nodes=new Map()
 for(const way of ways){
  const {points,flags}=way.road
  for(const end of [0,1]){
   const i=end?points.length-1:0,dir=end?-1:1
   const [x,z]=points[i],[u,v]=points[i+dir],d=hypot(u-x,v-z)||1
   const key=Math.round(x*100)+Math.round(z*100)*16777216
   let node=nodes.get(key)
   if(!node)nodes.set(key,node=[])
   // The normal at both ends is taken facing away from the junction.
   const edge={way,end,dir,nx:(z-v)/d,nz:(u-x)/d,flag:flags?.[end?i-1:0]}
   node.push(edge)
   way.ends.push(edge)
  }
 }
 for(const node of nodes.values()){
  if(node.length<2)continue
  let a,b,best=-Infinity
  for(let i=0;i<node.length-1;i++)for(let j=i+1;j<node.length;j++){
   const l=node[i],r=node[j],u=l.way.road,v=r.way.road
   const score=-(l.nx*r.nx+l.nz*r.nz)+(u.ref&&u.ref===v.ref?.5:0)+.06*(u.w+v.w)
   if(score>best){a=l;b=r;best=score}
  }
  const k=1/max(.92,1-a.nx*b.nx-a.nz*b.nz)
  const nx=(a.nx-b.nx)*k,nz=(a.nz-b.nz)*k
  const width=.25*(a.way.road.w+b.way.road.w)
  for(const e of node){
   e.fork=node.length>2
   e.through=e===a||e===b
   e.bore=e.flag===1&&node.some(other=>other!==e&&other.flag===1)
   if(!e.through||e.flag)continue
   const sign=e===a?e.dir:-e.dir
   e.nx=nx*sign;e.nz=nz*sign;e.width=width
   if(!e.fork)e.next=e===a?b:a
  }
 }
 // Share one dash cycle across simple joins, including reversed ways.
 for(const root of ways){
  if(root.phase!==undefined)continue
  root.phase=0
  const stack=[root]
  while(stack.length){
   const way=stack.pop()
   for(const end of way.ends){
    const next=end.next
    if(!next||next.way.phase!==undefined)continue
    const s=way.phase+end.end*way.road.length
    next.way.phase=(-end.dir*next.dir*s-next.end*next.way.road.length)%12
    stack.push(next.way)
   }
  }
 }
}

function tie(rows,e){
 const i=e.end?rows.length-1:0,at=rows[i]
 if(e.width){at.nx=e.nx;at.nz=e.nz}
 for(let j=i;rows[j];j+=e.dir){
  const p=rows[j],d=abs(p.s-at.s)
  if(d>17)break
  if(e.bore&&p.structure===1)p.dark=max(p.dark,clamp(1-d/14))
  if(!e.through&&!e.fork)continue
  p.open=true
  if(e.fork)p.paint=min(p.paint,clamp((d-4)/4))
  if(p.structure)continue
  if(e.width)p.w+=(e.width-p.w)*clamp(1-d/12)
  else if(!e.through){
   // Widen the mouth and recess it a little to avoid coplanar flicker.
   const t=clamp((9-d)/6)
   p.w+=.64*t*t;p.y-=.058*t
  }
 }
}

// Allocate each tile once. Neighbouring tiles repeat only the common
// section, including its exact mitre, dash phase and tunnel lamp distance.
function allocate(tile){
 const n=tile.vertices
 tile.pos=new Float32Array(n*3)
 tile.normal=new Int8Array(n*3)
 tile.lane=new Int16Array(n*4)
 tile.light=new Uint16Array(n*3)
 tile.indices=new (n>65535?Uint32Array:Uint16Array)(tile.faces*6)
 tile.v=tile.k=0
}
function ribbon(tile,rows,first,last,phase,stride){
 const {pos,normal,lane,light,indices}=tile
 // Signed short station coordinates cover a 2 km run. Rebase only
 // at whole repetitions of all three dash patterns (4, 6 and 12 m).
 const origin=floor((rows[first].s+phase)/12)*12
 let v=tile.v,k=tile.k
 for(let i=first;i<=last;i++){
  const {x,y,z,w,s,nx,nz,paint,structure,marking,lamp,dark}=rows[i]
  const width=w+(structure?.08:stride===4?.63:.54)
  const drop=structure?.14:w>=3?1.25:1
  // The normal is derived from road grade, independent of tile breaks
  // and of the depth of the folded skirt below the road.
  const prev=rows[max(0,i-1)],next=rows[min(rows.length-1,i+1)]
  const slope=(next.y-prev.y)/max(.01,next.s-prev.s)
  const along=Math.round((s+phase-origin)*16)
  const start=v
  for(let t=0;t<stride;t++,v++){
   const side=t<stride/2?-1:1
   const band=stride/2-1-min(t,stride-1-t)
   const u=side*(band===0?w:band===1?width:width+.09)
   const a=v*3,b=v*4
   pos[a]=x+nx*u;pos[a+1]=y-(band===0?0:band===1&&stride===6?.055:drop);pos[a+2]=z+nz*u
   const lip=side*(band===0?0:band===1&&stride===6?.17:2.5)
   const X=nx*lip-nz*slope,Z=nz*lip+nx*slope,scale=127/Math.sqrt(1+X*X+Z*Z)
   normal[a]=Math.round(X*scale);normal[a+1]=Math.round(scale);normal[a+2]=Math.round(Z*scale)
   lane[b]=Math.round(u*1024);lane[b+1]=along;lane[b+2]=Math.round(w*1024);lane[b+3]=Math.round(paint*255)
   light[a]=marking;light[a+1]=Math.round(255*dark);light[a+2]=Math.round(lamp*8)
  }
  if(i===first)continue
  for(let j=start-stride;j<start-1;j++){
   indices[k++]=j+1;indices[k++]=j+stride+1;indices[k++]=j
   indices[k++]=j+stride+1;indices[k++]=j+stride;indices[k++]=j
  }
 }
 tile.v=v;tile.k=k
}

// Low-cost folded metal guardrails on the exposed side of rural cuts.
// The structure pass supplies the heavier rails on bridge decks.
function guard(tile,rows,first,last,side,rise){
 for(let i=first;i<last;i++){
  if(rise[i]<0||rise[i+1]<0)continue
  const a=rows[i],b=rows[i+1]
  const geo=tile.guard??={pos:[],idx:[],rgb:[]}
  function panel(p,q,r,s,luminance){
   const k=geo.pos.length/3
   geo.pos.push(...p,...q,...r,...s)
   geo.idx.push(k,k+1,k+2,k,k+2,k+3)
   for(let j=0;j<4;j++)geo.rgb.push(luminance-13,luminance,luminance+8)
  }
  function at(p,h,u,r){
   const offset=side*(p.w+u)
   return [p.x+offset*p.nx,p.y+h-.83*(1-r),p.z+offset*p.nz]
  }
  const point=(p,h,u)=>at(p,h,u,p===a?rise[i]:rise[i+1])
  panel(point(a,.45,.25),point(a,.72,.19),point(b,.72,.19),point(b,.45,.25),62)
  panel(point(a,.72,.19),point(a,.78,.30),point(b,.78,.30),point(b,.72,.19),105)
  for(let d=floor(a.s/4)*4+4;d<=b.s;d+=4){
   const t=(d-a.s)/(b.s-a.s),top=rise[i]*(1-t)+rise[i+1]*t
   if(top<.24)continue
   const u=at(a,.72,.30,rise[i]),v=at(b,.72,.30,rise[i+1])
   const x=u[0]+t*(v[0]-u[0]),y=u[1]+t*(v[1]-u[1]),z=u[2]+t*(v[2]-u[2])
   const dx=.075*a.nz,dz=-.075*a.nx
   panel([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y-1.1,z+dz],[x-dx,y-1.1,z-dz],47)
  }
 }
}

function build(ctx,roads,height){
 const tiles=new Map(),ways=[]
 for(const road of roads){
  if(road.points.length<2)continue
  // Local streets have a narrow sloping edge in place of a full
  // shoulder. Keep the latter on through roads and lifted decks.
  const runs=[],style=paint(road,0),stride=(style===5||style===6)&&!road.structures?.length?4:6
  let run
  for(let i=1;i<road.points.length;i++){
   const [x,z]=road.points[i-1]
   const key=floor(x/tileSize)+floor(z/tileSize)*1024
   let tile=tiles.get(key)
   if(!tile)tiles.set(key,tile={vertices:0,faces:0})
   if(run?.tile!==tile||road.distances[i]-road.distances[run.first]>2000){
    run={tile,first:i-1,last:i}
    runs.push(run);tile.vertices+=stride
   }
   run.last=i
   tile.faces+=stride-1;tile.vertices+=stride
  }
  ways.push({road,runs,ends:[],stride})
 }
 join(ways)
 for(const tile of tiles.values())allocate(tile)
 for(const {road,runs,ends,phase,stride} of ways){
  const rows=rowsFor(road)
  for(let i=0;i<rows.length;i++)rows[i].marking=paint(road,min(i,rows.length-2))
  for(const e of ends)tie(rows,e)
  for(const {tile,first,last} of runs)ribbon(tile,rows,first,last,phase,stride)
  if(!road.paved||road.oneway||road.w<5||road.length<35||!road.limits?.some(l=>l>50))continue
  for(const side of sides){
   const rise=barrier(rows,side,height)
   for(const {tile,first,last} of runs)guard(tile,rows,first,last,side,rise)
  }
 }
 const mat=pavement(true),zinc=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const cells=[]
 for(const tile of tiles.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(tile.pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(tile.normal,3,true))
  geo.setIndex(new T.BufferAttribute(tile.indices,1))
  geo.computeBoundingSphere()
  geo.setAttribute('lane',new T.BufferAttribute(tile.lane,4))
  geo.setAttribute('lighting',new T.BufferAttribute(tile.light,3))
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Hordaland · island and city roads'
  mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
  ctx.coast.add(mesh)
  let rail
  if(tile.guard){
   const {pos,idx,rgb}=tile.guard
   const g=strip(pos,idx)
   g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true))
   rail=new T.Mesh(g,zinc)
   rail.name='Hordaland · rural barriers'
   rail.receiveShadow=true;rail.matrixAutoUpdate=false
   mesh.add(rail)
  }
  cells.push({mesh,rail,sphere:geo.boundingSphere})
 }
 return cells
}

export function paving(ctx,roads,height){
 const cells=build(ctx,roads,height)
 const last=new T.Vector3(Infinity,0,0)
 let previous
 return {update({camera,fullRange}){
  if(previous===fullRange&&last.distanceToSquared(camera.position)<48**2)return
  last.copy(camera.position);previous=fullRange
  for(const {mesh,rail,sphere} of cells){
   const d=last.distanceToSquared(sphere.center)
   mesh.visible=fullRange||d<(7300+sphere.radius)**2
   if(rail)rail.visible=fullRange||d<(650+sphere.radius)**2
  }
 }}
}
