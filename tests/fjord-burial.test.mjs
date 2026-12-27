import test from 'node:test'
import assert from 'node:assert/strict'
import {updateBurial} from '../src/fjord/marine/burial.js'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {random} from '../src/sites.js'
import {individual} from '../src/fjord/pelagic.js'
import {floorfish} from '../src/fjord/floorfish.js'

function fish(style='flat'){
 const a={profile:{style},length:.5,state:{alt:.02},pose:[0,0]}
 return {a,belly:.032,idle:0,run:null}
}

function atRest(s,cover){
 assert.equal(s.burial,cover)
 assert.equal(s.shuffle,0)
 assert.equal(s.dig,false)
 assert.equal(s.emerging,false)
}

test('Flatfish work into sand gradually and uncover on departure',()=>{
 const b=fish()
 let cover=0
 for(let i=1;i<54;i++){
  const s=updateBurial(b,.02,null,true)
  assert.ok(s.burial>cover&&s.burial<1)
  assert.ok(s.dig&&!s.emerging&&s.shuffle>0)
  cover=s.burial
 }
 atRest(updateBurial(b,.02,null,true),1)
 atRest(updateBurial(b,.02,null,true),1)
 b.run='Gliding'
 cover=1
 for(let i=1;i<17;i++){
  const s=updateBurial(b,.02,null,true)
  assert.ok(s.burial<cover&&s.burial>0)
  assert.ok(!s.dig&&s.emerging&&s.shuffle>0)
  cover=s.burial
 }
 atRest(updateBurial(b,.02,null,true),0)
 atRest(updateBurial(b,.02,null,true),0)
})

test('Taking and releasing control can reverse a stroke without losing partial cover',()=>{
 const b=fish(),helm={burrow:false}
 b.idle=.54
 const halfway=updateBurial(b,.54,null,true).burial
 assert.ok(Math.abs(halfway-.5)<1e-8)
 b.idle=0
 const leaving=updateBurial(b,.04,helm,true).burial
 assert.ok(leaving>0&&leaving<halfway)
 helm.burrow=true
 b.idle=.02
 const returning=updateBurial(b,.02,helm,true).burial
 assert.ok(returning>leaving&&returning<halfway)
 const released=updateBurial(b,.02,null,true)
 assert.ok(released.dig&&released.burial>returning&&released.burial<halfway)
})

test('Only grounded flatfish can bury, and a pilot must request it',()=>{
 const b=fish()
 b.a.state.alt=.2
 atRest(updateBurial(b,1,null,true),0)
 b.a.state.alt=.02
 atRest(updateBurial(b,1,{burrow:true},true),0)
 b.idle=1
 atRest(updateBurial(b,1,{burrow:false},true),0)
 for(const style of ['ray','angler'])atRest(updateBurial(fish(style),1,null,true),0)
})

test('Rock prevents burial and sheds existing cover even with Bury held',()=>{
 for(const helm of [null,{burrow:true}]){
  const b=fish()
  b.idle=2
  atRest(updateBurial(b,2,helm,false),0)
  atRest(updateBurial(b,2,helm,true),1)
  const s=updateBurial(b,.02,helm,false)
  assert.ok(s.emerging&&!s.dig&&s.burial>0&&s.burial<1)
  atRest(updateBurial(b,.34,helm,false),0)
 }
})

test('An immediate escape, hunt or defensive move clears initial cover quickly',()=>{
 for(const run of ['Escaping','Hunting',null]){
  const b=fish()
  b.run=run
  if(run)b.a.pose[1]=-.013 // Departure has already cleared the buried flag.
  else{
   b.a.buried=true
   b.a.pilot={defensive:true}
   b.idle=1
  }
  const helm=run?null:{burrow:true}
  const s=updateBurial(b,.09,helm,true)
  assert.ok(s.emerging&&Math.abs(s.burial-.5)<1e-8)
  atRest(updateBurial(b,.09,helm,true),0)
 }
})

test('A landing flatfish can be taken over without a jump in the visible sediment layer',()=>{
 const floor=()=>-8,rand=random(105)
 for(const [id,size] of [['plaice',.41],['dab',.27],['flounder',.34],['halibut',1.32]]){
  const a={id,size,scale:1,pos:new Vector3(0,-8,0),mat:new Matrix4()}
  individual(a,profiles[id],rand)
  let clouds=0,frame=0
  const sim=floorfish({floor},{bed:floor},[a],{emit(){clouds++}},rand)
  function step(){
   sim.update(++frame/60,1/60,null)
   // Decode the Float32 instancing channel as in the water shader.
   const pose=Math.fround(a.pose[2])
   const wave=pose>2?Math.floor(.5*pose)*.01:pose
   assert.ok(Math.abs(wave-a.profile.wavelength)<1e-6,id)
   assert.ok(Math.abs((pose>2?pose%2:0)-a.sandCover)<1e-5,id)
   assert.ok(a.pos.y>=-8&&a.pose.every(Number.isFinite),id)
  }
  assert.equal(a.sandCover,1)
  a.pilot={drive:1}
  step()
  assert.ok(a.sandCover<1&&a.sandCover>.9&&!a.buried,id)
  for(let i=0;i<30;i++)step()
  assert.equal(a.sandCover,0)
  a.pilot={act:true}
  clouds=0
  for(let i=0;i<120&&a.sandCover<.45;i++)step()
  const partial=a.sandCover
  assert.ok(partial>=.45&&partial<.5,id)
  delete a.pilot
  step()
  assert.ok(a.sandCover>partial&&a.sandCover<partial+.04,id)
  a.pilot={}
  for(let i=0;i<70;i++)step()
  assert.equal(a.sandCover,1)
  assert.ok(a.buried&&clouds>=2,id)
  sim.dispose()
 }
})
