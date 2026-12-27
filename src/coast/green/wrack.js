// Fucus vesiculosus. Odd variants lie on the rock, even variants float.
export function wrack(g, seed, lod) {
  const rand = g.rng(seed)
  const wet = !(seed & 1)
  const angle = 6.283185 * rand()
  const current = (wet ? .07 : .045) + .045 * rand()
  const brown = rand()
  const holdfast = 0x302819
  const body = g.mix(0x555523, 0x5e4020, brown)
  const gold = g.mix(0x949035, 0x9a722f, brown)

  for (let i = 0; i < 7; i++) {
    const a = angle + 2.39996 * i + rand() * .55
    const x = Math.cos(a), z = Math.sin(a)
    const phase = rand() * 6.283185
    const reach = (wet ? .26 : .31) + .15 * rand()
    const lift = wet ? .16 + .17 * rand() : .035 + .078 * rand()
    const spread = .035 + .041 * rand()
    const w = (.009 + .004 * rand()) * (lod ? 1.65 : 1)
    const blade = g.tint(body, .84 + .34 * rand())
    const tip = g.mix(blade, gold, .25 + .7 * rand())
    const ridge = g.tint(blade, 1.34)

    // The two lobes share the join at t=.62 and curl independently beyond it.
    function at(t, side = 0, edge = 0) {
      const u = Math.max(0, (t - .62) / .38)
      const s = t * reach + u * side * .024 * Math.sin(phase)
      const roll = Math.sin(12 * t + phase + side * u)
      const d = side * spread * u + edge + .027 * t * roll
      const y = wet ? lift * t + .026 * t * roll
        : lift * Math.sin(t * Math.PI) + .021 * t + .013 * t * roll
      return [x * s - z * d + current * t * t,
        y + edge * .56 * roll - (t === 0 ? .028 : 0), z * s + x * d]
    }
    const band = (t, width, side = 0) => [at(t, side, -width), at(t, side, width)]
    const strip = (p, q, c, d) => g.quad(p[0], p[1], q[1], q[0], c, c, d, d)
    const base = band(0, .43 * w)
    const fork = band(.62, 1.48 * w)
    const mid = at(.62)
    if (lod) {
      const arch = band(.31, 1.08 * w)
      strip(base, arch, holdfast, blade)
      strip(arch, fork, blade, blade)
      g.tri(fork[0], mid, at(1, -1), blade, blade, tip)
      g.tri(mid, fork[1], at(1, 1), blade, blade, tip)
      continue
    }

    const root = band(.18, .88 * w), shoulder = band(.36, w)
    strip(base, root, holdfast, blade)
    strip(root, shoulder, blade, blade)
    const neck = band(.5, 1.21 * w)
    const start = at(.36), rib = at(.5)
    rib[1] += .0028
    g.quad(shoulder[0], start, rib, neck[0], blade, ridge, ridge, blade)
    g.quad(start, shoulder[1], neck[1], rib, ridge, blade, blade, ridge)
    g.quad(neck[0], rib, mid, fork[0], blade, ridge, ridge, blade)
    g.quad(rib, neck[1], fork[1], mid, ridge, blade, blade, ridge)

    for (const side of [-1, 1]) {
      if (!(i & 1)) {
        const vesicle = at(.5, 0, side * .0066)
        vesicle[1] += .0014
        g.blob(vesicle, [.0054, .0052, .0054], g.mix(blade, gold, .55), .03, 4, 1)
      }
      const join = side < 0 ? [fork[0], mid] : [mid, fork[1]]
      const lobe = band(.75, .84 * w, side), waist = band(.87, .67 * w, side)
      const end = band(.96, .94 * w, side)
      strip(join, lobe, blade, ridge)
      strip(lobe, waist, ridge, blade)
      strip(waist, end, blade, tip)
      g.tri(end[0], end[1], at(1, side), tip, tip, g.tint(tip, 1.17))
    }
  }
}
