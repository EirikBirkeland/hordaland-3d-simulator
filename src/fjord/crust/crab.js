const { sin, cos, atan2, PI, hypot, min, max } = Math

function begin(s, phase, seconds) {
  s.phase = phase
  s.left = s.span = seconds
}

// Keep the leading side through a turn, even near a head-on bearing.
function sidestep(c, x, z, rate) {
  const s = c.state
  s.x = x
  s.z = z
  s.side = sin(c.yaw - atan2(c.z-z, x-c.x)) < 0 ? -1 : 1
  s.rate = rate
}

// Shared by sideways and forward walkers. Learn one quiet feeding place
// at a time. Following carrion takes over the gait even during a feed bout.
export function observePatch(c, t, h, feeding) {
  const s = c.state
  if (s.alert && !s.wasAlert) {
    s.alarmX = c.x
    s.alarmZ = c.z
    s.alarmUntil = t + 13 + 8*c.threat
    if (s.patchUntil > t && hypot(c.x-s.patchX,c.z-s.patchZ) < 2*c.L) s.patchUntil = t
    s.patchNote = null
    s.revisit = false
  }
  s.wasAlert = s.alert
  if (c.scent && s.patchNote) {
    s.patchNote = null
    s.revisit = false
    if (s.phase === 'walk') begin(s,'rest',.6)
    if (s.task === 'walk') { s.task = 'rest'; s.wait = .6 }
  }
  s.distracted = c.threat > .12 || s.alert || c.blocked || c.scent
  if (!feeding || s.distracted || s.patchUntil > t || s.alarmUntil > t) {
    s.picking = 0
    return
  }
  s.picking = (s.picking ?? 0) + h
  if (s.picking >= 1.2) {
    s.patchX = c.x
    s.patchZ = c.z
    s.revisitAt = t + 6 + 4*c.rand()
    s.patchUntil = t + 38
  }
}

// Replace a proposed search leg only for a reachable, remembered patch
// or to skirt the site of a recent alarm. Never override an escape.
export function patchWalk(c, t, x, z, pace, seconds) {
  const s = c.state, L = c.L
  if (!s.distracted && t >= (s.alarmUntil ?? 0) && t >= s.revisitAt && t < s.patchUntil) {
    const d = hypot(s.patchX-c.x,s.patchZ-c.z)/L
    if (d > .85 && d < 8*pace) {
      x = s.patchX
      z = s.patchZ
      s.revisit = true
      s.patchNote = 'Returning to a quiet feeding spot.'
      s.revisitAt = s.patchUntil  // one attempt, even if the route is blocked
      seconds = 3 + 1.2*d/pace
    }
  }
  if (t < s.alarmUntil && !c.scent) {
    const dx = x-c.x, dz = z-c.z, rx = c.x-s.alarmX, rz = c.z-s.alarmZ
    const u = min(1,-(dx*rx+dz*rz)/max(.001*L*L,dx*dx+dz*dz))
    const close = rx*rx+rz*rz < .25*L*L
    if (close || (u > 0 && hypot(rx+u*dx,rz+u*dz) < 1.5*L)) {
      const yaw = close ? s.away : atan2(-rz,rx) + (dx*rz > dz*rx ? 1.48 : -1.48)
      const step = min(2*L, max(L,hypot(dx,dz)))
      x = c.x + step*cos(yaw)
      z = c.z - step*sin(yaw)
      s.patchNote = 'Avoiding a spot where it was startled.'
    }
  }
  s.x = x
  s.z = z
  return seconds
}

