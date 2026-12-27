// Calluna vulgaris. The tucked-in skirt shades the woody base under the new shoots.
export function heather(g, seed, lod) {
  const r = g.rng(seed)
  const foliage = g.mix(0x555934, 0x777044, r())
  const flower = g.mix(0x995e7d, 0xc696a1, r())
  const bloom = 0.14 + 0.49 * r()
  const peak = [(r() - 0.5) * 0.17, 0.20 + 0.027 * r(), (r() - 0.5) * 0.12]
  const rim = []
  for (let i = 0; i < 9; i++) {
    const a = (i + 0.45 * r()) * Math.PI * 2 / 9
    const radius = (0.40 + r() * 0.23) * (lod ? 1.045 : 1)
    const x = radius * Math.cos(a), z = radius * Math.sin(a) * 0.78
    const h = 0.09 + 0.088 * r()
    const flush = r() < bloom
    let c = g.tint(foliage, 0.76 + r() * 0.36)
    if (lod && flush) c = g.mix(c, flower, 0.22)
    rim.push({ edge: [x, h + (lod ? 0.071 : 0), z], foot: [x * 0.86, -0.13, z * 0.86], c, flush })
  }

  const crown = [peak[0], peak[1] + (lod ? 0.081 : 0), peak[2]]
  const root = 0x342a20
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length]
    g.quad(a.foot, a.edge, b.edge, b.foot, root, a.c, b.c, root)
    g.tri(crown, b.edge, a.edge, foliage, b.c, a.c)
    if (lod) continue

    // Sprays sit on the sloping canopy, with flowers concentrated on adjacent tips.
    for (let j = 0; j < 3; j++) {
      const t = j ? (j - 1 + 0.2 + r() * 0.6) / 2 : r()
      const d = j ? 0.69 + r() * 0.23 : 0.13 + r() * 0.5
      const [x, y, z] = peak.map((v, k) => v + d * ((1 - t) * a.edge[k] + t * b.edge[k] - v))
      const angle = r() * Math.PI * 2
      const dx = Math.cos(angle), dz = Math.sin(angle)
      const h = 0.048 + 0.061 * r()
      const at = (u, v, w) => [
        x + u * dx - w * dz + v * (0.037 + x * 0.17),
        y + h * v,
        z + u * dz + w * dx + v * z * 0.17
      ]
      const leaf = g.tint(foliage, 0.86 + r() * 0.4)
      const tip = g.tint(leaf, 1.21)
      const buds = (t < 0.5 ? a : b).flush && r() < 0.78
      const start = at(0, -0.65, 0)
      const left = at(-0.045, 0.34, -0.016), right = at(0.043, 0.46, 0.012)
      const ridge = at(0, 0.60, 0.029)
      g.tri(start, left, ridge, root, leaf, tip)
      g.tri(start, ridge, right, root, tip, leaf)
      g.tri(start, at(-0.074, 0.70, 0.048), ridge, leaf, tip, leaf)
      g.tri(start, right, at(0.066, 0.85, -0.054), leaf, buds ? flower : leaf, tip)
      g.tri(at(-0.016, 0.32, 0.006), at(0.006, 1.16, 0.026), at(0.017, 0.42, 0.003),
        leaf, buds ? g.tint(flower, 1.13) : tip, buds ? flower : leaf)
    }
  }
}
