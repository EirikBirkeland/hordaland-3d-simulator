import {forecourt} from './forecourt.js'
import {civic} from './civic.js'
import {crossroads} from './crossroads.js'
import {east} from './east.js'
import {lanes} from './lanes.js'
import {terrace} from './terrace.js'
import {point} from './point.js'
import {farm} from './farm.js'
import {naust} from './naust.js'

// Local group uses the same village material, cell sizes and draw ranges
// as the landmark meshes. Keep local fittings off the far bank pass.
export function village({g,height}){
 const site={g:g.near(1500),height}
 for(const build of [lanes,terrace,point,farm,naust,civic,forecourt,crossroads,east])build(site)
}
