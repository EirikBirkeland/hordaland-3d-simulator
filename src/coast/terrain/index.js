import {getJSON} from '../../sites.js'
import {createField} from './field.js'
import {stoneMaterial} from './materials.js'
import {relief} from './relief.js'
import {horizon} from './horizon.js'
import {treeline} from './treeline.js'
import {ferrycut} from './ferrycut.js'
import {crags} from './crags.js'
import {skerries} from './skerries.js'
import {tidal} from './tidal.js'
import {cobbles} from './cobbles.js'
import {talus} from './talus.js'
import {wrack} from './wrack.js'
import {rubble} from './rubble.js'
import {landmarks} from './landmarks.js'

export async function terrain(ctx){
 const field=createField(await getJSON('public/data/masland.json'),ctx.site)
 const stone=field.stone=stoneMaterial()
 const stems=[]
 field.stems=stems
 field.treeShade=(name,x,y,z,r,h)=>stems.push(x,y,z,r,h,name==='spruce'||name==='pine'?1:0)
 await horizon(ctx,field)
 const parts=[treeline(ctx,field),relief(ctx,field),crags(ctx,field,stone),skerries(ctx,field),ferrycut(ctx,field)]
 const pools=tidal(ctx,field,stone)
 field.pools=pools.pools
 parts.push(pools,cobbles(ctx,field),talus(ctx,field),wrack(ctx,field),rubble(ctx,field))
 landmarks(ctx,field,field.pools)
 const moving=parts.filter(p=>p?.update)
 return Object.assign(field,{
  update(frame){
   stone.userData.rain.value=frame.weather?.rain||0
   for(const p of moving)p.update(frame)
  }
 })
}
