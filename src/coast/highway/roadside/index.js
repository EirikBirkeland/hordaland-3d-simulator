import * as T from '../../../../vendor/three/three.module.js'
import {Cell,Frame} from '../../village/batch.js'
import {villageMaterial} from '../../village/finishes.js'
import {corridor} from './corridor.js'
import {frontage} from './frontage.js'
import {lines} from './lines.js'
import {walls} from './walls.js'

// Each span needs at most two draws, regardless of the number of boards,
// utility fittings or house entrances. Share the village's texture array.
const span=192
function build({route,start,end},palette){
 const cells=new Map()
 const g=new Frame((_,range,color)=>{
  let cell=cells.get(range)
  if(!cell)cells.set(range,cell=new Cell(range,false))
  cell.finish=color?.layer?color:null
  if(cell.finish)color=color.color
  if(!palette.has(color))palette.set(color,new T.Color(color))
  cell.tint.copy(palette.get(color))
  return cell
 }).near(300)
 for(const b of route.booked)if(b.draw&&b.s>=start&&b.s<end)b.draw(g)
 // Poles and retaining walls are built only nearby. Keep the reservations
 // local to this span so the order of visits cannot influence placement.
 const poles=[]
 const site={...route,start,end,g,
  reserve(s,side,r){poles.push({s,side,r})}}
 lines(site)
 site.busy=(s,side,r)=>route.busy(s,side,r)||poles.some(p=>p.side===side&&Math.abs(s-p.s)<p.r+r)
 walls(site)
 return cells
}

export function roadside(ctx,roads,height,destinations=[],objects=[]){
 const map=corridor(roads,height,destinations,objects)
 frontage(map,objects)
 const tiles=[],active=new Set(),palette=new Map()
 let material=ctx.coast.children.find(m=>m.material?.facings)?.material
 for(const route of map.routes)for(let start=0;start<route.length;start+=span){
  const end=Math.min(start+span,route.length)
  const {x,y,z}=route.sample((start+end)/2)
  tiles.push({route,start,end,x,y,z,r:(end-start)*.5+46,meshes:null})
 }
 function load(tile){
  tile.meshes=[]
  for(const [range,cell] of build(tile,palette)){
   if(!cell.used)continue
   material??=villageMaterial()
   const mesh=new T.Mesh(cell.geometry(),material)
   mesh.name='Hordaland · roadside '+tile.route.road.id+' / '+tile.start+' / '+range
   mesh.matrixAutoUpdate=false
   mesh.castShadow=range>100
   mesh.receiveShadow=true
   ctx.coast.add(mesh)
   tile.meshes.push({mesh,range})
  }
  active.add(tile)
 }
 function unload(tile){
  for(const {mesh} of tile.meshes){
   mesh.removeFromParent()
   mesh.geometry.dispose()
  }
  tile.meshes=null
  active.delete(tile)
 }
 const last=new T.Vector3(Infinity,0,0),pending=[]
 let reach=0
 function schedule(p,distance){
  pending.length=0
  last.copy(p)
  reach=distance
  for(const tile of tiles){
   const d=(p.x-tile.x)**2+(p.y-tile.y)**2+(p.z-tile.z)**2
   if(tile.meshes){
    if(d>(reach+tile.r+110)**2)unload(tile)
   }else if(d<(reach+tile.r)**2)pending.push({tile,d})
  }
  pending.sort((a,b)=>b.d-a.d)
 }
 function update({camera,near,paused,fullRange}){
  const p=camera.position,full=fullRange||camera.userData?.fullRange
  const quality=full?2:near==='low'?.56:near==='medium'?.8:1
  const distance=300*quality+96,moved=last.distanceToSquared(p)
  if(moved>24**2||distance!==reach)schedule(p,distance)
  if(pending.length){
   // Jumps and still frames paint immediately. Normal riding has a buffer
   // ahead of the visible distance and a sub-millisecond scheduling budget.
   const deadline=moved>360**2||paused||full?Infinity:performance.now()+.72
   do load(pending.pop().tile)
   while(pending.length&&performance.now()<deadline)
  }
  for(const tile of active)for(const {mesh,range} of tile.meshes){
   mesh.visible=mesh.geometry.boundingBox.distanceToPoint(p)<range*quality
  }
 }
 return {update,cleared:map.cleared}
}
