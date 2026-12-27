import {apron} from './aprons.js'
import {brEdge} from './brEdge.js'
import {brGround} from './brGround.js'
import {brHouse} from './brHouse.js'
import {brYard} from './brYard.js'
import {mjEdge} from './mjEdge.js'
import {mjFloat} from './mjFloat.js'
import {mjHouse} from './mjHouse.js'
import {mjRoad} from './mjRoad.js'
import {skEdge} from './skEdge.js'
import {skHouse} from './skHouse.js'
import {skRoad} from './skRoad.js'

export function build(site){
 switch(site.name){
  case 'Brandanger':
   brYard(site)
   brHouse(site)
   brEdge(site)
   brGround(site)
   break
  case 'Skipavik':
   apron(site)
   skHouse(site)
   skEdge(site)
   skRoad(site)
   break
  case 'Mjåneset':
   apron(site)
   mjEdge(site)
   mjHouse(site)
   mjFloat(site)
   mjRoad(site)
 }
}