export function crab(c, t, h) {
  if (!(h > 0)) return
  const s = c.state, L = c.L
  const fan = c.mode === 19, swimmer = c.id === 'harbour-crab', heavy = c.id === 'edible-crab'
  c.speed = c.action = c.lift = 0
  c.goal = c.yaw
  c.turn = heavy ? 1.65 : 3.2
  c.response = heavy ? 5 : 9
  s.left = (s.left ?? 0) - h

  // A passing diver prompts one response. Re-arm only once the cue fades.
  if (c.threat < .08) s.alert = false
  if (c.threat > .23 && !s.alert) {
    s.alert = true
    s.away = c.dangerYaw
    begin(s, 'brace', (heavy ? .8 : .14) + .23*c.rand())
  }
  observePatch(c,t,h,s.phase === 'feed')
  const moving = s.phase === 'dash' || s.phase === 'walk'
  const arrived = moving && !c.blocked && hypot(s.x-c.x,s.z-c.z) < .46*L
  if (arrived || (moving && c.blocked)) s.left = 0

  if (s.left <= 0) {
    const missed = s.revisit && !arrived
    s.patchNote = null
    s.revisit = false
    if (missed) {
      begin(s, 'rest', 1)
    } else if (s.phase === 'brace') {
      const dx = c.safeX-c.x, dz = c.safeZ-c.z
      const reach = L * (swimmer ? 7 : heavy ? 2.5 : fan ? 2 : 5)
      const cover = c.hasCover && hypot(dx,dz) < reach*1.5
      const sheltered = cover && hypot(dx,dz) < .75*L
      if (sheltered || (heavy && !cover && c.rand() < .65)) {
        begin(s, 'guard', 2 + 3*c.rand())
      } else {
        const hide = cover && dx*cos(s.away)-dz*sin(s.away) > -.25*L
        const course = s.away + .6*(c.rand()-.5)
        sidestep(c, hide ? c.safeX : c.x+reach*cos(course),
          hide ? c.safeZ : c.z-reach*sin(course), swimmer ? 6 : heavy ? 1.65 : fan ? 3 : 4)
        begin(s, 'dash', fan ? 1 : 1.8)
      }
    } else if (s.phase === 'dash') {
      begin(s, 'guard', 1.4 + 2.8*c.rand())
    } else if (s.phase === 'walk' || (!s.phase && c.rand() < .55)) {
      begin(s, 'feed', (fan ? 6 : heavy ? 3 : 1.3) * (1 + 1.6*c.rand()))
    } else if (s.phase === 'feed' && c.rand() < .55) {
      begin(s, 'rest', .65 + 2.6*c.rand())
    } else {
      const returnToCover = c.hasCover && c.rand() < (fan ? .6 : .18)
      const bearing = c.rand()*2*PI
      const radius = L * (fan ? 1.8 : heavy ? 3 : 6) * (.3 + .7*c.rand())
      const rate = (heavy ? .46 : fan ? .75 : 1.1) * (.75 + .5*c.rand())
      const seconds = patchWalk(c,t,returnToCover ? c.safeX : c.homeX+radius*cos(bearing),
        returnToCover ? c.safeZ : c.homeZ-radius*sin(bearing),rate,(fan ? .8 : 2) + 2*c.rand())
      sidestep(c, s.x, s.z, rate)
      begin(s, 'walk', seconds)
    }
  }

  if (s.phase === 'feed') {
    // Sustained suspension feeding in Pisidia, distinct picking bouts in the others.
    const beat = sin(t*(heavy ? 2.9 : 5.2) + c.seed)
    c.action = fan ? .85 + .15*beat : .18 + .82*max(0,beat)
  } else if (s.phase === 'brace' || s.phase === 'guard') {
    if (!fan) c.goal = s.away + PI
    c.action = s.phase === 'brace' ? -1 : -s.left/s.span
    c.response = 14
  } else if (s.phase !== 'rest') {
    const dash = s.phase === 'dash'
    const dx = s.x-c.x, dz = s.z-c.z
    c.goal = atan2(-dz,dx) + s.side*PI/2
    if (dash) {
      c.turn *= 2
      c.response = 13
      c.action = -.42
      if (swimmer) c.lift = min(1.1*L, .32*hypot(dx,dz)) * sin(PI*s.left/s.span)
    }
    c.speed = s.side * min(s.rate*L, 3*hypot(dx,dz)) * max(0,cos(c.goal-c.yaw))
  }
}
