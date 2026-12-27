import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {profiles} from '../src/species/index.js'
import {feeding} from '../src/fjord/feeding.js'
import {carrion} from '../src/fjord/ecology/carrion.js'
import {scavengers} from '../src/fjord/ecology/scavenge.js'
import {floorfish} from '../src/fjord/floorfish.js'
import {individual} from '../src/fjord/pelagic.js'
import {forage} from '../src/fjord/marine/hunt.js'
import {mammals} from '../src/fjord/marine/profiles.js'

// Prey start at the mouth of a one-metre cod facing along +X.
function fish(id,length,x,schoolId=-1){
 const pos=new T.Vector3(x,-3,0)
 return {id,length,schoolId,pos,profile:profiles[id],mat:new T.Matrix4().setPosition(pos),
  awake:true,visibility:1,scale:1,seed:.3,hunt:0,fear:0}
}
const cod=()=>({...fish('cod',1,0),hunt:.8})
const school=(n,group=1)=>Array.from({length:n},()=>fish('herring',.29,.43,group))

test('Protected animals prevent a catch without changing hunger or school size',()=>{
 const unexpected=()=>assert.fail('A blocked strike produced a catch')
 function blocked(hunter,changes,reason,follow=false){
  const herring=school(16),prey=herring[0],before=hunter.hunt
  const events=feeding(herring,unexpected,unexpected)
  Object.assign(prey,changes)
  assert.equal(events.strike(hunter,prey,10,follow?prey:null),false,reason)
  assert.equal(hunter.fedUntil,undefined)
  assert.equal(hunter.hunt,before)
  assert.equal(prey.dead,changes.dead)
  assert.equal(prey.shoal.out,0)
 }
 blocked(cod(),{},'Followed prey',true)
 for(const state of [{pilot:{}},{pilot:{defensive:true}},{absent:true},{dead:true},
  {awake:false},{alive:false},{visibility:0},{guest:true}]){
  blocked({...cod(),...state},{},'Hunter '+JSON.stringify(state))
  blocked(cod(),state,'Prey '+JSON.stringify(state))
 }
 for(const state of [{ambushing:true},{buried:true},{length:.62}])blocked(cod(),state,JSON.stringify(state))
 blocked({...cod(),hunt:.1},{},'No pursuit')
 blocked({...cod(),fear:.5},{},'Fleeing')
 blocked({...fish('wolffish',1,0),hunt:.8},{},'Outside diet')
})

test('Solitary routes share limits by species and absent fish cannot replace a resident',()=>{
 const [a,b,guest]=Array.from({length:3},()=>fish('goldsinny',.12,.43))
 const crabs=Array.from({length:2},()=>fish('shore-crab',.1,.43))
 b.absent=guest.guest=true
 const events=feeding([a,b,guest,...crabs])
 assert.equal(events.strike(cod(),a,10),false)
 assert.equal(events.strike(cod(),crabs[0],10),false)
 b.absent=false
 a.sheltering=true
 a.refuge={phase:'rest',cover:true}
 assert.equal(events.strike(cod(),a,10),false,'Resting under cover')
 a.refuge.phase='return'
 // Only the wrasse profile records this diet relationship.
 assert.equal(events.strike(cod(),a,11),true)
 assert.equal(events.strike(cod(),b,12),false)
})

test('A school can lose only its own quota and the last individual is spared',()=>{
 const a=school(24),b=school(16,2),lone=school(1,3)[0]
 const events=feeding([...a,...b,lone])
 const take=prey=>events.strike(cod(),prey,10)
 assert.equal(take(a[0]),true)
 assert.equal(take(a[0]),false)
 assert.equal(take(a[1]),true)
 assert.equal(take(a[2]),false)
 assert.equal(take(b[0]),true)
 assert.equal(take(b[1]),false)
 assert.equal(take(lone),false)
 assert.equal(a[0].shoal.out,2)
 events.update(100,null)
 assert.equal(a[0].shoal.out,0)
 assert.equal(events.strike(cod(),a[0],101),false,'Still fading in')
 assert.equal(events.strike(cod(),a[0],103),true)
})

test('A hunter digests between catches and each catch has one fate',()=>{
 const prey=school(24),hunter=cod(),drops=[],gulps=[]
 const events=feeding(prey,a=>drops.push(a),a=>gulps.push(a))
 assert.equal(events.strike(hunter,prey[0],10,hunter),true)
 assert.equal(drops[0],prey[0])
 prey[1].length=.15
 hunter.hunt=.8
 assert.equal(events.strike(hunter,prey[1],11),false)
 assert.equal(events.strike(hunter,prey[1],hunter.fedUntil+1),true)
 assert.equal(gulps[0],prey[1])
 assert.equal(drops.length+gulps.length,2)
})

test('A bottom ambush can take a shrimp whole and leaves the rest of the patch alive',()=>{
 const a=fish('anglerfish',.95,0),floor=()=>-3
 a.size=a.length
 individual(a,profiles[a.id],()=>.5)
 const shrimp=[fish('northern-shrimp',.12,.48),fish('northern-shrimp',.1,.65)]
 for(const s of shrimp){delete s.seed;s.pos.y+=.125}
 const swallowed=[]
 const meals=feeding(shrimp,()=>assert.fail('Shrimp should not leave a fish skeleton'),s=>swallowed.push(s))
 assert.equal(meals.strike(cod(),shrimp[0],0,shrimp[0]),false)
 const bed=floorfish({floor},{bed:floor},[a],null,()=>.5,shrimp,meals.strike)
 for(let i=1;i<=30;i++)bed.update(i/30,1/30,null)
 assert.equal(swallowed.length,1)
 assert.equal(swallowed[0],shrimp[0])
 assert.ok(shrimp[0].dead&&!shrimp[1].dead)
 assert.ok(Number.isFinite(shrimp[0].returnAt))
 meals.update(90)
 assert.equal(shrimp[0].dead,false)
 bed.dispose()
})

