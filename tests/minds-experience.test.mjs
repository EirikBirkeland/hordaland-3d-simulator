import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from '../vendor/three/three.module.js'
import {experience} from '../src/fjord/ecology/experience.js'
import {individual,pelagic} from '../src/fjord/pelagic.js'
import {profiles} from '../src/species/index.js'

const floor=()=>-12,ground={bed:floor}
function resident(x=0,id='cod'){
 const pos=new Vector3(x,-6,0),a={id,pos,size:.65,scale:1,mat:new Matrix4().setPosition(pos)}
 individual(a,profiles[id],()=>.5)
 return a
}

test('Quiet observations carry over, a rush affects only fish in its path, and trust can recover',()=>{
 const a=resident(),b=resident(5),diver=new Vector3(2.5,-6,0)
 const memory=experience([a,b],ground)
 function observe(i){
  memory.update(i/30,1/30,diver)
  for(const fish of [a,b])memory.inspect(fish,i/30,diver,fish.pos.distanceTo(diver))
 }
 for(let i=1;i<=180;i++)observe(i)
 const saved=JSON.parse(JSON.stringify(memory.save()))
 assert.equal(saved['cod/0'].trust,1)
 const next=resident(),again=experience([next],ground,saved)
 assert.ok(next.memory.alertFactor<1)
 again.update(1,.03,diver)
 assert.ok(again.inspect(next,1,diver,2.5))
 const aim=again.steer(next,1,.03,diver,0,{})
 assert.ok(diver.x-aim.x<1.12+.69*next.length)
 assert.match(next.memoryNote,/quiet/)
 diver.x-=.08
 observe(181)
 assert.ok(a.memory.trust<0&&a.memory.alertFactor>1)
 assert.equal(a.memory.interest,null)
 assert.equal(b.memory.trust,1)
 assert.equal(memory.save()['cod/0'].trust,a.memory.trust)
 for(let i=182;i<=610;i++)observe(i)
 assert.equal(a.memory.trust,0)
 assert.ok(a.memory.interest)
 assert.ok(!a.memoryNote)
})

test('Hidden, piloted and threatened fish cannot gain trust, and vehicles have a separate response',()=>{
 const a=resident(),diver=new Vector3(2.5,-6,0)
 let bed=-4
 const memory=experience([a],{bed:()=>bed})
 let t=0
 function visit(p,radius=0,pred=0,h=.05){
  for(let i=0;i<130;i++){
   t+=h
   memory.update(t,h,p,radius)
   memory.inspect(a,t,p,p?a.pos.distanceTo(p):Infinity,radius,pred)
  }
 }
 visit(diver)
 bed=-12
 visit(null)
 visit(diver,1)
 visit(diver,0,.5)
 a.pilot={}
 visit(diver)
 a.pilot=null
 visit(diver,0,0,0)
 assert.deepEqual(memory.save(),{})
 visit(diver)
 assert.equal(a.memory.trust,1)
 visit(diver,1)
 assert.equal(a.memory.alertFactor,1)
 a.dead=true
 visit(null)
 assert.equal(a.memory.trust,0)
 assert.deepEqual(memory.save(),{})
})

test('Saved caution widens a non-curious resident’s flight distance for divers alone',()=>{
 function response(trust,radius){
  const a=resident(0,'ling'),site={floor,memories:{'ling/0':{trust}}}
  const advance=pelagic(site,{bed:floor},[a])
  advance(.03,.03,new Vector3(2.3+radius,-6,0),null,radius)
  return a.fear
 }
 assert.ok(response(-3,0)>response(0,0))
 assert.equal(response(-3,1),response(0,1))
})

test('A viewpoint jump and a slow approach over four substeps are distinct from a rush',()=>{
 const a=resident(),m=experience([a],ground)
 let t=0
 function frame(x){
  const diver=new Vector3(x,-6,0)
  for(let i=0;i<4;i++){
   t+=.025
   m.update(t,.025,diver,0,.1)
   m.inspect(a,t,diver,x)
  }
  return a.memory.trust
 }
 frame(12)
 assert.equal(frame(2.6),0)
 assert.equal(frame(2.54),0)
 assert.ok(frame(2.34)<0)
})

test('Old records keep their wins, reject invalid trust and store the actual bite location',()=>{
 const a=resident(),m=experience([a],ground,{'cod/0':{trust:999,wins:3,patch:[1,-3,2]}})
 assert.equal(a.memory.trust,0)
 assert.equal(a.memory.wins,3)
 assert.deepEqual(a.memory.patch,[1,-3,2])
 a.fedUntil=10
 a.meal={until:10,x:2.2236,y:-5,z:1}
 m.update(1,.05,null)
 const saved=m.save()
 assert.deepEqual(saved['cod/0'].patch,[2.224,-5,1])
 a.memory.patch[0]=0
 assert.equal(saved['cod/0'].patch[0],2.224)
})
