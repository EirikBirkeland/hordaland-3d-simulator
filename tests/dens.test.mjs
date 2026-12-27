import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {loadSite,random} from '../src/sites.js'
import {reef} from '../src/reef.js'
import {shoals,populate} from '../src/schools.js'
import {waterSystem} from '../src/water.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {pilotView} from '../src/fjord/helm/camera.js'
import {fork} from '../src/fjord/fork.js'

const up=new T.Vector3(0,1,0)

for(const index of [0,1])test((index?'Duesund':'Vågen')+' den opens onto clear water beneath real rock',async t=>{
 t.mock.method(globalThis,'fetch',async path=>({
  ok:true,json:async()=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
 }))
 const site=await loadSite(index),water=waterSystem(),life=shoals(water)
 const ground=await reef(site,water,life)
 t.after(()=>{life.dispose();ground.dispose()})
 populate(site,ground,life)
 const residents=life.items.filter(a=>a.id==='lobster')
 const stones=ground.group.getObjectByName('Lobster dens').children.filter(m=>m.isMesh)
 assert.ok(residents.length>1)
 assert.equal(stones.length,residents.length)
 const ray=new T.Raycaster()
 for(const a of residents){
  const d=a.den
  assert.ok(d&&d.inside(a.pos))
  const base=site.floor(d.x,d.z)
  assert.ok(Math.abs(ground.swimBed(d.x,d.z)-base)<.003)
  ray.set(new T.Vector3(d.x,base,d.z),up)
  const hits=ray.intersectObjects(stones,false)
  assert.ok(hits.length>=2)
  assert.ok(hits[0].distance>.38*a.length,'Underside clears the shell')
  assert.ok(hits[0].face.normal.y<0)
  assert.ok(Math.abs(hits.at(-1).point.y-ground.bed(d.x,d.z))<1e-5)
 }

 const [spot]=ground.denSpots
 const resident=residents.find(a=>a.den.spot===spot)
 const [label,x,z,h,p,lift]=spot,d=resident.den
 assert.equal(label,index?'Lobster den':'Jordan’s den')
 const camera=new T.PerspectiveCamera(61,1.6,.026,220)
 camera.position.set(x,site.floor(x,z)+lift,z)
 camera.rotation.set(p*Math.PI/180,-h*Math.PI/180,0,'YXZ')
 camera.updateMatrixWorld()
 const eye=camera.position.clone()
 ground.caverns.constrain(eye,camera.position,.21,ground.swimBed)
 assert.ok(eye.distanceTo(camera.position)<1e-6)
 ground.update(camera,0,'high')
 life.update(camera,0,'high')
 ray.setFromCamera({x:0,y:0},camera)
 const hit=new T.Vector3()
 assert.equal(life.pick(ray,hit),resident)
 const distance=hit.distanceTo(eye)
 assert.equal(ground.caverns.limit(ray.ray,distance),distance)
 const tool=fork(camera,water.uniforms)
 tool.equip(true,0)
 tool.update(1)
 assert.ok(['parry','yield'].includes(tool.use(1,ray,life,ground)))
 // Looking down at the hidden body must stop at the capstone.
 const fromAbove=new T.Vector3(d.x,site.floor(d.x,d.z)+.85,d.z)
 const down=new T.Ray(fromAbove,up.clone().negate())
 assert.ok(ground.caverns.limit(down,.85)<.85-.5*d.L)
 const start=fromAbove.clone()
 ground.caverns.constrain(fromAbove.setY(site.floor(d.x,d.z)),start,.06)
 assert.ok(fromAbove.y>ground.bed(fromAbove.x,fromAbove.z))
 const midden=ground.group.getObjectByName('Lobster dens').getObjectByName('Shell beds and stone surfaces')
 const base=site.floor(d.x,d.z)
 camera.position.set(d.x,base+45,d.z)
 camera.lookAt(d.x,base,d.z)
 camera.updateMatrixWorld()
 for(const metres of [16,50,1]){
  ground.update(camera,0,'high',null,metres)
  assert.equal(midden.children.some(m=>m.visible),metres===50)
  assert.equal(stones[0].visible,metres===50)
 }
})

