import * as T from '../../vendor/three/three.module.js'

export const ids = ['starfish', 'sunstar', 'green-urchin', 'edible-urchin', 'sea-cucumber', 'mussel', 'scallop']

const { PI, cos, sin, sqrt, abs, max, min, pow, floor, round } = Math
const TAU = PI * 2
const V = (x, y, z) => new T.Vector3(x, y, z)
const tint = (hex, value = 1) => new T.Color(hex).multiplyScalar(value)
const blend = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)))
const hash = (n) => {
  const v = sin(n * 78.247 + 3.8) * 43758.545
  return v - floor(v)
}
function pigmentNoise(x, y) {
  const ix = floor(x), iy = floor(y)
  const fade = t => t * t * (3 - 2 * t)
  const fx = fade(x - ix), fy = fade(y - iy)
  const row = j => (1 - fx) * hash(ix + 53 * j) + fx * hash(ix + 1 + 53 * j)
  return (1 - fy) * row(iy) + fy * row(iy + 1)
}

// All component solids share a single indexed mesh. Ring winding assumes the
// cross product of successive radii points along the growing axis.
function surface() {
  const points = [], colors = [], triangles = []
  function vertex(p, c) {
    colors.push(min(1, c.r), min(1, c.g), min(1, c.b))
    return points.push(p) - 1
  }
  function face(a, b, c) {
    triangles.push(a, b, c)
  }
  function strip(a, b, reverse = false, closed = true) {
    for (let j = 0; j < a.length - (closed ? 0 : 1); j++) {
      const k = (j + 1) % a.length
      if (reverse) triangles.push(a[j], b[k], a[k], a[j], b[j], b[k])
      else triangles.push(a[j], a[k], b[k], a[j], b[k], b[j])
    }
  }
  function cap(ring, tip, reverse = false) {
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length]
      if (reverse) face(b, a, tip)
      else face(a, b, tip)
    }
  }
  // The first ring is sunk into the skin. Optional second ring gives a
  // contrasting collar to the larger papillae and spines.
  function spine(p, direction, radius, length, base, apex, sides, collar = false) {
    const d = direction.clone().normalize()
    const u = V(0, 0, 0).crossVectors(d, abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize()
    const v = V(0, 0, 0).crossVectors(d, u)
    function ring(h, r, color) {
      return Array.from({ length: sides }, (_, k) => {
        const angle = TAU * k / sides
        return vertex(p.clone().addScaledVector(d, h).addScaledVector(u, r * cos(angle))
          .addScaledVector(v, r * sin(angle)), color)
      })
    }
    let loop = ring(-radius * 0.65, radius, base)
    if (collar) {
      const neck = ring(length * 0.62, radius * 0.46, blend(base, apex, 0.65))
      strip(loop, neck)
      loop = neck
    }
    cap(loop, vertex(p.clone().addScaledVector(d, length), apex))
  }
  // Cross sections are [fraction along the axis, radius multiplier, color].
  // A quadratic offset lets soft appendages bend towards the current.
  function profile(p, direction, r, length, sections, count, offset = null, capHeight = 1) {
    const d = direction.clone().normalize()
    const u = V().crossVectors(d, abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize()
    const v = V().crossVectors(d, u)
    const center = f => {
      const q = p.clone().addScaledVector(d, f * length)
      if (offset) q.addScaledVector(offset, f * f)
      return q
    }
    let last
    for (const [f, w, c] of sections) {
      const origin = center(f)
      const ring = []
      for (let i = 0; i < count; i++) {
        const a = TAU * i / count
        ring.push(vertex(origin.clone().addScaledVector(u, r * w * cos(a))
          .addScaledVector(v, r * w * sin(a)), c))
      }
      if (last) strip(last, ring)
      last = ring
    }
    cap(last, vertex(center(capHeight), sections[sections.length - 1][2]))
  }
  function finish(size, scale, roughness) {
    const group = new T.Group()
    group.userData.size = size
    const geom = new T.BufferGeometry()
    const bottom = points.reduce((h, p) => min(h, p.y), Infinity)
    const xyz = new Float32Array(points.length * 3)
    points.forEach((p, i) => {
      p.y -= bottom
      p.multiplyScalar(scale).toArray(xyz, i * 3)
    })
    geom.setAttribute('position', new T.BufferAttribute(xyz, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geom.setIndex(triangles)
    geom.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness })
    group.add(new T.Mesh(geom, mat))
    return group
  }
  return { points, vertex, face, strip, cap, spine, profile, finish }
}

// Asterias has a continuous carinal line and lifted, rounded sensory tips.
// Crossaster has wine-red arm bases, a broken pale girdle and orange ends.
const limit = v => min(1, max(0, v))
const sunBelt = (t, a) => {
  const w = 0.036 * sin(3.8 * a + 9 * t) + 0.022 * sin(11 * a)
  return limit(1 - 9 * abs(t - 0.17 + w)) + 0.77 * limit((t - 0.59 + w) * 6)
}
const starWidth = (sun, t) => pow(1 - t, sun ? 0.49 : 0.54) *
  (1 - (sun ? 0.17 : 0.08) * sin(PI * t) + (sun ? 0 : 0.28) * t ** 6)
const tipLift = (sun, a) => (sun ? 0.014 : 0.032) + (sun ? 0.049 : 0.082) * hash(a + 13)
function seaStar(sun, lod) {
  const m = surface()
  const arms = sun ? 11 : 5
  const sector = TAU / arms
  const core = sun ? 0.53 : 0.265
  const n = (sun ? [3, 4, 8] : [3, 5, 10])[lod] // samples per half section
  const rows = (sun ? [3, 6, 13] : [5, 8, 20])[lod]
  const discRows = [1, 2, 6][lod]
  const rim = [[], []]
  const topSpines = []
  const bend = (a) => (hash(a + 61) - 0.5) * (sun ? 0.16 : 0.29)
  const flesh = (t, k, top) => {
    if (!top) return tint(sun ? 0xffab79 : 0xf9c789, 0.68 + 0.25 * hash(k))
    const grain = hash(k)
    if (sun) {
      const base = blend(0x781228, 0xda1935, 0.16 + grain * 0.77)
      const band = t < 0 ? 0.52 * limit(1 - 11 * abs(t + 0.09 + 0.11 * (grain - 0.5))) :
        sunBelt(t, k * 0.06) * (0.65 + 0.35 * grain)
      return base.lerp(tint(0xff9851), band * (0.56 + 0.39 * hash(k + 3)))
    }
    return blend(0x591d29, 0xd3581b, 0.19 + 0.15 * cos(t * 11) + grain * 0.41)
      .multiplyScalar(0.65 + hash(k + 17) * 0.54)
  }

  // Two continuous discs attach to the complete cross section of every arm.
  for (const side of [0, 1]) {
    const top = side === 0
    const hub = m.vertex(V(0, top ? (sun ? 0.23 : 0.19) : 0.015, 0), flesh(-0.3, 1, top))
    let last
    for (let i = 1; i <= discRows; i++) {
      const r = i / discRows
      const ring = []
      for (let j = 0; j < arms * n; j++) {
        const angle = sector * (j / n - 0.5)
        const corner = i === discRows && j % n === 0
        if (corner && !top) {
          ring.push(rim[0][j])
          continue
        }
        const relief = pow(sin(PI * (j % n) / n), 0.65)
        const h = top ? (sun ? 0.23 : 0.19) * (1 - r * r) +
          (0.076 + relief * (sun ? 0.104 : 0.097)) * r * r : 0.015 + (0.061 - 0.07 * relief) * r * r
        const p = V(core * r * cos(angle), h + (top ? 0.014 * (hash(i * 25 + j) - 0.5) : 0), core * r * sin(angle))
        ring.push(m.vertex(p, flesh((r - 1) * core, i * 211 + j, top)))
        if (lod === 2 && top && !corner && hash(i * 41 + j) < 0.43) topSpines.push([p, i * 33 + j, V(0, 1, 0), false])
        if (lod && top && i === 1 && j === 0) {
          m.spine(p, V(0, 1, 0), sun ? 0.038 : 0.028, 0.014, tint(0xffb96f), tint(0xffe6ad), 8, true)
        }
      }
      if (i === 1) m.cap(ring, hub, top)
      else m.strip(last, ring, !top)
      last = ring
    }
    rim[side] = last
  }

  for (let a = 0; a < arms; a++) {
    const angle = sector * a
    const length = 0.905 + 0.13 * hash(a + 5)
    const at = (x, y, z) => V(x * cos(angle) - z * sin(angle), y, x * sin(angle) + z * cos(angle))
    let last = Array.from({ length: n * 2 }, (_, j) =>
      rim[j <= n ? 0 : 1][(a * n + min(j, 2 * n - j)) % (arms * n)])
    for (let i = 1; i < rows; i++) {
      const t = 1 - pow(1 - i / rows, sun ? 1.28 : 1.07)
      const x = core + (length - core) * t
      const w = (sun ? 0.145 : 0.159) * starWidth(sun, t) * (1 + 0.035 * sin(i + a))
      const h = 0.079 * pow(1 - t, 0.55)
      const lift = 0.006 + tipLift(sun, a) * t ** 5
      const loop = []
      for (let j = 0; j < n * 2; j++) {
        const phi = PI * j / n
        const top = j <= n
        const key = a * 1111 + i * 31 + j
        const peak = top && abs(j - n / 2) <= 0.51
        const p = at(x + 0.15 * w * cos(phi) * bend(a),
          lift + h * (1 + sin(phi) * (top ? 1.12 + 0.15 * hash(key) : 1)),
          bend(a) * t * t - w * cos(phi) + (sun ? 0.019 : 0.041) * sin(PI * t) * sin(6 * t + a))
        const c = flesh(t, key, top)
        if (peak) c.lerp(tint(sun ? 0xe45643 : 0xe8b293), 0.16)
        if (top && !sun && (j === 0 || j === n)) c.lerp(tint(0xffc495), 0.63)
        if (!top && abs(j - 1.5 * n) < 1) c.multiplyScalar(0.55)
        loop.push(m.vertex(p, c))
        if (lod && top && (j === round(n / 2) || (lod === 2 && (j % 2 === 1 || j === n) && (i + j) % 3))) {
          topSpines.push([p, key, at(t * 0.18, sin(phi), -0.83 * cos(phi)).normalize(), j >= n - 1 || j <= 1])
        }
      }
      m.strip(last, loop)
      last = loop
    }
    m.cap(last, m.vertex(at(length, 0.006 + tipLift(sun, a), bend(a)), tint(0xffad6a)))
  }

  for (const [p, k, d, edge] of topSpines) {
    const s = (0.011 + 0.01 * hash(k)) * (sun ? 1 : 0.72)
    const c = tint(sun ? 0xb6122f : 0x9b3c1d)
    const tip = tint(sun && !edge ? 0xf7906a : 0xffe2c4)
    m.spine(p, d, s, s * (sun ? 1.61 : 0.99), c, tip, 4)
    if (sun && lod === 2) {
      const v = V().crossVectors(d, V(sin(k), hash(k), cos(k))).normalize()
      for (const sign of [-1, 1]) {
        m.spine(p, d.clone().addScaledVector(v, 0.57 * sign), 0.46 * s, 1.72 * s, c, tip, 3)
      }
    }
  }
  const size = sun ? 0.29 : 0.25
  return m.finish(size, size / 2, 0.8)
}

// Radial pigment gradients recur on both coarse and inspection spines.
// Green urchin rods have a plum socket, olive shaft and a cut, chalky end.
function spinePigment(edible, k) {
  const a = hash(k + 100), b = hash(k + 59)
  if (edible) {
    const shaft = blend(0xb199c4, 0xe2deeb, 0.12 + 0.88 * a)
    return [shaft, blend(0x9891c5, 0xeaf2ff, 0.29 + b * 0.71)]
  }
  const shaft = b < 0.21 ? blend(0x413049, 0x887188, a) : blend(0x45532d, 0xacbf69, a)
  return [shaft, blend(shaft, 0xf1f5d6, 0.38 + 0.59 * hash(k + 11))]
}

function urchin(edible, lod) {
  const m = surface()
  const lat = [6, 10, 16][lod], lon = [10, 20, 30][lod]
  const h = edible ? 0.85 : 0.651
  const testColor = edible ? 0xbd3224 : 0x281a29
  const poreColor = edible ? 0xff7653 : 0x573748
  const body = (a, b) => V(cos(a) * cos(b), h * sin(b), sin(a) * cos(b))
  const pore = (a, b) => pow(0.5 + 0.5 * cos(a * 5 + 0.2 * sin(b * 6)), 6)
  let last
  for (let i = 1; i < lat; i++) {
    const b = PI * (i / lat - 0.5)
    const loop = []
    for (let j = 0; j < lon; j++) {
      const a = TAU * j / lon
      const c = blend(testColor, poreColor, pore(a, b) * 0.82 + hash(i * lon + j) * 0.17)
      loop.push(m.vertex(body(a, b), c))
    }
    if (last) m.strip(last, loop, true)
    else m.cap(loop, m.vertex(V(0, -h, 0), tint(testColor)), false)
    last = loop
  }
  m.cap(last, m.vertex(V(0, h, 0), tint(testColor)), true)

  // Equal area spiral distributes spines densely even near the poles.
  const count = [95, 294, 654][lod]
  for (let j = 0; j < count; j++) {
    const a = j * 2.3999632297 + (edible ? 0.47 : 0)
    const b = Math.asin(1.83 * (j + 0.5) / count - 0.84)
    const p = body(a, b)
    const d = V(p.x, p.y / (h * h), p.z).add(V(hash(j + 250) - 0.5, hash(j + 550) - 0.5,
      hash(j + 991) - 0.5).multiplyScalar(0.43))
    const stripe = pore(a, b)
    const k = hash(j * 3 + (edible ? 85 : 0))
    const len = (edible ? 0.245 : 0.47) * (0.64 + k * 0.51 - stripe * 0.15) * min(1, 1.5 + sin(b))
    const base = blend(testColor, poreColor, 0.4 + k * 0.55)
    const [shaft, tip] = spinePigment(edible, j)
    const thick = [0.097, 0.057, 0.029][lod] * (0.82 + k * 0.3)
    if (lod === 2) {
      m.profile(p, d, thick, len, [
        [-0.16, 1.4, base], [0.43, 0.87, shaft], [0.97, edible ? 0.28 : 0.69, tip]
      ], 3)
    } else m.spine(p, d, thick, len, base, blend(shaft, tip, 0.38), lod ? 4 : 3)
    if (lod === 2 && j % 5 === 0) {
      const q = body(a + 0.069, b + 0.046)
      m.spine(q, q, 0.029, 0.38 * len, base, tint(poreColor), 3)
    }
  }
  const size = edible ? 0.145 : 0.091
  return m.finish(size, size / (edible ? 2.56 : 2.82), 0.68)
}

// The feeding end is broad and drops towards the bed. The white sole
// runs up both flanks in ragged patches beneath the red dorsal field.
function cucumberCenter(t) {
  return V(0.961 * t - 0.48, 0.09 + 0.027 * sin(PI * t) - 0.019 * t ** 7,
    0.107 * cos(PI * (t - 0.16)) + 0.078 * t + 0.056 * sin(PI * t * 1.57))
}
function cucumberRadius(t) {
  return 0.117 * pow(sin(PI * t), 0.19) *
    (0.77 + 0.39 * t + 0.063 * sin(9 * t) + 0.027 * sin(28 * t) + 0.011 * sin(79 * t))
}
function sole(t, a) {
  return limit((0.14 - cos(a) + 0.07 * sin(33 * t + a) + 0.06 * cos(74 * t + 6 * a)) * 3.9)
}
function cucumber(lod) {
  const m = surface()
  const rows = [13, 26, 45][lod], around = [10, 16, 32][lod]
  const dorsal = [1 / 12, 1 / 4, 3 / 4, 11 / 12].map(t => round(t * around))
  const ventral = [3 / 8, 1 / 2, 5 / 8].map(t => round(t * around))
  const center = cucumberCenter
  let last
  for (let i = 1; i < rows; i++) {
    const t = i / rows
    const radius = cucumberRadius(t)
    const loop = []
    for (let j = 0; j < around; j++) {
      const a = TAU * j / around
      const k = i * around + j, grain = hash(k)
      const r = radius * (0.95 + 0.065 * grain + 0.028 * cos(a * 5))
      const angle = a + (lod === 2 ? (grain - 0.5) * 0.12 + 0.11 * sin(12 * t) : 0)
      const p = center(t).add(V(0, r * cos(angle) * 0.9, r * sin(angle)))
      const belly = cos(a) < -0.57
      const c = blend(0xad1c13, 0xff602b, 0.17 + 0.74 * grain)
      c.lerp(tint(0xffede7), sole(t, angle))
      if (i === rows - 1) c.multiplyScalar(0.66)
      loop.push(m.vertex(p, c))
      if (i === 1 || i === rows - 1) continue
      const d = V((hash(k + 5) - 0.5) * 0.52, cos(a) + 0.21 * (grain - 0.5), sin(a))
      const row = (belly ? ventral : dorsal).indexOf(j)
      if (row < 0) {
        if (lod === 2 && !belly && hash(k + 75) < 0.31) {
          m.spine(p, d, 0.006 + 0.004 * grain, 0.007 + 0.015 * grain, c, tint(0xffc0a4), 4)
        }
        continue
      }
      if (i % 2 !== row % 2) continue
      if (belly) {
        if (lod) m.spine(p, d, 0.009, 0.013, c, tint(0xffdcb7), 4)
      } else {
        m.spine(p, d, 0.009 + 0.012 * grain, (0.011 + 0.043 * grain) * (0.53 + r * 5),
          c, tint(0xffeeeb), 3 + lod, lod === 2)
      }
    }
    if (last) m.strip(last, loop)
    else m.cap(loop, m.vertex(center(0), tint(0xa72919)), true)
    last = loop
  }
  const oral = []
  for (let j = 0; j < around; j++) {
    const a = TAU * j / around
    const p = center(0.991).add(V(0, 0.021 * cos(a), 0.021 * sin(a)))
    oral.push(m.vertex(p, tint(j % 2 ? 0x942319 : 0xee6949)))
    if (lod && j % 2) m.spine(p, V(1, cos(a), sin(a)), 0.007, 0.019, tint(0xb13a23), tint(0xffb68c), 4)
  }
  m.strip(last, oral)
  m.cap(oral, m.vertex(center(0.978), tint(0x571816)))
  return m.finish(0.24, 0.24, 0.77)
}

// Each animal is raised on its narrow end, with the umbones together.
const clump = [
    [-0.40, -0.24, -0.49, 0.28, -0.78, 0.96],
    [-0.02, -0.20, -0.08, 0.36,  0.58, 0.88],
    [-0.10,  0.05,  0.58, 0.55, -0.51, 0.92],
    [-0.16,  0.08,  1.33, 0.49,  1.12, 0.68],
    [-0.37,  0.08, -2.12, 0.23, -0.37, 0.73],
    [-0.31, -0.08,  0.43, 0.91,  0.62, 1.00]
]

// Mantle cavity measured from the inner shell margins. Different animals
// hold their valves at different angles to feed, opening most at the broad end.
const gape = (x, index) => [0.045, 0.063, 0.009, 0.026, 0.055, 0.037][index] * (0.012 + x ** 1.85)
function musselMantle(m, upper, lower, rot, length, index, close) {
  const count = upper.length
  const dir = (x, y, z) => V(x, y, z).applyEuler(rot).normalize()
  const fold = tint(0x924627), fringe = tint(0xe9bf8d), cavity = tint(0x240d0d)
  const open = gape(1, index)
  const inner = close ? [[0.072, 0.003], [0.16, 0.014], [0.29, 0.026], [0.71, 0.026], [0.84, 0.014], [0.928, 0.003]] : [[0.16, 0.008], [0.34, 0.013], [0.66, 0.013], [0.84, 0.008]]
  let last = upper
  for (const [f, inset] of inner) {
    const ring = []
    for (let j = 0; j < count; j++) {
      const a = TAU * j / count, x = 0.5 + 0.5 * cos(a)
      const d = dir(cos(a), 0, 1.47 * sin(a))
      const k = index * 135 + j + f
      const p = m.points[upper[j]].clone().lerp(m.points[lower[j]], f)
        .addScaledVector(d, -inset * x ** 1.6 * length)
      const c = abs(f - 0.5) < 0.24 ? cavity : blend(fold, fringe, hash(k))
      ring.push(m.vertex(p, c))
      if (x < 0.71 || open < 0.022 || (f !== 0.16 && f !== 0.84)) continue
      if (!close) {
        m.spine(p, d, 0.009 * length, 0.023 * length, fold, fringe, 3)
        continue
      }
      if (j === count - 6 || j === count - 7 || hash(k + 46) < 0.15) continue
      const side = f < 0.5 ? -1 : 1
      const axis = d.clone().addScaledVector(dir(0, side, 0), 0.31 + 0.67 * hash(k + 71))
        .addScaledVector(dir(-sin(a), 0, cos(a)), 0.52 * (hash(k + 22) - 0.5))
      const r = length * (0.003 + 0.0019 * hash(k + 22))
      const drift = dir(-sin(a), side * cos(k), cos(a)).multiplyScalar(length * (0.004 + 0.006 * hash(k)))
      m.profile(p, axis, r, (0.008 + 0.013 * hash(k + 57)) * length,
        [[-0.32, 1.28, fold], [0.44, 0.9, blend(fold, fringe, 0.36)], [0.86, 0.6, fringe]], 5, drift)
    }
    m.strip(last, ring)
    last = ring
  }
  m.strip(last, lower)
  if (open < 0.032) return
  const j = count - round(0.079 * count)
  const a = TAU * j / count
  const p = m.points[upper[j]].clone().lerp(m.points[lower[j]], 0.5)
  const d = dir(cos(a), -0.1, 1.2 * sin(a))
  const r = open * 0.61 * length
  // Curled, pale siphon rim with a dark throat recessed behind the opening.
  m.profile(p, d, r, 0.81 * r, [
    [-1.56, 1.4, cavity], [-0.26, 1.17, fold], [0.47, 0.91, blend(fold, fringe, 0.53)],
    [0.89, 1.01, tint(0xffe6c6)], [0.94, 0.76, fringe], [0.57, 0.64, cavity], [0.1, 0.57, cavity]
  ], close ? 22 : 7, dir(0, -0.48, 1).multiplyScalar(0.37 * r), 0.02)
}
function mussels(lod) {
  const m = surface()
  const around = [6, 11, 20][lod]
  const rows = [3, 6, 14][lod]
  clump.forEach(([x0, z0, yaw, pitch, roll, length], index) => {
    const first = m.points.length
    const rot = new T.Euler(roll, -yaw, pitch, 'YZX')
    function at(x, y, z) {
      return V(x, y, z).multiplyScalar(length).applyEuler(rot).add(V(x0, 0, z0))
    }
    const edge = []
    for (const side of [1, -1]) {
      const umbo = m.vertex(at(0.092, 0.072 * side, 0.004), tint(index % 2 ? 0xa48c68 : 0x827864))
      let last
      for (let i = 1; i <= rows; i++) {
        const ring = []
        const t = 1 - pow(1 - i / rows, 1.4)
        for (let j = 0; j < around; j++) {
          if (i === rows && side === -1 && lod < 2) {
            ring.push(edge[j])
            continue
          }
          const a = TAU * j / around
          const x = 0.092 * (1 - t) + t * (0.5 + 0.5 * cos(a))
          const z = 0.004 * (1 - t) + t * (0.218 * sin(a) * (1 + 0.42 * cos(a)) + 0.069 * sin(a) ** 2)
          const band = sin(i * 4.4 + index * 2.1)
          const y = side * (sqrt(1 - t * t) * (0.041 + 0.162 * sqrt(x) - 0.10 * z + 0.003 * band) +
            (lod === 2 ? gape(x, index) : 0))
          const color = blend(0x080c0f, index % 2 ? 0x334760 : 0x535043,
            0.31 + 0.18 * sin(a * 3 + index) + 0.21 * band + 0.18 * sin(a * 7 + index))
          if (lod === 2 && t > 0.69) color.lerp(tint(0x7b7755), 0.19 * (1 + cos(9 * a + index)))
          if (x < 0.135) color.lerp(tint(0x785f38), 0.43)
          if (i === rows - 1) color.multiplyScalar(0.51)
          if (i === rows) color.lerp(tint(0xdbac72), 0.57)
          ring.push(m.vertex(at(x, y, z), color))
        }
        if (!last) m.cap(ring, umbo, side > 0)
        else m.strip(last, ring, side < 0)
        if (i === rows && side === 1) edge.push(...ring)
        if (i === rows && side === -1 && lod === 2) musselMantle(m, edge, ring, rot, length, index, false)
        last = ring
      }
    }
    let bottom = Infinity
    for (let i = first; i < m.points.length; i++) bottom = min(bottom, m.points[i].y)
    for (let i = first; i < m.points.length; i++) m.points[i].y -= bottom
    if (lod) {
      const root = at(0.1, 0, 0)
      root.y -= bottom
      for (let j = 0; j < 5; j++) {
        const a = yaw + 2.3 + j * 0.5
        const d = V(0.21 * cos(a), -root.y, 0.21 * sin(a))
        m.spine(root, d, 0.009, d.length(), tint(0x443626), tint(0x82693e), 3)
      }
    }
  })
  return m.finish(0.073, 0.073, 0.32)
}

function scallop(lod) {
  const m = surface()
  const segments = [22, 34, 102][lod]
  const ribs = lod ? 17 : 11
  const hinge = m.vertex(V(-0.5, 0, 0), tint(0xd9aa80))
  const lips = [], margins = []
  // The flattened upper valve lies over the deeply cupped ivory valve.
  for (const side of [1, -1]) {
    const rows = side === 1 ? [4, 10, 16][lod] : [3, 6, 9][lod]
    const edges = [[], []]
    let last
    for (let i = 1; i <= rows; i++) {
      const t = i / rows
      const loop = []
      for (let j = 0; j <= segments; j++) {
        const u = j / segments
        const s = 2 * u - 1
        const ridge = 0.5 - 0.5 * cos(TAU * ribs * u)
        const lip = t * (1 + 0.013 * ridge * t ** 3)
        const x = lip * (0.486 + 0.514 * cos(s * 1.86)) - 0.5
        const z = lip * 0.566 * sin(1.86 * s)
        const cup = pow(max(0, sin(PI * t)), 0.91) * (1 - s ** 4)
        const y = side * ((side > 0 ? 0.057 : 0.199) * cup + t * (0.01 + 0.018 * ridge + (lod === 2 ? 0.022 * t ** 4 : 0)))
        const grain = hash(i * 111 + j)
        const ribTint = hash(floor(u * ribs) + 4)
        const growth = 0.5 + 0.5 * cos(t * 24 + 0.43 * sin(s * 11))
        let color
        if (side === 1) {
          color = blend(0x674439, 0xbf7954, 0.17 + 0.37 * ridge + 0.34 * ribTint)
          color.lerp(tint(0xffdeb0), min(0.85,
            (ribTint > 0.75 ? 0.09 : 0) + (grain > 0.84 ? 0.23 : 0) + growth * 0.09 + (i === rows ? 0.19 : 0)))
        } else color = blend(0xca996d, 0xffefd5, 0.36 + 0.48 * ridge + 0.16 * grain)
        if (side === 1) {
          const stain = limit(0.59 - t + pigmentNoise(7 * u, 4 * t) - 0.25 + 0.19 * (1 - ridge))
          color.lerp(blend(0x53412c, 0xb0a877, grain), stain)
          color.multiplyScalar(0.63 + 0.47 * grain)
        }
        if (j === 0 || j === segments) color.multiplyScalar(0.8)
        loop.push(m.vertex(V(x, y, z), color))
      }
      if (!last) {
        for (let j = 0; j < segments; j++) {
          if (side === 1) m.face(hinge, loop[j + 1], loop[j])
          else m.face(hinge, loop[j], loop[j + 1])
        }
      } else m.strip(last, loop, side < 0, false)
      edges[0].push(loop[0])
      edges[1].push(loop[segments])
      last = loop
    }
    lips.push(last)
    margins.push(edges)
  }
  // A narrow mantle follows the scalloped rim. Blue eyes sit along its edge.
  const mantle = lips[0].map((v, j) => {
    const p = m.points[v].clone()
    p.y = 0
    if (lod && j % 2 === 1) {
      const d = V(p.x + 0.5, 0, p.z).normalize()
      m.spine(p, d, 0.012, 0.016, tint(0x172029), tint(0x7093aa), 4)
    }
    if (lod === 2) {
      const d = V(p.x + 0.5, 0.33 * sin(7 * j), p.z)
      m.spine(p, d, 0.008, 0.022 + 0.039 * hash(j), tint(0xbb8458), tint(0xffedc6), 4)
    }
    return m.vertex(p, tint(0x6d2b23))
  })
  m.strip(lips[0], mantle, false, false)
  m.strip(mantle, lips[1], false, false)
  // Join the radial edges where the two valves use different ring counts.
  for (const edge of [0, 1]) {
    const a = margins[0][edge], b = margins[1][edge]
    const face = (i, j, k) => edge ? m.face(i, k, j) : m.face(i, j, k)
    let i = 0, j = 0
    face(hinge, a[0], b[0])
    while (i < a.length - 1 || j < b.length - 2) {
      if (i === a.length - 1 || (j < b.length - 2 && (i + 2) / a.length > (j + 2) / b.length)) {
        face(a[i], b[j + 1], b[j])
        j++
      } else {
        face(a[i], a[i + 1], b[j])
        i++
      }
    }
    face(a[i], mantle[edge * segments], b[j])
    face(mantle[edge * segments], b[j + 1], b[j])
  }
  for (const sign of [1, -1]) {
    const corners = [[-0.506, -0.014], [-0.505, 0.313], [-0.357, 0.278], [-0.236, 0.151]]
    if (sign === -1) corners.reverse()
    const wing = [-1, 1].map(side => corners.map(([x, z]) =>
      m.vertex(V(x, 0.018 * side, sign * z), tint(x < -0.48 ? 0xa69970 : 0x875133))))
    m.strip(wing[0], wing[1])
    for (let i = 0; i < 2; i++) {
      const [a, b, c, d] = wing[i]
      if (i) { m.face(a, b, c); m.face(a, c, d) }
      else { m.face(c, b, a); m.face(d, c, a) }
    }
  }
  return m.finish(0.14, 0.124, 0.52)
}

export function build(id, detail) {
  const lod = detail === 'low' ? 0 : detail === 'medium' ? 1 : 2
  const master = detail === 'master'
  let model
  switch (id) {
    case 'starfish':
    case 'sunstar': model = master ? starMaster(id === 'sunstar') : seaStar(id === 'sunstar', lod); break
    case 'green-urchin':
    case 'edible-urchin': model = master ? urchinMaster(id === 'edible-urchin') : urchin(id === 'edible-urchin', lod); break
    case 'sea-cucumber': model = master ? cucumberMaster() : cucumber(lod); break
    case 'mussel': model = master ? musselMaster() : mussels(lod); break
    case 'scallop': model = master ? scallopMaster() : scallop(lod); break
    default: throw new RangeError('Unknown benthic species ' + id)
  }
  if (master) model.children[0].material.side = T.DoubleSide
  model.name = id
  return model
}

// Close inspection. The fields below are sampled in local surface coordinates,
// so the pigment, skeletal plates, spines and tube feet share anatomical rows.
function podium(m, p, d, r, length, stem, foot, drift) {
  m.profile(p, d, r, length, [
    [-0.19, 1.06, stem], [0.23, 0.80, stem], [0.79, 0.65, foot],
    [0.88, 1.24, foot], [0.99, 1.02, foot]
  ], 6, drift)
}

function starMaster(sun) {
  const m = surface()
  const arms = sun ? 11 : 5
  const sector = TAU / arms, core = sun ? 0.51 : 0.255
  const n = sun ? 20 : 26, rows = sun ? 42 : 64, disc = sun ? 24 : 19
  const ivory = tint(0xffe7b9), gold = tint(0xe78343), scarlet = tint(0xc04034)
  const centerH = sun ? 0.244 : 0.232
  function pigment(p, band, k, top) {
    const { x, z } = p
    const mottling = sin(37 * x + sin(79 * z)) * cos(48 * z + sin(53 * x))
    if (!top) return blend(sun ? 0xeb8a66 : 0xbd663e, 0xffe6c2, 0.5 + 0.25 * mottling + 0.22 * hash(k))
    const shade = pigmentNoise(9 * x + 3, 9 * z - 7)
    const cells = pigmentNoise(52 * x, 52 * z)
    const color = sun ? blend(0x630620, 0xbd1330, 0.19 + 0.32 * mottling + 0.54 * shade + 0.17 * hash(k)) :
      blend(0x471b29, 0xd94c15, 0.13 + 0.21 * mottling + 0.58 * shade + 0.24 * hash(k))
    return color.lerp(tint(sun ? 0xff802c : 0xf1a772), limit(band * (0.57 + 0.41 * cells)))
      .multiplyScalar(0.54 + 0.38 * hash(101 + k) + 0.55 * cells)
  }
  function tuft(p, d, r, k, skin, marginal = false) {
    d.normalize()
    if (!sun) {
      // Individual pale, blunt spines with a low cushion at the base.
      const crown = blend(0xe3bab0, 0xfff3d7, hash(k))
      m.profile(p, d, r, 1.32 * r, [
        [-0.66, 1.31, skin], [0.21, 1.04, blend(skin, gold, 0.32)],
        [0.45, 0.59, crown], [0.87, 0.44, crown]
      ], 6)
      return
    }
    // A paxilla is a fleshy column crowned with a radial spray of spinelets.
    const base = blend(skin, scarlet, 0.19), goldTip = skin.g > 0.068
    const crown = marginal ? tint(0xe0afa0) : blend(base, goldTip ? 0xff9e4e : 0xe52743, 0.68)
    const tips = blend(crown, ivory, marginal ? 0.96 : 0.07 + 0.54 * hash(91 + k) ** 3)
    const u = V().crossVectors(d, abs(d.y) < 0.8 ? V(0, 1, 0) : V(0, 0, 1)).normalize()
    const v = V().crossVectors(d, u)
    m.profile(p, d, r, 1.55 * r, [[-0.61, 1.15, base], [0.54, 0.87, crown], [0.81, 0.78, crown]], 5)
    const count = marginal ? 9 : 6
    for (let j = 0; j < count; j++) {
      const a = TAU * (j / count + hash(100 + k))
      const outward = u.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a))
      const q = p.clone().addScaledVector(d, r * 1.06).addScaledVector(outward, 0.43 * r)
      const dir = d.clone().addScaledVector(outward, 0.48 + hash(k + j) * 0.71)
      m.spine(q, dir, r * 0.28, r * (1.13 + 0.85 * hash(23 + j + k)), crown, tips, 3)
    }
    m.spine(p.clone().addScaledVector(d, r), d, r * 0.41, r * 1.66, crown, tips, 4)
  }
  const rims = []
  for (const top of [true, false]) {
    const hub = m.vertex(V(0, top ? centerH : 0.091, 0), tint(top ? 0x9b4325 : 0x421b20))
    let last
    for (let i = 1; i <= disc; i++) {
      const rho = i / disc
      const ring = []
      for (let j = 0; j < n * arms; j++) {
        const f = (j % n) / n, k = i * 421 + j
        const ray = floor(j / n)
        const az = sector * ray + sector * (f - 0.5) * (1 - rho ** 3) -
          Math.asin(sin(sector / 2) * cos(PI * f)) * rho ** 3
        const corner = i === disc && j % n === 0
        if (!top && corner) {
          ring.push(rims[0][j])
          continue
        }
        const r = core * rho
        const wave = sin(PI * f)
        const mouth = max(0, 1 - r / (0.066 + 0.032 * wave))
        const groove = top ? 0 : pow(wave, 20) * min(1, r / 0.11)
        const level = top ? centerH : 0.015 + mouth * 0.072
        const height = level + (0.078 + wave * (top ? 0.096 : -0.076) - level) * rho ** (top ? 5 : 3)
        const relief = 0.014 * groove + (hash(k) - 0.5) * (top && sun ? 0.018 : 0.006) * min(1, rho * 2)
        const p = V(cos(az) * r, height + relief, sin(az) * r)
        const annulus = sun ? 0.52 * limit(1 - 9 * abs(rho + 0.063 * sin(az * 19) - 0.86)) : 0.01
        const c = pigment(p, annulus, k, top)
        if (!top) c.lerp(tint(0x592517), min(0.96, mouth * 1.52 + groove * 0.58))
        if (top && r < 0.023) c.multiplyScalar(0.6)
        ring.push(m.vertex(p, c))
        if (!top) {
          const track = abs(j % n - n / 2)
          if (r > (sun ? 0.142 : 0.09) && (track === 1 || (!sun && track === 3)) && (i + j) % 2) {
            const d = V(0.17 * sin(i), -1, 0.16 * cos(k))
            podium(m, p, d, 0.006, 0.023 + hash(k) * 0.009, gold, ivory, V(0.003 * sin(k), 0, 0))
          }
          if (i === round(disc * 0.077 / core) && j % (sun ? 6 : 4) === 1) {
            const d = V(-cos(az), -0.63, -sin(az))
            m.profile(p, d, 0.009, 0.031, [
              [-0.45, 1.2, gold], [0.23, 1.1, gold], [0.7, 0.64, ivory], [0.97, 0.31, ivory]
            ], 6)
          }
        }
        if (top && !corner && hash(75 + k) < rho * (sun ? 0.41 : 0.23)) {
          tuft(p, V(p.x * 0.48, 1, p.z * 0.48), (sun ? 0.0127 : 0.007) * (0.64 + 0.68 * hash(k)), k, c)
        }
        // Sieve plate, set between two rays of the aboral disc.
        if (top && i === round(disc * 0.57) && j === 0) {
          const size = sun ? 0.034 : 0.028
          m.profile(p, V(0, 1, 0), size, 0.012, [
            [-0.83, 1.03, gold], [0.55, 0.95, ivory], [0.91, 0.65, gold]], 22)
          for (let s = 0; s < 42; s++) {
            const a = s * 2.39996, radius = size * 0.86 * sqrt(s / 42)
            const q = p.clone().add(V(cos(a) * radius, 0.011 - 0.003 * s / 42, sin(a) * radius))
            m.spine(q, V(0, 1, 0), 0.0027, 0.003, gold, ivory, 5)
          }
        }
      }
      if (last) m.strip(last, ring, !top)
      else m.cap(ring, hub, top)
      last = ring
    }
    rims.push(last)
  }
  for (let arm = 0; arm < arms; arm++) {
    const angle = sector * arm, len = 0.905 + hash(arm + 5) * 0.13
    const bend = (hash(arm + 61) - 0.5) * (sun ? 0.16 : 0.29)
    const at = (x, y, z) => V(x * cos(angle) - z * sin(angle), y, z * cos(angle) + x * sin(angle))
    const arch = tipLift(sun, arm)
    let last = Array.from({ length: n * 2 }, (_, j) =>
      rims[j <= n ? 0 : 1][(arm * n + min(j, n * 2 - j)) % (arms * n)])
    for (let i = 1; i < rows; i++) {
      const t = 1 - pow(1 - i / rows, sun ? 1.38 : 1.18)
      const x = core + (len - core) * t
      const z = bend * t * t + (sun ? 0.019 : 0.041) * sin(PI * t) * sin(6 * t + arm)
      const w = core * sin(sector / 2) * starWidth(sun, t) * (1 + 0.023 * sin(t * 26 + arm))
      const h = 0.077 * pow(1 - t, 0.53)
      const lift = 0.002 + arch * t ** 5 + (sun ? 0.011 : 0.032) * sin(PI * t) ** 2 * hash(arm + 43)
      const loop = []
      for (let j = 0; j < 2 * n; j++) {
        const a = PI * j / n, k = 11001 * arm + 77 * i + j
        const top = j <= n, u = cos(a), s = sin(a)
        const root = core * (1 - sqrt(1 - (sin(sector / 2) * u) ** 2)) * (1 - t) ** 8
        const groove = !top ? max(0, 1 - abs(u) * 3.3) : 0
        const relief = 0.037 * sin(18 * a + sin(t * 39)) + 0.061 * (hash(k) - 0.5)
        const height = lift + h * (1 + s * ((top ? 1.18 : 1) + relief) + groove * 0.23)
        const p = at(x - root + w * u * t * bend * 2, height, z - w * u)
        const mid = abs(j - n / 2)
        const band = sun ? sunBelt(t, a + arm) : 0.28 * pow(0.5 + 0.5 * cos(12 * a), 4)
        const c = pigment(p, band, k, top)
        if (!sun && top && (j === 0 || j === n)) c.lerp(tint(0xffca94), 0.63)
        if (groove) c.multiplyScalar(1 - 0.63 * groove)
        loop.push(m.vertex(p, c))
        const d = at(t * 0.2, s, -u * 0.74).normalize()
        if (top && t < 0.985) {
          const lateral = mid === n / 2 - 1
          const line = mid === 0 || mid === round(n * 0.24) || lateral || (!sun && mid === 4)
          const r = (sun ? 0.008 + 0.006 * hash(k) : 0.006 + 0.004 * hash(k)) * (1 - 0.54 * t ** 2)
          if ((line && (i + mid) % 2 === 0) || hash(k + 31) < (sun ? 0.108 : 0.056)) {
            tuft(p, d, r, k, c, lateral || (sun && mid >= 6 && hash(k) < 0.22))
          } else if (hash(k + 102) < 0.33) {
            m.spine(p, d, 0.53 * r, r * 0.67, c, blend(c, ivory, sun ? 0.09 : 0.19), 5)
          }
        }
        if (!sun && (j === n + 3 || j === 2 * n - 3)) {
          const size = 1 - t * t * 0.68
          m.profile(p, at(0.09, -0.95, -u * 0.6), 0.005 * size, 0.025 * size,
            [[-0.32, 1.3, gold], [0.53, 0.78, ivory], [0.9, 0.52, ivory]], 5)
        }
        const track = abs(j - n * 1.5)
        if ((track === 1 || (!sun && track === 3)) && (i + j) % 2 && t < 0.93) {
          const r = (sun ? 0.007 : 0.006) * (1 - 0.58 * t)
          const drift = at(0.013 * (hash(k) - 0.4), 0, 0.009 * sin(i + j))
          podium(m, p, at(0.09, -1, -0.37 * u), r, r * (3.9 + 1.58 * hash(k)), gold, ivory, drift)
        }
      }
      m.strip(last, loop)
      last = loop
    }
    const tip = at(len, arch + 0.003, bend)
    m.cap(last, m.vertex(tip, tint(0xb82720)))
    m.profile(tip, at(1, 0.5, 0), 0.004, 0.016,
      [[-0.5, 1.4, scarlet], [0.72, 0.7, gold], [0.96, 0.9, ivory]], 7)
  }
  const size = sun ? 0.29 : 0.25
  return m.finish(size, size / 2, 0.74)
}

