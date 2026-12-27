import {build as hostelandStructures} from './hosteland-build.js'
import {build as hostelandRoad} from './hosteland-road.js'
import {build as hostelandRock} from './hosteland-rock.js'
import {build as matreStructures} from './matre-build.js'
import {build as matreRoad} from './matre-road.js'
import {build as matreHomes} from './matre-homes.js'
import {build as matreBank} from './matre-bank.js'
import {build as haugsværStructures} from './haug-build.js'
import {build as haugsværRoad} from './haug-road.js'

// Keep details centred on the actual route pins. Some village centres
// (notably the shops at Haugsvær) are well outside the roadside view.
export function build(site){
 switch(site.name){
  case 'Hosteland':
   hostelandStructures(site)
   hostelandRock(site)
   hostelandRoad(site)
   break
  case 'Matre':
   matreStructures(site)
   matreHomes(site)
   matreBank(site)
   matreRoad(site)
   break
  case 'Haugsvær':
   haugsværStructures(site)
   haugsværRoad(site)
   break
 }
}
