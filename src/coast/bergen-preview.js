import {prepareBergen} from './bergen-warm.js'
import * as T from '../../vendor/three/three.module.js'

// Local linearization of Bergen's EPSG:25833 grid at (-31245,6733298)
// into Vestland's east/south chart. Match the two waterline datums.
const chart=new T.Matrix4().set(
 .973490159,0,.144055256,2059.34406,
 0,1,0,-.15,
 -.145939009,0,.986220663,47298.68736,
 0,0,0,1)
const inverse=chart.clone().invert(),e=inverse.elements
const east=(x,z)=>e[0]*x+e[8]*z+e[12]
const south=(x,z)=>e[2]*x+e[10]*z+e[14]
function edge(x,z){
 const u=east(x,z),v=south(x,z)
 return Math.min(2950-Math.abs(u),2950+v,5200-v)
}
export function contains(x,z){
 return z>43800&&z<52900&&edge(x,z)>0
}

function clearRegion(coast,ground){
 // Tiles share position data with the regional elevation lookup. Move
 // only the render copy below the stitched surface, keeping its indices.
 const lowered=new Map(),sphere=new T.Sphere()
 coast.updateMatrixWorld(true)
 coast.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.material?.uniforms?.coastline)return
  const g=o.geometry,p=g.attributes.position
  if(!p||p.itemSize!==3)return
  if(!g.boundingSphere)g.computeBoundingSphere()
  sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
  if(edge(sphere.center.x,sphere.center.z)<-sphere.radius*1.03)return
  if(o.name==='Hordaland · road terrain'){
   if(!lowered.has(p)){
    const render=p.clone()
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getZ(i),d=edge(x,z)
     if(d>0)render.setY(i,Math.min(p.getY(i),ground(x,z))-Math.min(80,d))
    }
    lowered.set(p,render)
   }
   g.setAttribute('position',lowered.get(p))
   return
  }
  // Only world-space survey batches. Keep the host's vehicles, movable
  // props and water. Degenerate covered triangles to retain draw groups.
  if(!o.matrixWorld.equals(identity))return
  const idx=g.index?.array,n=idx?.length??p.count
  let out
  for(let i=0;i<n-2;i+=3){
   const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
   const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   if(z<43800||!contains((p.getX(a)+p.getX(b)+p.getX(c))/3,z))continue
   out??=idx?idx.slice():Uint32Array.from({length:n},(_,j)=>j)
   out[i+1]=out[i+2]=a
  }
  if(out)g.setIndex(new T.BufferAttribute(out,1))
 })
}
const identity=new T.Matrix4()

// Index just the solid road strips and the rail centrelines, independent
// of camera culling. Each query visits only its local 8 m cell.
function bridgeContacts({motorway,rails}){
 const cells=new Map()
 const key=(i,j)=>i*65536+j
 const cell=x=>Math.floor(x/8)
 function add(points,kind,pad){
  const x=points.map(p=>p[0]),z=points.map(p=>p[2])
  for(let i=cell(Math.min(...x)-pad);i<=cell(Math.max(...x)+pad);i++)
   for(let j=cell(Math.min(...z)-pad);j<=cell(Math.max(...z)+pad);j++){
    const k=key(i,j)
    if(!cells.has(k))cells.set(k,{rails:[],road:[]})
    cells.get(k)[kind].push(points)
   }
 }
 for(const tri of motorway)add(tri,'road',0)
 for(const rail of rails)add(rail,'rails',.5)
 const at=(x,z)=>cells.get(key(cell(x),cell(z)))
 function blocked(x,z,y){
  const c=at(x,z)
  if(!c)return false
  for(const [a,b] of c.rails){
   const dx=b[0]-a[0],dz=b[2]-a[2],u=x-a[0],v=z-a[2]
   const t=T.MathUtils.clamp((u*dx+v*dz)/(dx*dx+dz*dz||1),0,1)
   const h=y-T.MathUtils.lerp(a[1],b[1],t)
   if(h>-.65&&h<1.2&&(u-dx*t)**2+(v-dz*t)**2<.42**2)return true
  }
  return false
 }
 function height(x,z){
  const c=at(x,z)
  if(!c)return
  for(const [a,b,d] of c.road){
   const u=b[0]-a[0],v=b[2]-a[2],p=d[0]-a[0],q=d[2]-a[2],det=u*q-v*p
   if(Math.abs(det)<1e-8)continue
   const s=((x-a[0])*q-(z-a[2])*p)/det,t=((z-a[2])*u-(x-a[0])*v)/det
   if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001)return a[1]+s*(b[1]-a[1])+t*(d[1]-a[1])
  }
 }
 return {height,blocked}
}

