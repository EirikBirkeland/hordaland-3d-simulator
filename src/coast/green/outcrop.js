// Long sections follow the strike. Closely spaced rows pick out a pale
// quartz seam and a darker, more deeply eroded band of mica.
const cuts = [
  [-1, -.89, -.67, -.38, -.14, .12, .34, .58, .63, .85, 1],
  [-1, -.67, -.14, .34, .85, 1],
  [-1, .12, 1]
]
const beds = [
  [-1, -.9, -.68, -.47, -.41, -.32, .02, .38, .48, .79, 1],
  [-1, -.68, .02, .48, 1],
  [-1, .02, 1]
]

export function outcrop(g, seed, lod) {
  const r = g.rng(seed), {sin, cos, abs} = Math
  const phase = r() * 6.28, tilt = r() * .19 - .12
  const dip = .08 * r() - .04, joint = r() * .43 - .22
  const stone = g.mix(0x767875, 0x968d81, r())
  const crust = g.mix(0x888449, 0xb5b39a, r())
  const taper = .34 * r() - .17, vein = .46 * r() - .23
  const bend = .18 * r() - .09, shoulder = .16 * r() - .08
  const U = cuts[lod], V = beds[lod], nx = U.length - 1, nz = V.length - 1
  const facets = []
  function point(u, v) {
    const seam = v === -.41
    const split = u === .58
    const mica = v === .38 || v === -.47
    u += bend * v * (1 - u*u)
    v += vein * (1 - v*v)
    const drift = sin(5 * u + phase)
    const x = 2.41 * (u * (1 - .115 * v ** 4) + .06 * v + .048 * sin(4 * v + phase))
    const z = 1.15 * (v * (1 - .145 * u ** 4) + .054 * drift + dip * u) * (1 + taper * u)
    const fold = sin(6 * v + 2 * u + phase) + .45 * cos(16 * v + 3 * u)
    const y = 1.28 + (.26 + shoulder) * u - .33 * u * u - .32 * u ** 4 + v * tilt
      - .18 * v * v - .51 * v ** 4 + .056 * fold + .033 * drift
      - (split ? .085 + .04 * v : 0) - (mica ? .048 : 0)
    const patina = Math.max(0, sin(7 * v + phase) * cos(6 * u + phase))
    let c = g.mix(stone, crust, patina * .43)
    if (seam) c = g.mix(c, 0xd7cdb8, .42 + .22 * drift)
    else if (split || mica) c = g.mix(c, 0x333638, .47)
    const shade = .91 + .084 * fold + .08 * cos(19 * u - 7 * v + phase)
    return {p: [x, y, z], c: g.tint(c, shade * Math.min(1.08, .74 + .46 * y))}
  }
  const grid = U.map(u => V.map(v => point(u, v)))
  function face(a, b, c) {
    g.tri(a.p, b.p, c.p, a.c, b.c, c.c)
    if (!lod) facets.push([a.p, b.p, c.p])
  }

  // Traverse the rim in the same direction as the crown triangles.
  const rim = []
  for (let j = 0; j < nz; j++) rim.push(grid[0][j])
  for (let i = 0; i < nx; i++) rim.push(grid[i][nz])
  for (let j = nz; j > 0; j--) rim.push(grid[nx][j])
  for (let i = nx; i > 0; i--) rim.push(grid[i][0])
  if (lod === 2) {
    rim.splice(4, 1)
    rim.shift()
    rim.forEach((a, i) => face(grid[1][1], a, rim[(i+1) % rim.length]))
  } else {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = grid[i][j], b = grid[i][j+1], c = grid[i+1][j+1], d = grid[i+1][j]
      if (abs(a.p[1] - c.p[1]) < abs(b.p[1] - d.p[1])) {
        face(a,b,c)
        face(a,c,d)
      } else {
        face(b,c,d)
        face(b,d,a)
      }
    }
  }
  const feet = rim.map(({p: [x,,z]}) => [x * 1.055 + joint, -1.6, z * 1.07 + dip])
  rim.forEach((a, i) => {
    const j = (i + 1) % rim.length, b = rim[j]
    g.quad(a.p, feet[i], feet[j], b.p, a.c, 0x37352d, 0x383733, b.c)
  })
  if (lod) return

  // Barycentric positions keep the tiny lichen colonies and bright crystal
  // flecks flush on a sloped face.
  for (let k = 0; k < 17; k++) {
    const [a,b,c] = facets[Math.floor((k + r()) * facets.length / 17)]
    const place = (u, v) => a.map((t,i) => t + u * (b[i]-t) + v * (c[i]-t) + (i === 1 ? .004 : 0))
    if (k % 6 === 0) {
      g.tri(place(.2,.32), place(.43,.27), place(.39,.34), 0xbfb6a1, 0xf0ebd9, 0xb8b4a0)
      continue
    }
    const core = g.tint(k % 5 ? crust : 0xaa783d, .72 + .16 * r())
    const rimTint = g.mix(core, 0xd6d4b0, .33 + .24 * r())
    const center = place(.32, .32)
    const lobes = []
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + phase
      const radius = .11 + .14 * r()
      lobes.push(place(.32 + radius * cos(angle), .32 + radius * sin(angle)))
    }
    lobes.forEach((p,i) => g.tri(center, p, lobes[(i+1)%8], core, rimTint, rimTint))
  }
}
