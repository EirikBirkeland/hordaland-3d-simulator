import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {fleet,crew} from '../src/sub/fleet.js'
import {vehicle} from '../src/sub/vehicle.js'
import {assemble,vessels} from '../src/sub/assemble.js'
import {modelGLB} from '../tools/export.mjs'

test('Masfjord has a metric exterior and a reference point independent of scene placement',()=>{
 const ship=assemble(vessels[0]),box=new T.Box3().setFromObject(ship,true)
 assert.equal(ship.userData.length,36.88)
 assert.equal(ship.userData.beam,6.13)
 assert.ok(box.min.y< -2.5&&box.max.y>13)
 assert.ok(box.min.x< -18.4&&box.max.x>18.4)
 assert.ok(box.max.z<3.3&&box.min.z> -3.3)
 assert.equal(ship.userData.approximateReference.lat,60.812896295685825)
 assert.ok(ship.children.some(m=>m.name==='Antifouling red'))
 const glb=modelGLB(ship,'Masfjord','exterior')
 const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 assert.equal(json.nodes[0].extras.refit,1924)
 assert.equal(json.meshes.length,ship.children.length)
})

for(const spec of fleet)test(spec.name+' seats one pilot, steers, climbs, avoids the floor and changes view',()=>{
 const {group,seat,bounds,operator}=crew(spec)
 assert.equal(group.children.filter(o=>o===operator).length,1)
 assert.ok(bounds.containsBox(new T.Box3().setFromObject(operator,true)))
 const sub=vehicle(spec,{}),camera=new T.PerspectiveCamera(61,1.6,.026,200)
 assert.equal(sub.group.children.length,3)
 for(const mesh of sub.group.children){
  const g=mesh.geometry
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
 }
 const sea={swimBed:(x,z)=>z<-10?-4:-8}
 sub.place(new T.Vector3(0,-7.99,0),0,sea)
 assert.ok(sub.pos.y>=-8+sub.radius)
 const y=sub.pos.y,keys=new Set(['KeyW','Space'])
 for(let i=0;i<180;i++)sub.step(camera,0,0,keys,1/60,sea)
 assert.ok(sub.pos.z< -3&&sub.pos.y>y+1)
 assert.ok(camera.position.z>sub.pos.z)
 sub.cockpit=true
 keys.clear()
 for(let i=0;i<180;i++)sub.step(camera,Math.PI/2,0,keys,1/60,sea)
 assert.ok(!sub.group.getObjectByName('pilot').visible)
 assert.ok(Math.abs(sub.heading-Math.PI*.5)<.001)
 const eye=camera.position.clone().applyMatrix4(sub.group.matrixWorld.clone().invert())
 assert.ok(eye.distanceTo(new T.Vector3(...seat).add(new T.Vector3(0,.68,-.16)))<.0001)
 sub.cockpit=false;sub.orbit=2.4
 sub.step(camera,sub.heading,0,new Set(),.01,sea)
 assert.ok(sub.group.getObjectByName('pilot').visible)
 assert.ok(camera.position.x>sub.pos.x)
 sub.dispose()
})
