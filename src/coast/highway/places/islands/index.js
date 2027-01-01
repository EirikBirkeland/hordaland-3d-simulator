// Keeping the thousands of smaller buildings instanced leaves the bespoke
// geometry budget for landmarks and harbour frontage.
import * as T from '../../../../../vendor/three/three.module.js'
import {batch} from '../../../village/batch.js'
import {villageMaterial} from '../../../village/finishes.js'
import {bergenClear} from '../bergen/index.js'
import {airport,airportClear} from '../bergen-city/airport.js'
import {southRoads} from '../masfjordnes/land.js'
import {hamletClear} from '../austfjord/hamlets.js'
import {sotra} from './sotra.js'
import {osteroy} from './osteroy.js'
import {city} from './city.js'
import {askoy} from './askoy.js'
import {alver} from './alver.js'
import {radoy} from './radoy.js'
import {mongstad} from './mongstad.js'
import {harbours} from './harbours.js'
import {outlines} from './outlines.js'
import {template} from './template.js'

const {floor,sin,cos,abs,min,max,hypot}=Math
const key=(x,z)=>floor(x/64)+4096*floor(z/64)
function index(grid,x,z,rx,rz,item){
 for(let j=floor((z-rz)/64);j<=floor((z+rz)/64);j++)
  for(let i=floor((x-rx)/64);i<=floor((x+rx)/64);i++){
   const k=i+4096*j
   let cell=grid.get(k)
   if(!cell)grid.set(k,cell=[])
   cell.push(item)
  }
}

// Ordinary houses query a single padded cell. A hall, stadium or factory
// can extend across several blocks and must check their streets too.
function nearby(grid,x,z,r){
 if(r<=15)return grid.get(key(x,z))
 const hits=new Set()
 for(let j=floor((z-r)/64);j<=floor((z+r)/64);j++)
  for(let i=floor((x-r)/64);i<=floor((x+r)/64);i++){
   const cell=grid.get(i+4096*j)
   if(cell)for(const p of cell)hits.add(p)
  }
 return hits
}

