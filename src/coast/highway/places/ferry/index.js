import {fittings} from './linkspan.js'
import {workboat} from './workboat.js'
import {build as ytreTerminal} from './ytreTerminal.js'
import {build as ytreRoad} from './ytreRoad.js'
import {build as ytreShore} from './ytreShore.js'
import {build as rutTerminal} from './rutTerminal.js'
import {build as rutRoad} from './rutRoad.js'
import {build as rutShore} from './rutShore.js'
import {build as slovTerminal} from './slovTerminal.js'
import {build as slovRoad} from './slovRoad.js'
import {build as slovShore} from './slovShore.js'

const places=new Map([
 ['Ytre Oppedal',[fittings,ytreTerminal,ytreRoad,ytreShore]],
 ['Rutledal',[fittings,rutTerminal,rutRoad,rutShore]],
 ['Sløvåg',[fittings,workboat,slovTerminal,slovRoad,slovShore]]
])

export function build(site){
 for(const model of places.get(site.name)??[])model(site)
}
