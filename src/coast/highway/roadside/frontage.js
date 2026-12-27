import {stops} from './stops.js'
import {bus} from './bus.js'
import {drive} from './drives.js'
import {mail} from './mail.js'

const domestic=new Set(['house','farm','cabin','apartments','semidetached_house','terrace'])
const access=new Set([...domestic,'garage','garages','barn'])

// Give a mapped stop priority over inferred house entrances. Avoid moving a
// stop across a junction or out of one of the individually modelled villages.
function stop(route,clearPatch,at,side,shelter){
 const point=route.sample(at,side,1.5)
 if(point.blocked)return
 const covered=shelter??(route.settled(point.x,point.z)&&route.hash(Math.round(at),side)<.22)
 for(const roof of covered?[true,false]:[false]){
  const r=roof?5.8:2.8
  for(const shift of [0,3,-3,6,-6,9,-9]){
   const s=at+shift
   if(!route.free(s,side,r))continue
   const draw=bus(route,s,side,roof)
   if(!draw)continue
   route.place(s,side,r,roof?'shelter':'stop',draw)
   const p=route.sample(s,side,2)
   clearPatch(p.x,p.z,roof?5:2)
   return
  }
 }
}

function mailbox(route,s,side,home,nearby){
 const first=route.hash(home.id,15)<.5?1:-1
 for(const direction of [first,-first]){
  const at=s+4.8*direction
  if(!route.free(at,side,1.35))continue
  const p=route.sample(at,side,1.64)
  if(Math.abs(p.ground-p.y)>.85||!route.clear(p.x,p.z,1.1))continue
  const shared=nearby.filter(h=>h.side===side&&Math.abs(h.s-s)<23&&domestic.has(h.home.kind))
  const count=Math.min(4,Math.max(home.kind==='apartments'?3:1,shared.length))
  if(shared.some(h=>h.served))return
  for(const h of shared)h.served=true
  route.place(at,side,1.35,'mail',g=>mail({...route,g},at,side,count))
  return
 }
}

// The candidate is the nearest road to a real footprint. Entrances are
// scenic estimates. Only accept a short, unobstructed path to the building.
export function frontage({routes,nearest,clearPatch},homes){
 const candidates=new Map()
 for(const route of routes){
  candidates.set(route,[])
  for(const args of stops[route.road.id]??[])stop(route,clearPatch,...args)
 }
 for(const home of homes){
  if(!access.has(home.kind)||home.compact)continue
  const {route,s,side,dist,index}=nearest(home)
  if(!route||route.road.w<5||dist<6**2)continue
  if(/^E\s?39$/.test(route.road.refs?.[index]??route.road.ref))continue
  candidates.get(route).push({s,side,home,dist})
 }
 for(const [route,nearby] of candidates){
  nearby.sort((a,b)=>Number(domestic.has(b.home.kind))-Number(domestic.has(a.home.kind))||a.dist-b.dist)
  for(const entry of nearby){
   const {home,side}=entry
   for(const shift of [0,-4,4]){
    const s=entry.s+shift
    if(!route.free(s,side,3.25))continue
    const draw=drive(route,s,side,home)
    if(!draw)continue
    route.place(s,side,3.25,'drive',draw)
    const p=route.sample(s,side)
    const count=Math.ceil(Math.hypot(home.x-p.x,home.z-p.z)/3.5)
    for(let i=1;i<count;i++)clearPatch(p.x+(home.x-p.x)*i/count,p.z+(home.z-p.z)*i/count,3.4)
    if(!entry.served&&domestic.has(home.kind))mailbox(route,s,side,home,nearby)
    break
   }
  }
 }
}
