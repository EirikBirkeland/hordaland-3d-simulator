import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {heightField,loadSite} from '../src/sites.js'
import {buildTerrain} from '../src/reef.js'
import {waterSystem} from '../src/water.js'
import {terrain} from '../src/coast/terrain/index.js'

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))

function checkHeight(x,z,y,expected){
 if(!(Math.abs(y-expected)<.0001))assert.fail('Height at '+x+', '+z+' was '+y+' m, expected '+expected+' m')
}

test('The Duesund extension preserves the dive square and joins all 200 chart edges exactly once',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({ok:true,json:async()=>json(path)}))
 const {floor}=heightField(json('public/data/duesund.json'))
 const coast=new T.Group(),subsea=new T.Group(),site=await loadSite(1)
 site.extended=true
 const chart=buildTerrain(site),normals=new Map()
 for(const i of new Set(chart.index.array)){
  const {position,normal}=chart.attributes
  const x=position.getX(i),z=position.getZ(i),extent=Math.max(Math.abs(x),Math.abs(z))
  assert.ok(extent<=50,'Chart skirt overlaps the extended seafloor')
  if(extent===50)normals.set(x+','+z,new T.Vector3().fromBufferAttribute(normal,i))
 }
 assert.equal(normals.size,200)
 chart.dispose()
 const field=await terrain({site,coast,subsea,water:waterSystem(),scene:new T.Scene(),
  camera:new T.PerspectiveCamera(),blocks:[],decks:[],spots:[]})
 t.after(()=>field.dispose?.())
 const {height,bounds:[west,north,east,south]}=field

 // Sample both halves of each original two-metre cell and approach each seam from outside.
 for(let z=-50;z<=50;z+=.5)for(let x=-50;x<=50;x+=.5)checkHeight(x,z,height(x,z),floor(x,z))
 const edges=new Set()
 for(const side of [-50,50]){
  const outside=side+Math.sign(side)*1e-6
  for(let p=-50;p<=50;p+=.5){
   checkHeight(outside,p,height(outside,p),floor(side,p))
   checkHeight(p,outside,height(p,outside),floor(p,side))
  }
  for(let p=-50;p<50;p+=2){
   edges.add([side,p,side,p+2].join())
   edges.add([p,side,p+2,side].join())
  }
 }
 function seam(a,b){
  if(Math.max(Math.abs(a.x),Math.abs(a.z))!==50||Math.max(Math.abs(b.x),Math.abs(b.z))!==50)return
  checkHeight(a.x,a.z,a.y,floor(a.x,a.z))
  checkHeight(b.x,b.z,b.y,floor(b.x,b.z))
  const key=[Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)].join()
  assert.ok(edges.delete(key),'Unexpected or repeated chart edge '+key)
 }

 // Evaluate the actual triangles, including tile transforms, independently of the sampler.
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const group of [coast,subsea]){
  let triangles=0
  group.updateMatrixWorld(true)
  group.traverse(mesh=>{
   if(!mesh.userData.coastTerrain)return
   const {index,attributes:{position,normal}}=mesh.geometry
   const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
   const normalMatrix=new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
   function checkNormal(p,i){
    const key=p.x+','+p.z,expected=normals.get(key)
    if(!expected)return
    const n=new T.Vector3().fromBufferAttribute(normal,index?index.getX(i):i).applyNormalMatrix(normalMatrix)
    assert.ok(n.distanceTo(expected)<.00001,'Lighting seam at '+key)
   }
   for(let i=0;i<(index??position).count;i+=3){
    vertex(a,i);vertex(b,i+1);vertex(c,i+2)
    const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3
    if(x<west||x>east||z<north||z>south)continue
    const extent=Math.max(Math.abs(x),Math.abs(z))
    if(extent<50)assert.fail('Extension overlaps original grid at '+x+', '+z)
    if(group===subsea&&extent<52){
     seam(a,b);seam(b,c);seam(c,a)
     checkNormal(a,i);checkNormal(b,i+1);checkNormal(c,i+2)
    }
    checkHeight(x,z,height(x,z),(a.y+b.y+c.y)/3)
    triangles++
   }
  })
  assert.ok(triangles>0,group===coast?'Missing land triangles':'Missing seafloor triangles')
 }
 assert.equal(edges.size,0,'Missing chart edges '+[...edges].join(' | '))
})