function layout(g,roads,height,existing,covered){
 const ways=new Map(),yards=new Map()
 // Index scalar offsets instead of retaining one object per road segment.
 // A typed staging buffer is released as soon as the last lot is placed.
 let data=new Float32Array(6*roads.reduce((n,r)=>n+r.points.length,0)),used=0
 for(const road of roads){
  const {points,w,flags,halfWidths}=road
  for(let i=1;i<points.length;i++){
   if(flags?.[i-1]===1&&flags[i-2]===1&&flags[i]===1)continue
   const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z
   const r=max(halfWidths?.[i-1]??w/2,halfWidths?.[i]??w/2)
   index(ways,(x+u)*.5,(z+v)*.5,abs(dx)*.5+r+17,abs(dz)*.5+r+17,used)
   data[used++]=x;data[used++]=z;data[used++]=dx;data[used++]=dz
   data[used++]=r;data[used++]=1/(dx*dx+dz*dz||1)
  }
 }
 for(const {x,z,w,d,yaw,r} of existing){
  index(yards,x,z,r+16,r+16,{x,z,a:w/2,b:d/2,c:cos(yaw),s:sin(yaw),rad:r})
 }
 function clearance(x,z){
  let margin=Infinity
  const local=ways.get(key(x,z))
  if(local)for(const i of local){
   const u=x-data[i],v=z-data[i+1],dx=data[i+2],dz=data[i+3]
   const t=max(0,min(1,(u*dx+v*dz)*data[i+5]))
   margin=min(margin,Math.sqrt((u-t*dx)**2+(v-t*dz)**2)-data[i+4])
  }
  return margin
 }
 function cleared(x,z){
  if(airportClear(x,z))return true
  const local=yards.get(key(x,z))
  if(local)for(const p of local){
   const u=x-p.x,v=z-p.z
   if(abs(p.c*u-p.s*v)<p.a+3&&abs(p.s*u+p.c*v)<p.b+3)return true
  }
  return false
 }
 // Separating-axis checks keep shaded façades clear of adjacent houses.
 // For roads the candidates are capsules around each paved segment.
 function place(x,z,w,d,yaw,shore,landmark,scale=1){
  if(covered?.(x,z)||airportClear(x,z)||bergenClear(x,z)||hamletClear(x,z))return
  const a=w*.5*scale,b=d*.5*scale,rad=hypot(a,b),c=cos(yaw),s=sin(yaw)
  const street=nearby(ways,x,z,rad)
  if(street)for(const i of street){
   const u=data[i]-x,v=data[i+1]-z,dx=data[i+2],dz=data[i+3],r=data[i+4]+1.3
   const t=max(0,min(1,-(u*dx+v*dz)*data[i+5]))
   if((u+t*dx)**2+(v+t*dz)**2>(rad+r)**2)continue
   const du=c*dx-s*dz,dv=s*dx+c*dz
   const ox=c*u-s*v,oz=s*u+c*v
   if(abs(ox+du*.5)>a+r+abs(du)*.5||abs(oz+dv*.5)>b+r+abs(dv)*.5)continue
   if(abs(ox*dv-oz*du)<=abs(dv)*(a+r)+abs(du)*(b+r))return
  }
  const local=nearby(yards,x,z,rad)
  if(local)for(const p of local){
   const u=x-p.x,v=z-p.z
   if(u*u+v*v>(p.rad+rad+1)**2)continue
   const l=abs(p.c*c+p.s*s),m=abs(p.c*s-p.s*c)
   if(abs(c*u-s*v)>a+p.a*l+p.b*m+.25||abs(s*u+c*v)>b+p.b*l+p.a*m+.25)continue
   if(abs(p.c*u-p.s*v)>p.a+a*l+b*m+.25||abs(p.s*u+p.c*v)>p.b+b*l+a*m+.25)continue
   return
  }
  const center=height(x,z)
  if(!(center>=(shore ? .55 : .8)))return
  let lo=center,hi=center
  for(const i of [-a,a])for(const j of [-b,b]){
   const y=height(x+i*c+j*s,z-i*s+j*c)
   lo=min(y,lo);hi=max(y,hi)
  }
  if(!(lo>=(shore?-1.5:-.3))||hi-lo>(landmark?min(10,3.6+.09*w):4.35))return
  const spot={x,z,y:hi+.2,low:lo-hi-.2,a,b,c,s,rad,yaw}
  // The origin of a future test lot can lie one half-diagonal outside
  // this house. Keep the search radius bounded on dense city blocks.
  const reach=rad+16
  index(yards,x,z,reach,reach,spot)
  return spot
 }
 function lot(x,z,w,d,yaw=0,radius=80){
  for(let i=0;i<=Math.ceil(radius*radius/21);i++){
   const r=Math.sqrt(i*21),t=i*2.399963
   const p=place(x+r*cos(t),z+r*sin(t),w,d,yaw,radius===0,true)
   if(!p)continue
   const f=g.local(p.x,p.y,p.z,yaw)
   f.low=p.low
   return f
  }
 }
 return {lot,place,clearance,cleared,finish(){ways.clear();data=null}}
}

