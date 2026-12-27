import {addBrekkeArchitecture} from './brekke-architecture.js'
import {addBrekkeRoad} from './brekke-road.js'
import {addTakleArchitecture} from './takle-architecture.js'
import {addTakleRoad} from './takle-road.js'
import {addInstefjordArchitecture} from './instefjord-architecture.js'
import {addInstefjordRoad} from './instefjord-road.js'
import {addAccessBridge} from './instefjord-bridge.js'
import {addFjordselva} from './instefjord-river.js'

export function build(site){
 switch(site.name){
  case 'Brekke':
   addBrekkeArchitecture(site)
   addBrekkeRoad(site)
   break
  case 'Takle':
   addTakleArchitecture(site)
   addTakleRoad(site)
   break
  case 'Instefjord':
   addFjordselva(site)
   addAccessBridge(site)
   addInstefjordArchitecture(site)
   addInstefjordRoad(site)
   break
 }
}
