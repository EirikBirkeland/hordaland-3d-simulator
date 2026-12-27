import {approach} from './approach/index.js'
import {build as duesund} from './duesund/index.js'
import {source, alignments} from './plan.js'
import {batch} from './batch.js'
import {survey} from './survey.js'
import {roads} from './roads.js'
import {bridge} from './bridge.js'
import {marks} from './marks.js'
import {lanes} from './lanes.js'
import {power} from './power.js'
import {parking} from './parking.js'
import {cars} from './cars.js'
import {terminal} from './terminal.js'
import {ramp} from './ramp.js'
import {ferrygear} from './ferrygear.js'
import {fensfjord} from './fensfjord.js'
import {quay} from './quay.js'
import {piers} from './piers.js'
import {dockgear} from './dockgear.js'
import {supply} from './supply.js'
import {house} from './house.js'
import {facade} from './facade.js'
import {roof} from './roof.js'
import {deck} from './deck.js'
import {naust} from './naust.js'
import {outbuild} from './outbuild.js'
import {signs} from './signs.js'

function viewpoints(v){
  v.ctx.spots.push(
    {id:'ferry-landing',name:'Duesund ferry landing',x:338.5,y:3.453,z:144,heading:193,tilt:-5},
    {id:'nesjane-pier',name:'Old Duesund pier',x:54.2,y:2.9,z:-430.65,heading:34,tilt:-10},
    {id:'naust',name:'Timber boathouses',x:-27.4,y:2.25,z:-268,heading:281,tilt:8}
  )
}

// Shared alignments keep the visible asphalt, railings, vehicle positions,
// walkable surfaces and vegetation clearances in the same local coordinates.
export function village(ctx){
  const {g,finish,update}=batch(ctx)
  const v={ctx,g,source,height:ctx.terrain.height,roads:alignments(),sites:[]}
  roads(v)
  survey(v)
  bridge(v)
  marks(v)
  lanes(v)
  house(v)
  roof(v)
  facade(v)
  deck(v)
  outbuild(v)
  naust(v)
  power(v)
  parking(v)
  cars(v)
  ramp(v)
  terminal(v)
  ferrygear(v)
  quay(v)
  fensfjord(v)
  piers(v)
  dockgear(v)
  supply(v)
  signs(v)
  duesund(v)
  approach(v)
  viewpoints(v)
  finish()
  return {update,roads:v.roads,sites:v.sites}
}
