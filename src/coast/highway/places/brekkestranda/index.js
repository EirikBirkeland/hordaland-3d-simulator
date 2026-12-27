import {shore} from './shore.js'
import {hotel} from './hotel.js'
import {grounds} from './grounds.js'

export function build(site){
 let seed=176772867
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=site.g.local(site.x,0,site.z)
 const height=(x,z)=>site.height(x+site.x,z+site.z)
 hotel(g,random)
 grounds(g,height,random)
 shore(g,height,random)
}