// An isolated animal gives a reproducible test of retreat and navigation
// without the choice of food or passing fish changing its course.
function scene(){
 const site={index:1,floor:()=>-4,normal:()=>up}
 const ground={group:new T.Group(),bed:site.floor,swimBed:site.floor,rocks:[]}
 const water={material:()=>new T.MeshBasicMaterial({side:T.DoubleSide}),uniforms:{dim:{value:null}}}
 const a={id:'lobster',size:.32,scale:1,pos:new T.Vector3(34.5,-4,-36.5),mat:new T.Matrix4()}
 const sim=crustaceans(site,ground,[a],random(300),null,water)
 const d=a.den
 let tick=0
 function step(eye=null,radius=0){
  const old=a.pos.clone()
  sim.update(++tick/30,1/30,eye,false,radius)
  assert.ok(old.distanceTo(a.pos)<.14*d.L,'No teleport on a change of control')
  assert.equal(a.den,d)
 }
 return {ground,a,sim,d,step}
}

test('A close approach interrupts a feeding excursion and the resident backs into shade',()=>{
 const {a,d,step,sim,ground}=scene()
 for(let i=0;i<450&&a.activity!=='Feeding';i++)step()
 assert.equal(a.activity,'Feeding')
 assert.ok(d.along(a.pos)>1.3&&a.shade===0)
 const eye=a.pos.clone().add(new T.Vector3(d.fx,.3,d.fz).multiplyScalar(.48))
 let retreat=0
 for(let i=0;i<120;i++){
  step(eye)
  if(a.activity==='Backing into its den'&&a.vel.dot(new T.Vector3(d.fx,0,d.fz))<0)retreat++
 }
 assert.ok(retreat>10)
 assert.equal(a.activity,'Sheltering in its den')
 assert.ok(a.shade<-.3&&Math.abs(d.along(a.pos))<.05)
 const tail=new T.Vector3(-.49*a.size,.05*a.size,0).applyMatrix4(a.mat)
 const tip=new T.Vector3(1.17*a.size,.35*a.size,.39*a.size).applyMatrix4(a.mat)
 // The tail and body go under the overhang, the flagella remain outside.
 assert.ok(ground.caverns.limit(new T.Ray(tail,up),d.L)<d.L)
 assert.equal(ground.caverns.limit(new T.Ray(tip,up),d.L),d.L)
 const rest=a.mat.clone(),pose=a.pose.slice()
 sim.update(999,0,eye)
 assert.deepEqual(a.pose,pose)
 assert.ok(a.mat.equals(rest))
 step()
 assert.ok(a.pose[2]>pose[2],'Antennae continue to sample the water')
 for(let i=0;i<900&&a.activity!=='Feeding';i++)step()
 assert.equal(a.activity,'Feeding')
 for(let i=0;i<600&&a.activity!=='Sheltering in its den';i++)step()
 assert.equal(a.activity,'Sheltering in its den')
})

test('A large vehicle disturbs the resident before its centre reaches the diver threshold',()=>{
 const {a,d,step}=scene()
 const centre=a.pos.clone().add(new T.Vector3(2.05*d.fx,1.45,2.05*d.fz))
 step(centre)
 assert.equal(a.activity,'Watching')
 step(centre,1.2)
 assert.equal(a.activity,'Backing into its den')
})

test('Pilot camera sees out under the lip and a displaced lobster finds the same den after release',()=>{
 for(const turn of [-1,0,1]){
  const {a,d,ground,step}=scene()
  const camera=new T.PerspectiveCamera(61,1.6,.026,220)
  a.pilot={drive:-1,rise:1,fast:true,eyes:true}
  for(let i=0;i<30;i++)step()
  assert.ok(d.along(a.pos)>-.1)
  pilotView(camera,a,ground,1/30)
  const line=new T.Ray(camera.position.clone(),camera.getWorldDirection(new T.Vector3()))
  assert.ok(line.origin.y>ground.swimBed(line.origin.x,line.origin.z))
  assert.ok(line.origin.y<ground.bed(line.origin.x,line.origin.z))
  assert.equal(ground.caverns.limit(line,d.L),d.L)
  a.pilot={drive:1,fast:true,turn}
  for(let i=0;i<90;i++)step()
  assert.ok(!d.inside(a.pos))
  delete a.pilot
  for(let i=0;i<600&&a.activity!=='Sheltering in its den';i++)step()
  assert.equal(a.activity,'Sheltering in its den')
  assert.ok(Math.abs(d.along(a.pos))<.05)
 }
})
