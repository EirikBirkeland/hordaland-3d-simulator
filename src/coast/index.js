import {planting} from './highway/places/masfjordnes/planting.js'
import {highway,highwaySteps,offshoreHeight} from './highway/index.js'
import {motorcycle} from './bike/index.js'
// One origin and simulation clock on both sides of the Duesund waterline.
import * as T from '../../vendor/three/three.module.js'
import {terrain} from './terrain/index.js'
import {village} from './village/index.js'
import {boats} from './boats/index.js'
import {green} from './green/index.js'
import {wreck} from './wreck/index.js'
import {setDrawRange} from '../screenshot.js'
import {grunneviken} from './wildlife/grunneviken.js'
import {wildlife} from './wildlife/index.js'
import {sky} from './sky/index.js'
import {storevatnet} from './storevatnet/index.js'
import {nav} from './nav/index.js'
import {coastWater} from './water/index.js'
import {deep,deepLife} from './deep/index.js'
import {habitat} from './habitat/index.js'

function release(roots){
 const resources=new Set()
 for(const root of roots){
  root.removeFromParent()
  root.traverse(o=>{
   if(o.geometry)resources.add(o.geometry)
   if(o.isInstancedMesh)resources.add(o)
   if(o.shadow)resources.add(o.shadow)
   if(o.material)for(const mat of [o.material].flat()){
    if(resources.has(mat))continue
    resources.add(mat)
    // Uniforms include the global reef maps and render targets. Leave their
    // lifetime to waterSystem and finish.
    for(const map of Object.values(mat))if(map?.isTexture)resources.add(map)
   }
  })
 }
 for(const item of resources)item.dispose()
}
const builders={
 terrain:[terrain,'Shaping Duesundøyna','Ridges, exposed rock and tidal pools'],
 deep:[deep,'Mapping the outer basin','Deep fjord bathymetry'],
 village:[village,'Building the village','Houses, boathouses and local roads'],
 boats:[boats,'Launching the fleet','Cable ferry, harbour traffic and moorings'],
 green:[ctx=>green(ctx,add=>planting(add,offshoreHeight(ctx))),'Growing the forest','Tree stands, undergrowth and coastal grass'],
 wreck:[wreck,'Assembling D/S Masfjord','Hull, wheelhouse and wreck habitat'],
 wildlife:[wildlife,'Populating the shoreline','Seabirds, seals and shoals'],
 habitat:[habitat,'Building underwater habitats','Kelp, rock shelves and reef life'],
 deepLife:[deepLife,'Populating the deep fjord','Deep-water fish and invertebrates'],
 grunneviken:[grunneviken,'Detailing Grunnevika','Tidal flats and shallow-water life'],
 highway:[highway,'Loading regional terrain','Gulen and Masfjorden'],
 sky:[sky,'Preparing the sky','Clouds, sunlight and atmospheric haze'],
 motorcycle:[motorcycle,'Building the motorcycle','V4, rider and route network'],
 lake:[storevatnet,'Detailing Storevatnet','Island woodland, trout and freshwater habitats'],
 nav:[ctx=>ctx.deep.navigation(nav(ctx)),'Charting the coast','Landings, dive sites and navigation']
}
const previewBergen=new URLSearchParams(globalThis.location?.search).get('bergen')==='1'
export const coastSteps=Object.keys(builders).length+highwaySteps+Number(previewBergen)
export async function createCoast({renderer,scene,camera,water,renderDive,site,ground,life,marine,loading}){
 const coast=new T.Group(),subsea=new T.Group()
 coast.name='Duesundøyna'
 subsea.name='Sandnesosen'
 const ctx={renderer,scene,camera,water,renderDive,site,ground,life,marine,coast,subsea,loading,spots:[],blocks:[],decks:[]}
 const parts=[]
 const tide=coastWater(renderer,water,renderDive)
 const renderGroups={coast,subsea,ground:ground.group,life:life.group,marine}
 const originalFog=scene.fog,background=scene.background
 const shadows=renderer.shadowMap
 const initial={enabled:shadows.enabled,type:shadows.type,autoUpdate:shadows.autoUpdate,needsUpdate:shadows.needsUpdate}
 scene.add(coast)
 ground.group.add(subsea)
 function dispose(){
  for(const part of parts.reverse())part?.dispose?.()
  tide.dispose()
  release([coast,subsea])
  scene.fog=originalFog
  scene.background=background
  Object.assign(shadows,initial)
  camera.far=220
  camera.near=.026
  camera.updateProjectionMatrix()
 }
 try{
  if(previewBergen){
   ctx.bergen=await import('./bergen-preview.js')
   coast.userData.bergenPreview=true
  }
  const pond=new URLSearchParams(globalThis.location?.search).get('coast')==='pond'
   ?await import('./pond/index.js'):null
  for(const [key,[build,label,info]] of Object.entries(builders)){
   await loading?.stage(label,info)
   ctx[key]=await build(ctx)
   parts.push(ctx[key])
   if(key==='terrain'&&pond)ctx.terrain.flooded=pond.footprint(ctx.terrain.height)
   if(key==='wildlife')ctx.wildlife.community(ctx.wreck.fish,1944)
  }
  if(ctx.bergen){
   await loading?.stage('Building Bergen','Loading the experimental city geometry')
   parts.push(await ctx.bergen.loadBergen(ctx))
  }
  water.wakes?.attach(coast)
  if(pond)parts.push(pond.createPond(ctx))
 }catch(error){dispose();throw error}
 // A map jump also moves a piloted sub. Look up its current chart before
 // placement and motion so it never clamps to the other patch of seabed.
 const subGround={...ground,swimBed:ctx.nav.subBed,get bounds(){
  const {x,z}=camera.position
  return ctx.deep.contains(x,z)?ctx.deep.bounds:ctx.terrain.bounds
 }}
 ctx.spots.push({id:'island',name:'Island from above',x:-26,y:135,z:217,heading:34,tilt:-21})
 ctx.spots.push({id:'panorama',name:'Grunnevika panorama',x:-466,y:69,z:-105,heading:4,tilt:-15})
 const order=['ferry-landing','ferry-deck','nesjane-pier','island','masfjord','wheelhouse','funnel','crab-pot','seal-watch','eider-cove','oystercatchers','rock-pool','naust','pine-point','west-ridge','crab-shelf','herring-run','kelp-forest','scallop-bank','deep-ledge']
 const rank=spot=>order.includes(spot.id)?order.indexOf(spot.id):order.length
 const spots=[...ctx.spots].sort((a,b)=>rank(a)-rank(b))
 // Keep inspection viewpoints addressable by ?coast= without giving them map pins.
 const debugOnly=new Set([
  'wheelhouse','funnel','crab-pot','seal-watch','eider-cove',
  'oystercatchers','rock-pool','crab-shelf','herring-run','scallop-bank'
 ])
 const coastSpots=spots.filter(s=>!s.deep&&!debugOnly.has(s.id))
 const deepSpots=spots.filter(s=>s.deep)
 const arrival=spots.find(s=>s.id==='ferry-landing')
 const updates=parts.filter(p=>p?.update)
 const chart={bounds:ctx.terrain.bounds,height:ctx.terrain.height,roads:ctx.village.roads,buildings:ctx.village.sites}
 function update(frame){
  setDrawRange(camera,frame.air&&!frame.underwater,!!frame.fullRange)
  for(const part of updates)part.update(frame)
 }
 // All five outcrops share the same strata shader. Submit one on the
 // first submerged view even if the camera faces away. The GPU clips it
 // normally and a later turn won't trigger compilation during the swim.
 let strataReady=false
 function render(near,lens){
  if(ctx.lake.under(camera.position))return ctx.lake.render(near,lens)
  const rock=!strataReady&&camera.position.y<0&&ctx.habitat.sites.find(s=>s.outcrop.parent.visible)?.outcrop
  if(!rock)return tide.render(scene,camera,near,lens,renderGroups)
  const cull=rock.frustumCulled
  try{
   rock.frustumCulled=false
   tide.render(scene,camera,near,lens,renderGroups)
   strataReady=true
  }finally{rock.frustumCulled=cull}
 }
 return {lake:ctx.lake,boats:ctx.boats,highway:ctx.highway,motorcycle:ctx.motorcycle,wildlife:ctx.wildlife,spots,coastSpots,deepSpots,deep:ctx.deep,arrival,nav:ctx.nav,
  occluded:ctx.habitat.occluded,beforeMove:ctx.boats.beforeMove,engineSound:ctx.boats.engineSound,subGround,chart,update,render,dispose}
}
