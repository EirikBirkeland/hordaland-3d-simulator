import {MathUtils} from '../../vendor/three/three.module.js'
import {random} from '../sites.js'

// All probabilities, durations in seconds and fades are staging choices.
// These are not survey estimates of animal abundance or sighting rates.
const mammalChance={
  'harbour-seal':.06, 'grey-seal':.06, porpoise:.105,
  'white-beaked-dolphin':.055, 'white-sided-dolphin':.055,
  minke:.04, orca:.03, 'pilot-whale':.025, 'fin-whale':.02, humpback:.035
}
const opening={
  bergen:['mackerel','lumpsucker','sea-trout'],
  trench:['rabbitfish','redfish','halibut','silvery-lightfish']
}
const fade=10

// Independent streams keep timings stable when unrelated animals are added.
function stream(seed,name){
  for(let i=0;i<name.length;i++)seed=Math.imul(seed^name.charCodeAt(i),16777619)
  return random(seed)
}

function show(group,amount){
  if(group.visibility===amount)return
  group.visibility=amount
  for(const a of group.members){
    a.absent=amount===0
    a.visibility=amount
  }
}

// On arrival, favour routes with accessible food within the shoal's
// ten-metre search range. Count a prey animal only once, even when several
// hunters could reach it. Use positions in the water, independent of view.
function foodNear(group,prey){
  let score=0
  for(const f of prey){
    if(f.absent||f.dead||f.alive===false||f.buried||f.ambushing||f.pilot)continue
    let nearest=100
    for(const a of group.members){
      if(a.dead||a.alive===false)continue
      nearest=Math.min(nearest,a.pos.distanceToSquared(f.pos))
    }
    score+=1-nearest/100
  }
  return score
}

// Each route still gets one passage per rotation. The seeded order breaks
// ties, and a departing shoal cannot be replaced halfway through its fade.
function arrival(event,pass,t){
  const {groups,first,prey}=event,n=groups.length
  const round=Math.floor(pass/n),next=(first+pass)%n
  let choice=next,best=-1
  for(let i=0;i<n;i++){
    const k=(next+i)%n
    if(groups[k].round===round)continue
    const score=t===0 ? 0 : foodNear(groups[k],prey)
    if(score>best){choice=k;best=score}
  }
  groups[choice].round=round
  event.active=choice
  event.pass=pass
}

export function visits(site,items,seed=1580){
  const species=new Map(),membership=new Map()
  for(const a of items){
    if(a.guest)continue
    const id=a.id, mammal=Object.hasOwn(mammalChance,id)
    if(!mammal && id!=='spurdog' && !a.profile?.rare){
      if(a.profile?.rare===0){a.absent=false;a.visibility=1}
      continue
    }
    if(!species.has(id))species.set(id,{mammal,rare:a.profile?.rare,schools:new Map()})
    const {schools}=species.get(id)
    // A solitary fish has no route number. Keep unnumbered pods together.
    const key=a.schoolId>=0 ? a.schoolId : mammal ? id : a
    if(!schools.has(key))schools.set(key,{members:[],until:-Infinity})
    const group=schools.get(key)
    group.members.push(a)
    membership.set(a,group)
  }

  // A single draw gives the whole dive at most one natural mammal passage.
  // Even a long stay in Vågen has only a 1.2% chance of a harbour seal.
  let draw=stream(seed,site.id+'/mammals')(), visitor
  for(const id in mammalChance){
    if(!species.has(id))continue
    draw-=id==='harbour-seal' && site.id==='bergen' ? .012 : mammalChance[id]
    if(draw<0){visitor=id;break}
  }

  const schedule=[]
  for(const [id,{mammal,rare,schools}] of species){
    const groups=[...schools.values()], rand=stream(seed,site.id+'/'+id)
    const featured=seed===1580 && opening[site.id]?.includes(id)
    const first=featured ? 0 : Math.floor(rand()*groups.length)
    const duration=mammal ? 65+rand()*45 : 110+rand()*72
    // Fish schools take turns. Extra routes must not multiply the odds of
    // seeing spurdog at sites with many schools. Mammals never cycle.
    const fraction=id==='spurdog' ? .13 : rare===2 ? .065 : .36
    const period=mammal ? 0 : duration/fraction
    let start
    if(mammal && visitor!==id)start=Infinity
    else if(featured || rand()<(mammal ? .22 : fraction))start=-fade-rand()*18
    else start=25+rand()*(mammal ? 230 : period-duration-25)
    const diet=groups[0].members[0].profile?.prey
    const prey=period&&groups.length>1&&diet?.length ? items.filter(f=>!f.guest&&diet.includes(f.id)) : []
    schedule.push({groups,first,start,duration,period,prey})
  }

  function reveal(a,t){
    const group=membership.get(a)
    if(!group)return
    group.until=t+24
    show(group,1)
  }
  function update(t,focus){
    if(focus)reveal(focus,t)
    for(const event of schedule){
      const {groups,start,duration,period}=event
      const elapsed=t-start
      const pass=period && elapsed>0 ? Math.floor(elapsed/period) : 0
      const age=elapsed-pass*period
      const amount=MathUtils.smoothstep(Math.min(age,duration-age),0,fade)
      if(amount>0&&event.pass!==pass)arrival(event,pass,t)
      for(let i=0;i<groups.length;i++){
        const group=groups[i]
        // Keep companions in sight after the diver releases a subject.
        const held=MathUtils.smoothstep(group.until-t,0,fade)
        show(group,Math.max(held,i===event.active ? amount : 0))
      }
    }
  }
  update(0)
  return {update,reveal}
}
