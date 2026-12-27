// node tools/bench.mjs [--all] [--detail=high|medium|low] [--json]
// Fixed simulation clock. Only the two synchronous updates are timed.
import {readFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import * as T from '../vendor/three/three.module.js'
import {sites,loadSite,depthPath} from '../src/sites.js'
import {waterSystem,plankton} from '../src/water.js'
import {shoals,populate} from '../src/schools.js'
import {reef} from '../src/reef.js'

const {values:{all,detail,json}}=parseArgs({options:{
 all:{type:'boolean'},json:{type:'boolean'},detail:{type:'string',default:'high'}
}})
if(!['high','medium','low'].includes(detail))throw Error('Expected --detail=high, medium or low')
const hz=60,warmup=60,samples=120,rad=Math.PI/180
const camera=new T.PerspectiveCamera(61,16/9,.026,220)
const frustum=new T.Frustum(),projection=new T.Matrix4()

// The renderer draws the entire surviving batch. A second per-instance
// frustum test here would underestimate the work submitted to the GPU.
function instances(o,g){
 if(o.isInstancedMesh)return o.count
 if(!g.isInstancedBufferGeometry)return 1
 // Without a GL binding state, infer capacity from the instance attributes.
 let count=g.instanceCount
 for(const a of Object.values(g.attributes)){
  const b=a.isInterleavedBufferAttribute?a.data:a
  if(b.isInstancedBufferAttribute||b.isInstancedInterleavedBuffer)
   count=Math.min(count,b.count*b.meshPerAttribute)
 }
 if(!Number.isFinite(count))throw Error('Unbounded instance count')
 return count
}

function submitted(root){
 let triangles=0,draws=0,points=0
 root.updateMatrixWorld()
 root.traverseVisible(o=>{
  if(!(o.isMesh||o.isPoints)||!o.layers.test(camera.layers))return
  if(o.frustumCulled&&!o.intersectsFrustum(frustum))return
  const g=o.geometry,n=instances(o,g),range=g.drawRange
  if(!n)return
  const end=Math.min(g.index?.count??g.attributes.position.count,range.start+range.count)
  function draw(material,start=0,count=Infinity){
   if(!material?.visible)return
   const size=Math.min(end,start+count)-Math.max(0,range.start,start)
   if(size<=0)return
   const passes=material.transparent&&material.side===T.DoubleSide&&!material.forceSinglePass?2:1
   draws+=passes
   if(o.isPoints)points+=passes*n*size
   else triangles+=passes*n*Math.floor(size/3)
  }
  if(Array.isArray(o.material)){
   for(const group of g.groups)draw(o.material[group.materialIndex],group.start,group.count)
  }else draw(o.material)
 })
 return {triangles,draws,points}
}

function summarize(rows){
 const result={}
 for(const key of Object.keys(rows[0])){
  const a=rows.map(r=>r[key]).sort((a,b)=>a-b),n=a.length
  result[key]={median:(a[(n-1)>>1]+a[n>>1])/2,p95:a[Math.ceil(.95*n)-1]}
 }
 return result
}

async function run(index){
 const key=depthPath(sites[index])
 if(sites[index].id!=='trench')globalThis.__pack[key]=JSON.parse(readFileSync(new URL('../'+key,import.meta.url)))
 const site=await loadSite(index),water=waterSystem(),life=shoals(water)
 site.seed=1580
 const ocean=new T.Group().add(water.sky,plankton(water.uniforms))
 const ground=await reef(site,water,life)
 populate(site,ground,life)
 const results=[]
 let frame=0
 for(const [name,x,z,h,p,lift,depth] of [...site.spots,...(ground.caverns?.spots??[])]){
  const y=depth?-depth:site.floor(x,z)+(lift??2.13)
  const rows=[]
  // Hold the map pose, then swim a small circle with a 70 degree pan.
  for(let i=-warmup;i<2*samples;i++){
   const phase=2*Math.PI*Math.max(0,i-samples)/samples
   const s=Math.sin(phase),advance=.55*(1-Math.cos(phase)),strafe=.55*s
   const px=x+advance*Math.sin(h*rad)+strafe*Math.cos(h*rad)
   const pz=z-advance*Math.cos(h*rad)+strafe*Math.sin(h*rad)
   camera.position.set(px,T.MathUtils.clamp(y,(ground.swimBed??ground.bed)(px,pz)+.21,-.28),pz)
   ground.caverns?.constrain(camera.position,camera.position,.21,ground.swimBed)
   camera.rotation.set((p-8*Math.sin(phase*2))*rad,-(h+35*s)*rad,0,'YXZ')
   camera.updateMatrixWorld()
   const t=++frame/hz
   water.uniforms.clock.value=t
   camera.getWorldDirection(water.uniforms.gaze.value)
   const start=performance.now()
   ground.update?.(camera,t,detail)
   const mid=performance.now()
   life.update(camera,t,detail,null)
   const end=performance.now()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const g=submitted(ground.group),l=submitted(life.group),w=submitted(ocean)
   if(i>=0)rows.push({
    groundMs:ground.update?mid-start:0,lifeMs:end-mid,updateMs:end-(ground.update?start:mid),
    visible:life.visible,groundTris:g.triangles,lifeTris:l.triangles,
    triangles:g.triangles+l.triangles+w.triangles,draws:g.draws+l.draws+w.draws,points:g.points+l.points+w.points
   })
  }
  results.push({spot:name,hold:summarize(rows.slice(0,samples)),swim:summarize(rows.slice(samples))})
 }
 const report={site:site.id,items:life.items.length,groundUpdate:!!ground.update,results}
 ground.dispose()
 life.dispose()
 ocean.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 return report
}

// The survey texture does not affect geometry or simulation. Skip browser decoding.
globalThis.__pack={}
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const reports=[]
for(const [i,site] of sites.entries())if(all||site.id==='duesund')reports.push(await run(i))
if(json)console.log(JSON.stringify({node:process.version,hz,warmup,samples,detail,reports},null,2))
else{
 console.log(`Node ${process.version} · ${detail} · 16:9 · ${hz} Hz · ${warmup} warmup per spot · ${samples} frames per row`)
 console.log('Median/p95 per frame · update time excludes renderer · estimated submissions include sky and plankton')
 for(const {site,items,groundUpdate,results} of reports){
  console.log(site,items,'items',groundUpdate?'':'(no ground update)')
  const table=[]
  for(const result of results)for(const mode of ['hold','swim']){
   const row={spot:result.spot,mode}
   for(const [key,{median,p95}] of Object.entries(result[mode])){
    const fmt=x=>key.endsWith('Ms')?x.toFixed(3):String(x)
    row[key]=fmt(median)+'/'+fmt(p95)
   }
   table.push(row)
  }
  console.table(table)
 }
}
