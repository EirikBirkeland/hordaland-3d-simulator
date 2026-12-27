const { sin, cos } = Math

// Three young sugar kelps. Each blade turns on its own stipe, then
// curls over as the distal end trails out into the water.
export function kelp(g, seed, lod) {
  const r = g.rng(seed)
  const phase = 6.2832 * r()
  for (let k = 0; k < 3; k++) {
    const a = phase + 2.0944 * k + .48 * r()
    const x = cos(a), z = sin(a)
    const foot = .047 + .045 * r(), h = .105 + .062 * r()
    const reach = .6 + .26 * r(), rise = 1.68 + .12 * r() - .245 * k
    const bow = .325 + .114 * r(), span = .104 + .038 * r() - .011 * k
    const roll = 2.2 * r() - 1.1, twist = 2.6 * r() - 1.3
    const f = 6.2832 * r(), pigment = g.mix(0x75401a, 0x706228, r())
    const base = 0x382818, neck = 0x997328
    const root = [foot * x, -.105, foot * z]
    const stem = [foot * x, h, foot * z]
    if (!lod) {
      g.stick(root, stem, .015, .009, base, 3, neck)
      for (const side of [-1, 1]) {
        const toe = [root[0] + .055 * x - side * .046 * z, -.035, root[2] + .055 * z + side * .046 * x]
        const joint = [root[0], .036, root[2]]
        g.tri(joint, toe, [toe[0] + .016 * z, -.02, toe[2] - .016 * x], 0x634322, base, base)
        g.tri(joint, [root[0] + .013 * x, .012, root[2] + .013 * z], toe, 0x634322, 0x50361c, base)
      }
    }

    const n = lod ? (k === 2 ? 6 : 7) : 18 - k
    let previous, previousColors
    for (let i = 0; i <= n; i++) {
      const t = i / n, t2 = t * t
      const radius = foot + reach * t2, y = h + rise * t * (1 - bow * t2)
      const sway = .047 * (sin(8 * t + f) - sin(f)) * t
      const px = radius * x - sway * z, pz = radius * z + sway * x
      // Follow the tangent around the arch, keeping the width normal
      // to the blade even where it turns downwards.
      const bend = Math.atan2(2 * reach * t, rise * (1 - 3 * bow * t2))
      const turn = roll + twist * t + .52 * sin(8 * t + f)
      const open = Math.sqrt(Math.min(1, 6.2 * t)) * (1 - .57 * t ** 9)
      const width = .009 + open * span * (1 + .094 * sin(12 * t + f))
      const body = g.mix(neck, pigment, Math.min(1, 3.2 * t))
      const row = [], colors = []
      for (let u = -1; u <= 1; u += lod ? 2 : 1) {
        const wave = sin(36 * t + 1.72 * u + f + .65 * sin(11 * t + u))
        const across = u * width * (1 + .135 * wave)
        const fold = open * (u ? .015 + .035 * wave : .009 * sin(31 * t + f))
        const side = across * cos(turn) - fold * sin(turn)
        const lift = across * sin(turn) + fold * cos(turn)
        const out = lift * cos(bend)
        row.push([px - z * side + x * out, y - lift * sin(bend), pz + x * side + z * out])
        const rim = u ? (lod ? .12 : .19) + .09 * wave + .14 * t2 : 0
        colors.push(g.tint(g.mix(body, 0xb48b37, rim), .92 + .076 * sin(22 * t + f + u)))
      }
      if (previous) {
        for (let j = 1; j < row.length; j++) {
          g.quad(previous[j - 1], previous[j], row[j], row[j - 1],
            previousColors[j - 1], previousColors[j], colors[j], colors[j - 1])
        }
      } else if (lod) {
        g.quad([root[0] + .016 * z, root[1], root[2] - .016 * x],
          [root[0] - .016 * z, root[1], root[2] + .016 * x], row[1], row[0], base, base, neck, neck)
      }
      previous = row
      previousColors = colors
    }
  }
}
