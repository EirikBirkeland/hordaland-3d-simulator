// Bracken. The oldest fronds lean outwards and turn tawny first.
export function fern(g, seed, lod) {
  const random = g.rng(seed)
  const start = 2 * Math.PI * random(), age = random() ** 3
  for (let i = 0; i < 5; i++) {
    const r = g.rng(seed * 31 + i)
    const a = start + i * 2.4 + (r() - .5) * .46
    const c = Math.cos(a), s = Math.sin(a), low = i / 4
    const reach = .447 + low * .20 + r() * .085
    const rise = .68 - low * .29 + (r() - .5) * .085
    const roll = (r() - .5) * .55, curl = (r() - .5) * .18
    const dry = Math.min(1, age * .56 + low ** 3 * (.29 + r() * .55))
    const leaf = g.mix(g.mix(0x4b6530, 0x778333, r()), 0x956731, dry)
    const sun = g.mix(leaf, 0xc4b353, .18 + .23 * r())
    const stem = g.mix(leaf, 0xbb9344, .46), root = 0x534528

    // Use the same bent stem for both levels and anchor every pinna to it.
    const path = [0, .285, .525, .76, 1].map(t => {
      const u = .055 + reach * t * (.19 + .81 * t), v = curl * t * t
      return [c * u - s * v, -.085 + (rise + .085) * (1 - (1 - t / .76) ** 2), s * u + c * v]
    })
    const offset = (p, u, v, h = 0) =>
      [p[0] + c * u - s * v, p[1] + h + roll * v, p[2] + s * u + c * v]
    const along = (j, f) => path[j].map((x, k) => x + f * (path[j + 1][k] - x))
    if (lod) {
      g.tri(offset(path[0], 0, -.012), offset(path[0], 0, .012), path[1], root, root, stem)
      for (const side of [-1, 1]) {
        const blade = (j, w) => {
          const tip = offset(path[j], .14, side * w, .027)
          if (side > 0) g.tri(path[j], tip, path[j + 1], leaf, sun, leaf)
          else g.tri(path[j], path[j + 1], tip, leaf, leaf, sun)
        }
        blade(1, .192)
        blade(2, .172)
      }
      g.tri(offset(path[3], 0, -.077), offset(path[3], 0, .077), path[4], leaf, leaf, sun)
      continue
    }

    for (let j = 0; j < 3; j++) {
      const w = .005 - .001 * j, p = path[j], q = path[j + 1], base = j ? stem : root
      g.quad(offset(p, 0, -w), offset(p, 0, w), offset(q, 0, w - .001), offset(q, 0, .001 - w), base, base, stem, stem)
    }
    g.quad(offset(path[0], -.005, 0), offset(path[0], .005, 0),
           offset(path[1], .004, 0), offset(path[1], -.004, 0), root, root, stem, stem)
    g.tri(offset(path[3], 0, -.014), offset(path[3], 0, .014), path[4], leaf, leaf, sun)

    for (let j = 0; j < 6; j++) {
      for (const side of [-1, 1]) {
        const p = along(1 + (j >> 1), .46 * (j % 2) + r() * .083)
        const len = (.260 - j * .039) * (.92 + r() * .19)
        const sweep = .39 + .105 * j + r() * .16
        const drop = .17 + r() * .25
        const dark = g.tint(leaf, .75 + .21 * r())
        const light = g.tint(sun, .89 + .21 * r())
        const point = (t, u) => offset(p, t * len * sweep + u, side * t * len,
          t * len * (.23 - t * drop) + u * (1.03 - .29 * j))
        // Opposing lobes share the rib. Successive pairs shorten toward the apex.
        const n = Math.max(0, 4 - j)
        const width = .056 - j * .0068
        for (let k = 0; k < n; k++) {
          const t = k / (n + 1), end = (k + 1) / (n + 1)
          const a = point(t, 0), b = point(end, 0)
          for (const dir of [-1, 1]) {
            const tip = point(end + .055, dir * width * (1 - t * .64) * (.89 + .2 * r()))
            g.tri(dir === side ? a : b, dir === side ? b : a, tip, dark, leaf, light)
          }
        }
        const t = n / (n + 1), w = width * (1 - .64 * t) * .8
        g.tri(point(t, side * w), point(t, -side * w), point(1, 0), leaf, dark, light)
      }
    }
  }
}