function urchinMaster(edible) {
  const m = surface()
  const h = edible ? 0.85 : 0.651
  const dusk = tint(edible ? 0x731721 : 0x190f1a)
  const skin = tint(edible ? 0xbf3025 : 0x492136)
  const pale = tint(edible ? 0xff9869 : 0x806071)
  const ivory = tint(edible ? 0xffefe7 : 0xe6ead7)
  const line = (a, b) => pow(0.5 + 0.5 * cos(a * 5 + 0.15 * sin(3 * b)), 12)
  // Flattened oral pole, five paired fields of tube feet and intervening
  // plates, with narrower plates crowding together towards the summit.
  function body(a, b) {
    const r = cos(b) * (1 - 0.132 * sin(b) - 0.021 * line(a, b))
    return V(cos(a) * r, h * sin(b) * (1 - 0.09 * max(0, -sin(b)) ** 6), sin(a) * r)
  }
  function direction(a, b) {
    return V(cos(a) * cos(b), sin(b) / h, sin(a) * cos(b)).normalize()
  }
  let last
  for (let i = 1; i < 56; i++) {
    const b = PI * (i / 56 - 0.5)
    const loop = []
    for (let j = 0; j < 140; j++) {
      const a = TAU * j / 140, k = i * 217 + j
      const pigment = blend(dusk, skin, 0.39 + 0.51 * hash(k))
      pigment.lerp(pale, 0.58 * line(a, b))
      if (abs(b) > 1.43) pigment.lerp(dusk, 0.85)
      const relief = pigmentNoise(31 * cos(a) * cos(b) + 13 * b, 26 * sin(a) * cos(b) - 37 * b)
      pigment.multiplyScalar(0.52 + relief * 0.63)
      const p = body(a, b).addScaledVector(direction(a, b), 0.026 * relief)
      loop.push(m.vertex(p, pigment))
    }
    if (last) m.strip(last, loop, true)
    else m.cap(loop, m.vertex(V(0, -0.87 * h, 0), dusk))
    last = loop
  }
  m.cap(last, m.vertex(V(0, h - 0.018, 0), dusk), true)
  function quill(a, b, key, primary) {
    const k = hash(key + 71)
    const p = body(a, b)
    const normal = direction(a, b)
    const transverse = V(-sin(a), 0, cos(a))
    const d = normal.clone().addScaledVector(transverse, (hash(key + 2) - 0.5) * 0.52)
    d.y += (hash(key + 22) - 0.5) * 0.38 - 0.08
    const size = (edible ? 0.255 : 0.485) * (0.67 + k * 0.50) *
      (1 - line(a, b) * 0.15) * min(1, 1.39 + sin(b))
    const r = (edible ? 0.013 : 0.0168) * (0.74 + k * 0.44)
    const base = blend(skin, pale, 0.12 + 0.34 * hash(key + 10))
    const [shaft, tip] = spinePigment(edible, key)
    const collar = blend(base, shaft, edible ? 0.49 : 0.12)
    if (primary) {
      m.profile(p, d, r, size, [
        [-0.12, 2.37, dusk], [0.044, 1.9, base], [0.095, 1.22, pale], [0.17, 1.02, collar],
        [0.39, 0.96, shaft], [0.88, edible ? 0.52 : 0.81, shaft], [0.978, edible ? 0.32 : 0.75, tip]
      ], 7)
    } else {
      const scale = (edible ? 0.45 : 0.62) + 0.32 * hash(key + 7)
      m.profile(p, d, r * 0.74, size * scale, [
        [-0.19, 1.34, dusk], [0.19, 0.98, collar], [0.65, 0.81, shaft], [0.963, edible ? 0.31 : 0.66, tip]
      ], 5)
    }
  }
  for (let i = 0; i < 27; i++) {
    const b = -1.26 + i * 0.102
    const count = 5 * round((edible ? 8 : 10) * cos(b))
    for (let j = 0; j < count; j++) {
      const k = i * 121 + j
      const a = TAU * (j + 0.5 * (i % 2) + hash(k + 1) * 0.36) / count
      quill(a, b + (hash(k) - 0.5) * 0.044, k, true)
    }
  }
  // Short spines close the gap around the apical plates.
  for (let i = 0; i < 73; i++) {
    const a = i * 2.39996323
    quill(a, 1.536 - 0.204 * sqrt(i / 73), 9050 + i, false)
  }
  for (let i = 0; i < 2010; i++) {
    const a = i * 2.39996323, b = Math.asin(1.966 * (i + 0.5) / 2010 - 0.975)
    quill(a, b, 5101 + i, false)
  }
  for (let k = 0; k < 5; k++) {
    const a0 = TAU * k / 5
    for (let j = 0; j < 40; j++) {
      const b = -1.19 + 2.54 * j / 40
      const a = a0 + 0.053 * (j % 2 ? 1 : -1) - 0.03 * sin(3 * b)
      const d = direction(a, b)
      const drift = V(sin(a), 0.29 * cos(b), -cos(a)).multiplyScalar(0.1 * (hash(j + k) - 0.5))
      const span = (edible ? 0.3 : 0.42) * (0.41 + 0.8 * hash(71 * k + j)) * min(1, 1.38 + sin(b))
      const stem = edible ? tint(0xa22f36) : tint(0x38203e)
      const pad = edible ? tint(0xffbfaa) : blend(0x796378, 0xe7e2ce, hash(13 * j + k))
      podium(m, body(a, b), d, 0.008, span * (edible ? 1 : 1.19), stem, pad, drift)
    }
    m.profile(body(a0, -1.475), V(-cos(a0), -0.84, -sin(a0)), 0.038, 0.098,
      [[-0.35, 1.14, skin], [0.28, 0.93, pale], [0.89, 0.43, ivory]], 7)
  }
  const size = edible ? 0.145 : 0.091
  return m.finish(size, size / (edible ? 2.56 : 2.82), 0.56)
}