export async function loadBergen(ctx){
 const url='/public/bergen-preview/scene.js'
 const {buildCity}=await import(url)
 const group=new T.Group(),eye=new T.Vector3(),point=new T.Vector3()
 const regional=ctx.highway.height
 group.name='Bergen · geometry experiment'
 const city=await buildCity(group,ctx.renderer,(x,z,h,d)=>{
  point.set(x,h,z).applyMatrix4(chart)
  return T.MathUtils.lerp(regional(point.x,point.z)+.15,h,T.MathUtils.smoothstep(d,0,70))
 })
 group.matrixAutoUpdate=false
 group.matrix.copy(chart)
 group.matrixWorldNeedsUpdate=true
 ctx.highway.height=(x,z)=>contains(x,z)?city.groundAt(east(x,z),south(x,z))-.15:regional(x,z)
 // Retain the upper and lower carriageways separately at Nygårdsbroene.
 const bridges=[]
 group.traverse(o=>{
  const data=o.userData.rideBridge
  if(!data)return
  bridges.push(bridgeContacts(data))
  delete o.userData.rideBridge
 })
 ctx.highway.rideBarrier=(x,z,y)=>{
  if(!contains(x,z))return false
  const u=east(x,z),v=south(x,z)
  return bridges.some(b=>b.blocked(u,v,y+.15))
 }
 // The regional roads below are hidden. Use the same layers as Bergen's
 // pedestrian controller plus the actual road and bridge triangles.
 ctx.highway.rideHeight=(x,z,level)=>{
  if(!contains(x,z))return
  const u=east(x,z),v=south(x,z),feet=level==null?Infinity:level+.15
  const passage=city.passageAt(u,v,feet)
  if(passage!=null)return passage-.15
  let y=Math.max(city.groundAt(u,v),city.roadAt(u,v)??-Infinity,
   city.platformAt(u,v)??-Infinity,city.slabAt(u,v)??-Infinity)
  // Match Bergen's 68 cm deck capture tolerance. A rider below an
  // overpass stays below it. An unqualified map spawn can pick the deck.
  const deck=city.bridgeAt(u,v)
  if(deck!=null&&feet>=deck-.68)y=Math.max(y,deck)
  if(Number.isFinite(feet)){
   const layer=city.deckAt(u,v,feet)
   if(layer!=null&&feet>=layer-.68)y=Math.max(y,layer)
  }
  for(const b of bridges){
   const asphalt=b.height(u,v)
   if(asphalt!=null&&feet>=asphalt-.68)return asphalt-.15
  }
  return y-.15
 }
 clearRegion(ctx.coast,ctx.highway.height)
 ctx.coast.add(group)
 const stopWarm=prepareBergen(ctx,group)
 function view(id,name,x,y,z,tx,ty,tz){
  const pos=new T.Vector3(x,y,z).applyMatrix4(chart)
  const aim=new T.Vector3(tx,ty,tz).applyMatrix4(chart).sub(pos).normalize()
  ctx.spots.push({id,name,x:pos.x,y:pos.y,z:pos.z,heading:T.MathUtils.radToDeg(Math.atan2(aim.x,-aim.z)),tilt:T.MathUtils.radToDeg(Math.asin(aim.y))})
 }
 view('danmarksplass','Danmarksplass',20,95,1170,-175,16,1116)
 view('bergen','Bergen · Torgallmenningen',-660,105,-908,-750,7,-1050)
 return {update({camera}){
  eye.copy(camera.position).applyMatrix4(inverse)
  const range=Math.min(camera.far,5000)
  group.visible=edge(camera.position.x,camera.position.z)>-range
  if(!group.visible)return
  // Reserve depth precision for the close-spaced layers on roofs and roads
  // on aerial views. Keep the normal near plane when walking or piloting.
  if(!camera.userData.flightNear&&contains(camera.position.x,camera.position.z)){
   const altitude=eye.y-city.groundAt(eye.x,eye.z)
   if(altitude>12){
    camera.near=Math.min(1.5,altitude*.015)
    camera.updateProjectionMatrix()
   }
  }
  city.update(eye,range,camera)
 },dispose(){stopWarm();city.dispose()}}
}
