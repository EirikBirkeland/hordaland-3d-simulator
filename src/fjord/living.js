import {tracks} from './tracks.js'
import {encounters} from './helm/challenge.js'
import {pilotInvertebrate} from './helm/invertebrates.js'
import {profiles} from '../species/index.js'
import {random} from '../sites.js'
import {pelagic,individual} from './pelagic.js'
import {silt,wakes} from './silt.js'
import {floorfish} from './floorfish.js'
import {crustaceans} from './crustaceans.js'
import {marine} from './marine.js'
import {visits} from './visits.js'
import {feeding} from './feeding.js'
import {carrion} from './ecology/carrion.js'
import {gulps} from './ecology/gulp.js'
import {scavengers} from './ecology/scavenge.js'
import {isPrawn} from './ecology/diet.js'

// One clock for locomotion, encounters, suspended particles and water.
// The renderer may drop detail without discarding the animals' state.
export function living(site,ground,animals,water){
 const rand=random(69497+site.index),fish=[],bottom=[]
 const dust=silt(water)
 ground.group.add(dust.group)
 for(const a of animals){
  const p=profiles[a.id]
  if(!p)continue
  individual(a,p,a.guest?random(5797+site.index):rand)
  if(['flat','ray','angler'].includes(p.style))bottom.push(a)
  else fish.push(a)
 }
 const events=visits(site,animals,site.seed??1580)
 // Mouth contact, protection and recruitment are shared across habitats.
 // Only the living prey slots return to their route. Remains move separately.
 const fallen=carrion(ground,water),swallowed=gulps(ground,water)
 const scavenging=scavengers(fallen.remains)
 const meals=feeding(fish.concat(animals.filter(isPrawn)),(prey,hunter,t)=>{
  if(!fallen.discard(prey,hunter,t))swallowed.caught(prey,hunter,t)
 },swallowed.caught)
 let protectedAnimal
 const bite=(hunter,prey,t)=>meals.strike(hunter,prey,t,protectedAnimal)
 const pods=marine(site,ground,animals,rand,bite)
 const crust=crustaceans(site,ground,animals,rand,scavenging,water)
 const substrate=floorfish(site,ground,bottom,dust,rand,[...fish,...pods.predators,...crust.prey],bite)
 const physics=pelagic(site,ground,fish,[...bottom,...pods.predators,...crust.prey],{meals})
 // Slots are stable within a site. Preserve older fish-only records while
 // saving the den residents through the same dive and page exit hooks.
 const saveFish=ground.saveResidents
 ground.saveResidents=()=>({...saveFish(),...crust.save()})
 fallen.seedBed(site,fish,crust.prey)
 fallen.draw(0)
 const trail=tracks(site,ground,animals,water,dust)
 const plumes=wakes(site,ground,fish.concat(crust.prey),dust)
 const encountersHere=encounters(animals,undefined,site.seed)
 let last=0
 return {fish,bottom,dust,events,meals,remains:fallen.remains,
  release:encountersHere.dispose,challenge:crust.challenge,update(t,diver=null,focus,armed=false,eye=null,vehicleRadius=0){
  // Rendering always has a camera. Only Diving adds a position to the food web.
  events.update(t,focus)
  dust.update(t)
  if(t>last){
   protectedAnimal=focus
   const delta=Math.min(.25,t-last),steps=Math.ceil(delta*28),h=delta/steps
   for(let i=0;i<steps;i++){
    const time=t-delta+(i+1)*h
    const player=focus?.pilot&&!focus.pilot.defensive?focus:null
    meals.update(time,diver)
    fallen.update(time,h)
    encountersHere.update(time,h,player)
    if(player&&!player.awake)pilotInvertebrate(player,time,h,site,ground)
    pods.update(time,h,diver,vehicleRadius)
    crust.update(time,h,diver,armed,vehicleRadius)
    substrate.update(time,h,diver,vehicleRadius)
    // The visitor position is sampled once for all of these substeps.
    physics(time,h,diver,focus,vehicleRadius,delta)
   }
   fallen.draw(t)
   swallowed.draw(t)
   plumes(t,eye,diver,vehicleRadius)
   trail.update(t,eye,diver,vehicleRadius)
  }
  last=t
 },dispose(){
  encountersHere.dispose();pods.dispose();crust.dispose();substrate.dispose();dust.dispose()
  trail.dispose();scavenging.dispose();fallen.dispose();swallowed.dispose()
 }}
}
