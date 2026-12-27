import * as T from '../../../vendor/three/three.module.js'

const { PI, sin, cos, exp, abs, sqrt, min, max, floor } = Math
const tau = 2 * PI, sector = tau / 5
const v = (x, y, z) => new T.Vector3(x, y, z)
const clamp = t => min(1, max(0, t))
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
const blend = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t))

// Ring sides, arm intervals, disc intervals, pairs of podia per arm, papulae.
const levels = {
  low: [8, 4, 1, 0, 0],
  medium: [12, 15, 3, 0, 0],
  high: [20, 31, 5, 16, 175],
  master: [48, 88, 12, 44, 2800]
}

// Length, sideways drift, bend, height of tip. Coordinates in arm radii.
const rays = [
  [1.005, .058, -.073, .093],
  [.956, -.132, .022, .045],
  [1.021, -.044, .047, .062],
  [.948, .128, -.037, .126],
  [.991, -.036, -.062, .078]
]
const base = .191
const shoulder = base * Math.tan(sector / 2)

// Each curled tip ends in a short rounded cap. The two cross-section axes
// tilt with the ray, keeping the outer edge full on the sharper bends.
function section(arm, t) {
  const [length, drift, bend, lift] = rays[arm]
  const angle = sector * arm, c = cos(angle), s = sin(angle)
  const along = length - base
  const x = base + t * along
  const z = drift * t * t + bend * (1 - cos(tau * t)) * .5
  const dz = 2 * drift * t + PI * bend * sin(tau * t)
  const curl = max(0, (t - .74) / .26)
  const width = shoulder * (.84 + .16 * exp(-23 * t) - .642 * t ** 1.36)
  const cap = sqrt(max(0, 1 - max(0, (t - .958) / .042) ** 2))
  const h = .091 * (1 - .75 * t ** 1.44)
  const y = h + .009 + lift * curl ** 2 + .002 * sin(8 * t + arm) * sin(PI * t)
  // Ease in the tilt at the shoulder to keep the underside clear of the disc.
  const dy = -.091 * .75 * 1.44 * t ** .44 * smooth(t / .15) + lift * 2 * curl / .26
  const side = v(-s * along - c * dz, 0, c * along - s * dz).normalize()
  const up = side.clone().cross(v(c * along - s * dz, dy, s * along + c * dz)).normalize()
  return { p: v(c * x - s * z, y, s * x + c * z), side, up, w: width * cap, h: h * cap }
}

function pigment(p, t, underside, groove) {
  const {x, y, z} = p
  const blotch = sin(29 * x + sin(26 * z)) * cos(37 * z + 17 * y)
    + .5 * cos(64 * x - 45 * z + sin(36 * x)) + .32 * sin(133 * z + 23 * y)
  const speck = .5 + .5 * sin(377 * x + 162 * y + sin(345 * z)) * cos(291 * z - 98 * y)
  const c = blend(0x8b1739, 0xe43b36, .52 + .38 * blotch + .12 * sin(9 * x - 13 * z))
  c.lerp(new T.Color(0xf69384), .58 * smooth(blotch + speck - 1.12))
  c.lerp(new T.Color(0xef8073), .73 * underside)
  c.lerp(new T.Color(0xffb183), .87 * smooth((t - .76) / .24))
  c.lerp(new T.Color(0x70182b), .94 * groove)
  return c.multiplyScalar(min(.8 + .33 * speck, 1 / c.r))
}

