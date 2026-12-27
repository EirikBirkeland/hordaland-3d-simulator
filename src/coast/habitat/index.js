import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {rockRange} from '../../fjord/rock-range.js'
import {zones} from './zones.js'
import {batch,detailCull,gardenFinish} from './batch.js'
import {stone} from './stone.js'
import {shade} from './shade.js'
import {shading} from './shading.js'
import {contact} from './contact.js'
import {samples} from './samples.js'
import {footprints} from './footprints.js'
import {neighbours,contactLight} from './neighbours.js'
import {arch} from './arch.js'
import {gallery} from './gallery.js'
import {wall} from './wall.js'
import {sill} from './sill.js'
import {rift} from './rift.js'
import {residents} from './residents.js'
import {shoal} from './shoal.js'
import {crevice} from './crevice.js'
import {plumes} from './plumes.js'
import {grazers} from './grazers.js'
import {dulse} from './dulse.js'
import {sponges} from './sponges.js'
import {hydroids} from './hydroids.js'
import {tubes} from './tubes.js'
import {tunicates} from './tunicates.js'
import {barnacles} from './barnacles.js'
import {lace} from './lace.js'

const formations={arch,gallery,wall,sill,rift}
const communities=[residents,crevice,plumes,grazers,shoal]
const gardens=[dulse,sponges,hydroids,tubes,tunicates,barnacles,lace]

// Share the outcrop between settlers. A reserved footprint works in 3D,
// leaving both the top and the undersurface of an overhang available.
function settlement(anchors,site,rand){
 const occupied=[],eye=new T.Vector3(...site.eye)
 const view=new T.Vector3(...site.target).sub(eye).normalize()
 const v=new T.Vector3()
 // Leave the backs colonised, with denser growth on the exposed stone
 // near each entrance. Cut the bias on surfaces facing into the stack.
 const choices=anchors.map(a=>{
  v.subVectors(a.p,eye)
  const d=v.length()
  v.normalize()
  const mouth=Math.max(0,-a.n.dot(v))*Math.max(0,v.dot(view))/(1+d*d*.015)
  return {a,priority:rand()/(1+10*mouth)}
 }).sort((a,b)=>a.priority-b.priority)
 return function select(n,filter=()=>true,r=.09){
  const found=[]
  for(const {a} of choices){
   if(found.length>=n)break
   if(!filter(a)||occupied.some(o=>a.p.distanceToSquared(o.p)<(r+o.r)**2))continue
   occupied.push({p:a.p,r})
   found.push(a)
  }
  return found
 }
}

function waypoint({id,name,eye,target}){
 const [x,y,z]=eye
 const d=new T.Vector3(...target).sub(new T.Vector3(...eye)).normalize()
 return {id,name,x,y,z,heading:(Math.atan2(d.x,-d.z)*180/Math.PI+360)%360,tilt:Math.asin(d.y)*180/Math.PI}
}

function build(ctx,zone,stoneMaterial,gardenMaterial,seed){
 const floor=ctx.terrain.height
 const parts=[]
 function rock(center,size,options){
  parts.push(stone(center,size,options,seed+503*parts.length))
 }
 const view=formations[zone.id]({site:zone,floor,rock,rand:random(seed)})
 shade(parts,floor)
 const collider=contact(parts,floor)
 const site={...zone,...view,...collider}
 const group=new T.Group(),bed=batch(),garden=batch()
 group.name=site.name
 for(const g of parts)bed.emit(null,g)
 const outcrop=bed.build(group,stoneMaterial,'Bedrock · '+site.name)
 const bounds=outcrop.geometry.boundingBox
 const anchors=samples(parts,floor,collider,random(seed+791))
 const check=new T.Vector3()
 // The wider coast keeps clear of this entire site. Here local residents
 // can swim beneath its roofs, so use the actual surfaces for clearance.
 const env={site,floor,select:settlement(anchors,site,random(seed+213)),anchors,clear:collider.clear,
  valid:(x,y,z,r=.15)=>y<-r&&collider.clear(check.set(x,y,z),r)}
 ctx.wildlife?.community?.(life=>{
  const updates=[]
  for(const [i,create] of communities.entries()){
   const step=create({...life,...env,rand:random(seed+4229*i+113)})
   if(step)updates.push(step)
  }
  return frame=>{
   if(frame.paused||frame.air||bounds.distanceToPoint(frame.camera.position)>65)return
   for(const step of updates)step(frame)
  }
 },seed)
 for(const [i,grow] of gardens.entries())grow({...env,emit:garden.emit,rand:random(seed+3637*i+617)})
 const patch=neighbours(site,outcrop,garden,ctx.wildlife?.items??[],random(seed+4855))
 const detail=garden.build(group,gardenMaterial,'Colonies · '+site.name)
 const cull=detailCull(detail,garden.patches)
 ctx.subsea.add(group)
 // Keep the shoal on the open-water approach even when a diver arrives
 // close enough to see individual polyps partway along the route.
 const entry=site.closeup?{...site,...site.closeup}:site
 ctx.spots.push(waypoint(entry))
 return {...entry,bounds,outcrop,patch,
  update(eye,air,limit){
   group.visible=limit>rockRange.max||bounds.distanceToPoint(eye)<(air?65:125)
   if(group.visible)cull(eye,air&&limit<=rockRange.max?0:limit)
  }
 }
}

export function habitat(ctx){
 const stoneMaterial=shading(ctx.water.material(0)),gardenMaterial=ctx.water.material(0)
 const range=gardenFinish(gardenMaterial)
 const sites=zones.map((zone,i)=>build(ctx,zone,stoneMaterial,gardenMaterial,128519+i*7337))
 const floorLight=footprints(ctx.terrain,sites),closeLight=contactLight(stoneMaterial,sites,range)
 function dispose(){floorLight?.();closeLight?.()}
 function roof(x,z){
  for(const site of sites){
   if(Math.abs(x-site.x)<=site.r&&Math.abs(z-site.z)<=site.r)return site.roof(x,z)
  }
  return -Infinity
 }
 function constrain(p,old,clearance=.21,floor=ctx.terrain.height){
  for(const site of sites){
   if(site.bounds.distanceToPoint(p)<=clearance)return site.constrain(p,old,clearance,floor)
  }
 }
 // A species just beyond a thin wall can be within guide range even
 // when its whole silhouette is hidden. Check only genuine guide hits.
 const hits=[]
 function occluded(ray,distance){
  for(const {bounds,outcrop} of sites){
   if(bounds.distanceToPoint(ray.ray.origin)>distance||!ray.ray.intersectsBox(bounds))continue
   hits.length=0
   ray.intersectObject(outcrop,false,hits)
   if(hits.length&&hits[0].distance<distance-.001)return true
  }
  return false
 }
 function update({camera,air,detailMeters=rockRange.initial}){
  range.value=detailMeters
  for(const site of sites)site.update(camera.position,air,detailMeters)
 }
 return {sites,roof,constrain,occluded,update,dispose}
}
