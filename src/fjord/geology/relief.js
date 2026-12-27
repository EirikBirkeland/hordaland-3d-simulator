import {skerry} from './skerry.js'
import * as T from '../../../vendor/three/three.module.js'
import {ledges} from './ledges.js'
import {cliffs} from './cliffs.js'

const {min,max,floor}=Math
const key=(x,z)=>x*1024+z

// Store the upper faces of the actual slabs in 25 cm columns. A vertical
// clearance test then costs a few barycentric evaluations near exposed
// rock and one lookup elsewhere. The chart height field stays untouched.
export function surface(meshes,overhangs=[]){
 const bins=new Map()
 const all=meshes.concat(overhangs)
 const reserve=all.reduce((n,g)=>n+(g.index?.count??g.attributes.position.count)/3,0)
 const faces=new Float64Array(9*reserve)
 let count=0,cut=Infinity
 for(const g of all){
  if(g===overhangs[0])cut=count
  const p=g.attributes.position.array,q=g.index?.array
  for(let i=0;i<(q?.length??p.length/3);i+=3){
   const a=3*(q?q[i]:i),b=3*(q?q[i+1]:i+1),c=3*(q?q[i+2]:i+2)
   const x=p[a],z=p[a+2],u=p[b]-x,v=p[b+2]-z,s=p[c]-x,t=p[c+2]-z
   const det=u*t-v*s
   if(det>=-1e-11)continue
   const k=count
   faces[k]=x;faces[k+1]=z;faces[k+2]=p[a+1]
   faces[k+3]=t/det;faces[k+4]=-s/det;faces[k+5]=p[b+1]-p[a+1]
   faces[k+6]=-v/det;faces[k+7]=u/det;faces[k+8]=p[c+1]-p[a+1]
   count+=9
   const x1=floor(4*max(x,p[b],p[c])),z1=floor(4*max(z,p[b+2],p[c+2]))
   for(let r=floor(4*min(x,p[b],p[c]));r<=x1;r++)
    for(let j=floor(4*min(z,p[b+2],p[c+2]));j<=z1;j++){
     const h=key(r,j)
     if(!bins.has(h))bins.set(h,[])
     bins.get(h).push(k)
    }
  }
 }
 function sample(x,z,limit){
  const cell=bins.get(key(floor(4*x),floor(4*z)))
  let height=-Infinity
  if(cell)for(let i=0;i<cell.length;i++){
   const k=cell[i]
   if(k>=limit)break
   const dx=x-faces[k],dz=z-faces[k+1]
   const a=dx*faces[k+3]+dz*faces[k+4]
   if(a<0||a>1)continue
   const b=dx*faces[k+6]+dz*faces[k+7]
   if(b>=0&&a+b<=1)height=max(height,faces[k+2]+a*faces[k+5]+b*faces[k+8])
  }
  return height
 }
 // Schools use the whole column. The diver checks the actual faces of
 // the overhangs, so only the first part of each bin acts as a floor.
 return {bed:(x,z)=>sample(x,z,count),base:(x,z)=>sample(x,z,cut)}
}

// Retain per-slab hard edges and vertex colours in each static draw.
function merge(list){
 let nv=0,ni=0
 for(const g of list){
  nv+=g.attributes.position.count
  ni+=g.index?.count??g.attributes.position.count
 }
 const result=new T.BufferGeometry()
 for(const name of ['position','color','normal']){
  const data=new Float32Array(3*nv)
  let offset=0
  for(const g of list){
   const a=g.attributes[name].array
   data.set(a,offset)
   offset+=a.length
  }
  result.setAttribute(name,new T.BufferAttribute(data,3))
 }
 const indices=nv>65534?new Uint32Array(ni):new Uint16Array(ni)
 let index=0,base=0
 for(const g of list){
  const q=g.index?.array
  for(let i=0;i<(q?.length??g.attributes.position.count);i++)indices[index++]=base+(q?q[i]:i)
  base+=g.attributes.position.count
 }
 result.setIndex(new T.BufferAttribute(indices,1))
 result.computeBoundingSphere()
 return result
}

export function relief({site,group,rocks,material,ao,rand}){
 const bins=new Map(),regions=new Map(),all=[]
 const ridge=site.index===1?cliffs(site,ao,merge):null
 for(const rock of rocks){
  const h=key(floor(rock.x/4),floor(rock.z/4))
  if(!bins.has(h))bins.set(h,[])
  bins.get(h).push(rock)
 }
 function bare(x,z,r=0,extent=.7){
  const margin=1.8*extent+r
  for(let i=floor((x-margin)/4);i<=floor((x+margin)/4);i++)
   for(let j=floor((z-margin)/4);j<=floor((z+margin)/4);j++){
    const cell=bins.get(key(i,j))
    if(cell)for(const o of cell)if((x-o.x)**2+(z-o.z)**2<(extent*o.r+r)**2)return false
   }
  return true
 }
 function clear(x,z,r=0){
  return bare(x,z,r)&&!ridge?.reserved(x,z,r)&&
   !site.spots.some(([,a,b])=>(a-x)**2+(b-z)**2<(1+r)**2)
 }
 function add(g){
  g.computeBoundingBox()
  const {x,z}=g.boundingBox.getCenter(new T.Vector3())
  const h=key(floor((x+50)/34),floor((z+50)/34))
  if(!regions.has(h))regions.set(h,[])
  regions.get(h).push(g)
  all.push(g)
 }
 if(site.index===1)ledges({site,rand,ao,add,clear})
 const shelf=skerry(site,ao)
 all.push(shelf)
 const shore=new T.Mesh(shelf,material)
 shore.name=site.title+' · tidal rock'
 shore.userData.ledge=true
 group.add(shore)
 const {bed,base}=surface(all,ridge?.meshes)
 for(const list of regions.values()){
  const mesh=new T.Mesh(merge(list),material)
  mesh.name='Gneiss ledges'
  mesh.userData.ledge=true
  group.add(mesh)
 }
 if(ridge){
  // Separate bounds let the renderer cull entire formations. The same
  // triangles are used for camera collision, growth and picking.
  const walls=ridge.meshes.map(g=>{
   const mesh=new T.Mesh(g,material)
   mesh.name=g.name
   mesh.userData.ledge=mesh.userData.cliff=true
   group.add(mesh)
   return mesh
  })
  const ray=new T.Raycaster()
  function limit(line,distance){
   ray.ray.copy(line)
   ray.far=distance
   return ray.intersectObjects(walls,false)[0]?.distance??distance
  }
  const {spot,spots,constrain}=ridge
  group.userData.caverns={bed:base,spot,spots,constrain,limit}
 }
 return {bed,shelf,clear:(x,z,r,extent)=>bare(x,z,r,extent)&&bed(x,z)<site.floor(x,z)+.005}
}