function cucumberMaster() {
  const m = surface()
  const dark = tint(0x6b1c1e), coral = tint(0xdf583e)
  const pink = tint(0xf1aca5), ivory = tint(0xfff1ed)
  const center = cucumberCenter
  const breadth = cucumberRadius
  function patch(t, a) {
    const fold = cos(192 * t + 1.16 * sin(7 * a + 24 * t) + cos(4 * a - 37 * t))
    const fine = sin(343 * t + 2 * cos(19 * a - 16 * t)) * cos(26 * a)
    const r = breadth(t) * (1 + 0.033 * cos(5 * a) + 0.021 * fold + 0.009 * fine)
    const p = center(t).add(V(0, 0.91 * r * cos(a) * (1 - 0.13 * max(0, -cos(a)) ** 4), r * sin(a)))
    const normal = V(0.09 * sin(a) - 0.21 * cos(t * PI), cos(a), sin(a)).normalize()
    return { p, normal, fold, fine }
  }
  // Keep a list of the papillae near each cross section so that each base
  // blends into a patch of raised skin instead of ending at a hard crease.
  const around = 124, rows = 208
  const nearby = Array.from({ length: rows + 1 }, () => [])
  const ranks = [-1.58, -0.56, 0.56, 1.58, -1.08, 0, 1.08, -1.92, 1.92]
  const papillae = []
  ranks.forEach((angle, row) => {
    const major = row < 4, count = major ? 19 : 17
    for (let j = 0; j < count; j++) {
      const k = 124 * row + j
      const t = 0.042 + 0.91 * (j + 0.87 * hash(k)) / count
      const a = angle + 0.47 * (hash(k + 39) - 0.5) + 0.139 * sin(14 * t + row)
      const { p, normal } = patch(t, a)
      const size = (major ? 1 : 0.58) * (0.42 + 0.76 * hash(k + 12)) * sqrt(breadth(t) / 0.105)
      const bud = { k, p, t, normal, major, size, a }
      papillae.push(bud)
      const idx = round(t * rows)
      for (let i = max(0, idx - 10); i <= min(rows, idx + 10); i++) nearby[i].push(bud)
    }
  })
  let last
  for (let i = 0; i <= rows; i++) {
    const t = 0.004 + 0.986 * i / rows
    const loop = []
    for (let j = 0; j < around; j++) {
      const a = TAU * j / around, k = i * around + j
      const { p, normal, fold, fine } = patch(t, a)
      const grain = hash(k)
      const belly = limit(sole(t, a) + 0.19 * (grain - 0.5))
      const fleck = 0.5 + 0.5 * sin(56 * t + 2 * sin(a * 11)) * cos(19 * a + 4 * cos(27 * t))
      const c = blend(0x99120e, 0xfa5221, 0.19 + 0.24 * fleck + 0.26 * grain + 0.11 * fold +
        0.44 * pigmentNoise(t * 15, sin(a) * 4 + cos(a) * 7))
      c.lerp(pink, (fine > 0.7 ? 0.14 : 0) + (grain > 0.98 ? 0.21 : 0))
      c.lerp(ivory, belly * (0.86 + 0.11 * grain))
      let bulge = 0
      for (const bud of nearby[i]) {
        const w = max(0, 1 - p.distanceToSquared(bud.p) / (0.032 * bud.size) ** 2)
        bulge = max(bulge, w * w * bud.size)
      }
      p.addScaledVector(normal, bulge * 0.011)
      c.lerp(ivory, 0.43 * min(1, bulge) ** 2)
      if (grain < 0.026 && belly < 0.28) {
        const mote = tint(0x492925)
        m.spine(p, normal, 0.0015 + 0.001 * hash(51 + k), 0.0014, mote, dark, 6)
      }
      loop.push(m.vertex(p.addScaledVector(normal, 0.0015 * (grain - 0.5)), c))
      if (hash(400 + k) < 0.039 + 0.023 * fleck) {
        const r = (0.0015 + 0.0026 * grain) * (1 - 0.55 * belly)
        m.profile(p, normal, r, r * 0.92, [[-0.55, 1.23, c], [0.62, 0.72, blend(c, pink, 0.74)]], 5)
      }
    }
    if (last) m.strip(last, loop)
    else {
      const vent = loop.map((_, j) => {
        const a = j * TAU / around, r = 0.009 + 0.003 * cos(a * 10)
        return m.vertex(center(-0.005).add(V(0, cos(a) * r, sin(a) * r)), blend(dark, coral, 0.51 + 0.31 * cos(a * 10)))
      })
      m.strip(vent, loop)
      m.cap(vent, m.vertex(center(0.009), dark), true)
    }
    last = loop
  }
  // Soft dermal papillae, larger along the dorsolateral lines.
  for (const { k, p, normal, t, size, major, a } of papillae) {
    const length = size * (0.022 + 0.045 * hash(k + 17))
    const offset = V(0.026 * (hash(k + 41) - 0.76), 0.006, 0.009 * sin(31 * t))
    const base = blend(0xc32d22, 0xe45332, hash(k)).lerp(ivory, sole(t, a))
    const neck = blend(base, ivory, 0.09 + 0.38 * hash(k + 31))
    const pale = blend(0xd4a7a8, 0xfff7ee, hash(k + 84))
    m.profile(p, normal, size * 0.019, length, [
      [-0.29, 1.67, base], [0.12, 1.11, base], [0.31, 0.78, neck], [0.61, 0.49, pale],
      [0.79, 0.32, ivory], [0.95, 0.16, pale]
    ], major ? 12 : 8, offset)
  }
  // Three double rows of feet on the flattened creeping sole.
  for (const track of [-0.65, 0, 0.65]) {
    for (let i = 0; i < 90; i++) {
      const t = 0.034 + 0.92 * (i + 0.48 * hash(i + track)) / 90
      const a = PI + track + (i % 2 ? 0.086 : -0.086) + 0.049 * sin(i * 2.1 + track)
      const { p, normal } = patch(t, a)
      const k = hash(17 + i + track)
      podium(m, p, normal, 0.0041 + 0.0017 * k, 0.009 + 0.014 * k,
        pink, ivory, V(0.005 * sin(i), 0, 0.004 * cos(i)))
    }
  }
  // Plicate oral disc and a fringe of short branched feeding tentacles.
  const lip = []
  for (let i = 0; i < around; i++) {
    const a = TAU * i / around, r = 0.023 + 0.002 * cos(a * 18)
    lip.push(m.vertex(center(1).add(V(0, r * cos(a), r * sin(a))), blend(dark, coral, 0.5 + 0.42 * cos(a * 18))))
  }
  m.strip(last, lip)
  m.cap(lip, m.vertex(center(0.981), dark))
  for (let i = 0; i < 18; i++) {
    const a = TAU * i / 18
    const radial = V(0, cos(a), sin(a)), tangent = V(0, -sin(a), cos(a))
    const p = center(0.997).addScaledVector(radial, 0.026)
    const d = V(0.81, cos(a) * 0.79 - 0.74, sin(a) * 0.74).normalize()
    const length = 0.033 + hash(i + 51) * 0.017
    const bend = radial.clone().multiplyScalar(-0.006)
    m.profile(p, d, 0.005, length,
      [[-0.34, 1.24, dark], [0.31, 0.83, coral], [0.72, 0.72, pink], [0.98, 1.08, coral]], 8, bend)
    for (let j = 0; j < 7; j++) {
      const f = 0.59 + j * 0.056
      const q = p.clone().addScaledVector(d, f * length).addScaledVector(bend, f * f)
      const branch = d.clone().addScaledVector(tangent, j % 2 ? 1.4 : -1.4).addScaledVector(radial, cos(j * 3.7))
      m.profile(q, branch, 0.0025, 0.01, [[-0.14, 1, coral], [0.65, 0.82, pink], [0.93, 1.16, ivory]], 6)
    }
  }
  return m.finish(0.24, 0.24, 0.65)
}

