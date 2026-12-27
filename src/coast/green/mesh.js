// Prototypes use packed sRGB. Vertex buffers use the renderer's linear space.
const linear = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255
  return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
})

function pack(r, g, b) {
  const byte = v => Math.max(0, Math.min(255, Math.round(v)))
  return (byte(r) << 16) | (byte(g) << 8) | byte(b)
}

function tint(c, k) {
  return pack((c >> 16 & 255) * k, (c >> 8 & 255) * k, (c & 255) * k)
}

function mix(c, d, t) {
  const s = 1 - t
  return pack((c >> 16 & 255) * s + (d >> 16 & 255) * t,
    (c >> 8 & 255) * s + (d >> 8 & 255) * t, (c & 255) * s + (d & 255) * t)
}

// Weyl sequence with a 32-bit avalanche mixer. Independent streams for each model.
function rng(seed) {
  let state = seed | 0
  return () => {
    state = (state + 0x9e3779b9) | 0
    let x = Math.imul(state ^ (state >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
}

export function mesh() {
  const positions = [], colors = [], sprays = []

  function vertex(p, c) {
    positions.push(p[0], p[1], p[2])
    colors.push(linear[c >> 16 & 255], linear[c >> 8 & 255], linear[c & 255])
  }

  function tri(a, b, c, ca, cb = ca, cc = ca) {
    vertex(a, ca)
    vertex(b, cb)
    vertex(c, cc)
  }

  function quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) {
    tri(a, b, c, ca, cb, cc)
    tri(a, c, d, ca, cc, cd)
  }

  function stick(a, b, ra, rb, ca, sides = 5, cb = ca) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const length = Math.hypot(dx, dy, dz)
    if (!length || (!ra && !rb)) return
    const x = dx / length, y = dy / length, z = dz / length
    // Rotate an orthogonal ring around the stick, including vertical stems.
    const span = Math.hypot(x, z)
    const ux = span ? z / span : 1, uz = span ? -x / span : 0
    const vx = -uz * y, vy = uz * x - ux * z, vz = ux * y
    const n = Math.max(3, Math.floor(sides))
    let low, high
    for (let i = 0; i <= n; i++) {
      const angle = (i % n) * (2 * Math.PI / n)
      const c = Math.cos(angle), s = Math.sin(angle)
      const px = ux * c + vx * s, py = vy * s, pz = uz * c + vz * s
      const nextLow = [a[0] + ra * px, a[1] + ra * py, a[2] + ra * pz]
      const nextHigh = [b[0] + rb * px, b[1] + rb * py, b[2] + rb * pz]
      if (i && rb) tri(low, high, nextHigh, ca, cb, cb)
      if (i && ra) tri(low, nextHigh, nextLow, ca, cb, ca)
      low = nextLow
      high = nextHigh
    }
  }

  function blob([x, y, z], [rx, ry, rz], color, roughness = .13, segments = 6, rings = 2) {
    const n = Math.max(3, Math.floor(segments)), m = Math.max(1, Math.floor(rings))
    const r = rng(Math.imul(x * 1000, 73856093) ^ Math.imul(y * 1000, 19349663) ^ Math.imul(z * 1000, 83492791))
    const bottom = [x, y - ry, z], top = [x, y + ry, z]
    const phase = 2 * Math.PI * r()
    let prev
    for (let j = 1; j <= m; j++) {
      const lat = Math.PI * (j / (m + 1) - .5)
      const h = Math.sin(lat), width = Math.cos(lat), ring = []
      for (let i = 0; i < n; i++) {
        const angle = phase + 2 * Math.PI * i / n
        const size = 1 + roughness * (2 * r() - 1)
        ring.push([x + rx * width * Math.cos(angle) * size, y + ry * h * size,
          z + rz * width * Math.sin(angle) * size])
      }
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        if (prev) quad(prev[i], ring[i], ring[k], prev[k], color)
        else tri(bottom, ring[i], ring[k], color)
        if (j === m) tri(top, ring[k], ring[i], color)
      }
      prev = ring
    }
  }

  return { positions, colors, sprays, rng, tint, mix, tri, quad, stick, blob,
    get count() { return positions.length / 9 } }
}
