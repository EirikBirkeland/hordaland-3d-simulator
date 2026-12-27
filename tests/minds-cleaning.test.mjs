import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {cleaning} from '../src/fjord/ecology/cleaning.js'

const h=1/30,floor=()=>-5,site={index:0,floor}
function pair(){
 const ground={bed:floor}
 function resident(id,size,x,y,z,yaw,scale){
  const pos=new Vector3(x,y,z)
  const a={id,size,station:true,routeRadius:.65,scale,pos,mat:new Matrix4().makeRotationY(yaw).setPosition(pos)}
  individual(a,profiles[id],()=>.5)
  return a
 }
 const client=resident('ballan-wrasse',.39,-.09,-4.22,0,0,1.22)
 const cleaner=resident('goldsinny',.135,-.23,-4.185,.29,.94,1.1)
 const advance=pelagic(site,ground,[client,cleaner])
 return {client,cleaner,ground,advance}
}

test('Wrasse wait when a vehicle hull guards the station, even while both fish are clear',()=>{
 const {client,cleaner,advance}=pair()
 client.pos.x=cleaner.pos.x=-1.8
 const sub=new Vector3(2,-4.22,0)
 advance(1,h,sub,null,.7)
 assert.ok(!client.cleaning)
 advance(2,h)
 assert.ok(!client.cleaning)
 advance(4,h,sub,null,0)
 assert.ok(client.cleaning,'a diver at the same position leaves enough room')
})

test('Wrasse scan the remembered direction of danger for longer after repeated alarms',()=>{
 const {client,cleaner,ground}=pair()
 const station=cleaning(site,ground,[client,cleaner])
 station.update(4,h)
 client.pos.set(0,-4.22,0)
 cleaner.pos.copy(cleaner.home)
 client.speed=cleaner.speed=0
 const danger=new Vector3(.7,-3.7,.29)
 station.update(4,0,danger)
 assert.ok(client.cleaning,'pause ignores a disturbance')
 station.update(5,h,danger)
 assert.ok(!client.cleaning)
 danger.set(-1,-4.5,.29)
 station.update(12,h)
 const o={},aim=station.steer(cleaner,12,h,o)
 assert.ok(aim.x>cleaner.pos.x+.85,'the fish remembers the original bearing')
 assert.ok(o.pitch>0)
 assert.equal(o.speed,0)
 assert.ok(cleaner.memoryNote)
 // A second alarm before contact makes the watch longer.
 station.steer(cleaner,12+h,h,o,danger)
 assert.ok(!cleaner.memoryNote)
 for(let i=0;i<45;i++)station.update(21+i*h,h)
 assert.ok(station.steer(cleaner,22.5,h,o).x<cleaner.pos.x-.85)
 assert.ok(o.pitch<0)
 assert.equal(o.speed,0)
 for(let i=0;i<45;i++)station.update(22.5+i*h,h)
 station.steer(cleaner,24,h,o)
 assert.equal(cleaner.activity,'Inspecting flank')
 assert.ok(!cleaner.memoryNote)
})

test('An interrupted visit resumes the remaining work and the final bite still counts during flight',()=>{
 const {client,cleaner,advance}=pair()
 const diver=new Vector3(.1,-4.2,.1)
 let alarm=0,checked=false
 for(let i=1;i<=90/h;i++){
  const t=i*h
  if(!alarm&&client.parasites===3)alarm=t
  advance(t,h,alarm&&t-alarm<1?diver:null)
  if(t===alarm)assert.ok(!client.cleaning&&!cleaner.cleaning)
  if(cleaner.activity==='Checking the cleaning station'){
   assert.equal(client.parasites,3)
   assert.ok(cleaner.memoryNote)
   checked=true
  }
  if(client.parasites)continue
  assert.ok(alarm&&checked)
  assert.ok(!cleaner.memoryNote)
  advance(t+h,h,diver)
  assert.ok(!client.cleaning&&!cleaner.cleaning)
  assert.ok(cleaner.fedUntil>t+7)
  return
 }
 assert.fail('The pair failed to finish after the diver left')
})

test('A successful pair returns from farther away, and a recruit starts fresh',()=>{
 const {client,cleaner,advance}=pair()
 for(let i=1;i<=15/h;i++)advance(i*h,h)
 assert.equal(client.parasites,0)
 assert.ok(!client.cleaning)
 cleaner.pos.set(-2.6,-4.22,0)
 advance(48,h)
 assert.ok(cleaner.cleaning&&client.cleaning)
 cleaner.dead=true
 advance(49,h)
 cleaner.dead=false
 advance(58,h)
 assert.ok(!cleaner.cleaning&&!client.cleaning)
})
