import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {gneiss} from '../src/fjord/gneiss.js'
import {random,sites} from '../src/sites.js'
import {sampler} from '../src/fjord/colonies/sampler.js'
import {profile} from '../src/fjord/colonies/profiles.js'

// Shoot rays from inside the same rotated, non-uniformly scaled rock.
// Three.js intersects the actual triangles, independently of the sampler.
for(const variant of [0,6])test(`Colonies sit flush on gneiss ${variant} in world space`,()=>{
 const mesh=new T.Mesh(gneiss(variant),new T.MeshBasicMaterial({side:T.DoubleSide}))
 mesh.position.set(11,-3,-17)
 mesh.rotation.set(.32,1.9,.21)
 mesh.scale.set(1.6,.83,1.2)
 mesh.updateMatrixWorld()
 const sample=sampler(mesh.geometry,mesh.matrixWorld)
 const normals=new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
 const ray=new T.Raycaster(),rand=random(6541)
 const p=new T.Vector3(),n=new T.Vector3(),direction=new T.Vector3()
 assert.equal(sample(direction,p,n),false)
 for(let i=0;i<48;i++){
  direction.set(4*rand()-2,4*rand()-2,4*rand()-2)
  const original=direction.clone()
  ray.set(mesh.position,direction.clone().normalize())
  const [hit]=ray.intersectObject(mesh)
  assert.ok(hit)
  assert.equal(sample(direction,p,n),true)
  assert.deepEqual(direction,original)
  assert.ok(hit.point.distanceTo(p)<1e-5,'detached from rock')
  assert.ok(hit.face.normal.applyNormalMatrix(normals).distanceTo(n)<1e-5,'wrong face normal')
 }
 // At a shared corner several faces meet. They all give the same contact.
 const corner=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0).applyMatrix4(mesh.matrixWorld)
 assert.equal(sample(direction.subVectors(corner,mesh.position),p,n),true)
 assert.ok(p.distanceTo(corner)<1e-5,'gap between faces')
})

const sizes=[[.045,.115],[.024,.06],[.048,.138],[.032,.1]]
function survey(index,depth,normal){
 const site={index},rand=random(1184),samples=[]
 for(let x=-16;x<16;x+=2)for(let z=-16;z<16;z+=2){
  const p=new T.Vector3(x,-depth,z),centre=p.clone().addScaledVector(normal,-.5)
  const choice=profile(site,p,normal,centre,rand)
  if(!choice)continue
  const {kind,size,yaw,tint}=choice
  assert.ok(Number.isInteger(kind)&&kind>=0&&kind<sizes.length)
  const [min,max]=sizes[kind]
  assert.ok(size>=min&&size<=max,'size out of range')
  assert.ok(yaw>=0&&yaw<2*Math.PI)
  assert.ok(tint>=.55&&tint<=1.22)
  samples.push(choice)
 }
 return samples
}

for(const index of [0,1])test(`${sites[index].title} colonies follow depth and exposure`,()=>{
 const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0)
 assert.equal(survey(index,.1,up).length,0,'too close to the waterline')
 const shallows=survey(index,1,up)
 assert.deepEqual(shallows,survey(index,1,up))
 assert.ok(shallows.some(s=>s.kind===0),'no shallow mussels')
 assert.ok(shallows.some(s=>s.kind===1),'no shallow limpets')
 const shelf=survey(index,12,up)
 assert.ok(shelf.some(s=>s.kind===0),'no mussels on shelf')
 assert.ok(shelf.every(s=>s.kind!==1),'limpets extend too deep')
 const deep=survey(index,22,new T.Vector3(1,0,0))
 const overhang=survey(index,1,down)
 for(const samples of [deep,overhang]){
  assert.ok(samples.length>0)
  assert.ok(samples.every(s=>s.kind===2||s.kind===3),'grazers or mussels outside their habitat')
 }
 assert.ok(deep.some(s=>s.kind===2)&&deep.some(s=>s.kind===3))
})

test('At equal depth the harbour favours mussels and the fjord favours limpets',()=>{
 const up=new T.Vector3(0,1,0)
 const harbour=survey(0,1,up),fjord=survey(1,1,up)
 const count=(samples,kind)=>samples.filter(s=>s.kind===kind).length
 assert.ok(count(harbour,0)>count(fjord,0))
 assert.ok(count(fjord,1)>count(harbour,1))
})
