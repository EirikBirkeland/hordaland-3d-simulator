import {profiles} from '../../species/index.js'
import {mammals} from '../marine/profiles.js'
import {crustMode} from '../crustaceans.js'

export function isFish(a){
 return a.id!=='kvikksolvmonsteret'&&Object.hasOwn(profiles,a.id)
}

export function isPrawn(a){
 const mode=crustMode(a.id)
 return mode===17||mode===18
}

// The grid asks once per species bucket. Some fish have the relationship
// recorded only on the prey (e.g. lightfish and saithe). Visiting mammals
// follow the specific menu for their passage through this site.
export function inDiet(hunter,prey){
 if(hunter.id===prey.id)return false
 const p=hunter.profile??profiles[hunter.id]??mammals[hunter.id]
 if(p?.prey?.includes(prey.id))return true
 if(typeof p?.style==='number')return false
 const q=prey.profile??profiles[prey.id]
 return q?.predators?.includes(hunter.id)??false
}

// Check the individual sizes after the bucket check. These ratios tune
// the simulation in body lengths, including the wider anglerfish gape.
export function fitsMouth(hunter,prey){
 const length=hunter.length??hunter.size
 const meal=prey.length??prey.size
 const ratio=hunter.id==='anglerfish'?.71:hunter.id==='halibut'?.61:.53
 return meal>0&&meal<=length*ratio
}

// After digestion, ease back into the individual's usual hunting rhythm.
// A larger meal takes longer to wear off. Long gaps between captures
// make the low points of that rhythm less pronounced.
export function appetite(a,t,base){
 if(a.fedUntil>t)return 0
 const meal=a.meal
 if(!meal||meal.until!==a.fedUntil)return base
 const elapsed=t-meal.until
 const recovery=Math.min(1,elapsed/(.32*(meal.until-meal.time)))
 const hunger=Math.min(1,Math.max(0,(elapsed-18)/42))
 return (base+.33*(1-base)*hunger)*recovery*recovery*(3-2*recovery)
}

// Familiarity fades over a minute of searching after digestion.
export function familiarity(meal,t){
 return meal.familiarity*Math.max(0,Math.min(1,1-(t-meal.until)/60))
}

// Bias comparable pursuits towards familiar prey of a manageable size.
// This score never grants permission to hunt or strike.
export function preyPreference(hunter,prey,t){
 const meal=hunter.meal
 if(!meal)return 1
 const weight=familiarity(meal,t)
 if(!weight)return 1
 const size=prey.length??prey.size
 const mismatch=Math.min(1,Math.abs(size-meal.length)/(.65*meal.length))
 return 1+weight*((prey.id===meal.id ? .2 : .02)-.2*mismatch)
}

// A return route offers no protection until the fish reaches real cover.
export function underCover(a){
 return !!(a.buried||a.ambushing||(a.sheltering&&a.refuge?.phase==='rest'&&a.refuge.cover))
}

export function canHunt(hunter,prey){
 return !underCover(prey)&&inDiet(hunter,prey)&&fitsMouth(hunter,prey)
}

function available(a){
 return !a.absent&&!a.dead&&!a.pilot&&!a.guest&&a.alive!==false&&a.awake!==false&&(a.visibility??1)>0
}

// Free-swimming fish and shrimp have recruitment slots. Other foods
// can still trigger pursuit. Recheck protection at the point of contact.
export function canKill(hunter,prey,focus){
 if(!hunter||!prey||prey===focus||!(isFish(prey)||isPrawn(prey))||
    !available(hunter)||!available(prey))return false
 // Standalone mouth strikes without a species retain the size limit.
 if(!hunter.id&&!hunter.profile)return !underCover(prey)&&fitsMouth(hunter,prey)
 return canHunt(hunter,prey)
}

export function canScavenge(a){
 // The porcelain crab stays in place fanning food from the water.
 return crustMode(a.id)!==0&&a.id!=='long-clawed-porcelain-crab'
}
