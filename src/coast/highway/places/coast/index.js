import {build as byrknesTerraces} from './byrknes-arch.js'
import {build as byrknesRoad} from './byrknes-road.js'
import {build as mjomnaShore} from './mjomna-arch.js'
import {build as mjomnaRoad} from './mjomna-road.js'
import {build as pakkhuset} from './skjerjehamn-arch.js'
import {build as skjerjehamnRoad} from './skjerjehamn-road.js'
import {build as guestPier} from './skjerjehamn-pier.js'

export function build(site){
 switch(site.name){
  case 'Byrknes':
   byrknesTerraces(site)
   byrknesRoad(site)
   break
  case 'Mjømna':
   mjomnaShore(site)
   mjomnaRoad(site)
   break
  case 'Skjerjehamn':
   pakkhuset(site)
   skjerjehamnRoad(site)
   guestPier(site)
   break
 }
}