// Small patches of weathered calcareous fouling on exposed older valves.
function barnacle(m, p, normal, r, k) {
  const u = V().crossVectors(normal, V(1, 0, 0)).normalize()
  const v = V().crossVectors(normal, u)
  const chalk = tint(0xe7daba), umber = tint(0x604735)
  let last
  for (const [height, width, shade] of [[-0.31, 1.02, 0.22], [0.09, 0.96, 0.53],
    [0.61, 0.64, 0.76], [0.73, 0.48, 0.99], [0.69, 0.34, 0.38], [0.37, 0.31, 0.11]]) {
    const loop = []
    for (let j = 0; j < 24; j++) {
      const a = TAU * j / 24
      const w = r * width * (0.92 + 0.07 * cos(a * 6) + 0.12 * hash(k + j))
      const h = r * height * (0.93 + 0.14 * sin(4 * a) + 0.06 * hash(j + k))
      const q = p.clone().addScaledVector(u, w * cos(a)).addScaledVector(v, w * sin(a) * 0.89)
        .addScaledVector(normal, h)
      loop.push(m.vertex(q, blend(umber, chalk, shade * (0.68 + 0.32 * hash(k + j)))))
    }
    if (last) m.strip(last, loop)
    last = loop
  }
  m.cap(last, m.vertex(p.clone().addScaledVector(normal, r * 0.28), tint(0x251e1e)))
}

