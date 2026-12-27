import * as mercury from './models/mercury.js'
import {fauna} from './models/fauna.js'
import {profiles} from './species/index.js'
import * as T from '../vendor/three/three.module.js'
import * as anemones from './models/anemones.js'
import * as benthos from './models/benthos.js'
import * as bivalves from './models/bivalves.js'
import * as bottomfish from './models/bottomfish.js'
import * as cold from './models/cold.js'
import * as corals from './models/corals.js'
import * as decapods from './models/decapods.js'
import * as deepfish from './models/deepfish.js'
import * as dolphins from './models/dolphins.js'
import * as eels from './models/eels.js'
import * as feather from './models/feather.js'
import * as gadoids from './models/gadoids.js'
import * as jelly from './models/jelly.js'
import * as kelp from './models/kelp.js'
import * as lemon from './models/lemon.js'
import * as littoral from './models/littoral.js'
import * as mammals from './models/mammals.js'
import * as medusa from './models/medusa.js'
import * as octopus from './models/octopus.js'
import * as pelagic from './models/pelagic.js'
import * as prawns from './models/prawns.js'
import * as shells from './models/shells.js'
import * as silvers from './models/silvers.js'
import * as skate from './models/skate.js'
import * as spidercrabs from './models/spidercrabs.js'
import * as squat from './models/squat.js'
import * as stars from './models/stars.js'
import * as troll from './models/troll.js'
import * as twilight from './models/twilight.js'
import * as whales from './models/whales.js'
import * as wrack from './models/wrack.js'
import * as wrasse from './models/wrasse.js'
const types={mercury,anemones,benthos,bivalves,bottomfish,cold,corals,decapods,deepfish,dolphins,eels,feather,gadoids,jelly,kelp,lemon,littoral,mammals,medusa,octopus,pelagic,prawns,shells,silvers,skate,spidercrabs,squat,stars,troll,twilight,whales,wrack,wrasse}
const mapping=new Map()
for(const [family,module] of Object.entries(types))for(const id of module.ids)mapping.set(id,{family,build:module.build})
for(const [id,family,build] of fauna)mapping.set(id,{family,build})
export const ids=[...mapping.keys()]
export const family=id=>mapping.get(id)?.family
export const build=(id,level='high')=>{
 const root=mapping.get(id).build(id,level)
 profiles[id]?.refine?.(root,level,T)
 return root
}
export const levels=['master','high','medium','low']
export function rangeFor(id){
 const kind=family(id)
 if(kind==='mercury')return 85
 return kind==='whales'||id==='minke'||id==='orca'||id==='basking-shark'?125:50
}
export function levelAt(id,distance,near='high'){
 if(distance>rangeFor(id))return null
 if(family(id)==='mercury')return distance<22?near:distance<38&&near!=='low'?'medium':'low'
 return distance<10?near:'low'
}
const cache=new Map()
export function asset(id,level='high'){
 const key=id+'/'+level
 if(cache.has(key))return cache.get(key)
 const group=build(id,level), f=family(id),size=group.userData.size
 group.updateMatrixWorld(true)
 const parts=[]
 group.traverse(obj=>{
  if(!obj.isMesh)return
  const g=obj.geometry.clone().applyMatrix4(obj.matrixWorld)
  const attr=g.attributes,n=attr.position.count
  if(!attr.normal)g.computeVertexNormals()
  if(!attr.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3).fill(1),3))
  if(!attr.glow)g.setAttribute('glow',new T.Float32BufferAttribute(new Float32Array(n),1))
  if(obj.material.color)for(let i=0;i<n;i++){
   const c=obj.material.color,a=attr.color
   a.setXYZ(i,c.r*a.getX(i),c.g*a.getY(i),c.b*a.getZ(i))
  }
  parts.push({geometry:g,material:obj.material,name:obj.name})
 })
 const a={size,parts,clearance:group.userData.clearance,family:f,triangles:parts.reduce((n,{geometry:g})=>n+(g.index?.count||g.attributes.position.count)/3,0)}
 if(level!=='master')cache.set(key,a)
 return a
}
