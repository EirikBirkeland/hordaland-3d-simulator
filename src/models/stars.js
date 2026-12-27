import * as T from '../../vendor/three/three.module.js'

export const ids = ['spiny-starfish', 'red-cushion-star', 'seven-armed-starfish']

const { PI, cos, sin, sqrt, abs, min, max, exp, floor } = Math
const tau = 2 * PI
const v = (x, y, z) => new T.Vector3(x, y, z)
const color = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)))
function noise(i) {
  const x = sin(2.364 + i * 17.377) * 17426.59
  return x - floor(x)
}
function ramp(x) {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}

// Cross sections, plates and other small details all share a vertex buffer.
function skin() {
  const points = [], colors = [], index = []
  function add(p, c) {
    colors.push(min(c.r, 1), min(c.g, 1), min(c.b, 1))
    return points.push(p) - 1
  }
  function join(a, b) {
    for (let j = 0; j < a.length; ++j) {
      const k = (j + 1) % a.length
      index.push(a[j], a[k], b[k], a[j], b[k], b[j])
    }
  }
  function joinLine(a, b) {
    index.push(a[0], a[1], b[1], a[0], b[1], b[0])
  }
  function cap(ring, end) {
    ring.forEach((q, j) => index.push(q, ring[(j + 1) % ring.length], end))
  }
  // Height, radius, pigment at each sweep station. A bent axis is useful
  // for tube feet, the collar of a large spine, and combs of marginal teeth.
  function sweep(p, direction, radius, height, profile, n, bend = 0, end = 1) {
    const d = direction.clone().normalize()
    const u = v(0, 0, 0).crossVectors(d, abs(d.y) > 0.85 ? v(0, 0, 1) : v(0, 1, 0)).normalize()
    const w = v(0, 0, 0).crossVectors(d, u)
    const phase = tau * noise(points.length)
    const axis = t => p.clone().addScaledVector(d, t * height)
      .addScaledVector(u, bend * height * t * t * cos(phase))
      .addScaledVector(w, bend * height * t * t * sin(phase))
    let last
    for (const [t, r, pigment] of profile) {
      const q = axis(t)
      const loop = []
      for (let j = 0; j < n; j++) {
        const a = phase + tau * j / n
        const radiusAt = radius * r * (1 + 0.044 * sin(3 * a + phase))
        const c = new T.Color(pigment).multiplyScalar(0.93 + 0.1 * noise(points.length))
        loop.push(add(q.clone().addScaledVector(u, radiusAt * cos(a))
          .addScaledVector(w, radiusAt * sin(a)), c))
      }
      if (last) join(last, loop)
      last = loop
    }
    cap(last, add(axis(end), new T.Color(profile[profile.length - 1][2])))
  }
  function tube(p, direction, scale, key, sucker) {
    const tip = color(sucker ? 0xf6b881 : 0xbdc7cd, 0xfff3e2, noise(key + 1))
    const profile = sucker ? [[-0.34, 1.2, 0xb36a44], [0.46, 0.88, 0xffc993],
      [0.81, 0.76, 0xecba89], [0.92, 1.15, tip], [1, 0.98, tip]] :
      [[-0.32, 1.18, 0xaa8872], [0.39, 1, 0xfaefcf], [0.89, 0.45, tip]]
    sweep(p, direction, 0.0065 * scale, scale * (sucker ? 0.018 + 0.017 * noise(key) : 0.042 + 0.032 * noise(key)),
      profile, 5, sucker ? 0.24 : 0.37, sucker ? 0.94 : 1)
  }
  function sieve(p, d, r) {
    const axis = d.clone().normalize()
    const u = v(0, 0, 0).crossVectors(axis, v(0, 0, 1)).normalize()
    const w = v(0, 0, 0).crossVectors(axis, u)
    // The madreporite is a low plate with grooves which fan out to the rim.
    let last
    for (const [t, h] of [[1.08, -0.6], [1, 0.08], [0.91, 0.19], [0.72, 0.26], [0.44, 0.3], [0.19, 0.26]]) {
      const loop = []
      for (let j = 0; j < 100; j++) {
        const a = tau * j / 100 + 0.14 * t + 0.03 * sin(4 * t + j * 0.25)
        const groove = (j % 2) * (0.5 + 0.5 * noise(j * 5))
        const q = p.clone().addScaledVector(axis, r * (h - 0.048 * groove))
          .addScaledVector(u, r * t * cos(a)).addScaledVector(w, r * t * 0.92 * sin(a))
        loop.push(add(q, color(h < 0 ? 0xa34120 : 0xffe49e, 0xe78036, groove)))
      }
      if (last) join(last, loop)
      last = loop
    }
    cap(last, add(p.clone().addScaledVector(axis, 0.23 * r), new T.Color(0xe59048)))
  }
  function projection(p, d, r, h, base, tip, sides = 3) {
    d.normalize()
    const u = v(0, 0, 0).crossVectors(d, abs(d.y) > 0.85 ? v(0, 0, 1) : v(0, 1, 0)).normalize()
    const w = v(0, 0, 0).crossVectors(d, u)
    const phase = tau * noise(points.length)
    const rim = Array.from({length: sides}, (_, j) => {
      const a = phase + tau * j / sides
      const q = p.clone().addScaledVector(d, -0.35 * h)
      return add(q.addScaledVector(u, r * cos(a)).addScaledVector(w, r * sin(a)), base)
    })
    cap(rim, add(p.clone().addScaledVector(d, h), tip))
  }
  function finish(id, size, roughness) {
    const geom = new T.BufferGeometry()
    const base = points.reduce((low, p) => min(low, p.y), Infinity)
    const position = new Float32Array(points.length * 3)
    points.forEach((p, i) => {
      p.y -= base
      p.multiplyScalar(size * 0.5).toArray(position, 3 * i)
    })
    geom.setAttribute('position', new T.BufferAttribute(position, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geom.setIndex(index)
    geom.computeVertexNormals()
    const group = new T.Group()
    group.name = id
    group.userData.size = size
    group.add(new T.Mesh(geom, new T.MeshStandardMaterial({vertexColors: true, roughness, side: T.DoubleSide})))
    return group
  }
  return { add, join, joinLine, cap, projection, sweep, tube, sieve, finish, points }
}

// Porania has a soft, folded aboral surface. The bright lines on it branch
// from the centre into the skin between groups of pale respiratory papulae.
function cushion(id, lod) {
  const m = skin()
  const master = lod === 3
  const n = [30, 60, 120, 360][lod], rows = [4, 9, 19, 53][lod]
  const bottomRows = master ? 24 : 3
  const top = m.add(v(0, 0.418, 0), new T.Color(0xa60d1b))
  const stride = n / 5
  const surface = []
  const sieveRow = Math.ceil(rows * 0.24)
  const sieveIndex = stride / 2
  const rayHeight = [0.04, 0.11, 0.026, 0.24, 0.055]
  const rayLength = [1, 0.937, 0.95, 0.944, 0.98]
  const rayTurn = [0.057, -0.034, 0.10, 0.026, -0.11]
  let last
  for (let i = 1; i <= rows + bottomRows; i++) {
    const loop = []
    const phi = i * PI / (2 * rows)
    const underside = i - rows
    const t = underside <= 0 ? sin(phi) : master ? 1 - 0.93 * underside / bottomRows : [0, 0.965, 0.69, 0.105][underside]
    for (let j = 0; j < n; j++) {
      const a = tau * j / n
      const key = j + i * n
      const grain = noise(key)
      const ray = Math.round(j / stride) % 5
      const lobe = 0.5 + 0.5 * cos(5 * a)
      const taper = lobe / (2.74 - 1.74 * lobe)
      const reach = 0.575 + (rayLength[ray] - 0.575) * taper ** 1.08 + 0.024 * sin(3 * a + 1.6)
      const angle = a + 0.058 * sin(2 * a + 0.6) + 0.022 * sin(7 * a) + rayTurn[ray] * taper * t ** 3
      // Scalloped lower margin wraps a plump central cushion. One arm
      // curls up more strongly, exposing its row of marginal ossicles.
      const seam = (0.5 + 0.5 * cos(a * 90 + 1.7 * sin(5 * a) + 0.65 * sin(6 * a))) ** 2
      const radius = (0.562 + (reach - 0.562) * t ** 1.65) * t +
        (master ? 0.009 * seam * t ** 24 : 0) + 0.003 * t * (grain - 0.5)
      const lift = rayHeight[ray] * taper ** 2.3 * t ** 7 + 0.015 * (1 + sin(6 * angle)) * t ** 5
      const x = radius * cos(angle), z = radius * sin(angle)
      let h, c
      if (underside <= 0) {
        const mottle = sin(29 * x + 2.1 * cos(z * 14)) * sin(z * 31 + 1.7 * sin(19 * x))
        const wrinkle = sin(61 * radius + 3.6 * sin(8 * angle + 6 * radius) + mottle)
        const ridge = 0.5 + 0.5 * cos(15 * a + 1.1 * sin(19 * radius + 3 * a) + 0.35 * sin(23 * a))
        const rise = 0.348 * max(0, cos(phi)) ** 1.09
        h = 0.07 + rise * (1 - 0.62 * taper * t ** 2.8) +
          t * (0.011 * mottle + 0.007 * sin(14 * a - 9 * t) + 0.006 * ridge + 0.003 * (grain - 0.5)) +
          (master ? 0.0034 * wrinkle * t + 0.007 * seam * t ** 25 : 0)
        c = color(0x730d24, 0xe90e12, 0.42 + 0.25 * mottle + 0.16 * sin(15 * z + 9 * x) + 0.14 * grain)
        c.lerp(new T.Color(0xff7130), 0.12 * t * ridge ** 2 * grain + 0.065 * (1 + wrinkle) * t)
        if (underside === 0) c.lerp(new T.Color(0xfb8629), master ? 0.12 + 0.38 * (1 - seam) : 0.25)
        if (!master && j % (stride / 2) === 0) c.lerp(new T.Color(0xff8e3c), 0.24 * grain)
      } else if (master) {
        const canal = lobe ** (16 + 38 * t)
        const fold = sin(tau * (19 * t + 0.7 * lobe)) ** 4
        h = 0.007 + 0.014 * t ** 21 + 0.037 * canal + 0.003 * fold + 0.038 * (1 - t) ** 7
        c = color(0xffc391, 0xa72a16, 0.09 + 0.09 * fold + 0.73 * canal + 0.065 * grain)
        c.lerp(new T.Color(0xcd3715), t ** 5)
      } else {
        const groove = lobe ** 15
        h = [0, 0.022, 0, 0.027][underside] + 0.025 * groove
        c = color(0xffc391, 0x9b3b30, 0.07 + 0.12 * grain + 0.68 * groove)
      }
      const p = v(x, h + lift, z)
      loop.push(m.add(p, c))
      const bySieve = abs(i - sieveRow) <= rows * 0.057 && abs(j - sieveIndex) <= n * 0.034
      if (master && !bySieve && i > 2 && i < rows - 4) {
        const field = 0.5 + 0.5 * cos(15 * a + 0.84 * sin(17 * radius + 3 * a) + 0.34 * sin(23 * a))
        if (noise(key * 13) < (0.011 + 0.13 * field ** 2) * t * (0.57 + 0.8 * taper)) {
          const d = v(0.75 * t * cos(angle), 1.31 - t, 0.75 * t * sin(angle)).normalize()
          const lateral = v(-sin(angle), 0, cos(angle)), along = v(0, 0, 0).crossVectors(d, lateral)
          const count = 1 + floor(3.74 * grain)
          for (let k = 0; k < count; k++) {
            const alpha = k * 2.4 + key
            const spread = k ? 0.014 + 0.005 * noise(key + k) : 0
            const radial = lateral.clone().multiplyScalar(cos(alpha)).addScaledVector(along, sin(alpha))
            const q = p.clone().addScaledVector(radial, spread)
            const scale = 0.58 + 0.56 * noise(key + 99 + k)
            const pink = color(0xffcac3, 0xffd493, noise(key - k))
            m.sweep(q, d.clone().addScaledVector(radial, spread * 14), 0.0087 * scale, 0.019 * scale,
              [[-0.95, 0.95, 0xbd291c], [0.03, 1.13, 0xff8d3f], [0.47, 0.93, 0xffac74],
                [0.84, 0.67, pink]], 5, 0.14)
          }
        }
      } else if (!master && lod && !bySieve && i > 1 && i < rows - 1 && noise(key * 13) < 0.18 * t) {
        const d = v(t * cos(angle), 1.2 - t, t * sin(angle))
        if (lod === 2) {
          const count = grain > 0.64 ? 2 : 1
          for (let k = 0; k < count; k++) {
            const q = p.clone().addScaledVector(v(-sin(angle), 0, cos(angle)), k * 0.018)
            m.sweep(q, d, 0.009 + 0.002 * grain, 0.012 + 0.01 * noise(key + k),
              [[-0.66, 1.16, 0xff793b], [0.69, 0.88, 0xffc28f]], 4, 0.09)
          }
        } else m.projection(p, d, 0.011 + 0.007 * grain, 0.015 + 0.013 * grain,
          color(0xff7926, 0xffbe94, grain), new T.Color(0xffdcac), 4)
      }
      if (lod && i === sieveRow && j === sieveIndex) {
        const d = v(0.2, 1, 0.16)
        if (master) m.sieve(p, d, 0.032)
        else m.projection(p, d, 0.039, 0.015, new T.Color(0xe58a4a), new T.Color(0xffdd9f), 9)
      }
      if (master && !underside && j % 3 === 0) {
        for (const k of [-1, 0, 1]) {
          const b = angle + 0.28 * k
          const q = p.clone().addScaledVector(v(-sin(angle), 0, cos(angle)), 0.009 * k)
          m.sweep(q, v(cos(b), -0.86, sin(b)), 0.0063, 0.014 + 0.01 * grain,
            [[-0.58, 1.3, 0xd1412d], [0.13, 1, 0xffae54], [0.81, 0.7, 0xffdfa8]], 5)
        }
      } else if (master && underside >= 2 && underside < bottomRows - 1) {
        const across = (j + stride / 2) % stride - stride / 2
        if (abs(across) === (t > 0.6 ? 1 : 3)) {
          m.tube(p, v(-0.32 * sin(a) * Math.sign(across), -1, 0.32 * cos(a) * Math.sign(across)),
            1.65, key, true)
        }
      } else if (lod === 2 && !underside) {
        m.projection(p, v(cos(angle), -0.65, sin(angle)), 0.012, 0.014 + 0.012 * grain,
          c, new T.Color(0xffcb94))
      }
      if (lod >= 2 && !underside && j % stride === 0) {
        const along = v(cos(angle), 0, sin(angle))
        const side = v(-sin(angle), 0, cos(angle))
        for (let k = -4; k <= 4; k += master ? 1 : 2) {
          const d = along.clone().addScaledVector(side, k * 0.2)
          d.y = 0.4 * (noise(key + k) - 0.54)
          const length = 0.04 + 0.034 * noise(key - k)
          if (master) m.sweep(p, d, 0.0023, length,
            [[-0.25, 1.8, 0xf5570f], [0.19, 1, 0xffac61], [0.79, 0.42, 0xe8c2ac]], 4, 0.15)
          else m.projection(p, d, 0.0036, length, new T.Color(0xf6996d), new T.Color(0xe8c2ac))
        }
      }
    }
    if (last) m.join(last, loop)
    else m.cap(loop.slice().reverse(), top)
    if (i <= rows) surface[i] = loop
    last = loop
  }

  // Interpolate on the actual triangles, so hairline forks follow the
  // wrinkles, including those on the raised ray, without floating off them.
  function trace(i, j) {
    const u = floor(i), b = floor(j), k = ((b % n) + n) % n
    const f = i - u, g = j - b
    const a = m.points[surface[u][k]], d = m.points[surface[u + 1][(k + 1) % n]]
    const q = f >= g ? m.points[surface[u + 1][k]] : m.points[surface[u][(k + 1) % n]]
    const p = a.clone().multiplyScalar(1 - max(f, g)).addScaledVector(q, abs(f - g)).addScaledVector(d, min(f, g))
    p.y += 0.0009
    return p
  }
  function line(i, j, width, key) {
    const mid = trace(i, j)
    const side = trace(i, j + 0.18).sub(trace(i, j - 0.18)).normalize()
    const c = color(0xf97223, 0xffb168, noise(key) * 0.65)
    return [m.add(mid.clone().addScaledVector(side, -width), c), m.add(mid.clone().addScaledVector(side, width), c)]
  }
  if (lod >= 2) {
    for (let branch = 0; branch < 10; branch++) {
      const drift = u => stride * (branch / 2 + (0.018 * sin(12 * u + branch) + 0.012 * sin(33 * u + branch * 4)) *
        (branch === 1 ? ramp((u - 0.25) * 4) : 1))
      let prev
      const limit = floor(rows * (0.79 + 0.18 * noise(branch + 99)))
      for (let i = Math.ceil(rows * (0.025 + 0.12 * noise(branch + 76))); i <= limit; i++) {
        const u = i / rows
        const pair = line(i, drift(u), (master ? 0.002 : 0.0033) * (1.26 - u), i + 48 * branch)
        if (prev) m.joinLine(prev, pair)
        prev = pair
        if (!master || i < 12 || i % 7 !== branch % 7) continue
        const sign = (i + branch) % 2 ? 1 : -1
        let leaf = pair
        for (let k = 1; k <= 14 && i + k / 2 < rows; k++) {
          const f = k / 14
          const j = drift(u) + sign * stride * (0.19 * f + 0.018 * sin(5 * f))
          const next = line(i + k / 2, j, 0.00132 * (1 - f * 0.87), k + i + branch)
          m.joinLine(leaf, next)
          leaf = next
        }
      }
    }
  }
  m.cap(last, m.add(v(0, 0.066, 0), new T.Color(0x78241f)))
  return m.finish(id, 0.11, 0.58)
}

function longArms(id, lod, seven) {
  const m = skin()
  const master = lod === 3
  const rays = seven ? 7 : 5
  const rows = (seven ? [5, 10, 26, 65] : [5, 9, 17, 45])[lod]
  const dorsal = [4, 6, 8, 20][lod], ventral = [2, 2, 4, 12][lod]
  const count = dorsal + ventral
  const halfWidth = seven ? 0.081 : 0.146
  const root = halfWidth / Math.tan(PI / rays)
  const thickness = seven ? 0.091 : 0.144
  const hub = m.add(v(0, thickness * 1.18, 0), new T.Color(seven ? 0x96827a : 0xd57932))
  const mouth = m.add(v(0, 0.04, 0), new T.Color(0x633234))
  const junctions = [], back = [], belly = []
  const ground = new T.Color(seven ? 0xe9e2d4 : 0xffcf98)

  // On Luidia, a file of upright chalky spines and a descending comb
  // grow from the same row of marginal plates. Leave gaps between plates.
  function fringe(p, prev, side, lateral, s, key) {
    if (!lod) return
    const amount = lod >= 2 ? 3 : 2
    const along = p.clone().sub(prev).normalize()
    const scale = 1 - 0.39 * s ** 5
    const height = (0.029 + 0.014 * noise(key + 14)) * scale
    for (let k = 0; k < amount; k++) {
      const at = prev.clone().lerp(p, master ? 0.39 + 0.16 * k : (k + 0.5) / amount)
      const tilt = noise(key + k)
      const direction = lateral.clone().multiplyScalar(side)
      direction.addScaledVector(along, -0.06 + 0.24 * tilt + (k - 1) * 0.16)
      direction.y = [1.15, 0.01, -0.97][k] + 0.38 * (tilt - 0.5)
      const length = height * (k === 0 ? 1 : k === 1 ? 0.85 : 1.25)
      if (master) {
        m.sweep(at, direction, 0.0041 * scale, length, [[-0.29, 1.35, 0x9a806c],
          [0.25, 1.14, 0xfff8ec], [0.77, 0.68, 0xe4ecf3]], 4, 0.11)
      } else {
        m.projection(at, direction, (lod === 2 ? 0.0075 : 0.012) * scale,
          length, color(0xb6a8a1, 0xfff6e9, tilt), new T.Color(0xf7ffff), lod === 2 ? 4 : 3)
      }
    }
  }

  function spine(p, d, scale, key, violet = 0) {
    const g = noise(key)
    // Broad and nearly spherical sheaths, each surrounding a single short
    // spine. At the tips both the sheath and proximal shaft turn violet.
    const radius = 0.0245 * scale * (0.87 + 0.23 * g)
    const length = (0.046 + 0.009 * noise(key + 409)) * scale
    const base = color(0xab6036, 0x581448, violet)
    const cream = color(color(0xf4c795, 0xffe2d2, g), 0x912675, violet)
    const bead = color(0xffefd9, 0xdc8fca, violet)
    const shaft = color(0xe8bfaa, 0x8b3180, violet)
    const tip = color(0xfff8ec, 0xefcdff, violet)
    if (master) {
      m.sweep(p, d, radius, length, [[-0.35, 0.84, base], [0.11, 1, cream],
        [0.34, 0.98, cream], [0.49, 0.68, bead], [0.50, 0.39, shaft],
        [0.84, 0.27, tip], [0.95, 0.16, tip]], 8, 0.043)
      const axis = d.clone().normalize()
      const x = v(0, 0, 0).crossVectors(axis, v(1, 0, 0)).normalize()
      const z = v(0, 0, 0).crossVectors(axis, x)
      // Two ragged tiers of pearly pedicellariae around the collar.
      for (let k = 0; k < 20; k++) {
        const angle = tau * k / 10 + g + (k < 10 ? 0 : 0.29)
        const radial = x.clone().multiplyScalar(cos(angle)).addScaledVector(z, sin(angle))
        const q = p.clone().addScaledVector(radial, radius * (k < 10 ? 0.91 : 0.6))
          .addScaledVector(axis, length * (k < 10 ? 0.24 : 0.431))
        const tilt = axis.clone().addScaledVector(radial, k < 10 ? 1.2 : 0.44)
        m.sweep(q, tilt, radius * 0.192, length * (0.107 + 0.092 * noise(key + k)),
          [[-0.52, 1.25, cream], [0.69, 0.73, bead]], 3)
      }
    } else if (lod === 2) {
      m.sweep(p, d, radius * 1.08, length, [[-0.31, 0.91, base],
        [0.19, 1, cream], [0.5, 0.79, bead], [0.57, 0.36, shaft]], 5)
    } else {
      m.projection(p, d, radius * 1.5, length, cream, tip, 4)
    }
  }

  function paxilla(p, d, key, c, scale) {
    const shade = color(c, 0xffede2, 0.04 + 0.23 * noise(key - 911))
    const base = c.clone().multiplyScalar(0.62)
    // Low, flat-topped granules give the aboral skin a velvet texture.
    m.sweep(p, d, 0.005 * scale, scale * (0.0018 + 0.0026 * noise(key + 475)),
      [[-1.12, 1.08, base], [0.87, 0.89, shade]], 4)
  }

  function rayTip(p, tangent, lateral, r) {
    if (lod < 2) return
    const key = r * 74
    const up = v(0, 1, 0)
    const axis = tangent.clone().addScaledVector(up, seven ? 0.1 : 0.36).normalize()
    const vertical = lateral.clone().cross(axis)
    const violet = new T.Color(0x972e82)
    const pearl = new T.Color(0xe0a2e1)
    if (seven) {
      m.sweep(p, axis, 0.009, 0.009, [[-1.7, 1.35, 0xa48376], [-0.2, 1.06, 0xd7c0af],
        [0.53, 0.68, 0xfff8eb]], master ? 10 : 5)
    } else {
      m.sweep(p, axis, 0.017, 0.012, [[-1.8, 1.11, violet], [-0.1, 0.98, violet],
        [0.65, 0.75, 0xa83846]], master ? 12 : 6)
    }
    // Eight small spines surround the terminal tube feet of Marthasterias.
    if (!seven) for (let k = 0; k < 8; k++) {
      const a = k * tau / 8
      const radial = lateral.clone().multiplyScalar(cos(a)).addScaledVector(vertical, sin(a))
      const q = p.clone().addScaledVector(radial, 0.012)
      const direction = axis.clone().addScaledVector(radial, 0.37 + 0.19 * noise(key + k))
      if (master) m.sweep(q, direction, 0.007, 0.019 + 0.007 * noise(key - k),
        [[-0.54, 1.27, 0x6b2a6a], [0.16, 1.08, 0x9f3d92], [0.79, 0.52, pearl]], 6, 0.08)
      else m.projection(q, direction, 0.009, 0.022, violet, pearl, 4)
    }
    const total = master ? 13 : 6
    for (let k = 0; k < total; k++) {
      const a = k * 2.4 + r
      const radial = lateral.clone().multiplyScalar(cos(a)).addScaledVector(vertical, sin(a))
      const direction = axis.clone().addScaledVector(radial, (0.24 + 0.54 * noise(key + k)) * (seven ? 1.8 : 0.77))
      direction.y -= seven ? 0.46 : 0.24
      const reach = (seven ? 0.074 : 0.046) * (0.65 + 0.57 * noise(key + 112 + k))
      const stem = seven ? 0xe2ded4 : 0xba641e
      const end = seven ? 0xbac6d7 : 0xfdb157
      if (master) m.sweep(p, direction, seven ? 0.0028 : 0.0024, reach, [[-0.18, 1.25, stem],
        [0.24, 0.98, stem], [0.72, 0.74, end], [0.94, 0.53, end]], 5, 0.22)
      else m.projection(p, direction, 0.004, reach, new T.Color(stem), new T.Color(end))
    }
  }

  for (let r = 0; r < rays; r++) {
    const a = tau * r / rays
    const along = v(cos(a), 0, sin(a)), across = v(-sin(a), 0, cos(a))
    const length = (seven ? 0.872 + 0.09 * noise(r + 37) : 0.833 + 0.15 * noise(r + 37)) - root
    const bend = (noise(r + 10) - 0.5) * (seven ? 0.36 : 0.59)
    const sweep = (noise(r + 21) - 0.5) * (seven ? 0.27 : 0.37)
    const hook = seven ? 0.042 * sin(3 * r + 1) : [0.09, -0.18, -0.056, 0.07, 0.16][r]
    const offset = t => bend * t * t + sweep * t * sin(1.65 * PI * t) + hook * t ** 5
    const point = t => along.clone().multiplyScalar(root + length * t - abs(hook) * 0.33 * t ** 4)
      .addScaledVector(across, offset(t))
    const lift = t => 0.003 + 0.012 * sin(9 * t + r) ** 2 * t + 0.024 * sin(PI * t) ** 2 * noise(r + 13) +
      (0.012 + (r === 2 ? 0.105 : 0.047 * noise(r + 9))) * t ** 6
    let last
    for (let i = 0; i < rows; ++i) {
      const loop = []
      const s = 1 - (1 - i / rows) ** 1.14
      const base = point(s)
      const tangent = point(s + 0.001).sub(point(s - 0.001)).normalize()
      const lateral = v(-tangent.z, 0, tangent.x)
      const taper = seven ? (1 - s ** 2.75) ** 0.54 : (1 - s ** 1.6) ** 0.52
      const w = (halfWidth - (seven ? 0.013 : 0.022) * (1 - exp(-35 * s))) *
        taper * (1 - (seven ? 0.11 : 0.22) * s) * (1 + 0.042 * sin(21 * s + r) * s)
      const h = thickness * taper * (1 - 0.18 * s)
      const violet = ramp((s - 0.832) / 0.169)
      for (let j = 0; j < count; ++j) {
        const margin = j === 0 || j === dorsal
        const joint = (r + (j === dorsal ? 1 : 0)) % rays
        if (!i && margin && junctions[joint] !== undefined) {
          loop.push(junctions[joint])
          continue
        }
        const upper = j <= dorsal
        const phi = upper ? j * PI / dorsal : PI + (j - dorsal) * PI / ventral
        const transverse = -cos(phi)
        const key = r * 2783 + i * 37 + j
        const grain = noise(key)
        const p = base.clone().addScaledVector(lateral, transverse * w)
        if (master && seven && upper && i && abs(transverse) < 0.93) {
          p.addScaledVector(tangent, 0.0065 * taper * (grain - 0.5 + 0.66 * (j % 2)))
          p.addScaledVector(lateral, 0.0042 * taper * (noise(key + 281) - 0.5))
        }
        const edge = (seven ? 0.34 : 0.4) * h
        const channel = abs(j - dorsal - ventral / 2)
        const groove = !upper && !channel
        p.y = (i ? lift(s) : 0.003) + edge + (upper ?
          h * ((seven ? 0.66 : 0.6) + (seven ? 0.023 : 0.078) * (grain - 0.5)) *
            max(0, sin(phi)) ** (seven ? 1.07 : 0.82) :
          edge * sin(phi) + (groove ? h * 0.2 : 0))
        if (i) p.y += h * transverse * 0.104 * sin(7 * s + 2 * r) * sin(PI * s)
        if (upper && !seven) p.y += h * 0.062 * cos(6 * phi) ** 4 * (0.35 + grain)
        if (master && !upper && channel === 1) p.y += h * 0.12
        let c
        if (!upper) c = ground.clone().multiplyScalar(groove ? 0.34 : 0.75 + grain * 0.24)
        else if (seven) {
          const cloud = 0.092 * sin(17 * s + 1.3 * transverse + r) + 0.058 * sin(51 * s - 3.5 * transverse)
          const band = (1 - transverse ** 2) ** 7
          c = color(0x53474b, 0xc7ab94, 0.24 + 0.43 * grain + cloud + 0.16 * s - 0.15 * band)
          if (margin) c.lerp(ground, 0.8)
          else if (abs(transverse) > 0.89) c.lerp(new T.Color(0xe8dfd3), i % 2 ? 0.23 : 0.49)
        } else {
          c = color(0x8a4033, 0xfda028, 0.22 + 0.58 * grain + 0.16 * sin(28 * s + 5 * phi + a))
          if (noise(key + 501) > 0.7) c.lerp(new T.Color(0xffd887), 0.13 + 0.34 * grain)
          c.lerp(new T.Color(0x761151), violet)
          if (margin) c.lerp(ground, 0.24)
        }
        loop.push(m.add(p, c))
        if (!i && margin) junctions[joint] = loop[j]
        if (seven && margin && i) {
          fringe(p, m.points[last[j]], Math.sign(transverse), lateral, s, key)
        }
        const flank = master ? 5 : lod === 2 ? 2 : 1
        if (!seven && (master ? i % 2 === 0 : lod || j === dorsal / 2 || i % 2) &&
            (j === dorsal / 2 || j === flank || j === dorsal - flank)) {
          const direction = lateral.clone().multiplyScalar(transverse)
          direction.addScaledVector(tangent, -0.17 + 0.46 * grain + 0.28 * violet)
          direction.y = sin(phi) + 0.09
          spine(p, direction, (1 - 0.54 * s ** 3) * (j === dorsal / 2 ? 1 : 0.9), key, violet)
        } else if (master && upper && !margin) {
          const normal = lateral.clone().multiplyScalar(transverse)
          normal.y = sin(phi) * (seven ? 1.7 : 1.2)
          if (seven && j >= 3 && j <= dorsal - 3) {
            paxilla(p, normal, key, c, taper * (0.74 + 0.31 * grain))
            if (i && grain > 0.5) {
              const q = p.clone().lerp(m.points[last[j]], 0.48)
              paxilla(q, normal, key - 119, c, taper * (0.48 + 0.22 * noise(key + 941)))
            }
          } else if (seven && (j === 1 || j === dorsal - 1)) {
            m.sweep(p, normal, 0.0061 * taper, 0.009 * taper,
              [[-0.57, 1.1, 0x98837a], [0.61, 0.94, 0xf5eade]], 4)
          } else if (!seven && (j === 1 || j === dorsal - 1)) {
            normal.addScaledVector(tangent, 0.3 * grain)
            m.sweep(p, normal, 0.012 * taper, (0.022 + 0.012 * grain) * taper,
              [[-0.39, 1.33, c], [0.23, 1.04, 0xffdfb9], [0.49, 0.92, 0xffefd3],
                [0.78, 0.48, 0xfff3e2]], 5, 0.1)
          } else if (!seven && grain > 0.43) {
            const warm = color(0xf4a644, 0xffcb99, noise(key + 8))
            m.sweep(p, normal, 0.0062 * taper, (0.006 + 0.007 * grain) * taper,
              [[-0.3, 1.13, c], [0.65, 0.7, warm]], 4, 0.16)
          }
        } else if (master && !upper && channel >= 1 && channel <= (seven ? 1 : 2)) {
          const down = lateral.clone().multiplyScalar(transverse * (seven ? 1.75 : 0.61))
          down.addScaledVector(tangent, 0.49 * (grain - 0.5))
          down.y = -1
          m.tube(p, down, taper * (seven ? 0.91 : 1.19), key, !seven)
        }
        if (lod === 2 && upper && !margin) {
          // Low granular plates on Luidia, smaller scattered spines between
          // the primary rows on Marthasterias.
          const secondary = seven ? noise(key + 73) < 0.45 : j === 1 || j === 7
          if (secondary) {
            const direction = lateral.clone().multiplyScalar(transverse)
            direction.y = sin(phi)
            const scale = taper * (0.65 + 0.42 * noise(key + 42))
            m.projection(p, direction, (seven ? 0.009 : 0.017) * scale,
              (seven ? 0.004 : 0.032) * scale, seven ? c : ground,
              seven ? color(0x88736c, 0xf0ded7, grain) : color(0xe0cf96, 0xffeed6, grain))
          }
        }
        if (lod === 2 && !upper && !groove) {
          const d = lateral.clone().multiplyScalar(transverse * 0.55)
          d.y = -1
          m.projection(p, d, 0.009 * taper, 0.015 * taper, ground, new T.Color(0xffebba))
        }
      }
      if (last) m.join(last, loop)
      else {
        back.push(...loop.slice(0, dorsal))
        belly.push(...loop.slice(dorsal + 1), loop[0])
      }
      last = loop
    }
    const end = point(1)
    end.y = lift(1) + 0.009
    m.cap(last, m.add(end, new T.Color(seven ? 0xffefde : 0x8f2c76)))
    const tangent = point(1).sub(point(0.996)).normalize()
    rayTip(end, tangent, v(-tangent.z, 0, tangent.x), r)
  }

  // Share every edge of the arm bases with the central disc. On the oral
  // surface, the perimeter traverses arms in the opposite order.
  const oral = []
  for (let r = rays - 1; r >= 0; r--) oral.push(...belly.slice(r * ventral, (r + 1) * ventral))
  let lips = oral.reverse()
  if (master) {
    for (let k = 0; k < 4; k++) {
      const inside = lips.map((idx, j) => {
        const p = m.points[idx].clone()
        const angle = Math.atan2(p.z, p.x)
        const crease = (0.5 + 0.5 * cos(angle * rays)) ** 3
        const r = [0.127, 0.091, 0.062, 0.042][k] * (1 + 0.16 * crease)
        const y = [0.017, 0.011, 0.006, 0.018][k] + 0.015 * crease
        const q = v(r * cos(angle), y, r * sin(angle))
        if (k === 2 && j % 2 === 0) {
          m.projection(q, v(-cos(angle), -0.73, -sin(angle)), 0.006, 0.021,
            new T.Color(0xa25739), new T.Color(0xffdeb0), 5)
        }
        return m.add(q, color(0xffdaa4, 0x8c3f23, 0.73 * crease + 0.16 * noise(j)))
      })
      m.join(lips, inside)
      lips = inside
    }
  }
  m.cap(lips, mouth)
  let outer = back
  const discRows = master ? 9 : lod
  for (let i = discRows; i > 0; i--) {
    const factor = i / (discRows + 1)
    const inner = back.map((idx, j) => {
      const p = m.points[idx].clone().multiplyScalar(factor)
      const radius = Math.hypot(p.x, p.z)
      const discHeight = thickness * (1.18 - 0.19 * (radius / root) ** 2)
      p.y = discHeight + (m.points[idx].y - discHeight) * factor ** 5
      const key = i * 103 + j
      const shade = 0.49 + (noise(key) - 0.5) * factor
      const c = seven ? color(0x6a6162, 0xbc9f8e, shade) : color(0x8a4033, 0xffab47, shade)
      const nearSieve = master && Math.hypot(p.x - m.points[back[dorsal]].x * 0.6,
        p.z - m.points[back[dorsal]].z * 0.6) < 0.036
      if (!seven && !nearSieve && (master ? (i % 2 === 0 && j % (i > 5 ? 6 : 12) === i % 3) : j % 4 === i))
        spine(p, v(p.x, 1, p.z), 0.82, key)
      if (seven && master && !nearSieve && j % Math.ceil(1.3 / factor) === i % 2)
        paxilla(p, v(p.x, 1, p.z), key, c, 0.94)
      if (seven && lod === 2 && j % 3 === 0)
        m.projection(p, v(p.x, 1, p.z), 0.009, 0.005, c, color(0x88736c, 0xf0ded7, noise(key)))
      if (master && i === 6 && j === dorsal)
        m.sieve(p, v(p.x, 1, p.z), 0.022)
      else if (!master && i === lod && j === dorsal)
        m.projection(p, v(p.x, 1, p.z), 0.027, 0.013, new T.Color(0xc99665), new T.Color(0xffe2ae), 8)
      return m.add(p, c)
    })
    m.join(inner, outer)
    outer = inner
  }
  m.cap(outer.slice().reverse(), hub)
  return m.finish(id, seven ? 0.40 : 0.31, 0.79)
}

export function build(id, detail) {
  const lod = detail === 'low' ? 0 : detail === 'medium' ? 1 : detail === 'master' ? 3 : 2
  if (id === 'red-cushion-star') return cushion(id, lod)
  if (id === 'spiny-starfish' || id === 'seven-armed-starfish') return longArms(id, lod, id === 'seven-armed-starfish')
  throw new RangeError('Unknown sea star ' + id)
}