function musselMaster() {
  const m = surface()
  const around = 80, rows = 62
  const ebony = tint(0x070a0c), brown = tint(0x705535), nacre = tint(0xcabca2)
  clump.forEach(([x0, z0, yaw, pitch, roll, length], index) => {
    const first = m.points.length
    const rot = new T.Euler(roll, -yaw, pitch, 'YZX')
    const origin = V(x0, 0, z0)
    const at = (x, y, z) => V(x, y, z).multiplyScalar(length).applyEuler(rot).add(origin)
    const phase = index * 1.937
    const tincture = blend(0x183653, 0x4f4932, hash(index + 32))
    const newShell = blend(0x7f866a, 0x697479, hash(index + 33))
    function valve(t, a, side) {
      const c = cos(a), s = sin(a)
      const x = 0.092 * (1 - t) + t * (0.5 + 0.5 * c)
      const z = 0.004 * (1 - t) + t * (0.218 * s * (1 + 0.42 * c) + 0.069 * s * s)
      const season = t * 56 + 0.54 * sin(2 * a) + phase
      const stria = t * 168 + 1.2 * sin(3 * a + t * 6) + 0.75 * sin(phase + 7 * t)
      const ridge = 0.0012 * sin(stria) + 0.0015 * cos(season)
      const slope = 0.042 + 0.163 * sqrt(x) - 0.102 * z + 0.005 * sin(phase + 4 * a) * t
      const y = side * (pow(max(0, 1 - t * t), 0.54) * (slope + ridge * min(1, t * 4)) + gape(x, index))
      return at(x, y + 0.01 * sin(phase) * x, z * (0.97 + 0.05 * hash(index + 6)))
    }
    const edge = []
    for (const side of [1, -1]) {
      const umbo = m.vertex(valve(0, 0, side), nacre)
      let last
      for (let i = 1; i <= rows; i++) {
        const t = 1 - pow(1 - i / rows, 1.32)
        const ring = []
        for (let j = 0; j < around; j++) {
          const a = TAU * j / around, k = index * 7163 + i * around + j
          const grain = hash(k), stripe = sin(phase + a * 3 + 0.27 * sin(7 * t))
          const season = cos(t * 56 + 0.54 * sin(a * 2) + phase)
          const fine = sin(t * 168 + 1.2 * sin(3 * a + t * 6) + 0.75 * sin(phase + 7 * t))
          const ray = pigmentNoise(5 * cos(a) + 8 * index, 11 * sin(a) + t * 0.25)
          const bloom = pigmentNoise(17 * cos(a) + index, 14 * sin(a) + 15 * t)
          const c = blend(ebony, tincture, 0.11 + 0.23 * stripe + 0.1 * season + 0.08 * fine + ray * 0.48)
          c.lerp(newShell, limit((t - 0.62) * 2.8) * (0.12 + 0.63 * ray ** 2))
          if (bloom > 0.81 && grain > 0.74) c.lerp(nacre, 0.13 * grain)
          const wear = max(0, 1 - 2.6 * t + 0.08 * sin(a * 9) + 0.16 * grain)
          c.lerp(brown, min(0.69, 0.77 * wear + 0.13 * max(0, -season)))
          c.lerp(nacre, min(0.91, pow(wear, 3) * (0.21 + 0.67 * grain)))
          if (t > 0.915) c.lerp(tint(0x4a5150), 0.37 * limit(0.5 + cos((t - 0.966) * 84)))
          if (i === rows) c.copy(blend(0x9a7342, 0xf7d6a5, 0.29 + ray * 0.56))
          if (i === rows - 1) c.lerp(tint(0x856233), 0.72)
          if (i === rows - 2) c.multiplyScalar(0.45)
          c.multiplyScalar(0.69 + 0.32 * grain + 0.12 * sin(a * 22))
          ring.push(m.vertex(valve(t, a, side), c))
        }
        if (last) m.strip(last, ring, side < 0)
        else m.cap(ring, umbo, side > 0)
        if (i === rows && side > 0) edge.push(...ring)
        if (i === rows && side < 0) musselMantle(m, edge, ring, rot, length, index, true)
        last = ring
      }
    }
    const exposed = V(0, 1, 0).applyEuler(rot).y < 0 ? -1 : 1
    if (index !== 2 && index !== 3) {
      const specs = [
        [0.50, -0.65, 0.046], [0.39, -0.74, 0.029], [0.47, -1.06, 0.022],
        [0.36, -1.21, 0.019], [0.74, 0.47, 0.025], [0.79, 0.53, 0.013]
      ]
      for (let i = 0; i < (index === 5 ? 6 : index === 1 ? 1 : 3); i++) {
        const [t, theta, r] = specs[i], a = theta + 0.51 * sin(phase)
        const p = valve(t, a, exposed)
        const da = valve(t, a + 0.015, exposed).sub(p)
        const dt = valve(t + 0.01, a, exposed).sub(p)
        const normal = da.cross(dt).normalize().multiplyScalar(exposed)
        barnacle(m, p, normal, r * length, i * 15 + index)
      }
    }
    let bottom = Infinity
    for (let i = first; i < m.points.length; i++) bottom = min(bottom, m.points[i].y)
    for (let i = first; i < m.points.length; i++) m.points[i].y -= bottom
    // Each byssal thread fans out from the underside to its own adhesion pad.
    for (let j = 0; j < 19; j++) {
      const k = index * 91 + j
      const root = at(0.08 + 0.12 * hash(k), 0, 0.02)
      root.y -= bottom
      const a = yaw + 1.84 + 2.5 * hash(k + 13), radius = 0.08 + 0.16 * hash(k + 59)
      const d = V(radius * cos(a), -root.y, radius * sin(a))
      const drift = V(-sin(a), 0, cos(a)).multiplyScalar(0.066 * (hash(k + 41) - 0.5))
      m.profile(root, d, 0.0023, d.length(), [
        [0, 1.76, brown], [0.23, 1.03, brown], [0.51, 0.81, tint(0x9d7440)],
        [0.92, 0.67, brown], [0.99, 1.79, brown]
      ], 5, drift)
    }
  })
  return m.finish(0.073, 0.073, 0.31)
}

