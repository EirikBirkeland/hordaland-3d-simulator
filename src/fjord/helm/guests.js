import * as T from '../../../vendor/three/three.module.js'
import {anchor} from '../../reef.js'

// A guide-only specimen enters the simulation solely at the player's request.
// These are practice positions. The four squares lack an exposed
// shoreline and a true Arctic slope. Use the shallow Duesund ledge and the floor
// of the deepest basin as stand-ins and keep them out of the encounter tables.
// Each row gives site, x, z, yaw and (for the whales) depth in metres.
const placements={
 'beadlet':              [1,42.25,-46.45, .28],
 'common-rock-barnacle': [1,42.80,-46.45,-.20],
 'limpet':               [1,47.20,-46.45, .12],
 'common-periwinkle':    [1,47.20,-45.90, .36],
 'dog-whelk':            [1,42.80,-45.90,-.39],
 'glacial-eelpout':      [2, 5.95, -5.20,-.13],
 'arctic-skate':         [2, 5.95,  -.25, .42],
 'pilot-whale':          [2,-8, 8,.56,19],
 'fin-whale':            [2, 0, 1,-.37,23]
}
export const guestSites=Object.freeze(Object.fromEntries(
 Object.entries(placements).map(([id,[index]])=>[id,index])
))

export function addGuests(site,ground,life,guestID){
 if(guestSites[guestID]!==site.index)return null
 const [,x,z,yaw,depth]=placements[guestID]
 // floorfish fits the skate disc to the sediment during initialization.
 let matrix
 if(depth)matrix=new T.Matrix4().makeRotationY(yaw).setPosition(x,-depth,z)
 else if(guestID==='glacial-eelpout'){
  matrix=new T.Matrix4().makeRotationY(yaw).setPosition(x,ground.bed(x,z)+.16,z)
 }else matrix=anchor(site,x,z,yaw)
 const a=life.add(guestID,matrix)
 a.guest=true
 a.absent=true
 return a
}
