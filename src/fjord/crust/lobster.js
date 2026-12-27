// Homarus makes excursions from shelter, Nephrops pauses at the burrow mouth.
// doi.org/10.1080/10236240500104101 and doi.org/10.3389/fmars.2022.969071
// www.dorsetwildlifetrust.org.uk/wildlife-explorer/spiny-squat-lobster
// theses.gla.ac.uk/78167/1/11007559.pdf (Munida feeding)
// Timings and speeds are animation choices. Distances scale with body length.
import {defend} from './defence.js'
import {resident} from './retreat.js'

function enter(s,phase,duration){
  s.phase=phase
  s.left=duration
  if(phase==='return')s.detour=undefined
}

function back(c,h,outward,distance){
  const s=c.state,L=c.L,burrow=c.mode===12,caution=s.caution??0
  const fleeing=s.phase==='back'
  const retreat=!fleeing || Math.cos(outward-s.face)>.3
  c.goal=retreat?outward:s.face
  c.turn=fleeing?3.5:1.8
  c.action=fleeing?-.86:0
  c.response=13
  // A direct line home can cross a rock missed on the way out. Try
  // one short tangent per return, switching sides on the next failure.
  if(!fleeing && c.blocked && distance>.35 && s.detour===undefined){
    s.flank=s.flank?-s.flank:c.rand()<.5?-1:1
    s.safeYaw=undefined
    s.heading=outward+1.42*s.flank
    s.detour=2.5
    s.left+=3
    return
  }
  if(!fleeing && s.detour>0 && !c.blocked){
    s.detour-=h
    c.a.memoryNote='Skirting an obstacle on the way back.'
    c.goal=s.heading
    if(Math.cos(c.yaw-c.goal)>.96)c.speed=-L*.38
    return
  }
  // A sideways startle can take the tail well past the mouth.
  if(fleeing && s.left<=0 && distance>.35 && !c.blocked){
    if(c.threat<.18)enter(s,'return',2+distance*3)
    return
  }
  if(s.left<=0 || c.blocked || (retreat && distance<.28)){
    s.heading=c.yaw
    enter(s,'watch',(burrow?3:1.3)*(1+caution)+3*c.rand())
  }else if(Math.cos(c.yaw-c.goal)>.75){
    c.speed=-L*(fleeing?.82:.38)
  }
}

export function lobster(c,t,h){
  const s=c.state,L=c.L, burrow=c.mode===12, squat=c.mode===13
  const rugose=c.id==='rugose-squat-lobster'
  const wave=t*(rugose?7:squat?5:3.7)+c.seed
  if(!s.phase&&!c.den){
    s.heading=c.yaw
    enter(s,burrow?'watch':'explore',.6+2.8*c.rand())
  }
  s.left=(s.left??0)-h
  c.speed=c.lift=c.action=0
  c.turn=squat?2.1:1.35
  c.response=8
  c.goal=c.yaw

  if(c.mode===11&&defend(c,t))return
  if(c.den)return resident(c,wave)

  // One startle per approach. Keep the peak while pivoting to present claws.
  if(c.threat<.07)s.alert=false
  if(!s.alert && c.threat>.18){
    s.alert=true
    s.peak=c.threat
    s.face=c.dangerYaw+Math.PI
    enter(s,'brace',squat?.11:.26)
  }
  if(s.phase==='brace'){
    if(c.threat>s.peak){
      s.peak=c.threat
      s.face=c.dangerYaw+Math.PI
    }
    c.goal=s.face
    c.turn=squat?6:4
    c.action=-1
    c.response=16
    if(s.left<=0 && (Math.cos(c.yaw-s.face)>.88 || s.left<-.85)){
      // Remember one approach, even if it took several beats to turn.
      s.avoid=s.face
      s.caution=Math.min(1,(s.caution??0)+.35+.65*s.peak)
      s.safeYaw=undefined
      if(s.peak>(squat?.32:burrow?.43:.54))enter(s,'flip',.32)
      else enter(s,'back',1.4)
    }
    return
  }
  if(s.phase==='flip' && (s.left<=0 || c.blocked))enter(s,'back',1.6)
  if(s.phase==='flip'){
    const u=s.left/.32
    c.goal=s.face
    c.action=-1
    c.response=24
    c.speed=-L*(squat?3.9:3.5)*(.3+.7*u)
    c.lift=L*(squat?.44:.26)*Math.sin(Math.PI*u)
    return
  }

  // The spawn point stands in for a langoustine's mud tunnel.
  const cover=c.hasCover && !burrow
  const dx=c.x-(cover?c.safeX:c.homeX), dz=c.z-(cover?c.safeZ:c.homeZ)
  const distance=Math.sqrt(dx*dx+dz*dz)/L
  const outward=Math.atan2(-dz,dx)
  // A scent can lead far beyond a normal outing. Resume at the shelter
  // when the claim ends, without crediting that trail as a safe excursion.
  if(c.scent && !c.blocked && s.phase!=='back'){
    enter(s,'return',2+distance*3)
    return
  }
  if(s.phase==='back' || s.phase==='return')return back(c,h,outward,distance)

  const caution=s.caution??0
  const reach=(burrow?1.2:squat?2:3.6)*(1-.5*caution)
  const bump=c.blocked && !s.stuck
  s.stuck=c.blocked
  if(s.left<=0 || (s.phase==='explore' && (bump || distance>=reach))){
    if(s.phase==='explore' && !c.blocked){
      s.heading=c.yaw
      enter(s,'feed',(rugose?2:1)+c.rand()*(squat?1.3:3))
    }else if(distance>=.94*reach && !c.blocked){
      // Only a complete, uninterrupted feeding stop extends the next trip.
      if(s.phase==='feed' && distance<reach+.25){
        s.safeYaw=outward
        s.caution=Math.max(0,caution-.3)
      }
      enter(s,'return',2+distance*3)
    }else{
      const repeat=s.phase==='watch' && s.safeYaw!==undefined && c.rand()<.7
      s.heading=(repeat?s.safeYaw:c.yaw)+(c.rand()-.5)*(burrow?.8:repeat?1.1:2.4)
      enter(s,'explore',(squat?.65:2)+c.rand()*(squat?1:3))
      if(c.blocked){
        s.safeYaw=undefined
        s.heading=c.yaw+Math.PI
        s.left+=1.6
      }else if(caution && Math.cos(s.heading-s.avoid)>.2){
        const side=Math.sin(s.heading-s.avoid)<0?-1:1
        s.heading=s.avoid+side*(1.38+.68*caution)
        s.left+=Math.acos(Math.cos(s.heading-c.yaw))/c.turn
      }
    }
  }
  if(s.phase==='explore'){
    if(caution)c.a.memoryNote=burrow?'Staying close to its burrow after a scare.':'Keeping trips short after a scare.'
    c.goal=s.heading+.23*Math.sin(wave*.42)
    c.speed=L*(squat?.48:burrow?.24:.33)*Math.max(0,Math.cos(c.goal-c.yaw))
  }else if(s.phase==='feed'){
    c.goal=s.heading+.11*Math.sin(wave*.7)
    c.action=.66+.34*Math.sin(wave)
  }else if(s.phase==='watch'){
    c.goal=s.heading+.16*Math.sin(wave*.35)
    c.action=-Math.min(.6,2*c.threat)
  }
}
