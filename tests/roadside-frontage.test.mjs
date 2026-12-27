import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {asphalt} from '../src/coast/highway/asphalt.js'
import {registerSign} from '../src/coast/highway/roadside/registry.js'
import {corridor} from '../src/coast/highway/roadside/corridor.js'
import {frontage} from '../src/coast/highway/roadside/frontage.js'
import {roadside} from '../src/coast/highway/roadside/index.js'
import {walls} from '../src/coast/highway/roadside/walls.js'
import {lines} from '../src/coast/highway/roadside/lines.js'
import {Frame,Cell} from '../src/coast/village/batch.js'

const ground=()=>4.81
function road(id=990){
 const points=Array.from({length:481},(_,i)=>[5*i,0])
 return {id,ref:'570',w:6,points,ys:points.map(()=>5),flags:points.map(()=>0)}
}
const home=(x,z)=>({x,z,w:10,d:9,yaw:0,id:x,kind:'house'})

test('Entrances face the nearest lane and leave guardrails, signs, bores and hand-built scenes clear',()=>{
 const r=road()
 r.flags[100]=1
 const height=(x,z)=>x>580&&x<780&&z>6?1:ground()
 const homes=[home(130,21),home(270,-19),home(375,21),home(504,-18),home(624,19),home(834,20)]
 asphalt({coast:new T.Group()},[r],height)
 registerSign(r,375,1,3.8)
 const map=corridor([r],height,[{x:850,z:0}],homes)
 const [a]=map.routes
 assert.ok(a.sample(504).blocked&&a.sample(834).blocked)
 assert.ok(a.sample(624).rail&&!a.sample(624,-1).rail)
 assert.ok(!a.free(375,1,3.25)&&a.free(375,-1,3.25))
 assert.ok(!a.clear(130,21,.5)&&a.clear(130,21,.5,homes[0]))
 frontage(map,homes)
 const drives=a.booked.filter(b=>b.kind==='drive')
 assert.deepEqual(drives.map(b=>[b.s,b.side]).sort(),[[130,1],[270,-1]])
 assert.equal(a.booked.filter(b=>b.kind==='mail').length,2)
 assert.ok(map.cleared(130,11)&&map.cleared(270,-11)&&!map.cleared(375,11))
})

test('Mapped stops keep their verge and shelter tags, and rebuild deterministically after a jump',()=>{
 const r=road(501)
 const ctx={coast:new T.Group()}
 asphalt(ctx,[r],ground)
 const map=corridor([r],ground,[],[])
 frontage(map,[])
 const stop=map.routes[0].booked
 assert.ok(stop.some(b=>b.kind==='stop'&&b.side===-1&&Math.abs(b.s-1432)<=9))
 assert.ok(stop.some(b=>b.kind==='shelter'&&b.side===1&&Math.abs(b.s-1458.5)<=9))
 ctx.coast=new T.Group()
 const sim=roadside(ctx,[r],ground)
 const camera=new T.PerspectiveCamera()
 function jump(x){
  camera.position.set(x,6.4,0)
  sim.update({camera,paused:true})
  return ctx.coast.children.filter(m=>m.visible).map(m=>m.geometry.attributes.position.array)
 }
 const first=jump(1450)
 assert.ok(first.length>0)
 for(const p of first)for(let i=2;i<p.length;i+=3)assert.ok(Math.abs(p[i])>3)
 assert.deepEqual(jump(-1000),[])
 assert.deepEqual(jump(1450),first)
})

test('Utility spans, walls and their mutual clearances match at a streaming boundary',()=>{
 const r=road(501)
 const height=(_,z)=>4.8+Math.max(0,Math.abs(z)-5.5)
 asphalt({coast:new T.Group()},[r],height)
 const [route]=corridor([r],height,[],[]).routes
 function geometry(start,end){
  const part=new Cell(300,false),poles=[]
  const site={...route,start,end,g:new Frame(()=>part),
   reserve(s,side,r){poles.push({s,side,r})}}
  lines(site)
  const count=part.count
  assert.ok(count>0)
  site.busy=(s,side,r)=>poles.some(p=>p.side===side&&Math.abs(s-p.s)<p.r+r)
  walls(site)
  assert.ok(part.count>count)
  const vertices=[]
  for(let i=0;i<part.count*3;i+=3)vertices.push(part.pos.slice(i,i+3).join(','))
  return vertices
 }
 const whole=geometry(1536,1920)
 const split=[...geometry(1536,1728),...geometry(1728,1920)]
 assert.deepEqual(split.sort(),whole.sort())
})
