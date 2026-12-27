import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {render} from '../src/coast/wildlife/render.js'
import {waterSystem} from '../src/water.js'
import {walkingTips} from '../src/fjord/tracks.js'

function fixture(t){
 const water=waterSystem(),camera=new T.PerspectiveCamera(61,1.6,.026,230)
 // Exercise a moving contact patch well away from the original chart.
 camera.position.set(2060,-298,-1396)
 camera.updateMatrixWorld()
 const waterContacts={...water.uniforms,contacts:{value:null},contactCentre:{value:new T.Vector2()}}
 const ctx={water,subsea:new T.Group(),terrain:{height:()=>-298,waterContacts}}
 const draw=render(ctx)
 t.after(()=>draw.dispose())
 const add=(id,d)=>draw.add(id,2060,-298,-1396-d)
 const update=(detailMeters,focus)=>draw.update({camera,clock:2,paused:true,near:'low',detailMeters,focus})
 return {draw,ctx,add,update,waterContacts,camera}
}

test('Small detail distance blends the shell and its contact while paused, preserving focus',t=>{
 const {add,update,draw,waterContacts}=fixture(t)
 const shell=add('mussel',1.9)
 shell.visibility=.8
 const density=()=>waterContacts.contacts.value.image.data.reduce((sum,x)=>sum+x,0)
 update(50)
 const full=density()
 assert.ok(full>0)
 assert.equal(draw.visible,1)
 update(2)
 assert.ok(density()>0&&density()<full)
 assert.ok(shell.opacity>0&&shell.opacity<.8)
 update(1)
 assert.equal(density(),0)
 assert.equal(draw.visible,0)
 update(1,shell)
 assert.equal(draw.visible,1)
 assert.equal(density(),full)
 assert.equal(shell.visibility,.8)
 update(1)
 assert.equal(density(),0)
})

test('Tiny plants and settled animals follow the slider independently of canopy and swimmers',t=>{
 const {add,update,ctx}=fixture(t)
 const small=[add('irish-moss',3),add('starfish',44),add('mussel',35)]
 const large=[add('forest-kelp',6),add('minke',70)]
 const fish=[add('sprat',3),add('butterfish',4)]
 update(1)
 assert.ok(small.every(a=>a.level===null))
 assert.ok([...large,...fish].every(a=>a.level==='low'))
 const modes=fish.map(a=>ctx.subsea.children[0].children.find(m=>m.name.includes(a.id)).material.uniforms.mode.value)
 assert.deepEqual(modes,[1,8])
 update(50)
 assert.ok(small.every(a=>a.level==='low'))
})

test('Each planted troll crab foot darkens the mud and follows the walking pose',t=>{
 const {add,update,draw,waterContacts}=fixture(t)
 const crab=add('troll-crab',1)
 update(1)
 assert.equal(draw.visible,1)
 const {data,width}=waterContacts.contacts.value.image
 const centre=waterContacts.contactCentre.value
 const index=offset=>Math.floor(width*(.5+offset/10))
 const feet=walkingTips(crab.id,15)
 assert.equal(feet.length,6)
 for(const {x,z} of feet){
  const i=index(crab.pos.x+x-centre.x),j=index(crab.pos.z+z-centre.y)
  assert.ok(data[j*width+i]>60)
 }
 const resting=data.slice()
 update(1)
 assert.deepEqual(data,resting)
 crab.pose[1]=1
 crab.pose[0]=.56*Math.PI
 update(1)
 assert.ok(data.some((v,i)=>resting[i]>60&&v<.4*resting[i]))
 crab.alive=false
 update(1)
 assert.ok(data.every(v=>!v))
})

test('Guide picks respect a habitat wall between the eye and a swimmer',t=>{
 const {add,update,ctx,camera,draw}=fixture(t)
 const fish=add('saithe',2)
 update(1)
 const ray=new T.Raycaster(camera.position,new T.Vector3(0,0,-1)),hit=new T.Vector3()
 assert.equal(draw.pick(ray,hit),fish)
 assert.ok(hit.distanceTo(fish.pos)<fish.radius)
 ctx.habitat={occluded:(caster,distance)=>caster===ray&&distance>1}
 hit.setScalar(0)
 assert.equal(draw.pick(ray,hit),undefined)
 assert.equal(hit.lengthSq(),0)
})

test('Translucent medusae sort by view depth and refresh their bounds after drifting',t=>{
 const {add,update,ctx,camera}=fixture(t)
 const near=add('moon-jelly',2),far=add('moon-jelly',4)
 update(50)
 const meshes=ctx.subsea.children[0].children
 assert.ok(meshes.length>=2)
 const centre=meshes[0].boundingSphere.center.z
 for(const mesh of meshes)assert.equal(mesh.instanceMatrix.array[14],far.pos.z)
 near.pos.z-=4
 near.mat.setPosition(near.pos)
 update(50)
 assert.ok(meshes[0].boundingSphere.center.z<centre)
 for(const mesh of meshes)assert.equal(mesh.instanceMatrix.array[14],near.pos.z)
 camera.position.z-=8
 camera.rotation.y=Math.PI
 camera.updateMatrixWorld()
 update(50)
 for(const mesh of meshes)assert.equal(mesh.instanceMatrix.array[14],far.pos.z)
})
