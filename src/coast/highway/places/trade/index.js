import {cars} from '../../../village/cars.js'
import {build as dalsShop} from './dals-build.js'
import {build as dalsRoad} from './dals-detail.js'
import {build as eivShops} from './eiv-build.js'
import {build as eivRoad} from './eiv-detail.js'
import {build as dingFarm} from './ding-build.js'
import {build as dingBeach} from './ding-detail.js'
import {dalsMoorings,eivHarbour,dingJetty} from './harbours.js'

function park({x,z,height,g}){
 // Leave the charging cabinets and the cross aisle free. Match the grade
 // of the parking strip and pitch each car to its own wheel contacts.
 const ground=(X,Z)=>height(X,Z)+.067
 const parking=[
  [4.6,20.45,3.16],[11,29.1,.012],[1.83,20.48,.024],
  [10.24,20.39,3.1],[8,29.04,3.16]
 ].map(([dx,dz,yaw])=>{
  const X=x+dx,Z=z+dz
  return {x:X,z:Z,y:ground(X,Z),yaw,height:ground}
 })
 cars({g,parking,ctx:{blocks:[]}})
}

export function build(site){
 switch(site.name){
  case 'Dalsøyra':
   dalsShop(site)
   dalsRoad(site)
   dalsMoorings(site)
   break
  case 'Eivindvik':
   eivShops(site)
   eivRoad(site)
   park(site)
   eivHarbour(site)
   break
  case 'Dingja':
   dingFarm(site)
   dingBeach(site)
   dingJetty(site)
 }
}
