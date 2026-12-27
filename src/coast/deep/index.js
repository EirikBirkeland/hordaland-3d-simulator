import {Group} from '../../../vendor/three/three.module.js'
import {getJSON,random} from '../../sites.js'
import {wakes} from '../../fjord/silt.js'
import {tracks} from '../../fjord/tracks.js'
import {deepField} from './field.js'
import {offshore} from './navigation.js'
import {bed} from './bed.js'
import {dropstones} from './dropstones.js'
import {pens} from './pens.js'
import {traces} from './traces.js'
import {shellHash} from './hash.js'
import {wall} from './wall.js'
import {crabs} from './crabs.js'
import {nekton} from './nekton.js'
import {crownSpot,kronemanet} from './kronemanet.js'
import {snow} from './snow.js'

// A second, disjoint chart in the same local east/south coordinate system.
// No terrain or wildlife is extrapolated across the intervening fjord.
export async function deep(ctx){
 const survey=deepField(await getJSON('public/data/deep.json'))
 const field=offshore(survey,ctx.terrain)
 const {x,z}=field.center
 field.reserve(x,z,2)

 const subsea=new Group()
 subsea.name='Masfjorden · Outer basin'
 subsea.visible=false
 ctx.subsea.add(subsea)
 const patch={...ctx,subsea}
 const rocks={...field,clear:(u,v,r=0)=>
  (u-x-24)**2+(v-z+11)**2>(r+1.75)**2&&field.clear(u,v,r)}
 // Reserve solid obstacles and the roots of colonies before adding animals.
 // Build the other meshes only when the camera enters their part of the basin.
 const parts=[dropstones(patch,rocks),pens(patch,field)]
 if(ctx.marine)parts.push(snow(patch,crownSpot(field)))
 const bottom=field.height(x,z),face=field.height(2128,-1290)
 let seabed=false,settled=false,sponges=false
 function update(frame){
  const eye=frame.camera.position
  subsea.visible=!frame.air&&field.contains(eye.x,eye.z)
  if(!subsea.visible)return
  if(!seabed){
   parts.push(bed(patch,field))
   seabed=true
  }
  if(!settled&&(frame.fullRange||Math.abs(eye.y-bottom)<70)){
   parts.push(traces(patch,field),shellHash(patch,field))
   settled=true
  }
  if(!sponges&&(frame.fullRange||(eye.x-2128)**2+(eye.y-face)**2+(eye.z+1290)**2<95**2)){
   parts.push(wall(patch,field))
   sponges=true
  }
  for(const part of parts)part?.update?.(frame)
 }

 ctx.spots.push(
  {id:'trollkrabbe',name:'Trollkrabbe · 298 m',deep:true,x,z:z+.85,y:bottom+.40,heading:0,tilt:-22},
  {id:'sea-pens',name:'Sea pen garden',deep:true,x:x+23.25,z:z-10.45,y:field.height(x+24,z-12)+1.04,heading:26,tilt:-9},
  {id:'basin-wall',name:'Sponge wall',deep:true,x:2126.6,z:-1291.2,y:face+.50,heading:130.6,tilt:-10},
  {id:'twilight-shoal',name:'Twilight shoal',deep:true,x:x-36,z:z+2.2,y:-125,heading:0,tilt:0},
  crownSpot(field)
 )
 return {...field,update,dispose(){
  for(const part of parts)part?.dispose?.()
 }}
}

export function deepLife(ctx){
 const crustaceans=[]
 ctx.wildlife.community(env=>{
  const swim=nekton(env,ctx.deep)
  const crawl=crabs({...env,crustaceans,rand:random(70613)},ctx.deep)
  const drift=kronemanet({...env,rand:random(8172)},ctx.deep)
  return frame=>{
   if(!ctx.deep.contains(frame.camera.position.x,frame.camera.position.z))return
   swim?.(frame)
   crawl?.(frame)
   drift(frame)
  }
 },39277)
 // Reuse the dive's particle pool and the walking cycle of each individual.
 // The basin supplies its own contact surface to both effects.
 const dust=ctx.life?.sim?.dust
 if(!dust)return
 const group=new Group(),site={floor:ctx.deep.height,normal:ctx.deep.normal}
 group.name='Masfjorden · Fresh tracks'
 group.visible=false
 ctx.subsea.add(group)
 const ground={group,bed:ctx.deep.bed}
 const trail=tracks(site,ground,crustaceans,ctx.water,dust)
 const stir=wakes(site,ground,[],dust)
 let last
 return {update({camera,clock,paused,air,diving,sub}){
  const eye=camera.position
  const here=!air&&ctx.deep.contains(eye.x,eye.z)
  if(!here&&!group.visible)return
  group.visible=here
  if(paused||clock===last)return
  last=clock
  const body=here?(sub?.pos??(diving?eye:null)):null
  stir(clock,eye,body,sub?.radius)
  trail.update(clock,eye,body,sub?.radius)
 },dispose:trail.dispose}
}
