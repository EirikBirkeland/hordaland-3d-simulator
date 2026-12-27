import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {vault} from '../src/fjord/geology/cliffs/vault.js'

const site={floor:()=>-22}
const frame=(x,y,z)=>new T.Vector3(x+8,y-22,z+15)
function arch(mirror=false){
 return vault({site,frame:mirror?(x,y,z)=>frame(-x,y,z):frame,rand:random(42)})
}

test('Vault is a finite, closed rock solid with outward winding in either frame',()=>{
 for(const g of [arch(),arch(true)]){
  const {position,normal,color}=g.attributes
  for(const attr of [position,normal,color]){
   assert.equal(attr.count,position.count)
   assert.ok(attr.array.every(Number.isFinite))
  }
  const indices=g.getIndex().array
  assert.equal(indices.length%3,0)
  assert.ok(indices.every(i=>i>=0&&i<position.count))
  const edges=new Set(),n=position.count
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let volume=0
  for(let i=0;i<indices.length;i+=3){
   const u=indices[i],v=indices[i+1],w=indices[i+2]
   a.fromBufferAttribute(position,u)
   b.fromBufferAttribute(position,v).sub(a)
   c.fromBufferAttribute(position,w).sub(a)
   const cross=b.cross(c)
   assert.ok(cross.lengthSq()>0,`Collapsed face ${i/3}`)
   volume+=a.dot(cross)/6
   edges.add(u*n+v).add(v*n+w).add(w*n+u)
  }
  // Every directed edge occurs once, with an opposite edge on the next face.
  assert.equal(edges.size,indices.length)
  for(const key of edges)assert.ok(edges.has((key%n)*n+Math.floor(key/n)),`Open edge ${key}`)
  assert.ok(volume>0,'Inside-out vault')
 }
})

test('Both walls and a continuous rock roof face swimmers and the exterior',()=>{
 const mesh=new T.Mesh(arch(),new T.MeshBasicMaterial({side:T.FrontSide}))
 function hit(x,y,z,dx,dy,dz=0){
  const ray=new T.Raycaster(frame(x,y,z),new T.Vector3(dx,dy,dz))
  const [first]=ray.intersectObject(mesh,false)
  assert.ok(first,`Missing face from ${x},${y},${z} toward ${dx},${dy},${dz}`)
  return first.distance
 }
 for(const side of [-1,1])for(const [x,y] of [[-4,2],[0,7],[4,2]]){
  const mouth=8-hit(x,y,8*side,0,0,-side)
  assert.ok(mouth>5&&mouth<7,`Mouth ${side} at ${mouth}`)
 }
 for(let z=-5;z<=5;z+=.5){
  for(const x of [-1,0,1]){
   const ceiling=hit(x,0,z,0,1),top=12-hit(x,12,z,0,-1)
   assert.ok(ceiling>4&&ceiling<6,`Ceiling at ${x},${z} is ${ceiling}`)
   assert.ok(top>7&&top<10&&top-ceiling>1.5,`Thin roof at ${x},${z}`)
  }
  for(const side of [-1,1]){
   const inner=hit(0,2,z,side,0),outer=10-hit(10*side,2,z,-side,0)
   assert.ok(inner>1.8&&inner<3.4&&outer>4.5&&outer<7,`Wall ${side} at ${z}`)
   assert.ok(hit(4*side,-3,z,0,1)<3,`Floating foot ${side} at ${z}`)
  }
 }
})

test('A three-metre-wide swim lane clears both mouths and the entire passage',()=>{
 const mesh=new T.Mesh(arch(),new T.MeshBasicMaterial({side:T.DoubleSide}))
 for(let x=-1.5;x<=1.5;x+=.5)for(let y=.5;y<=3.5;y+=.5){
  const ray=new T.Raycaster(frame(x,y,-8),new T.Vector3(0,0,1),0,16)
  assert.equal(ray.intersectObject(mesh,false).length,0,`Blocked at ${x},${y}`)
 }
})
