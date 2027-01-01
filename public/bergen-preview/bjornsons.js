// Pavement in the local street frame, +x east, +z south. The links and
// surveyed crossings come from the game's OSM extract. Widths are estimates.
import {east,middle,school} from './bjornsons-grade.js'

const grid=(x,z)=>Math.floor(x/8)+4096*Math.floor(z/8)
function cover(map,value,x,z,r){
 for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
  for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
   const k=i+4096*j
   if(!map.has(k))map.set(k,[])
   map.get(k).push(value)
  }
}
const kerbLine=new Map()
for(const row of [...east,...middle])cover(kerbLine,row,row[1],row[2],5)
export function blocksFootway(x,z,yaw){
 const list=kerbLine.get(grid(x,z))
 if(!list)return false
 const a=Math.sin(yaw),b=Math.cos(yaw)
 for(const [s,X,Z,nx,nz,left=-1.5,right=1.5] of list){
  const dx=x-X,dz=z-Z,along=dz*nx-dx*nz,lateral=dx*nx+dz*nz
  const side=Math.abs(a*nx+b*nz),forward=Math.abs(b*nx-a*nz)
  const reach=2.13*side+.88*forward
  if(Math.abs(along)>2.13*forward+.88*side+.22)continue
  if(lateral+reach>left+.12&&lateral-reach<right-.12)return true
 }
 return false
}

// Use the rendered triangles for player contact, including over the low schoolyard.
export function footwaySurface(){
 const cells=new Map()
 function add(a,b,c){
  const x=b[0]-a[0],z=b[2]-a[2],u=c[0]-a[0],v=c[2]-a[2],det=x*v-z*u
  if(Math.abs(det)<1e-6)return
  const tri={a,x,z,u,v,det,dy:b[1]-a[1],dh:c[1]-a[1]}
  cover(cells,tri,a[0],a[2],Math.max(Math.abs(x),Math.abs(z),Math.abs(u),Math.abs(v)))
 }
 return {
   quad(a,b,c,d){add(a,b,c);add(a,c,d)},
   at(x,z){
    const rows=cells.get(grid(x,z))
    if(!rows)return null
    let h=null
    for(const {a,x:X,z:Z,u,v,det,dy,dh} of rows){
     const dx=x-a[0],dz=z-a[2],i=(dx*v-dz*u)/det,j=(dz*X-dx*Z)/det
     if(i>=-1e-6&&j>=-1e-6&&i+j<=1.000001)h=Math.max(h??-Infinity,a[1]+i*dy+j*dh)
    }
    return h
   }
 }
}

const clamp=x=>Math.max(0,Math.min(1,x))
function schoolHeight(z){
 // Tie both ends to the existing pavement. Follow the tram grade between them.
 for(let i=1;i<school.length;i++){
  if(z>=school[i][2]){
   const r=school[i-1],s=r[0]+(r[2]-z)/(r[2]-school[i][2])
   return 17.44-(s-786)*.0358
  }
 }
 return 16.11
}
export function schoolPoint(x,z,nx,nz,o,point){
 if(z<1079||z>1115)return point
 const mix=clamp(Math.min((1115-z)/4,(z-1079)/4))
 const side=o+Math.min(0,o)*.31*mix
 return [x+nx*side,point[1]*(1-mix)+(schoolHeight(z)+.014*side)*mix,z+nz*side]
}

export function schoolRail(rows,quad,steel,ctx){
 // A short parapet and galvanised guard along the school drop.
 const path=rows.map(r=>r.point(1.44)).filter(t=>t[2]<1112&&t[2]>1082)
 function beam(a,b,bottom,top,radius){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
  const corner=(p,j)=>[p[0]+(j<2?1:-1)*dz/len*radius,p[1]+(j===0||j===3?bottom:top),p[2]-(j<2?1:-1)*dx/len*radius,0,0]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(steel,corner(a,i),corner(a,j),corner(b,j),corner(b,i),i===1?0x76838a:0x39494e)
  }
  for(const p of [a,b])quad(steel,...[0,1,2,3].map(i=>corner(p,i)),0x39494e)
 }
 for(let k=1;k<path.length;k++){
  const a=path[k-1],b=path[k],dx=b[0]-a[0],dz=b[2]-a[2]
  const at=t=>a.map((v,i)=>v+(b[i]-v)*t)
  beam(a,b,.002,.121,.096)
  beam(a,b,.227,.256,.023)
  beam(a,b,1.044,1.105,.034)
  const count=Math.ceil(Math.hypot(dx,dz)/.135)
  for(let j=0;j<count+(k===path.length-1?1:0);j++){
   const thick=j===0||j===count,f=(thick?.026:.009)/Math.hypot(dx,dz)
   beam(at(j/count-f),at(j/count+f),thick?.09:.244,1.06,thick?.026:.01)
  }
  ctx.block((a[0]+b[0])/2,(a[2]+b[2])/2,Math.hypot(dx,dz),.18,1.12,Math.atan2(-dz,dx))
 }
}

