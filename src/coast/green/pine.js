import {canopy} from './boughs.js'

// Open-grown Scots pine. Local +X is leeward. Keep the bole, elbows and tuft
// centres on the same random stream across levels of detail.
export function pine(g, seed, lod) {
  const r = g.rng(seed), detail = g.rng(seed + 15347)
  const tau = 2 * Math.PI, phase = r() * tau, lean = .44 + r() * .93
  const needles = g.mix(0x354d40, 0x556039, r())
  const bark = g.mix(0x574b40, 0x453933, r()), upper = g.mix(bark, 0xc68559, .69)
  const base = 2.21 + r() * .82, spread = .87 + r() * .15
  const curve = (r() - .5) * .51
  function bole(y) {
    const f = Math.max(0, y / 6.55)
    return [lean * f * f + .12 * Math.sin(f * 8), y, curve * Math.sin(6 * f)]
  }
  const radial = (p, a, radius, dy) =>
    [p[0] + radius * Math.cos(a), p[1] + dy, p[2] + radius * Math.sin(a)]
  const tip = bole(6.55)

  if (lod === 0) {
    // Fluting at ground level, dark fissured lower bark and a coppery upper stem.
    let prev, prevColor
    for (const [y, width] of [[-.65,.31],[.12,.26],[.67,.18],[1.47,.167],
      [2.74,.14],[3.65,.126],[4.73,.093],[5.58,.071],[6.55,.039]]) {
      const p = bole(y), col = g.mix(bark, upper, Math.min(1, Math.max(0, (y - 1.3) * .29)))
      const ring = Array.from({length:6}, (_, i) =>
        radial(p, phase + tau * i / 6 + y * .07, width * (.92 + .18 * detail()), detail() * .08))
      if (prev) for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6, m = .77 + detail() * .37
        g.quad(prev[i], ring[i], ring[j], prev[j], g.tint(prevColor, m), g.tint(col, m), col, prevColor)
      }
      prev = ring
      prevColor = col
    }
    for (let i = 0; i < 5; i++) {
      const a = phase + i * tau / 5, p = bole(0), root = radial(p, a, .52 + .36 * detail(), -.22)
      const top = radial(p, a, .13, .43 + .24 * detail())
      const l = radial(p, a - .61, .28, -.12), h = radial(p, a + .61, .28, -.12)
      const ridge = radial(p, a, .37, .08)
      g.tri(l, top, ridge, bark)
      g.tri(ridge, top, h, bark)
      g.tri(l, ridge, root, bark)
      g.tri(root, ridge, h, bark)
    }
    for (let i = 0; i < 4; i++) {
      const a = phase - i * 2.4, p = bole(1.18 + i * .37 + .12 * detail())
      const elbow = radial(p, a, .25 + .42 * detail(), -.17 + .25 * detail())
      g.stick(p, elbow, .048, .018, bark, 3)
      const edge = radial(elbow, a, .01, -.025)
      g.tri(elbow, edge, radial(elbow, a + .12, .29, .14 - detail() * .37), bark)
      g.tri(elbow, edge, radial(elbow, a - .64, .17, .12), bark)
    }
  } else {
    const fork = bole(3.15)
    g.stick(bole(-.65), fork, .206, .13, bark, 3, upper)
    g.stick(fork, tip, .135, lod === 2 ? 0 : .037, upper, 3)
  }

  for (let i = 0; i < 10; i++) {
    const t = i / 9, a = phase + 2.4 * i + (r() - .5) * .53
    const p = bole(base + (5.75 - base) * t + r() * .17)
    const reach = spread * (1.48 - .61 * t * t) * (.83 + .29 * r())
    const bend = radial(p, a + (r() - .5) * .52, reach * .54, .28 * t + r() * .26 - .15)
    const head = radial(p, a, reach, .26 + t * .43 + r() * .27)
    head[0] += .17 * lean
    const width = (.94 - .17 * t) * spread * (.9 + .22 * r())
    const height = .45 + .18 * r(), col = g.tint(needles, .85 + .13 * t + .18 * r())
    canopy(g,head,a,width*1.25,height*1.22,col,lod)
    if (lod > 0) {
      g.tri(p, radial(p, a, 0, -.145), head, bark)
      continue
    }
    g.stick(p, bend, .076 - t * .031, .042, upper, 3, bark)
    g.stick(bend, head, .042, .015, bark, 3)
    for (const side of [-1, 1]) {
      const end = radial(head, a + side * (1.14 + detail() * 1.22), width * .74, detail() * .55 - .31)
      const edge = radial(bend, a, 0, -.045)
      g.tri(edge, bend, end, bark)
      g.tri(bend, radial(bend, a + 1.57, .045, 0), end, bark)
    }
  }
  canopy(g,tip,phase,.97,.68,g.tint(needles,1.1),lod)
}
