import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Group,Matrix4,MeshBasicMaterial} from '../vendor/three/three.module.js'
import {random} from '../src/sites.js'
import {crustaceans} from '../src/fjord/crustaceans.js'
import {engage,defend} from '../src/fjord/crust/defence.js'

const ahead=new Vector3(.6,.2,0),side=new Vector3(.3,.2,.5)
function lobster(draw=.65,caution=0){
 return {x:0,z:0,yaw:0,L:.32,speed:0,a:{pos:new Vector3()},state:{},rand:()=>draw,
  recall:{caution,encounters:0,reach:0}}
}

test('A lobster anticipates a repeated reach, but loses the pattern after a delay or angle change',()=>{
 for(const [eye,time,response] of [[ahead,2,'parry'],[side,2,'yield'],[ahead,8,'yield']]){
  const c=lobster()
  assert.equal(engage(c,ahead,1),'yield')
  c.state.left=0
  defend(c,1.9)
  // Watching a moving hand does not rewrite the bearing of the last reach.
  c.tool=side
  defend(c,1.95)
  assert.equal(engage(c,eye,time),response)
  defend(c,time+.35)
  if(response==='parry'){
   assert.ok(c.counter>.95&&c.speed>0)
   assert.equal(engage(c,eye,time+1),'yield')
  }else assert.ok(c.counter===0&&c.speed<0)
 }
})

test('Rejected challenges leave caution unchanged, and a tail-first encounter starts with a turn',()=>{
 const c=lobster(0,.95)
 assert.equal(engage(c,null,1),null)
 assert.equal(engage(c,new Vector3(0,2,0),1),null)
 assert.equal(c.recall.caution,.95)
 c.yaw=Math.PI
 assert.equal(engage(c,ahead,1),'yield')
 assert.equal(c.recall.caution,1)
 assert.equal(engage(c,side,1.25),null)
 defend(c,1.35)
 assert.ok(c.speed===0&&c.goal===0)
 c.yaw=.15
 defend(c,1.45)
 assert.ok(c.speed<0)
})

test('A wary lobster guards sooner and hands a sustained retreat to its den controller',()=>{
 const calm=lobster(.4),wary=lobster(.4,1)
 calm.den=wary.den={}
 calm.tool=wary.tool=new Vector3(1.1,.2,0)
 assert.equal(defend(calm,1),false)
 assert.equal(defend(wary,1),true)
 calm.tool=wary.tool=ahead
 assert.equal(defend(calm,1.1),true)
 assert.equal(defend(calm,2.5),true)
 assert.equal(defend(wary,2.5),false)
 assert.ok(wary.state.pressed&&!calm.state.pressed)
 wary.tool=null
 assert.equal(defend(wary,3),false)
 assert.equal(wary.state.pressed,false)
 wary.tool=ahead
 assert.equal(defend(wary,4),true)
 assert.equal(engage(calm,ahead,4),'parry')
 assert.equal(engage(wary,ahead,4),'yield')
})

test('A resident raises its claws, backs in and stays in shelter under sustained pressure',()=>{
 const site={index:1,floor:()=>-4,normal:()=>new Vector3(0,1,0)}
 const ground={group:new Group(),bed:site.floor,swimBed:site.floor,rocks:[]}
 const water={material:()=>new MeshBasicMaterial(),uniforms:{dim:{value:null}}}
 const a={id:'lobster',size:.32,scale:1,pos:new Vector3(34.5,-4,-36.5),mat:new Matrix4()}
 const sim=crustaceans(site,ground,[a],random(300),null,water)
 const d=a.den,eye=a.pos.clone().addScaledVector(new Vector3(d.fx,.3,d.fz),.58)
 let frame=0
 function advance(count,tool=true){
  for(let i=0;i<count;i++)sim.update(++frame/30,1/30,tool?eye:null,tool)
 }
 advance(20)
 assert.ok(a.pose[3]<-.7&&d.along(a.pos)>.35)
 advance(120)
 assert.ok(d.along(a.pos)<.06)
 // Outlast the usual wait after retreating.
 for(let i=0;i<720;i++){
  advance(1)
  assert.equal(a.activity,'Sheltering in its den')
 }
 advance(30,false)
 assert.equal(a.activity,'Leaving its den')
 sim.dispose()
})
