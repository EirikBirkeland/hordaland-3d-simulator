import * as T from '../../vendor/three/three.module.js'
import {build as lunde} from './lunde.js'
import {build as pil} from './pil.js'
import {build as krabbe} from './krabbe.js'
import {build as dyp} from './dyp.js'
import {build as skate} from './skate.js'
import {pilot} from './pilot.js'

export const fleet=[
 {id:'lunde',name:'Lunde',role:'Panoramic observation',build:lunde,speed:2.6,turn:1.68,rise:1.45},
 {id:'pil',name:'Pil',role:'Fast survey glider',build:pil,speed:5.2,turn:.94,rise:1.64},
 {id:'krabbe',name:'Krabbe',role:'Seabed inspection',build:krabbe,speed:1.85,turn:1.88,rise:1.16},
 {id:'dyp',name:'Dyp',role:'Deep descent',build:dyp,speed:2.25,turn:1.2,rise:3.15},
 {id:'skate',name:'Skate',role:'Wide hydrofoil',build:skate,speed:4.25,turn:1.33,rise:1.76}
]

export function crew(spec){
 const {group,seat}=spec.build()
 const operator=pilot()
 operator.position.fromArray(seat)
 operator.name='Pilot'
 group.add(operator)
 group.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(group,true)
 const size=bounds.getSize(new T.Vector3())
 return {group,seat,operator,bounds,width:size.x,height:size.y,length:size.z}
}

// Collapse hundreds of fittings into one indexed mesh per surface class.
// Input colours and normals are kept in linear space in the vessel's frame.
export function batch(root,key){
 root.updateMatrixWorld(true)
 const batches=new Map(),v=new T.Vector3(),nm=new T.Matrix3()
 root.traverseVisible(obj=>{
  if(!obj.isMesh)return
  const label=key(obj)
  if(!batches.has(label))batches.set(label,{meshes:[],nv:0,ni:0})
  const b=batches.get(label),g=obj.geometry,n=g.attributes.position.count
  b.meshes.push(obj);b.nv+=n;b.ni+=g.index?.count??n
 })
 const output=[]
 for(const [label,{meshes,nv,ni}] of batches){
  const geometry=new T.BufferGeometry(),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni)
  function attr(name){
   const arr=new T.BufferAttribute(new Float32Array(nv*3),3)
   geometry.setAttribute(name,arr)
   return arr
  }
  const p=attr('position'),n=attr('normal'),c=attr('color'),coat=attr('finish')
  let offset=0,base=0
  for(const obj of meshes){
   const g=obj.geometry,m=obj.material,world=obj.matrixWorld
   if(!g.attributes.normal)g.computeVertexNormals()
   const a=g.attributes,rgb=m.vertexColors&&a.color,light=m.isMeshBasicMaterial?1:m.emissive?Math.max(m.emissive.r,m.emissive.g,m.emissive.b):0
   nm.getNormalMatrix(world)
   for(let i=0;i<a.position.count;i++){
    const j=base+i
    v.fromBufferAttribute(a.position,i).applyMatrix4(world)
    p.setXYZ(j,v.x,v.y,v.z)
    v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm)
    n.setXYZ(j,v.x,v.y,v.z)
    c.setXYZ(j,m.color.r*(rgb?rgb.getX(i):1),m.color.g*(rgb?rgb.getY(i):1),m.color.b*(rgb?rgb.getZ(i):1))
    coat.setXYZ(j,m.roughness??.3,m.metalness??0,light)
   }
   const swap=(world.determinant()<0)!==(m.side===T.BackSide)
   const count=g.index?.count??a.position.count
   for(let i=0;i<count;i++){
    const j=swap?i+(i%3===0?1:i%3===1?-1:0):i
    idx[offset++]=base+(g.index?g.index.getX(j):j)
   }
   base+=a.position.count
  }
  // The counter tapers to a line and some shell panels meet at a pole.
  // Drop collapsed faces and reconstruct the normal of a pinched corner
  // from its first usable triangle before shipping the glTF.
  let used=0
  const a=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3()
  for(let i=0;i<idx.length;i+=3){
   const j=idx[i],k=idx[i+1],l=idx[i+2]
   a.fromBufferAttribute(p,j)
   ab.fromBufferAttribute(p,k).sub(a)
   ac.fromBufferAttribute(p,l).sub(a)
   ab.cross(ac)
   if(ab.lengthSq()<1e-23)continue
   for(let q=i;q<i+3;q++){
    const u=idx[q]
    if(!n.getX(u)&&!n.getY(u)&&!n.getZ(u)){
     ab.normalize()
     n.setXYZ(u,ab.x,ab.y,ab.z)
    }
    idx[used++]=u
   }
  }
  // UV seams and removed faces can leave unreferenced vertices.
  for(let i=0;i<nv;i++)if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,1,0)
  geometry.setIndex(new T.BufferAttribute(idx.subarray(0,used),1))
  output.push({label,geometry,material:meshes[0].material})
 }
 return output
}
