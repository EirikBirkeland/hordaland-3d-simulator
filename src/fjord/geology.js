import {tideGarden} from './geology/skerry.js'
import {tidalShelters} from './colonies/tidal.js'
import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {details} from './geology/details.js'
import {relief} from './geology/relief.js'
import {shells} from './geology/shells.js'
import {growth} from './geology/growth.js'
import {talus} from './geology/talus.js'
export {geologyGLSL} from './geology/strata.js'

const {min,max,sin,cos,sqrt,PI}=Math

// Area sampling keeps tiny facets by the veins from attracting an
// implausible share of growth. Tangent frames follow the actual faces,
// including their undersides and the inner walls of open clefts.
function colonise(site,group,attach,rand){
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const n=new T.Vector3(),p=new T.Vector3(),m=new T.Matrix4()
 const sizes=[[.04,.108],[.038,.115],[.024,.079],[.054,.156],[.054,.138],[.056,.164]]
 function scatter(g,transform,density){
  let occupied=false
  const pos=g.attributes.position,q=g.index?.array
  for(let i=0;i<(q?.length??pos.count);i+=3){
   a.fromBufferAttribute(pos,q?q[i]:i)
   b.fromBufferAttribute(pos,q?q[i+1]:i+1)
   c.fromBufferAttribute(pos,q?q[i+2]:i+2)
   if(transform){
    a.applyMatrix4(transform)
    b.applyMatrix4(transform)
    c.applyMatrix4(transform)
   }
   b.sub(a);c.sub(a)
   n.crossVectors(b,c)
   const area=n.length()*.5
   if(area<.000018||area*density<rand())continue
   n.normalize()
   const u=.18+.64*sqrt(rand()),v=.13+.74*rand()
   p.copy(a).addScaledVector(b,u*v).addScaledVector(c,u*(1-v))
   if(p.y<site.floor(p.x,p.z)+.035)continue
   const patch=sin(2.7*p.x+p.z)+cos(3*p.z-2.1*p.y)+.45*sin(p.y*11+p.x*4)
   if(patch<-.32&&rand()<.92)continue
   const light=max(0,1+p.y/32)*(.7+.3*n.y)
   const k=rand()<light*.41?(patch>.61?3:4):
    n.y<.18&&rand()<.61?(rand()<.34?5:2):rand()<.31?2:rand()<.54?1:0
   const [lo,hi]=sizes[k]
   const size=min(lo+(hi-lo)*rand(),sqrt(area)*(transform?8:2.6))
   if(size<lo*.48)continue
   attach(k,p,n,size,rand()*2*PI,k===2?.014:k>=3?.034:.012,(.78+.28*rand())*(.84+.16*n.y))
   occupied=true
  }
  return occupied
 }
 for(const mesh of group.children){
  if(mesh.userData.ledge)scatter(mesh.geometry,null,15)
  if(mesh.isInstancedMesh&&mesh.material.uniforms?.mode?.value===7){
   const hosts=mesh.userData.hasDetails=new Uint8Array(mesh.count)
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m)
    if(m.getMaxScaleOnAxis()>.24)hosts[i]=scatter(mesh.geometry,m,32)
   }
  }
 }
}

// A few holdfasts fall inside a new ledge. Replant them on the nearest
// available terrain, keeping the specimen's scale and local orientation.
function uncover(animals,site,bed,clear,ao){
 const rot=new T.Quaternion(),q=new T.Quaternion(),s=new T.Vector3()
 for(const a of animals?.items??[]){
  const plant=a.kind==='kelp'||a.kind==='wrack'
  if(a.move)continue
  if(plant?clear(a.pos.x,a.pos.z,.01,1.18):bed(a.pos.x,a.pos.z)<=a.pos.y+.006)continue
  // A new Duesund cliff can cover several metres of the original slope.
  for(let j=1;j<(site.index===1?3200:350);j++){
   const r=.23*sqrt(j),x=a.pos.x+r*cos(j*2.4),z=a.pos.z+r*sin(j*2.4)
   if(plant&&site.index===0&&Math.abs(x)<1.2&&z<5.8&&z>-.65)continue
   if(plant&&site.index===1&&((x-36)**2+(z+38)**2<2.27**2||(x-34.5)**2+(z+36.5)**2<.54**2))continue
   if(max(Math.abs(x),Math.abs(z))>49.65||!clear(x,z,.1,1.18))continue
   const old=site.normal(a.pos.x,a.pos.z),n=site.normal(x,z)
   a.mat.decompose(a.pos,q,s)
   rot.setFromUnitVectors(old,n).multiply(q)
   a.pos.set(x,site.floor(x,z),z)
   a.mat.compose(a.pos,rot,s)
   ao.shade(x,z,.15+a.size*a.scale*.45,.5)
   break
  }
 }
}

export function geology({site,group,rocks,water,ao,animals}){
 const stone=water.material(7),shell=water.material(0)
 const {bed,clear,shelf}=relief({site,group,rocks,material:stone,ao,rand:random(917)})
 uncover(animals,site,bed,clear,ao)
 tideGarden({animals,bed,site,geometry:shelf})
 shelf.userData.shelters=tidalShelters(shelf,bed,animals,random(46053+site.index))
 const {layer,finish}=details(group,random(31457))
 colonise(site,group,layer(growth(random(42341)),shell),random(6146))
 const p=new T.Vector3(),normal=new T.Vector3()
 function scatter(shapes,material,reach){
  const place=layer(shapes,material,reach)
  return (k,x,z,size,yaw,sink=0,tint=1)=>{
   p.set(x,site.floor(x,z),z)
   // A tiny valve may be entirely on one side of a chart triangle edge.
   // Measure its own footprint to keep the lip in contact with the sand.
   const h=.24*size
   normal.set(site.floor(x-h,z)-site.floor(x+h,z),2*h,
              site.floor(x,z-h)-site.floor(x,z+h)).normalize()
   place(k,p,normal,size,yaw,sink,tint)
   if(size>.036)ao.shade(x,z,.034+size*.72,min(.48,size*3.8))
  }
 }
 const valves=shells(random(3821))
 valves.place=scatter(valves,shell)
 const hotspots=site.index===0?[[0,3],[-27,26],[-24,22],[-28,40],[33,-22]]:
  [[36,-38],[32,-33],[7,4],[10.7,2.37],[-34,37],[-35.5,30],[-17,-29],[-22,-27]]
 talus({site,rand:random(2313),pebbles:g=>scatter(g,stone,78),shells:valves,clear,hotspots,ao})
 return {bed,update:finish()}
}