// Patch the broken asphalt at the two ends of the unmarked side-street
// crossing, 673354577. Keep the carriageway camber and continue its surface.
function sideStreet(ctx,quad,walk) {
 const station=(s,u)=>{
  const d=s-572
  return [11.44-.73*d+.684*u,22.847+.029*u-.002*d,1271.88-.684*d-.73*u,u/2.15,d/2.15]
 }
 for(const [a,b] of [[566.4,571.5],[571.5,577.4]]){
  const pts=[station(a,-1.27),station(a,1.35),station(b,1.35),station(b,-1.27)]
  quad(walk,...pts,0x757575)
  ctx.footway.quad(...pts)
  for(let i=0;i<4;i++){
   if((i===3&&a>570)||(i===1&&b<575))continue
   const c=pts[i],d=pts[(i+1)%4],low=p=>[p[0],p[1]-.36,p[2],p[3],p[4]+.2]
   quad(walk,c,d,low(d),low(c),0x635f5b)
  }
 }
}

export function eastSidewalk({ctx,quad,stone,kerb,tactile,grate,walk}){
 sideStreet(ctx,quad,walk)
 const point=(r,u,h=0,uv=0,tile=2)=>{
  const [s,x,z,nx,nz,l,b,y,Y]=r
  return [x+u*nx,y+(Y-y)*(u-l)/(b-l)+h,z+u*nz,uv,s/tile]
 }
 const bands=(r,offset)=>offset<0?r[6]+offset:r[5]+offset
 for(let i=1;i<east.length;i++){
  const a=east[i-1],b=east[i],s=(a[0]+b[0])*.5
  const belt=(mat,tint,start,end,h=0,H=h,tile=2,u=0,v=.5)=>{
    const edge=(r,o,y,w)=>point(r,bands(r,o),y,w,tile)
    const ps=[edge(a,start,h,u),edge(a,end,H,v),edge(b,end,H,v),edge(b,start,h,u)]
    quad(mat,...ps,tint)
    if(start!==end)ctx.footway.quad(...ps)
  }
  // Granite kerb, sawn bevel and drainage strip. The rear return extends
  // down behind the pavement to avoid daylight under the walkway on slopes.
  belt(kerb,0x85847d,0,0,-.83,-.014,2,.96,.5)
  belt(kerb,0xc1bdb0,0,.022,-.014,.006,2,.44,.5)
  belt(kerb,0xbdb9af,.022,.206,.006,.003)
  belt(stone,0x887f76,.206,.337,.003,0,1.06,0,.125)
  const paved=s<39||s>212
  const width=(a[6]-a[5]+b[6]-b[5])/2-.477
  belt(paved?stone:walk,paved?0xb1aba0:0x838282,.337,-.14,0,0,paved?2.4:2.1,0,paved?.8:width/2.1)
  belt(kerb,0x98968e,-.14,-.001,0,.005)
  belt(kerb,0x797772,-.001,-.001,.005,-1.35,2,.5,.96)
  const crossing=[12.4,44.2,103.5].some(t=>Math.abs(s-t)<1.42)
  if(crossing)belt(tactile,0xd5bd81,.21,.81,.012,.012,.6,0,1)
  if([28,65,94,134,164,199,228].includes(a[0]))
    quad(grate,point(a,a[5]+.24,.01,0).fill(0,4),point(a,a[5]+.62,.01,1).fill(0,4),
      point(b,b[5]+.62,.01,1).fill(1,4),point(b,b[5]+.24,.01,0).fill(1,4),0x737575)
 }
 for(const r of [east[0],east.at(-1)]){
   const a=r[5],b=r[6]
   quad(kerb,point(r,a),point(r,b,0,.5),point(r,b,-.8,.9),point(r,a,-.8,.5),0x817e77)
 }
}