function scallopMaster() {
  const m = surface()
  const rows = 82, ribs = 17, fan = ribs * 14, ear = 36, half = fan / 2
  const crease = tint(0x493225), cream = tint(0xf8eac8), red = tint(0xbd9266)
  const valve = []
  const edges = [], ends = []
  // Each radial rib carries three fine ridges interrupted by growth checks.
  // Outside the fan the same shell surface folds back into a pair of ears.
  function margin(j) {
    const u = j / fan, s = 2 * u - 1
    if (abs(s) <= 1) {
      const phase = TAU * ribs * u
      const ridge = pow(0.5 - 0.5 * cos(phase), 0.8)
      return {
        x: 0.486 + 0.514 * cos(s * 1.86),
        z: 0.566 * sin(1.86 * s),
        ridge, minor: sin(phase * 3 + 0.24 * sin(7 * phase)),
        lobe: 1 - s ** 4, wing: 0
      }
    }
    const wing = (abs(j - half) - half) / ear
    const turn = min(1, wing / 0.48), back = max(0, (wing - 0.48) / 0.52)
    const x = 0.34 - 0.179 * turn - 0.161 * back
    const z = 0.566 * sin(1.86) - 0.274 * turn + 0.048 * back + 0.013 * sin(back * PI)
    return { x, z: s > 0 ? z : -z, ridge: 0.5 - 0.5 * cos(wing * TAU * 8),
      minor: sin(wing * TAU * 8), lobe: 0, wing }
  }
  for (const side of [1, -1]) {
    const hinge = m.vertex(V(-0.5, 0.009 * side, 0), cream)
    const end = [[hinge], [hinge]]
    let last
    for (let i = 1; i <= rows; i++) {
      const t = i / rows
      const loop = []
      for (let j = -ear; j <= fan + ear; j++) {
        const { x, z, ridge, minor, lobe, wing } = margin(j)
        const u = j / fan, s = u * 2 - 1
        const k = i * 317 + j, grain = hash(k)
        const wave = t * 2.6 + 0.18 * sin(s * 17 + t * 3) + 0.16 * ridge
        const growth = sin(95 * t + wave + 0.6 * sin(6 * t))
        const fine = sin(225 * t + wave * 1.6 + 0.26 * minor)
        const relief = t * (0.0024 * minor + 0.0012 * growth + 0.00086 * fine + 0.00087 * grain)
        const lip = t * (1 + 0.013 * ridge * t ** 3 + 0.0014 * grain * t ** 6)
        const cup = pow(max(0, sin(PI * t)), 0.91) * lobe
        const y = side * (0.009 + (side > 0 ? 0.038 : 0.196) * cup +
          t * (0.003 + 0.017 * ridge + 0.026 * lobe * t ** 4) * (wing ? 0.35 : 1) + relief)
        const stratum = t * 20 + 0.36 * ridge + 0.25 * sin(13 * s + t * 5)
        const field = pigmentNoise(24 * u + 0.48 * sin(12 * t), stratum) * 1.6 - 0.74
        const ribTint = hash(floor(u * ribs) + 4)
        const c = side > 0 ? blend(0x714535, 0xcf804f,
          0.15 + 0.24 * ridge + 0.19 * ribTint + 0.28 * grain + 0.24 * field) :
          blend(0xc59874, 0xffefd5, 0.43 + 0.33 * ridge + 0.18 * grain)
        if (side > 0) {
          const ray = ribTint > 0.76 ? ridge * (0.05 + 0.09 * pigmentNoise(u * 16, t * 7)) : 0
          const patch = max(0, field + 0.24 * pigmentNoise(63 * u, t * 43) - 0.56) * 0.95
          const chip = max(0, 1 - 85 * abs(t - 0.952 + 0.008 * sin(33 * s))) +
            max(0, 1 - 51 * abs(t - 0.65 + 0.012 * sin(16 * s)))
          const umbo = max(0, 1 - t * 4.4)
          c.lerp(cream, min(0.89, ray + patch + 0.16 * chip + 0.28 * umbo + wing * 0.31))
          // Thin silt and olive biofilm accumulate in the channels and at the ears.
          const stain = pigmentNoise(9 * u, t * 5) * 0.68 + pigmentNoise(27 * u, 24 * t) * 0.32
          const growthField = limit(1.8 * stain + 0.31 * (1 - ridge) + 0.45 * wing + 0.36 * (1 - t) - 0.93)
          c.lerp(blend(0x464230, 0xaaa672, grain), 0.83 * growthField)
        }
        c.multiplyScalar(0.89 + 0.086 * growth + 0.079 * fine + 0.09 * grain)
        if (i === rows) c.lerp(cream, 0.62)
        const p = V(x * lip - 0.5, y, z * lip)
        loop.push(m.vertex(p, c))
        if (side > 0 && t > 0.18 && hash(k + 914) < 0.028 + 0.057 * (1 - ridge)) {
          const sand = blend(0x493c32, 0xe4d4ad, hash(k + 177))
          const r = (0.0018 + grain ** 4 * 0.006) * min(1, 1.6 * t)
          m.profile(p, V(0, 1, 0), r, r * 0.86, [[-0.59, 1.21, c], [0.59, 0.89, sand]], 5)
        }
      }
      if (last) m.strip(last, loop, side < 0, false)
      else {
        for (let j = 0; j < loop.length - 1; j++) {
          if (side > 0) m.face(hinge, loop[j + 1], loop[j])
          else m.face(hinge, loop[j], loop[j + 1])
        }
      }
      if (side === 1) valve[i] = loop
      end[0].push(loop[0])
      end[1].push(loop[loop.length - 1])
      last = loop
    }
    ends.push(end)
    edges.push(last)
  }
  // Interpolate on the actual corrugations so encrusting tubes follow
  // the ridges and remain attached where they descend into the channels.
  const onShell = (t, u) => {
    const r = t * rows, k = floor(r), c = u * fan + ear, j = floor(c)
    const row = i => m.points[valve[i][j]].clone().lerp(m.points[valve[i][j + 1]], c - j)
    return row(k).lerp(row(k + 1), r - k)
  }
  for (const [t, u, length, radius, phase] of [
    [0.84, 0.74, 0.107, 0.009, 1], [0.79, 0.79, 0.112, 0.008, 3],
    [0.88, 0.68, 0.063, 0.006, 4], [0.52, 0.35, 0.092, 0.004, 7],
    [0.72, 0.17, 0.082, 0.005, 5], [0.44, 0.65, 0.071, 0.003, 9],
    [0.91, 0.47, 0.046, 0.004, 6]
  ]) {
    let last
    const point = f => {
      const angle = phase + (5.8 + 1.7 * cos(phase)) * f + 0.59 * sin(11 * f + phase)
      return onShell(t + f * length * cos(angle), u + length * (f * sin(angle) + 0.081 * sin(f * 19 + phase)) * 0.51)
    }
    for (let j = 0; j <= 64; j++) {
      const f = j / 64, p = point(f), axis = point(f + 0.003).sub(point(f - 0.003)).normalize()
      const a = V().crossVectors(V(0, 1, 0), axis).normalize(), b = V().crossVectors(axis, a)
      const r = radius * (0.31 + 0.72 * f + 0.12 * sin(j * 2.2))
      const loop = []
      for (let i = 0; i < 8; i++) {
        const phi = i * TAU / 8
        const q = p.clone().addScaledVector(a, r * cos(phi)).addScaledVector(b, r * sin(phi))
        loop.push(m.vertex(q, blend(0x655448, 0xe6dac8, limit(0.31 + 0.31 * sin(phi) + 0.34 * hash(j + i)))))
      }
      if (last) m.strip(last, loop)
      if (j === 64) m.cap(loop, m.vertex(p.clone().addScaledVector(axis, -r * 0.55), crease))
      last = loop
    }
  }
  const lash = tint(0xe7d1b2), eye = tint(0x101922), blue = tint(0x2d485e), aqua = tint(0x79a0b3)
  // Set the mantle slightly behind both lips, with a row of iridescent
  // stalked eyes among two staggered fringes of contractile tentacles.
  let last = edges[0]
  for (let i = 1; i <= 6; i++) {
    const t = i / 7
    const loop = []
    for (let j = -ear; j <= fan + ear; j++) {
      const p = m.points[edges[0][j + ear]].clone()
      const k = j + 43 * i
      const radial = V(p.x + 0.5, 0, p.z).normalize()
      const tangent = V(-radial.z, 0, radial.x)
      const live = j > 1 && j < fan - 1
      const c = live ? blend(crease, red, 0.17 + 0.64 * abs(cos(PI * t)) + 0.17 * hash(k)) : crease
      p.y *= 1 - 2 * t
      p.addScaledVector(radial, live ? -0.008 - 0.012 * sin(TAU * t) ** 2 : -0.002)
      loop.push(m.vertex(p, c))
      if (!live) continue
      const d = radial.clone().addScaledVector(tangent, (hash(k + 41) - 0.5) * 0.6)
      if (i === 3 && j % 3 === 1) {
        d.y = 0.04 + 0.18 * sin(j)
        m.profile(p, d, 0.0066, 0.029 + 0.008 * hash(k), [
          [-0.15, 1.38, red], [0.36, 0.78, lash], [0.57, 0.87, eye],
          [0.72, 1.17, eye], [0.86, 1.04, blue], [0.94, 0.76, aqua], [0.99, 0.44, eye]
        ], 10)
      }
      if ((i === 2 && j % 3 !== 1) || i === 5) {
        d.y = i === 2 ? -0.58 + 0.19 * sin(k) : 0.33 + 0.22 * sin(k)
        const bend = tangent.clone().multiplyScalar(0.024 * (hash(k) - 0.5))
        bend.y = 0.014 * sin(j) + (i === 2 ? 0.013 : -0.011)
        const size = 0.47 + 0.64 * hash(k + 4)
        m.profile(p, d, 0.0052 * size, (i === 2 ? 0.079 : 0.051) * size, [
          [-0.12, 1.22, crease], [0.34, 0.91, red], [0.63, 0.64, lash], [0.92, 0.38, cream]
        ], 6, bend)
      }
    }
    m.strip(last, loop, false, false)
    for (const end of [0, 1]) ends[0][end].push(loop[end ? loop.length - 1 : 0])
    last = loop
  }
  m.strip(last, edges[1], false, false)
  for (let end = 0; end <= 1; end++) {
    const a = ends[0][end], b = ends[1][end]
    m.strip(a.slice(0, rows + 1), b, !!end, false)
    for (let j = rows; j < a.length - 1; j++) {
      if (end) m.face(a[j + 1], a[j], b[rows])
      else m.face(a[j], a[j + 1], b[rows])
    }
  }
  return m.finish(0.14, 0.124, 0.51)
}
