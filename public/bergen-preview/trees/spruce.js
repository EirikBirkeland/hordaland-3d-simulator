// Picea abies. Successive annual whorls share a single, slightly bowed leader.
// The old boughs sag under their own weight but their growing tips turn up.
export function grow({ branch, spray, random }) {
  const tau = Math.PI * 2
  const range = (a, b) => a + (b - a) * random()
  const lean = range(0, tau)
  const phase = range(0, tau)
  function stem(y) {
    const t = y / 12
    const bow = t * (.19 + .085 * Math.sin(6 * t))
    return [bow * Math.cos(lean) + .039 * Math.sin(y * .89), y,
            bow * Math.sin(lean) + .044 * Math.sin(y * .71)]
  }
  function offset(p, a, forward, up, across = 0) {
    const c = Math.cos(a), s = Math.sin(a)
    return [p[0] + forward * c - across * s, p[1] + up,
            p[2] + forward * s + across * c]
  }

  const trunk = [[0,-.39,0,.53], [0,.02,0,.49], [...stem(.22),.409],
                 [...stem(.53),.346], [...stem(1),.315]]
  for (let i = 3; i <= 24; ++i) {
    const y = i * .5
    trunk.push([...stem(y), .308 * Math.pow((12 - y) / 11, .89) + .004])
  }
  branch(trunk, 20)
  for (let i = 0; i < 7; ++i) {
    const a = phase + tau * i / 7 + range(-.2,.2)
    const foot = range(.77,1.23), bend = range(-.19,.19)
    const root = (d, y, r) => [...offset([0,0,0], a, d, y, bend * d*d), r]
    branch([root(.17,range(.61,1.04),.136), root(.27,.38,.161),
            root(.395,.145,.173), root(.57,.008,.132),
            root(.83 * foot,-.063,.092), root(foot,-.21,.018)], 9, .85)
  }

  // Shaded remnants below the crown, with snapped, uneven forks.
  for (let i = 0; i < 11; ++i) {
    const y = range(1.23,3.36), a = phase + i * 2.4
    const base = stem(y), length = range(.36,.91) * Math.min(1,y / 2)
    const elbow = offset(base,a,length * .81,-.052)
    branch([[...base,.044], [...elbow,.019],
            [...offset(elbow,a,length * .27,range(-.08,.06),.04),.006]], 5,.77)
    if (length > .58) branch([[...elbow,.012],
      [...offset(elbow,a,.11,-.08,-.127),.002]], 4,.73)
  }

  function bough(y, a, length, minor) {
    const t = (y - 2) / 10, base = stem(y)
    const bend = range(-.11,.11) * length
    const sag = range(.14,.29) * (1 - t)
    const lift = .09 + .27 * t*t + range(-.04,.04)
    const scale = Math.min(1,.19 + length * .49)
    const light = .72 + .23 * t + range(-.07,.07)
    const radius = Math.min(.067,.011 + length * .022) * (minor ? .72 : 1)
    function along(u) {
      const rise = length * (lift*u - sag * Math.sin(2.14*u) + .087*u**5)
      return offset(base,a,length*u,rise,bend*u*u + .023*Math.sin(7*u))
    }
    const path = []
    for (const u of [0,.22,.43,.68,.87,1]) {
      path.push([...along(u), radius * (1 - u) + .003])
    }
    branch(path, length > 1.78 ? 8 : 5, .83 + .14*t)

    // Staggered lateral combs. On mature branches the secondaries hang
    // in curtains while the youngest needles form a brighter upper surface.
    const count = Math.ceil(2 + length * 1.76)
    const side = random() < .5 ? 1 : -1
    for (let j = 0; j < count; ++j) {
      const sign = j % 2 ? side : -side
      const u = .17 + .74 * (j + random()*.74) / count
      const start = along(u)
      const lateral = a + sign * range(.76,1.39)
      const reach = scale * range(.41,.72) * (1.21 - .46*u)
      const drop = reach * ((1-t)*range(.36,1.05) - t*.38)
      const joint = offset(start,lateral,reach*.48,-drop*.22)
      const end = offset(joint,lateral-sign*.28,reach*.52,-drop*.78)
      if (!minor && j % 2 === 0 && length > .91) {
        branch([[...start,.014*scale], [...joint,.009*scale], [...end,.002]], 4,.78)
      }
      spray(start,end,reach*range(.72,1.09),light + .11*u,range(-.8,.8))
      if (length > .74 && (!minor || j % 2 === 0)) {
        const tip = offset(joint,a + sign*range(.24,1),.37*scale,
                           scale * range(-.14,.28) - drop*.82,sign*.07)
        spray(joint,tip,scale*range(.29,.5),light+range(.01,.21),sign*range(.52,1.56))
      }
      if (length > 1.57 && j % 2 === 0) {
        spray(end,offset(end,a,.17,range(-.49,-.24),sign*.09),
              range(.23,.37),light-.06,range(-1.5,1.5))
      }
    }
    for (let j = 0; j < (minor ? 2 : 3); ++j) {
      const u = .35 + .21*j
      const point = along(u)
      spray(point,offset(point,a,.51*scale,range(.14,.33)*scale,range(-.14,.14)),
            .47*scale,light+.12,range(-1.38,1.38))
    }
    const end = along(1)
    spray(along(.86),offset(end,a,.31*scale,(.12+.27*t)*scale),
          .38*scale,light+.22,range(-.63,.63))
  }

  let heading = phase
  for (let i = 0; i < 20; ++i) {
    const f = i / 19
    const height = 2.61 + 8.99*f + .24*Math.sin(Math.PI*f) + range(-.077,.077)
    const span = 2.22 * (1 - f**1.54) + .31
    const n = i > 16 ? 4 : 5 + Math.floor(random()*2)
    heading += range(1.47,2.57)
    for (let k = 0; k < n; ++k) {
      const a = heading + tau * k / n + range(-.23,.23)
      const exposure = .925 + .081*Math.cos(a - lean)
      bough(height + range(-.11,.11),a,span * exposure * range(.82,1.045),false)
    }
    if (i < 17) bough(height+.24,heading+.58,span*range(.42,.71),true)
  }
  for (let i = 0; i < 15; ++i) {
    const start = stem(11.05 + .045*i)
    spray(start,offset(start,phase + i*2.4,range(.065,.23),range(.26,.41)),
          range(.16,.29),range(1,1.22),range(-1.3,1.3))
  }
}
