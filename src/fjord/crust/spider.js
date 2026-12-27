import { observePatch, patchWalk } from './crab.js'

// Re-emergence varies with risk and the individual (https://pmc.ncbi.nlm.nih.gov/articles/PMC3971704/).
// Algal cover on Macropodia (https://seawater.no/fauna/arthropoda/rostrata.html).
// Speeds and durations are animation choices. L is shell or carapace length.
export function spider(c,t,h){
  if(!(h>0))return
  const s=c.state, L=c.L, hermit=c.mode===16, cloak=c.id==='prideaux-hermit-crab'
  const leggy=c.id==='long-legged-spider-crab', toad=c.id==='toad-crab', stone=c.id==='troll-crab'
  const pace=cloak?.57:hermit?.69:leggy?.35:stone?.27:toad?.44:.31
  if(s.wait===undefined){
    s.wait=s.hide=0
    s.shy=c.rand()
  }
  c.lift=c.speed=c.action=0
  c.goal=c.yaw
  c.turn=hermit?2.1:stone?.76:1.2
  c.response=hermit?8:5

  // Startle once. Hermits tuck in, decorated spiders freeze. Larger crabs
  // can present their claws and back toward cover on a close approach.
  if(c.threat<.07)s.alert=false
  if(!s.alert && c.threat>.29-.13*s.shy){
    s.alert=true
    s.peak=0
    s.wait=0
    s.task='hide'
  }
  if(s.alert && c.threat>s.peak){
    s.peak=c.threat
    s.away=c.dangerYaw
    s.hide=(hermit?2.6:leggy?4:1.5)+s.shy*2+s.peak*(hermit?5:2)
  }
  observePatch(c,t,h,s.task==='pick')
  if(s.hide>0){
    s.hide-=h
    c.response=17
    const guard=hermit?(cloak?.74:1):leggy?.24:stone?.97:.74
    c.action=-guard*Math.min(1,Math.max(0,s.hide)/(hermit?1.4:.68))
    if(hermit || leggy || s.peak<(stone?.24:toad?.35:.55) || s.hide<.85)return
    const dx=c.safeX-c.x, dz=c.safeZ-c.z
    const sheltered=c.hasCover && dx*dx+dz*dz<L*L*.36
    const cover=c.hasCover && !sheltered && Math.cos(Math.atan2(-dz,dx)-s.away)>.54
    c.goal=cover?Math.atan2(dz,-dx):s.away+Math.PI
    c.turn=stone?1.7:2.3
    if(!c.blocked && !sheltered && Math.cos(c.yaw-s.away)<0){
      c.speed=-L*pace*2.1*Math.max(0,Math.cos(c.goal-c.yaw)-.35)
    }
    return
  }

  // Search a patch, pick for a while, then pause or move on.
  s.wait-=h
  const arrived=s.revisit && Math.hypot(s.x-c.x,s.z-c.z)<.46*L
  const stuck=c.blocked && s.task==='walk' && (!s.detour || Math.cos(c.yaw-s.course)>.88)
  if(arrived || s.wait<=0 || stuck){
    const missed=s.revisit && !arrived
    s.revisit=false
    s.patchNote=null
    const seekCover=c.hasCover && leggy && c.rand()<.65
    const dx=(seekCover?c.safeX:c.homeX)-c.x, dz=(seekCover?c.safeZ:c.homeZ)-c.z
    const far=dx*dx+dz*dz>L*L*(hermit?256:leggy?36:100)
    const roll=c.rand()
    const search=s.task!=='walk' && roll<(hermit?.77:leggy?.4:.62)
    const retry=s.detour
    s.course=c.yaw
    s.detour=c.blocked
    if(c.blocked || (!arrived && (far || search))){
      s.task='walk'
      s.wait=(stone?4:leggy?1.4:2)+c.rand()*3
      // Turn back first. If that route also fails, try a different angle.
      if(c.blocked){
        s.course+=(retry?2.3:Math.PI)+c.rand()-.5
        s.wait=Math.max(s.wait,Math.PI/c.turn+1)
      }
      else if(far || (seekCover && dx*dx+dz*dz>L*L))s.course=Math.atan2(-dz,dx)
      else s.course+=(c.rand()-.5)*(hermit?2.7:1.8)
      if(!c.blocked && !far){
        const step=L*pace*s.wait
        s.wait=patchWalk(c,t,c.x+step*Math.cos(s.course),c.z-step*Math.sin(s.course),pace,s.wait)
        s.course=Math.atan2(c.z-s.z,s.x-c.x)
      }
    }else if(arrived || (!missed && s.task!=='pick' && roll<(leggy?.6:.86))){
      s.task='pick'
      s.wait=(stone?4:1.5)+c.rand()*(hermit?2:4)
    }else{
      s.task='rest'
      s.wait=(leggy?6:hermit?1:3)*(1+c.rand())
    }
  }
  const phase=t*(hermit?6.4:stone?2.3:3.8)+c.seed
  if(s.task==='walk'){
    if(s.revisit)s.course=Math.atan2(c.z-s.z,s.x-c.x)
    c.goal=s.course+.16*Math.sin(phase*.32)
    c.speed=L*pace*Math.max(0,Math.cos(c.goal-c.yaw))*(.86+.14*Math.sin(phase))
  }else if(s.task==='pick'){
    c.goal=s.course+.1*Math.sin(phase*.53)
    c.action=.62+.36*Math.sin(phase+.38*Math.sin(phase*.39))
    if(hermit)c.speed=L*.11*(1-c.action)
  }
}