const colors=[0xffffff,0xfff8ea,0xdab995,0xbfc4c1,0xfffbef,0xd6d4ca,0xeddbbd,0xfff6ea]
function streets(ctx,plan){
 const cells=new Map()
 // One fixed-size record per footprint, decoded once without creating
 // a nested array for every house and boathouse across Hordaland.
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(outlines):Uint8Array.from(atob(outlines),c=>c.charCodeAt(0))
 const records=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 for(let i=0;i<records.byteLength;i+=16){
  const x=records.getInt32(i,true),z=records.getInt32(i+4,true)
  const w=records.getUint16(i+8,true),d=records.getUint16(i+10,true)
  const angle=records.getInt16(i+12,true),code=bytes[i+14],seed=bytes[i+15]
  const kind=code%10,floors=floor(code/10)
  // Mapped widths, heights and roof materials are interpreted at district
  // scale. A slightly reduced footprint leaves lanes between row houses.
  const p=plan.place(x,z,w/10,d/10,angle/100,kind===2,false,.93)
  if(!p)continue
  const k=kind+8*(floor(x/2304)+1024*floor(z/2304))
  if(!cells.has(k))cells.set(k,{kind,rows:[]})
  const storeys=kind===3?min(2.7,max(.72,(floors||3+seed%3)/4)):kind===4&&floors>2?min(3.5,floors*.48):1
  cells.get(k).rows.push({p,seed,scale:storeys*(.93+.02*(seed%8))})
 }
 const geometries=new Map(),groups=[]
 const mat=villageMaterial(),transform=new T.Matrix4(),tint=new T.Color()
 for(const {kind,rows} of cells.values()){
  if(!geometries.has(kind))geometries.set(kind,[template(kind),template(kind,true)])
  const [close,distant]=geometries.get(kind)
  const mesh=new T.InstancedMesh(close,mat,rows.length)
  mesh.name='Hordaland · mapped buildings'
  mesh.castShadow=mesh.receiveShadow=true
  for(let i=0;i<rows.length;i++){
   const {p,seed,scale}=rows[i]
   const sx=p.a/6,sz=p.b/4
   transform.set(p.c*sx,0,p.s*sz,p.x,0,max(scale,-p.low/5),0,p.y,-p.s*sx,0,p.c*sz,p.z,0,0,0,1)
   mesh.setMatrixAt(i,transform)
   mesh.setColorAt(i,tint.setHex(colors[seed%colors.length]))
  }
  mesh.computeBoundingSphere()
  // Both ranges share one instance buffer. Keep façades while riding and
  // use the same silhouette without fittings from a fast aircraft.
  const skyline=new T.InstancedMesh(distant,mat,0)
  skyline.name=mesh.name+' · skyline'
  skyline.instanceMatrix=mesh.instanceMatrix
  skyline.instanceColor=mesh.instanceColor
  skyline.count=mesh.count
  skyline.boundingSphere=mesh.boundingSphere
  skyline.receiveShadow=true
  mesh.matrixAutoUpdate=skyline.matrixAutoUpdate=false
  ctx.coast.add(mesh,skyline)
  groups.push({mesh,skyline})
 }
 const last=new T.Vector3(Infinity,0,0)
 let unlimited
 return ({camera,fullRange})=>{
  const pos=camera.position
  // Tile cutoffs are measured in kilometres. Between changes, the normal
  // per-frame frustum check still handles fast pans and aircraft turns.
  if(unlimited===fullRange&&last.distanceToSquared(pos)<100)return
  last.copy(pos)
  unlimited=fullRange
  for(const {mesh,skyline} of groups){
   const {center,radius}=mesh.boundingSphere
   const d2=center.distanceToSquared(pos)
   mesh.visible=d2<(radius+780)**2
   skyline.visible=!mesh.visible&&(fullRange||d2<(radius+6200)**2)
   mesh.castShadow=d2<(radius+240)**2
  }
 }
}

export function islandScenery(ctx,roads,height,pins){
 const {g,finish,update}=batch(ctx)
 const plan=layout(g.near(4900),roads.concat(southRoads),height,ctx.highwayBuildings??[],ctx.bergen?.contains)
 const airfield=airport(ctx,roads,height,plan.clearance)
 const site={g,height,pins,...plan}
 sotra(site)
 osteroy(site)
 city(site)
 askoy(site)
 alver(site)
 radoy(site)
 mongstad(site)
 harbours(site)
 finish()
 const buildings=streets(ctx,plan)
 plan.finish()
 return {cleared:plan.cleared,update(frame){
  update(frame)
  buildings(frame)
  airfield.update(frame)
 }}
}