test('A porpoise takes prey on the closing pass before clearing its target',()=>{
 const a=Object.assign(fish('porpoise',1.5,0),{profile:mammals.porpoise,seed:0,phase:0,
  heading:0,pitch:0,speed:2,vel:new T.Vector3(2,0,0)})
 const prey=school(16)
 for(const f of prey){f.pos.x=2;f.vel=new T.Vector3(.2,0,0)}
 const meals=feeding(prey),hunt=forage(prey,[a],meals.strike)
 for(let i=1;i<=15;i++)hunt(a,i/30,1/30,true)
 assert.equal(a.prey,prey[0])
 prey[0].pos.x=.91
 hunt(a,16/30,1/30,true)
 assert.equal(a.prey,null)
 assert.equal(prey[0].dead,true)
 assert.ok(a.fedUntil>1)
})

test('Discarded remains drift independently, settle and eventually decay',t=>{
 const bed=()=>-4,scene=carrion({bed,group:new T.Group()})
 t.after(()=>scene.dispose())
 const prey=school(1)[0],start=prey.pos.clone()
 scene.discard(prey,cod(),0)
 const body=scene.remains[0]
 prey.pos.x+=10
 scene.update(0,0)
 assert.deepEqual(body.pos,start)
 for(let i=1;i<=180;i++)scene.update(i/30,1/30)
 assert.ok(body.settled)
 assert.ok(body.pos.y>=bed()&&body.pos.y<bed()+.05)
 assert.ok(body.pos.x!==start.x||body.pos.z!==start.z)
 const landed=body.pos.clone()
 for(let i=7;i<=40;i++)scene.update(i,1)
 const portion=body.remaining
 scene.update(40,0)
 assert.equal(body.remaining,portion)
 for(let i=41;i<=60;i++)scene.update(i,1)
 assert.deepEqual(body.pos,landed)
 assert.ok(body.remaining>0&&body.remaining<portion)
 for(let i=61;i<=220;i++)scene.update(i,1)
 assert.equal(scene.remains.length,0)
})

test('Eight active carcasses fill the pool until one is consumed',t=>{
 const scene=carrion({bed:()=>-4,group:new T.Group()})
 t.after(()=>scene.dispose())
 const hunter=cod()
 for(const prey of school(12))scene.discard(prey,hunter,0)
 assert.equal(scene.remains.length,8)
 const eaten=scene.remains[0]
 eaten.remaining=0
 scene.update(1/30,1/30)
 assert.equal(scene.remains.length,7)
 assert.ok(!scene.remains.includes(eaten))
 scene.discard(school(1)[0],hunter,1)
 assert.equal(scene.remains.length,8)
})

function crab(z){
 const id='edible-crab',a={id,awake:true,pos:new T.Vector3(0,-4,z)}
 return {id,a,mode:14,L:.16,lateral:true,x:0,z,yaw:Math.sign(z)*Math.PI/2,
  action:0,threat:0,height:0,state:{},seed:.3}
}
function remains(){
 return {id:'herring',pos:new T.Vector3(0,-4,0),length:.29,
  heading:0,settled:true,seed:.3,remaining:.7}
}

test('Scavengers need settled remains within reach of their pincers',()=>{
 const body=remains(),h=1/30
 function attempt(c){
  const scav=scavengers([body])
  const activity=scav.steer(c,1,h)
  scav.dispose()
  assert.equal(body.remaining,.7)
  return activity
 }
 body.settled=false
 assert.equal(attempt(crab(.09)),undefined)
 body.settled=true
 assert.equal(attempt(crab(.65)),'Following scent')
 const above=crab(.09)
 above.a.pos.y+=.3
 assert.equal(attempt(above),'Following scent')
 assert.equal(attempt({...crab(.09),yaw:0}),'Following scent')
 const player=crab(.09)
 player.a.pilot={}
 assert.equal(attempt(player),undefined)
 const filterFeeder=crab(.09)
 filterFeeder.id=filterFeeder.a.id='long-clawed-porcelain-crab'
 filterFeeder.mode=19
 assert.equal(attempt(filterFeeder),undefined)
})

test('Crabs share opposite flanks, yield to danger and stop at the last bite',t=>{
 const body=remains(),scav=scavengers([body]),h=1/30
 t.after(()=>scav.dispose())
 const first=crab(.09),other=crab(-.09),waiting=crab(.1)
 assert.equal(scav.steer(first,1,h),'Scavenging')
 assert.ok(first.action>0&&body.remaining<.7)
 const after=body.remaining
 assert.equal(scav.steer(waiting,1,h),undefined)
 assert.equal(body.remaining,after)
 assert.equal(scav.steer(other,1,h),'Scavenging')
 assert.ok(body.remaining<after)
 first.threat=.9
 assert.equal(scav.steer(first,2,h),undefined)
 body.remaining=.0001
 assert.equal(scav.steer(waiting,3,h),'Scavenging')
 assert.equal(body.remaining,0)
 assert.equal(scav.steer(other,3,h),undefined)
 assert.equal(body.remaining,0)
})