export function build(id, level = 'high') {
  const [sides, steps, rings, pairs, papulae] = levels[level] || levels.high
  const master = level === 'master'
  const vertices = [], colors = [], index = []
  let seed = 17023
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function add(p, color) {
    colors.push(color)
    return vertices.push(p) - 1
  }
  function bridge(a, b) {
    a.forEach((i, j) => {
      const k = (j + 1) % a.length
      index.push(i, a[k], b[k], i, b[k], b[j])
    })
  }
  function fan(loop, tip) {
    loop.forEach((i, j) => index.push(i, loop[(j + 1) % loop.length], tip))
  }

  // A shared vertex between adjacent shoulders closes each arm cleft.
  const clefts = [], roots = []
  for (let arm = 0; arm < 5; arm++) {
    let last
    for (let i = 0; i <= steps; i++) {
      const t = .5 - .5 * cos(PI * i / (steps + 1))
      const {p, side, up, w, h} = section(arm, t)
      const loop = []
      for (let j = 0; j < sides; j++) {
        const q = tau * j / sides - PI / 2
        const key = !i && (j === 0 || j === sides / 2) ? (arm + (j ? 1 : 0)) % 5 : -1
        if (clefts[key] !== undefined) {
          loop.push(clefts[key])
          continue
        }
        const underside = smooth(-cos(q) * 1.7)
        const groove = underside * exp(-28 * sin(q) ** 2)
        const relief = .017 * sin(173 * t + 17 * q + arm) * sin(11 * q - 78 * t) * sin(PI * t)
        const point = p.clone().addScaledVector(side, w * sin(q) * (1 + relief))
          .addScaledVector(up, h * (cos(q) * (1 + relief) + .173 * groove))
        const idx = add(point, pigment(point, t, underside, groove))
        if (key >= 0) clefts[key] = idx
        loop.push(idx)
      }
      if (!last) roots.push(loop)
      else bridge(last, loop)
      last = loop
    }
    const tip = section(arm, 1).p
    fan(last, add(tip, new T.Color(0xffc397)))
  }

  // The back and oral surface run directly into opposite halves of the
  // same root loops. The five feeding grooves meet in a recessed mouth.
  let plate
  for (const upper of [true, false]) {
    const rim = upper ? roots.flatMap(row => row.slice(0, sides / 2))
      : roots.slice().reverse().flatMap(row => row.slice(sides / 2))
    const centre = add(v(0, upper ? .197 : .046, 0), new T.Color(upper ? 0x69122f : 0x4b1120))
    let last
    for (let i = 1; i <= rings; i++) {
      const r = i / rings
      const loop = i === rings ? rim : rim.map((idx, j) => {
        const edge = vertices[idx]
        // Relax the densely spaced shoulder points into concentric rings.
        const polar = -sector / 2 + (upper ? 1 : -1) * tau * j / rim.length
        const point = v(.206 * cos(polar), 0, .206 * sin(polar)).lerp(edge, r ** 3).multiplyScalar(r)
        const a = Math.atan2(point.z, point.x)
        const groove = exp(-11 * sin(2.5 * a) ** 2)
        if (upper) {
          point.y = .197 + (edge.y - .197) * r ** 5 + .002 * sin(5 * a) * sin(PI * r) ** 2
        } else {
          point.y = .012 + (edge.y - .012) * r * r + .013 * groove * (1 - r * r)
            + .02 * (1 - smooth(r * 4))
        }
        const color = pigment(point, 0, upper ? 0 : 1, upper ? 0 : groove)
        if (upper && j === sides / 2 && i === Math.round(rings * .5)) plate = point
        return add(point, color)
      })
      if (!last) fan(loop.slice().reverse(), centre)
      else bridge(last, loop)
      last = loop
    }
  }
  const bodyEnd = index.length

  // Closed revolved details. Profiles are [height, radius, colour].
  function detail(p, axis, n, profile, top, flutes = false) {
    const u = axis.clone().cross(abs(axis.y) < .85 ? v(0, 1, 0) : v(1, 0, 0)).normalize()
    const w = axis.clone().cross(u)
    let last
    for (const [h, radius, color] of profile) {
      const origin = p.clone().addScaledVector(axis, h)
      const loop = []
      for (let i = 0; i < n; i++) {
        const a = tau * i / n, ridge = flutes && i % 2
        const point = origin.clone().addScaledVector(u, radius * cos(a)).addScaledVector(w, radius * sin(a))
        if (ridge) point.addScaledVector(axis, -.001)
        loop.push(add(point, ridge ? color.clone().multiplyScalar(.67) : color))
      }
      if (!last) fan(loop.slice().reverse(), add(origin, color))
      else bridge(last, loop)
      last = loop
    }
    fan(last, add(p.clone().addScaledVector(axis, top), profile[profile.length - 1][2]))
  }

  if (plate) {
    detail(plate, v(.145, 1, .108).normalize(), master ? 40 : 14, [
      [-.009, .020, new T.Color(0x9f333a)], [.002, .018, new T.Color(0xd76447)],
      [.006, .014, new T.Color(0xffbd84)], [.008, .005, new T.Color(0xffdaa2)]
    ], .007, true)
  }

  for (let arm = 0; arm < 5; arm++) {
    for (let j = 0; j < pairs; j++) {
      for (const sign of [-1, 1]) {
        const t = 1.105 * (j + .5 + .14 * sign) / pairs - .154
        const {p, up, side, w, h} = section(arm, max(0, t))
        if (t < 0) {
          // Follow each groove inwards over the disc to the mouth.
          const r = 1 + 4.6 * t
          p.multiplyScalar(r).addScaledVector(side, sign * .020 * sqrt(r))
          p.y = .023
        } else {
          p.addScaledVector(side, sign * .148 * w).addScaledVector(up, -.87 * h)
        }
        const axis = up.negate().addScaledVector(side, sign * (.1 + .21 * random())).normalize()
        const foot = .0075 * (1 - .56 * t)
        const length = (.018 + .01 * random()) * (1 - .47 * t)
        const profile = [[-.008, foot, new T.Color(0xc74c4a)]]
        if (master) profile.push([.66 * length, .64 * foot, new T.Color(0xf69b79)])
        profile.push([length, foot * 1.15, new T.Color(0xffd2a3)])
        detail(p, axis, master ? 5 : 4, profile, .92 * length)
      }
    }
  }

  // Sample the actual skin by triangle area so respiratory papulae stay
  // attached to the disc and the upturned tips at either close-up level.
  if (papulae) {
    let area = 0
    const patches = []
    for (let i = 0; i < bodyEnd; i += 3) {
      const a = vertices[index[i]], b = vertices[index[i + 1]], c = vertices[index[i + 2]]
      const normal = b.clone().sub(a).cross(c.clone().sub(a))
      const weight = normal.length()
      if (normal.y < -.21 * weight || a.distanceTo(plate) < .027) continue
      area += weight
      patches.push({i, normal: normal.normalize(), area})
    }
    let k = 0
    for (let j = 0; j < papulae; j++) {
      const target = area * (j + random()) / papulae
      while (patches[k].area < target) k++
      const {i, normal} = patches[k]
      const a = index[i], b = index[i + 1], c = index[i + 2]
      const p = vertices[a].clone().lerp(vertices[b], random()).lerp(vertices[c], 1 - sqrt(random()))
      const radius = .0026 + .002 * random()
      const height = radius * (1.12 + random())
      const tip = colors[a].clone().lerp(new T.Color(0xffbe95), .08 + .32 * random())
      detail(p, normal, master ? 5 : 4, [[-.002, radius, colors[a]]], height, false)
      colors[colors.length - 1] = tip
    }
  }

  const group = new T.Group()
  group.name = 'Northern blood star · Henricia sanguinolenta'
  group.userData.size = .112
  const scale = group.userData.size / 2
  const bottom = vertices.reduce((y, p) => min(y, p.y), Infinity)
  const positions = new Float32Array(vertices.length * 3), rgb = new Float32Array(colors.length * 3)
  vertices.forEach((p, i) => {
    p.y -= bottom
    p.multiplyScalar(scale).toArray(positions, i * 3)
    colors[i].toArray(rgb, i * 3)
  })
  const geometry = new T.BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .83
  }))
  mesh.name = id
  group.add(mesh)
  return group
}
