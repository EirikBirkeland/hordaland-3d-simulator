import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {asset} from '../src/library.js'
import {gulps} from '../src/fjord/ecology/gulp.js'
import {carrion} from '../src/fjord/ecology/carrion.js'

const water={material:()=>new T.MeshBasicMaterial({vertexColors:true})}
function specimen(id,x,length){
 const pos=new T.Vector3(x,-1.2,0)
 const mat=new T.Matrix4().makeScale(.9,.9,.9).setPosition(pos)
 return {id,length,pos,mat,seed:.4,scale:.9}
}

test('A captured fish follows the moving jaw until swallowed and keeps the live mesh intact',()=>{
 const group=new T.Group(),meal=gulps({group},water)
 const hunter=specimen('cod',0,.92),fish=specimen('herring',.4,.28)
 const school=asset(fish.id,'low').parts[0].geometry
 meal.caught(fish,hunter,1)
 meal.draw(1)
 const catchBody=group.children[0],body=catchBody.children[0].geometry
 assert.ok(fish.pos.equals(catchBody.position))
 assert.notEqual(body,school)
 let released=false
 body.addEventListener('dispose',()=>released=true)
 hunter.pos.set(1,-1.3,2)
 hunter.mat.makeRotationY(Math.PI/2).setPosition(hunter.pos)
 meal.draw(1.3)
 assert.ok(Math.abs(catchBody.position.x-hunter.pos.x)<1e-6)
 assert.ok(catchBody.position.z<hunter.pos.z-.2)
 assert.ok(catchBody.quaternion.toArray().every(Number.isFinite))
 meal.draw(2)
 assert.ok(released)
 assert.equal(group.children.length,0)
 meal.dispose()
})

test('Consumption exposes the skeleton without deforming a live fish',()=>{
 const group=new T.Group(),fallen=carrion({group,bed:()=>-1.22},water)
 const school=asset('herring','medium').parts[0].geometry
 const original=school.attributes.position.array.slice()
 const r=fallen.discard(specimen('herring',0,.31),specimen('cod',.5,.86),0)
 fallen.update(.1,.1)
 fallen.draw(.1)
 const body=group.children[0].children[0].geometry
 const fresh=body.attributes.position.array.slice()
 r.remaining=.13
 fallen.draw(.2)
 assert.notDeepEqual(body.attributes.position.array,fresh)
 assert.ok(body.attributes.normal.array.every(Number.isFinite))
 assert.deepEqual(school.attributes.position.array,original)
 fallen.dispose()
 assert.equal(group.children.length,0)
})
