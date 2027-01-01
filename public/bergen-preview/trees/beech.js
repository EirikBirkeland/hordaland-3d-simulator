// Open-grown European beech. All dimensions are in metres.
export function grow({ branch, spray, random }) {
  const tau = 2 * Math.PI
  const between = (a, b) => a + (b - a) * random()
  const step = ([x, y, z], a, d, h, r) =>
    [x + d * Math.cos(a), y + h, z + d * Math.sin(a), r]
  const node = ([x, y, z], r) => [x, y, z, r]
  const phase = random() * tau
  const lean = between(.1, .27)
  const foot = [0, 0, 0]

  // Broad flutes merge into the bole well above the irregular root collar.
  for (let i = 0; i < 7; i++) {
    const a = phase + (i + random() * .55) * tau / 7
    const s = between(.77, 1.14)
    const bend = between(-.24, .24)
    const heel = step(foot, a, .46, .085, .18 * s)
    const knee = step(heel, a + bend, .32 * s, -.105, .114 * s)
    branch([
      step(foot, a, .22, .98 * s, .087),
      step(foot, a, .28, .49 * s, .15 * s),
      heel, knee,
      step(knee, a + bend * 2, .43 * s, -.07, .073),
      step(knee, a + bend, .78 * s, -.32, .012)
    ], 9, between(.76, .94))
    if (i % 2) {
      const b = a + between(.45, .92)
      branch([node(knee, .07), step(knee,b,.32,-.025,.045),
        step(knee,b + .21,.59,-.21,.006)], 5, .79)
    }
  }

  const bole = [
    [0,-.48,0,.6], [0,-.055,0,.48], [0,.19,0,.404],
    step(foot,phase,.014,.64,.349), step(foot,phase,.035,1.4,.32),
    step(foot,phase + .23,lean * .6,2.55,.303),
    step(foot,phase,lean,3.35,.3),
    step(foot,phase,lean,3.83,.314),
    step(foot,phase + .33,lean,4.46,.266),
    step(foot,phase + .44,lean,4.93,.23),
    step(foot,phase + .5,lean,5.28,.175)
  ]
  branch(bole, 21)

  // Shade shoots lie in flatter fans. Exposed tips turn up into the light.
  function shoot(p, a, elevation, length, roll) {
    const l = length * between(.87, 1.13)
    const end = step(p, a, l * Math.cos(elevation), l * Math.sin(elevation), 0)
    const light = .48 + .042 * end[1] + .065 * Math.hypot(end[0], end[2])
    spray(p.slice(0,3), end.slice(0,3), l * between(.76, 1.17),
      light * between(.89, 1.1), roll + between(-.44,.44))
  }

  function fan(p, a, high, scale) {
    const side = random() < .5 ? -1 : 1
    const tip = between(.02,.49) + high * .49
    shoot(p,a,tip,scale,between(-1.2,1.2))
    shoot(p,a + side * between(.57,1.25),tip - between(.24,.84),
      scale * .96,side * .23)
    shoot(p,a - side * between(.54,1.34),tip + between(-.51,.44),
      scale * .88,-side * between(.2,1.52))
  }

  function lateral(base, a, high, strength) {
    const reach = between(.68,1.07) * strength
    const rise = between(.09,.59) + high * .42
    const twist = between(-.38,.38)
    const path = [node(base,.047 * strength)]
    for (let k = 1; k <= 4; k++) {
      const t = k / 4
      path.push(step(path[k-1],a + twist * t + between(-.24,.24),
        reach / 4, rise * (.1 + .24 * t) + between(-.075,.075),
        .044 * strength * (1 - .9 * t)))
    }
    branch(path,5,.9)
    fan(path[4],a + twist,high,between(.84,1.08))
    const sign = random() < .5 ? -1 : 1
    for (let i = 0; i < 2; i++) {
      const origin = path[1 + i * 2]
      const dir = a + sign * (1 - 2*i) * between(.72,1.48)
      const h = between(-.23,.29) + .21 * high
      const fork = step(origin,dir,.23,h * .41,.014)
      const end = step(fork,dir + twist,between(.18,.36),h * .59 + .09,.004)
      branch([node(origin,.022),fork,end],4,.84)
      fan(end,dir + twist,high,between(.74,.97))
      if (origin[1] < 6 && random() < .57)
        shoot(fork,dir + .71,-.65,between(.38,.62),.42)
    }
  }

  function limb(base, a, radius, height, girth) {
    const high = Math.max(0, Math.min(1,(height - 5) / 5))
    const dx = radius * Math.cos(a) - base[0]
    const dz = radius * Math.sin(a) - base[2]
    const heading = Math.atan2(dz,dx)
    const bend = between(-.37,.37)
    const path = [node(base,girth * 1.15)]
    for (let i = 1; i <= 8; i++) {
      const t = i / 8
      // Steep insertion, a dipping midsection and an ascending outer bow.
      const y = (height - base[1]) * t + (.29 - .14 * high) * Math.sin(t * tau)
      const center = [base[0] + dx*t,base[1] + y + between(-.085,.085),base[2] + dz*t]
      path.push(step(center,heading + Math.PI/2,
        bend * Math.sin(Math.PI * t) + between(-.065,.065),0,
        girth * (1 - .93*t) ** .76))
    }
    branch(path,girth > .095 ? 9 : 7,between(.86,1))
    const side = random() < .5 ? 1 : -1
    for (let i = 3; i <= 7; i++) {
      const turn = side * (i % 2 ? 1 : -1) * between(.58,1.38)
      lateral(path[i],heading + turn,high,1.32 - i * .075)
    }
    fan(path[8],heading,high,1)
  }

  for (let i = 0; i < 3; i++)
    limb(bole[6+i],phase + i*tau/3 + between(-.22,.22),
      between(2.31,2.59),between(4.66,5.09) + i*.31,.126)

  // Staggered forks support separate lobes with unequal summit heights.
  for (let i = 0; i < 3; i++) {
    const a = phase + (i + .48) * tau/3 + between(-.18,.18)
    const start = bole[7 + i]
    const top = 9.25 + .6*i + between(-.15,.15)
    const reach = [1.41,1.18,.57][i]
    const axis = [node(start,[.174,.158,.195][i])]
    for (let k = 1; k <= 11; k++) {
      const t = k/11
      axis.push(step(start,a + .18*Math.sin(t*tau) + between(-.08,.08),
        reach * (1 - (1-t)**2) + between(-.075,.075),
        (top-start[1])*t,axis[0][3]*(1-.96*t)**.77))
    }
    branch(axis,11)
    const sign = random() < .5 ? 1 : -1
    for (let j = 0; j < 5; j++) {
      const p = axis[1 + j*2]
      const dir = a + sign * (j%2 ? -1 : 1) * between(.31,1.1)
      const radius = between(2.19,2.53) - .078*j*j
      limb(p,dir,radius,Math.min(10.66,p[1]+between(1.17,1.82)),.117-.015*j)
    }
    lateral(axis[9],a + 2.44,1,.91)
    lateral(axis[10],a - 2.23,1,.76)
    fan(axis[11],a,1,1.04)
  }
}
