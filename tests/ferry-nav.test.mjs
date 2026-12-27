import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three/three.module.js'
import {createField} from '../src/coast/terrain/field.js'
import {horizon} from '../src/coast/terrain/horizon.js'
import {relief} from '../src/coast/terrain/relief.js'
import {offshoreHeight} from '../src/coast/highway/index.js'
import {southRoad} from '../src/coast/highway/places/masfjordnes/land.js'
import {southRamp} from '../src/coast/highway/places/masfjordnes/slip.js'
import {quay} from '../src/coast/highway/places/masfjordnes/quay.js'
import {batch} from '../src/coast/village/batch.js'
import {alignments} from '../src/coast/village/plan.js'
import {ramp} from '../src/coast/village/ramp.js'
import {boats} from '../src/coast/boats/index.js'
import {world} from '../src/coast/boats/yard.js'
import {halfPeriod,ferryPeriod,halfLength} from '../src/coast/boats/crossing.js'
import {roadNetwork} from '../src/coast/bike/drive.js'
import {ferryRide} from '../src/coast/bike/ferry.js'
import {nav} from '../src/coast/nav/index.js'

const json=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)))
const camera=new T.PerspectiveCamera(),p=camera.position,prev=new T.Vector3()
const ctx={camera,coast:new T.Group(),subsea:new T.Group(),blocks:[],decks:[],spots:[],
 ground:{},water:{material:()=>new T.MeshBasicMaterial({vertexColors:true})}}
const near=(v,y,e=.001)=>assert.ok(Math.abs(v-y)<e,v+' vs '+y)
const at=(base,x,z)=>world(base.x,base.z,base.yaw,x,z)
function place(base,x,z,y=3.2){
 const [u,v]=at(base,x,z)
 p.set(u,y,v)
}
function move(clock,x=0,z=0,dy=0,diving=false){
 const frame={camera,clock,diving,dt:.05,ascend:dy>0,descend:dy<0}
 ctx.boats.beforeMove(frame)
 prev.copy(p)
 const [u,v]=world(p.x,p.z,southRamp.yaw,x,z)
 p.set(u,p.y+dy,v)
 ctx.nav.constrain(p,prev,frame.dt,frame)
}

before(async t=>{
 t.mock.method(globalThis,'fetch',async file=>({ok:true,json:async()=>json(file)}))
 const terrain=ctx.terrain=createField(json('public/data/masland.json'))
 await horizon(ctx,terrain)
 relief(ctx,terrain)
 const {g}=batch(ctx),roads=alignments()
 ramp({ctx,g,roads})
 ctx.boats=boats(ctx)
 const offshore=offshoreHeight(ctx)
 const {zmin,rows,step}=terrain.grid
 const height=(x,z)=>z>zmin+(rows-1)*step?offshore(x,z):terrain.height(x,z)
 quay({ctx,g,height})
 ctx.highway={height}
 const road=roadNetwork([southRoad],height)
 ctx.motorcycle=ferryRide(ctx.ferry,road.surface)
 ctx.nav=nav(ctx)
})
after(()=>ctx.boats?.dispose())

test('Observer can walk the moving deck, exit to the far apron and return aboard',()=>{
 const {ferry,nav}=ctx
 place(ferry,-2.2,10)
 move(0)
 move(halfPeriod*.65)
 assert.ok(p.z>ctx.terrain.bounds[3])
 // A sprint into the rail stays aboard even beyond the old chart.
 move(halfPeriod*.65,-6)
 near((p.x-ferry.x)*ferry.cos-(p.z-ferry.z)*ferry.sin,-5.06)
 near(p.y,3.2)
 move(halfPeriod*.65,2.86)
 move(halfPeriod)
 const steps=Math.round((halfLength-10+20)*10)
 for(let i=1;i<=steps;i++){
  move(halfPeriod+i*.03,0,.1)
  near(p.y,1.65+southRamp.level(i*.1-halfLength+10),.015)
 }
 const [x,z]=at(southRamp,-2.2,20)
 near(p.x,x)
 near(p.z,z)
 near(nav.standing(x,z),3.75)
 near(nav.standing(123.1,932.7),3.82)
 // Descend the same grade. Overshooting the deck height would detach
 // the observer the moment the ship begins to move.
 for(let i=1;i<=steps;i++)move(halfPeriod+(steps+i)*.03,0,-.1)
 near(p.y,3.2)
 move(ferryPeriod)
 const [X,Z]=at(ferry,-2.2,10)
 near(p.x,X)
 near(p.z,Z)
})

test('A closed south gate stops both modes and a flying observer can land',()=>{
 for(const diving of [true,false]){
  place(southRamp,-2.2,5,1.65+southRamp.level(5))
  move(0,0,-4,0,diving)
  const ahead=(p.x-southRamp.x)*ctx.ferry.sin+(p.z-southRamp.z)*ctx.ferry.cos
  near(ahead,southRamp.gateZ+.0675+.23)
  near(p.y,1.65+southRamp.level(ahead))
 }
 place(southRamp,-2.2,20,9)
 move(0,0,0,-8)
 near(p.y,3.75)
})

test('Seabed, swimmer clearance and the submerged ferry agree beyond the island grid',()=>{
 const {nav,ferry,terrain}=ctx
 const bed=ctx.subsea.getObjectByName('Masfjordnes · Ferry channel seabed')
 assert.equal(bed.userData.submergedOnly,true)
 for(const distance of [-420,-320,-140,-22,2]){
  place(southRamp,0,distance,1)
  const hit=new T.Raycaster(p,new T.Vector3(0,-1,0)).intersectObject(bed)[0]
  assert.ok(hit,'Missing terrain at '+distance)
  const y=nav.floor(p.x,p.z)
  near(hit.point.y,y)
  p.y=y+.27
  move(0,0,0,-.35,true)
  near(p.y,y+.21)
 }
 move(halfPeriod)
 place(ferry,-2,0,-2)
 move(halfPeriod,0,0,2,true)
 near(p.y,-1.21)
 // Only the ferry channel continues past the southern chart edge.
 assert.equal(terrain.bounds[3],300)
 assert.equal(nav.contains(-10,301),false)
 p.set(-10,-4,299.7)
 move(halfPeriod,0,.45,0,true)
 near(p.z,299.77)
})

test('The crossing hull diverts a swimmer without towing them or forcing a dive',()=>{
 const {ferry}=ctx
 const start=halfPeriod*.68
 move(start)
 place(ferry,.2,18,.4)
 const here=p.clone()
 for(let i=1;i<=55;i++){
  move(start+i*.16,0,0,0,true)
  near(p.y,.4)
 }
 const across=(p.x-ferry.x)*ferry.cos-(p.z-ferry.z)*ferry.sin
 assert.ok(across>=5.47+.23-1e-6)
 assert.ok(p.distanceTo(here)<12)
})
