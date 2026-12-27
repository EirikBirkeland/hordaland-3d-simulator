import {build as annelandBarn} from './anneland-house.js'
import {build as annelandRocks} from './anneland-road.js'
import {build as annelandLoop} from './anneland-loop.js'
import {build as sleireBakery} from './sleire-house.js'
import {build as sleireVerge} from './sleire-road.js'
import {build as sleireHedge} from './sleire-hedge.js'
import {build as risnesField} from './risnes-field.js'
import {build as risnesSpruce} from './risnes-road.js'
import {build as eikemoTrack} from './eikemo-track.js'
import {build as eikemoVerge} from './eikemo-road.js'

export function build(site){
 switch(site.name){
  case 'Ånneland':
   annelandLoop(site)
   annelandBarn(site)
   annelandRocks(site)
   break
  case 'Sleire':
   sleireBakery(site)
   sleireVerge(site)
   sleireHedge(site)
   break
  case 'Risnes':
   risnesField(site)
   risnesSpruce(site)
   break
  case 'Eikemo':
   eikemoTrack(site)
   eikemoVerge(site)
 }
}
