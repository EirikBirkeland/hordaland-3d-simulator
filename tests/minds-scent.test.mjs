import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {scavengers} from '../src/fjord/ecology/scavenge.js'

const h=1/30
function shrimp(x=0,y=-8){
 const id='northern-shrimp',a={id,pos:{x,y,z:0}}
 return {id,a,x,z:0,L:.12,mode:17,swimmer:true,state:{},
  yaw:0,seed:.5,height:0,action:0,threat:0}
}
function catchAt(x,z=0,y=-8){
 return {pos:{x,y,z},length:.29,heading:Math.PI/2,settled:true,remaining:.7}
}

test('A downstream forager turns into the plume, then straightens for contact',()=>{
 const body=catchAt(0),c=shrimp(.7),scav=scavengers([body])
 assert.equal(scav.steer(c,1,h),'Following scent')
 assert.ok(Math.cos(c.goal)<-.85&&-Math.sin(c.goal)>.15)
 c.x=c.a.pos.x=.08
 assert.equal(scav.steer(c,2,h),'Following scent')
 assert.ok(Math.abs(Math.sin(c.goal))<.02)
 assert.equal(body.remaining,.7)
})

test('Crabs approaching along the body keep their opposite flanks in the current',t=>{
 const floor=()=>-8
 const crabs=[-.1,.1].map(z=>({id:'edible-crab',size:.14,scale:1,
  pos:new Vector3(1,-8,z),mat:new Matrix4()}))
 const scav=scavengers([{...catchAt(0),heading:0}])
 const sim=crustaceans({floor},{bed:floor},crabs,random(300),scav)
 t.after(()=>{sim.dispose();scav.dispose()})
 for(let i=1;i<=480;i++){
  sim.update(i*h,h,null)
  if(crabs.every(a=>a.activity==='Scavenging'))break
 }
 assert.ok(crabs.every(a=>a.activity==='Scavenging'))
 assert.ok(crabs[0].pos.z<0&&crabs[1].pos.z>0)
})

test('A productive patch changes the next choice only while remembered and detectable',()=>{
 const food=[catchAt(.52)],c=shrimp(.47),scav=scavengers(food)
 for(let i=1;i<=30;i++)assert.equal(scav.steer(c,i*h,h),'Scavenging')
 c.threat=.8
 assert.equal(scav.steer(c,1.1,h),undefined)
 c.threat=c.x=c.a.pos.x=0
 // A different fish lands on that patch. Another is slightly closer.
 food.splice(0,1,catchAt(.52),catchAt(0,.42))
 assert.equal(scav.steer(c,4,h),'Following scent')
 assert.ok(Math.cos(c.goal)>.99&&c.a.memoryNote)
 c.threat=.8
 scav.steer(c,4.1,0)
 assert.ok(c.a.memoryNote,'A paused frame cleared the choice')
 assert.equal(scav.steer(c,4.1,h),undefined)
 assert.equal(c.a.memoryNote,null)
 c.threat=0
 c.x=c.a.pos.x=4
 assert.equal(scav.steer(c,7,h),undefined)
 c.x=c.a.pos.x=0
 assert.equal(scav.steer(c,100,h),'Following scent')
 assert.ok(-Math.sin(c.goal)>.95&&!c.a.memoryNote)
})

test('A blocked route is avoided briefly, and a replacement animal starts fresh',()=>{
 const food=[catchAt(.27),catchAt(0,.42)],c=shrimp(),scav=scavengers(food)
 scav.steer(c,1,h)
 assert.ok(Math.cos(c.goal)>.99)
 c.blocked=true
 assert.equal(scav.steer(c,1.1,h),undefined)
 c.blocked=false
 scav.steer(c,3,h)
 assert.ok(-Math.sin(c.goal)>.95)
 c.a.dead=true
 scav.steer(c,3.1,h)
 c.a.dead=false
 scav.steer(c,4,h)
 assert.ok(Math.cos(c.goal)>.99)
})

test('A den resident remembers a blocked approach after retreating to cover',()=>{
 const c={id:'lobster',a:{id:'lobster',pos:{x:0,y:-8,z:0}},x:0,z:0,L:.32,mode:11,
  yaw:0,seed:.5,height:0,action:0,threat:0,state:{phase:'feed'},den:{}}
 const scav=scavengers([catchAt(1)])
 assert.equal(scav.steer(c,1,h),'Following scent')
 c.state.phase='back'
 c.blocked=true
 assert.equal(scav.steer(c,2,h),undefined)
 c.blocked=false
 c.state.phase='feed'
 assert.equal(scav.steer(c,23,h),undefined)
 assert.equal(scav.steer(c,50,h),'Following scent')
})

test('A shrimp stranded below a ledge frees its flank for a reachable bite',()=>{
 const food=[catchAt(.05,0,-7.8)],low=shrimp(),high=shrimp(0,-7.8)
 const scav=scavengers(food)
 assert.equal(scav.steer(low,1,h),'Following scent')
 assert.equal(scav.steer(high,1,h),undefined)
 for(let i=1;i<=45;i++)scav.steer(low,1+i*h,h)
 assert.equal(food[0].remaining,.7)
 assert.equal(scav.steer(high,2.6,h),'Scavenging')
 assert.ok(food[0].remaining<.7)
})
