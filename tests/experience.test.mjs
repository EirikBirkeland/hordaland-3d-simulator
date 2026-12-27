import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {experience} from '../src/fjord/ecology/experience.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {profiles} from '../src/species/index.js'
import {random} from '../src/sites.js'

const floor=()=>-12,ground={bed:floor},site={floor,index:0}
function cod(){
 const a={id:'cod',pos:new T.Vector3(0,-6,0),size:.65,mat:new T.Matrix4().makeTranslation(0,-6,0),scale:1,kind:'gadoids'}
 individual(a,profiles.cod,random(873))
 return a
}
test('A curious cod closes, circles and leaves a stationary human without sensing an observer',()=>{
 for(const radius of [0,1]){
  const a=cod(),step=pelagic(site,ground,[a])
  const diver=new T.Vector3(2.45+radius,-6,0)
  const activities=new Set()
  for(let i=1;i<=520;i++){
   step(i/30,1/30,diver,null,radius)
   activities.add(a.activity)
  }
  for(const expected of ['Investigating','Circling','Turning away'])assert.ok(activities.has(expected),[expected,...activities].join(', '))
  step(18,1/30,null)
  assert.equal(a.memory.interest,null)
 }
})
test('Predators, a moving vehicle or direct control interrupt a close inspection',()=>{
 const a=cod(),watch=experience([a],ground)
 const p=new T.Vector3(2.52,-6,0)
 watch.update(1,.03,p)
 assert.ok(watch.inspect(a,1,p,2.52,0,0))
 p.x+=.19;watch.update(1.03,.03,p)
 assert.equal(watch.inspect(a,1.03,p,2.71,0,0),false)
 watch.update(3,2,p)
 assert.equal(watch.inspect(a,11,p,2.71,0,.35),false)
 a.pilot={}
 assert.equal(watch.inspect(a,15,p,2.71,0,0),false)
})
test('Stable slots remember successful meals and shelter, with fresh memory on recruitment',()=>{
 const a=cod(),other=cod(),watch=experience([a,other],ground)
 a.fedUntil=10;a.sheltering=true;a.refuge={x:1.5,y:-10,z:-2,phase:'rest'}
 for(let i=0;i<7;i++)watch.update(i*.3,.3,null)
 const state=JSON.parse(JSON.stringify(watch.save()))
 const b=cod(),next=cod()
 b.refuge={x:1,y:-10,z:-2}
 const again=experience([b,next],ground,state)
 assert.equal(b.refuge.x,1.5)
 assert.deepEqual(b.memory.patch,[0,-6,0])
 assert.equal(next.memory.patch,null)
 b.pos.z=-1;b.memory.seek=4
 assert.equal(again.steer(b,4,.03,null,0,{}).z,0)
 b.dead=true;again.update(6,.03,null)
 assert.deepEqual(again.save(),{})
})
