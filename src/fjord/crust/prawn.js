// Escape bouts follow Arnott's observations of Crangon (https://theses.gla.ac.uk/74986/).
// Individual risk-taking in Palaemon https://pmc.ncbi.nlm.nih.gov/articles/PMC3598797/
// Seabed feeding in Pandalus https://www.hi.no/hi/temasider/arter/kyst-og-fjordreke
// Heights, turn rates and timings are tuned for the simulation.
const {atan2,cos,sin,PI}=Math

// Only aim the tail at a patch within a short swim and on the far side
// of the animal from the threat. The head points back along the route.
function escapeRoute(c,x,z){
  const s=c.state, dx=x-c.x, dz=z-c.z, d2=dx*dx+dz*dz
  if(d2<c.L*c.L || d2>64*c.L*c.L)return false
  const face=atan2(dz,-dx)
  if(cos(face-c.dangerYaw)>-.5)return false
  s.face=face
  s.targetX=x
  s.targetZ=z
  return true
}

export function prawn(c,t,h){
  if(!(h>0))return
  const s=c.state, L=c.L, sand=c.id==='brown-shrimp', deep=c.mode===17
  const pool=c.id==='rockpool-prawn', phase=t*2.6+c.seed
  if(s.bold===undefined){
    s.bold=pool?c.rand():.5
    s.wait=0
    s.hide=0
  }
  c.goal=c.yaw
  c.speed=c.lift=c.action=0
  c.turn=pool?4.6:3
  c.response=7

  // Facing the disturbance lets the tail send the animal away, even from rest.
  if(c.threat<.09) s.alert=false
  if(!s.alert && c.threat>.21+.16*s.bold && (s.hide<=0 || c.threat>.65)){
    s.alert=true
    s.face=c.dangerYaw+PI+(c.rand()-.5)*.8
    s.familiar=t<s.safeUntil && escapeRoute(c,s.landingX,s.landingZ)
    s.route=s.familiar || (!sand && c.hasCover && escapeRoute(c,c.safeX,c.safeZ))
    s.detour=false
    s.bout=c.threat>.65 || c.rand()<.28 ? .39 : .19
    s.elapsed=0
    s.jump=c.height+L*(sand ? .47 : 1.15)
    s.hide=(sand?4:2)+2*c.rand()
    s.wait=0
  }
  if(s.hide>0){
    // A blocked tail stroke gets one oblique retry. Never keep kicking
    // against a rock or follow a remembered route into a new approach.
    if(c.blocked && s.elapsed>0){
      if(s.familiar)s.safeUntil=0
      s.route=false
      if(s.detour || s.elapsed>=s.bout)s.elapsed=s.bout
      else{
        const side=sin(s.face-c.dangerYaw-PI)<0?1:-1
        s.face=c.dangerYaw+PI+side*1.2
        s.detour=true
        s.elapsed=0
        s.bout=.19
      }
    }
    if(s.route && s.hide>.8){
      const dx=s.targetX-c.x, dz=s.targetZ-c.z, face=atan2(dz,-dx)
      // Leave a body length to coast and some margin to turn in the current.
      if(dx*dx+dz*dz<L*L){
        s.elapsed=s.bout
        s.route=false
      }else if(cos(face-c.dangerYaw)>-.4)s.route=false
      else{
        s.face=face
        if(s.familiar)c.a.memoryNote='Heading back to a familiar resting spot.'
      }
    }
    if(s.elapsed<s.bout){
      if(cos(s.face-c.dangerYaw)>-.28)s.face=c.dangerYaw+PI
      const beat=s.elapsed % .2
      c.goal=s.face
      c.turn=26
      c.response=24
      // Don't spend the first stroke pivoting, or kick towards the threat.
      const ready=cos(c.yaw-s.face)>.94 && cos(c.yaw-c.dangerYaw)<0
      const stroke=ready && beat<.12
      c.lift=ready || s.elapsed>0?s.jump:c.height
      c.action=stroke?-1:-.13
      if(stroke)c.speed=-L*(deep?8:14)
      if(ready)s.elapsed+=h
      return
    }
    s.hide-=h
    c.response=14
    if(s.route && s.hide>.8){
      c.goal=s.face
      c.turn=6
      if(cos(c.yaw-s.face)>.94)c.speed=-2.4*L
      c.lift=.42*L
    }
    // Remember the actual landing, only after the alarm has died away.
    if(s.hide<=0 && c.threat<.15 && c.height<.2*L){
      s.landingX=c.x
      s.landingZ=c.z
      s.safeUntil=t+45
    }
    return
  }

  s.wait-=h
  if(s.wait<=0){
    const dx=c.homeX-c.x, dz=c.homeZ-c.z
    const radius=(deep?14:9)*L
    const returning=dx*dx+dz*dz>radius*radius
    const roll=c.rand()
    s.course=c.yaw
    if(returning || roll<.22+.34*s.bold){
      s.task='swim'
      s.course=returning?atan2(-dz,dx):c.yaw+(c.rand()-.5)*2.8
      s.wait=(.7+1.8*c.rand())*(deep ? 1.7 : pool ? .78 : 1)
    }else if(roll<(sand ? .71 : deep ? .66 : .8)){
      s.task='pick'
      s.wait=.9+3*c.rand()*(1.3-s.bold)
    }else{
      s.task=sand?'rest':'hover'
      s.wait=sand?3+6*c.rand():1+2*c.rand()
    }
    s.level=L*(sand ? .16 : deep ? 1.4 : pool ? .5 : .87)*(.5+c.rand())
  }
  if(s.task==='swim'){
    c.goal=s.course+.17*sin(phase)
    c.speed=L*(pool ? 2.1 : deep ? .97 : 1.32)*Math.max(0,cos(c.goal-c.yaw))
    c.lift=s.level
  }else if(s.task==='hover'){
    c.goal=s.course+.24*sin(phase*.61)
    c.lift=s.level*(1+.12*sin(phase))
    c.speed=.08*L*sin(phase)
  }else if(s.task==='pick' && c.height<.25*L){
    c.action=.64+.35*sin(phase*3)
    c.goal=s.course+.13*sin(phase)
    c.speed=L*.16*(1-c.action)
  }
}
