import * as T from '../../vendor/three/three.module.js'

export const ids = ['horse-mussel', 'flat-oyster']

const { PI, sin, cos, exp, min, max, abs, floor } = Math
const tau = PI * 2
const v = (x, y, z) => new T.Vector3(x, y, z)
const color = hex => new T.Color(hex)
const mix = (a, b, t) => color(a).lerp(color(b), min(1, max(0, t)))
function grain(key) {
  const n = sin(key * 38.213 + 12.7) * 43576.68
  return n - floor(n)
}
const clamp = x => min(1, max(0, x))
const smooth = x => x * x * (3 - 2 * x)
function noise(x, y) {
  const i = floor(x), j = floor(y), k = i + 5413 * j
  const u = smooth(x - i), t = smooth(y - j)
  return (1 - t) * ((1 - u) * grain(k) + u * grain(k + 1))
    + t * ((1 - u) * grain(k + 5413) + u * grain(k + 5414))
}
function bottom(points) {
  return points.reduce((low, p) => min(low, p.y), Infinity)
}

// Rows run from the oldest part of one valve out to the lip, around the
// narrow mantle seam, then back inwards across the opposite valve.
function surface() {
  const points = [], rgb = [], index = []
  function add(p, c) {
    rgb.push(clamp(c.r), clamp(c.g), clamp(c.b))
    return points.push(p) - 1
  }
  function join(rows) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i], n = max(a.length, b.length)
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n
        if (a.length > 1) index.push(a[j], a[k], b[j % b.length])
        if (b.length > 1) index.push(a[k % a.length], b[k], b[j])
      }
    }
  }
  function finish(name, size, roughness) {
    const geo = new T.BufferGeometry()
    const floor = bottom(points)
    const xyz = []
    for (const p of points) xyz.push(size * p.x, size * (p.y - floor), size * p.z)
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const group = new T.Group()
    group.name = name
    group.userData.size = size
    group.add(new T.Mesh(geo, new T.MeshStandardMaterial({ roughness, vertexColors: true, side: T.DoubleSide })))
    return group
  }
  return { points, add, join, finish }
}

function frame(m, rows, i, j) {
  const p = m.points[rows[i][j]]
  const chord = m.points[rows[i][j + 1]].clone().sub(m.points[rows[i][j - 1]])
  const radial = m.points[rows[i + 1][j]].clone().sub(m.points[rows[i - 1][j]])
  const n = chord.clone().cross(radial).normalize()
  const a = chord.normalize(), b = n.clone().cross(a)
  return { p, a, b, n }
}

// Socket the barnacle base in the actual surface and align each mouth to
// the local normal of its host. The master has ribbed plates and an operculum.
function barnacle(m, rows, i, j, radius, segments) {
  const { p, a, b, n } = frame(m, rows, i, j)
  const master = segments > 10
  function ring(r, h, base) {
    return Array.from({ length: segments }, (_, k) => {
      const angle = tau * k / segments + i * .83
      const ridge = master ? .45 + .22 * cos(6 * angle) + .13 * cos(18 * angle)
        + .17 * grain(i + k) : k % 2
      const d = radius * r * (.9 + .14 * ridge)
      const gap = master && r < .34 && abs(sin(angle)) < .14
      const pos = p.clone().addScaledVector(a, d * cos(angle) + max(0, h) * radius * .13)
        .addScaledVector(b, d * sin(angle) * .87)
        .addScaledVector(n, radius * (h + .084 * sin(angle * 3) + (gap ? -.09 : 0)))
      return m.add(pos, color(gap ? 0x251e20 : base).multiplyScalar(.49 + ridge * .49))
    })
  }
  const body = [[m.add(p.clone().addScaledVector(n, -radius * .51), color(0x514438))],
    ring(1.13, -.35, 0x735d4f), ring(.94, .23, 0xb6a89b)]
  if (master) body.push(ring(.82, .47, 0xe8dfd2), ring(.77, .52, 0xd2b9a1))
  body.push(ring(.59, .82, 0xf7ead1), ring(.36, .74, 0x806b54))
  if (master) body.push(ring(.32, .51, 0x352423), ring(.20, .58, 0xb09c87))
  body.push([m.add(p.clone().addScaledVector(n, radius * .54), color(0x271e1a))])
  m.join(body)
}

// Bundles separate into finer fibres, each ending in a flattened adhesive
// plaque. The sag diminishes along a strand as it approaches the substrate.
function byssus(m, origin, count) {
  const ground = bottom(m.points)
  const master = count > 16
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1
    const tuft = i % 8
    const start = origin.clone().add(v(grain(tuft) * .057, .012, 0))
    const reach = .24 * (grain(tuft + 17) - .52) + .092 * (grain(i + 6) - .5)
    const end = v(start.x + reach, ground, side * (.073 + .079 * grain(tuft + 43) + .052 * grain(i + 9)))
    const delta = end.clone().sub(start)
    const u = v(-delta.z, 0, delta.x).normalize(), w = delta.clone().cross(u).normalize()
    const radius = (.0011 + grain(i + 18) * .0014) * (master ? .55 : 1)
    const strand = [[m.add(start, color(0x342318))]]
    const segments = master ? 5 : 3
    const tint = mix(0x362112, 0x976639, grain(i + 12))
    for (const t of master ? [.03, .14, .25, .37, .51, .66, .78, .91, .96, .99] : [.14, .46, .91]) {
      const p = start.clone().lerp(end, t)
      const envelope = t * (1 - t)
      p.y = max(ground + radius, p.y - envelope * (.025 + .036 * grain(i + 2)))
      p.addScaledVector(u, envelope * (.045 * sin(5 * t + tuft) + .019 * sin(15 * t + i)))
      const r = radius * (master && t > .95 ? (t > .98 ? 3.8 : 2.3) : 1.17 - .31 * t)
      const height = min(r, (p.y - ground) * .82)
      strand.push(Array.from({ length: segments }, (_, j) => m.add(
        p.clone().addScaledVector(u, r * cos(tau * j / segments))
          .addScaledVector(w, height * sin(tau * j / segments)),
        tint.clone().multiplyScalar(.66 + .49 * grain(j + i * 3)))))
    }
    strand.push([m.add(end, color(0x694427))])
    m.join(strand)
  }
}

// Bristles persist unevenly on the fresh periostracum near the posterior lip.
function fringe(m, rows, n, rings, mirrored) {
  for (let k = 0; k < 215; k++) {
    const i = floor(rings * (.82 + .17 * grain(3 * k)))
    const index = floor(n * (.29 + .31 * grain(3 * k + 1)))
    const j = mirrored ? n - 1 - index : index
    const { p, n: normal, b } = frame(m, rows, i, j)
    const d = b.clone().addScaledVector(normal, .67 + .28 * grain(k))
    d.x -= .28
    d.normalize()
    const a = normal.clone().cross(d).normalize(), w = d.clone().cross(a)
    const len = .005 + .024 * grain(3 * k + 2) ** 2
    const root = p.clone().addScaledVector(normal, -.0014)
    const mid = p.clone().addScaledVector(d, len * .42).addScaledVector(normal, .001)
    const tip = p.clone().addScaledVector(d, len)
    tip.y += .003 * sin(k * 2.6)
    function ring(center, r, shade) {
      return [0, 1, 2].map(j => m.add(center.clone().addScaledVector(a, r * cos(tau * j / 3))
        .addScaledVector(w, r * sin(tau * j / 3)), color(shade)))
    }
    m.join([[m.add(root.clone().addScaledVector(d, -.001), color(0x281b15))],
      ring(root, .00074, 0x51331e), ring(mid, .00061, 0x855130),
      [m.add(tip, mix(0x82512b, 0xd49955, grain(k * 2)))]])
  }
}

// Calcareous worm tubes. Follow the host surface with short runs between
// samples, then turn the growing end up to expose a hollow, thickened lip.
// Curls are small enough to lie in a local tangent plane on the oyster.
function tube(m, path, radius, segments, seed) {
  const rows = []
  let cross
  for (let i = 0; i < path.length; i++) {
    const { p, n } = path[i]
    const t = i / (path.length - 1)
    const axis = path[min(i + 1, path.length - 1)].p.clone().sub(path[max(0, i - 1)].p).normalize()
    const a = (cross || n).clone().addScaledVector(axis, -(cross || n).dot(axis)).normalize()
    const b = axis.clone().cross(a)
    cross = a
    const r = radius * (.37 + .63 * Math.sqrt(t)) * (.935 + .12 * grain(seed + i))
    function section(width, advance, tint) {
      return Array.from({ length: segments }, (_, k) => {
        const angle = tau * k / segments
        const d = r * width * (.97 + .055 * cos(3 * angle + seed))
        const pt = p.clone().addScaledVector(axis, r * advance)
          .addScaledVector(a, d * cos(angle)).addScaledVector(b, d * sin(angle))
        return m.add(pt, color(tint).multiplyScalar(.84 + .16 * grain(seed + i * 17 + k)))
      })
    }
    if (!i) rows.push([m.add(p.clone().addScaledVector(axis, -r), color(0x85725e))])
    rows.push(section(1, 0, i % 5 === 2 ? 0xbcb098 : 0xe6dbbd))
    if (i === path.length - 1) {
      rows.push(section(1.09, .27, 0xfff6e1), section(.64, .28, 0xead5b8),
        section(.58, -.44, 0x654838), [m.add(p.clone().addScaledVector(axis, -.6 * r), color(0x2f2220))])
    }
  }
  m.join(rows)
}

function spiral(m, rows, i, j, size, master) {
  const { p, a, b, n } = frame(m, rows, i, j)
  const seed = i * 13.78 + j
  const steps = master ? 64 : 14
  const path = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps, angle = seed + t * PI * 3.45
    const r = size * (.14 + .88 * t) * (1 + .063 * sin(3 * angle))
    const q = p.clone().addScaledVector(a, r * cos(angle))
      .addScaledVector(b, r * sin(angle) * .92)
      .addScaledVector(n, size * (-.038 + .12 * t + .40 * t ** 16))
    return { p: q, n }
  })
  tube(m, path, size * .249, master ? 12 : 5, seed)
}

function meander(m, rows, r, s, dr, ds, width, seed, master) {
  const steps = master ? 76 : 16
  const n = rows[1].length, h = rows.length - 1
  const path = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps
    const u = h * (r + dr * t + .011 * sin(10.1 * t + seed))
    const v = n * (s + ds * t + .009 * sin(14.4 * t - seed) + .004 * sin(t * 22))
    const i = floor(u), j = floor(v)
    const point = (x, y) => m.points[rows[x][y]]
    const along = x => point(x, j).clone().lerp(point(x, j + 1), v - j)
    const p = along(i).lerp(along(i + 1), u - i)
    const normal = frame(m, rows, i, j).n
    p.addScaledVector(normal, width * (.3 + .16 * sin(t * 7) + 1.63 * t ** 10))
    return { p, n: normal }
  })
  tube(m, path, width, master ? 13 : 5, seed)
}

function horseMussel(lod) {
  const m = surface()
  const n = [15, 26, 51, 278][lod], rings = [5, 13, 24, 179][lod]
  const master = lod === 3
  // The short anterior lobe just overtakes the beaks. The dorsal margin
  // rises steeply from the hinge and flattens at the posterior shoulder.
  const outline = new T.CatmullRomCurve3([
    [0, .112], [.019, .062], [.075, .032], [.17, .023], [.33, .032],
    [.47, .029], [.68, .002], [.805, .003], [.929, .046], [.998, .157],
    [.985, .286], [.898, .398], [.76, .473], [.598, .475], [.45, .417],
    [.31, .343], [.186, .292], [.102, .273], [.043, .235], [.032, .181], [.01, .157]
  ].map(([x, y]) => v(x, y, 0)), true)
  const edge = Array.from({ length: n }, (_, j) => outline.getPointAt(j / n))
  const beak = v(.114, .181, 0)
  const tilt = new T.Euler(.18, 0, -.28, 'ZXY')
  const at = (p, z) => v(.5 - p.x, p.y - .2, z).applyEuler(tilt)
  const gape = j => .037 * exp(-(((j / n - .439) / .123) ** 4))
  const swell = p => .049 + .153 * (1 - exp(-4.2 * p.x))
    + .018 * exp(-((p.y - .192 + .048 * p.x) ** 2) / .006)
  function valve(side) {
    const rows = [[m.add(at(beak, side * (.006 + swell(beak))), color(0xb9b299))]]
    for (let i = 1; i <= rings; i++) {
      const u = i / rings
      rows.push(edge.map((e, j) => {
        const a = tau * j / n
        const fleck = grain(j + 97 * i + side)
        const t = 1 - (1 - u) ** 1.25 * (1 + .026 * u * sin(5 * a + u * 9))
        const p = beak.clone().lerp(e, t)
        const { x, y } = p
        const patch = noise(15 * x + 8 * side, 17 * y)
        const patina = noise(59 * x, 54 * y + side * 5)
        const sand = noise(163 * x - 13, 169 * y - 8 * side)
        const wear = clamp((.259 - x + .128 * (patch - .5) + .068 * (patina - .5)) * 10)
          * clamp((y - .112 + (sand - .5) * .055) * 19)
        // Fine growth lines bunched into unequal bands, grading from a
        // warm central umbo into blue-black patches of wet periostracum.
        const phase = u * 172 + .38 * sin(a * 8 + t * 7) + .32 * patch
        const line = .5 + .5 * cos(phase * 2.23 + sin(phase * .48))
        const ridge = (.5 + .5 * cos(phase * .46 + sin(phase * .117))) ** 8
        const growth = smooth(clamp(t * 9)) * smooth(clamp((1 - t) * 36))
        const band = noise(u * 17.2, 4 + .48 * sin(4 * a))
        let h = .006 + (1 - t * t) ** .63 * swell(p) + t ** 3 * gape(j)
        h += growth * (.0028 * band + .0015 * (patch - .5) - .003 * wear)
        if (master) h += growth * (.00075 * line + .0017 * ridge + .00061 * (patina - .5))
        const amber = clamp(.03 + .50 * band + .43 * noise(x * 4 - 3, y * 6 + side)
          - .52 * smooth(clamp((x - .43) * 2.2)) - .3 * clamp((y - .26) * 5))
        const c = mix(0x14141e, 0x723b21, amber ** 1.72)
        c.lerp(color(0x35465a), .63 * clamp((patch + .24 * band - .69) * 2.8))
        c.multiplyScalar(.22 + .25 * line + .34 * ridge + .29 * patch + .34 * patina + .34 * fleck)
        c.lerp(mix(0x57505a, 0xcbbd9c, .3 * patina + .7 * sand), wear * .94)
        // Irregular exposed mineral and coralline patches on the older
        // shell and posterior shoulder. Relief follows the crust boundary.
        const scar = clamp((sand + .57 * patina + .22 * fleck - 1.42) * 4)
        const chalk = clamp((patina + .52 * patch + .28 * sand - 1.372) * 4)
        const zone = 1 - ((x - (side > 0 ? .763 : .832)) / .153) ** 2
          - ((y - (side > 0 ? .33 : .128)) / .108) ** 2
        const pink = smooth(clamp((.79 * patch + .55 * patina + .48 * zone + .32 * sand - 1.1) * 4))
        const film = clamp((.83 * patch + .62 * patina + .32 * sand - 1.04) * 3.7)
        c.lerp(mix(0x53442a, 0x888454, sand), film * .70)
        c.lerp(mix(0x743b49, 0xd88da3, .48 * patina + .52 * sand), pink)
        c.lerp(mix(0x998461, 0xe1d8c0, fleck), max(scar * .7, chalk * .85))
        h += growth * (.0038 * pink + .0034 * chalk + .0023 * film + .00143 * sand)
        c.multiplyScalar(.78 + .31 * fleck + .15 * sand)
        if (i === rings) c.lerp(color(0x985620), .19 + .31 * fleck)
        return m.add(at(p, side * h), c)
      }))
    }
    return rows
  }
  const right = valve(1), left = valve(-1)
  // Exposed amber shell cuticle, a fleshy rolled mantle and a narrow
  // transverse partition between the two apertures, all in the same mesh.
  const lining = side => (!lod ? [] : lod === 1 ? [1, 4] : [0, 1, 2, 3, 4, 5]).map(k =>
    edge.map((p, j) => {
      const gap = gape(j), aperture = gap / .037
      const part = exp(-(((j / n - .491) / .008) ** 2))
      const annulus = .0009 * sin(j * 2.17)
      const inset = [.0009, .004, .011, .014 + annulus, .022, .057 - .043 * part][k]
      const z = [.004, .001, -.001, -.004, -.009, -.012][k] * aperture
        + gap * [1, 1, .91, .82, .74, .59][k] + .0012 * (1 - k / 6)
      const c = mix(0x311e14, [0xba8035, 0xe0a141, 0x8d481d, 0xd98e3e, 0x935125, 0x271010][k], aperture)
      if (k > 3) c.lerp(color(0xb57a47), part)
      c.multiplyScalar(.75 + grain(j + 7 * k) * .37)
      return m.add(at(p.clone().lerp(beak, inset * (.51 + .49 * aperture)), side * z), c)
    }))
  const seam = edge.map((p, j) => {
    const part = exp(-(((j / n - .491) / .008) ** 2))
    const depth = .036 + (.086 - .103 * part) * gape(j) / .037
    return m.add(at(p.clone().lerp(beak, depth), 0), mix(0x110811, 0xb07646, part))
  })
  m.join([...right, ...lining(1), seam, ...lining(-1).reverse(), ...left.slice().reverse()])
  if (lod) {
    const growth = [[.49, .61, .024], [.541, .586, .015], [.632, .46, .018], [.368, .644, .012]]
    const back = left.map(row => row.slice().reverse())
    for (const rows of [right, back]) {
      if (master) fringe(m, rows, n, rings, rows !== right)
      for (const [r, a, radius] of growth.slice(0, lod >= 2 ? (rows === right ? 4 : 2) : 1)) {
        const j = Math.round((a + (rows === right ? 0 : .09)) * n)
        barnacle(m, rows, Math.round(r * rings), rows === right ? j : n - 1 - j,
          radius, master ? 36 : lod === 2 ? 9 : 6)
      }
    }
    if (lod >= 2) {
      meander(m, right, .735, .417, .141, -.049, .0068, 5, master)
      meander(m, right, .660, .513, .120, -.057, .0046, 8, master)
      meander(m, back, .624, .386, .165, .044, .0061, 7, master)
      if (master) {
        meander(m, right, .818, .629, .113, -.091, .0048, 12, true)
        meander(m, back, .538, .629, .121, -.056, .0051, 4, true)
        for (const [r, a, size] of [[.73, .418, .014], [.61, .545, .012], [.58, .547, .009],
          [.81, .325, .013], [.84, .311, .012], [.71, .531, .009], [.55, .36, .008]]) {
          spiral(m, right, Math.round(r * rings), Math.round(a * n), size, true)
          spiral(m, back, Math.round((r + .03) * rings), Math.round(a * n), size * .78, true)
        }
      }
    }
  }
  byssus(m, at(v(.32, .034, 0), 0), [3, 8, 16, 38][lod])
  return m.finish('horse-mussel', .139, .38)
}

// The hinge is offset towards one end. The cap spreads laterally as it
// grows, then lengthens into the irregular radial folds of the free edge.
// Cache growth fronts so successive sheets meet under the same broken lip.
function front(hinge, edge, i, layers, top) {
  const u = i / layers
  const age = u + .31 * u * (1 - u)
  const season = .48 * grain(i * 11.42) - .24
  return edge.map(({ a, p, fold, h }) => {
    const x = cos(a), z = sin(a)
    const broken = noise(x * 6 - 4 * age, z * 8 + 5 * age)
    const chip = noise(x * 29 + i * 3, z * 22 + i * 2)
    const offset = .075 * sin(3 * a + 4.5 * age) + .045 * cos(8 * a + age * 5)
      + .019 * sin(15 * a - age * 8) + .012 * sin(29 * a + age * 11)
    const interval = season + .31 * (broken - .5) + .21 * (chip - .5)
    const t = age + age * (1 - age) * offset + sin(PI * age) * interval / layers
    const q = hinge.clone().lerp(p, t)
    q.x -= .054 * sin(PI * t) * (1 + .34 * z + .69 * x)
    q.z += .048 * z * sin(PI * t) + .037 * t * (1 - t)
    const rough = smooth(clamp(broken * 1.7 + .54 * chip - .65))
    const newShell = smooth(clamp((age - .18) * 2.7))
    const lift = (top ? .0195 : .0093) * (.14 + .86 * newShell)
      * (.32 + .68 * rough) * (.65 + .72 * chip) * (.72 + .28 * x)
    return { q, t, a, fold, h, lift }
  })
}

function plate(m, f, from, to, top, layer, layers, master) {
  const ledge = f === 1, under = f === 0
  const outside = layer === layers - 1
  return from.map(({ a, q: start, t: t0, fold, h, lift: previous }, j) => {
    const { q: end, t: t1, lift } = to[j]
    const t = t0 + (t1 - t0) * f
    const q = start.clone().lerp(end, f)
    const x = q.x, z = q.z, phase = sin(PI * t)
    const fleck = grain(j + 371 * layer + (top ? 0 : 700) + f * 81)
    const wash = noise(5 * x - 11, 6 * z + (top ? 0 : 6))
    const stain = noise(13 * x + 2, 15 * z)
    const crust = noise(54 * x + top * 3, 56 * z)
    const speck = noise(149 * x, 153 * z)
    const old = smooth(clamp((.62 - t) * 2.4))
    const hinge = smooth(clamp((-x - .303) * 6))
    const flute = .012 * sin(a * 7 - 4 * t) + .004 * sin(17 * a + 4 * t)
      + .0019 * sin(34 * a + sin(7 * t + 9 * a)) + .012 * fold
    const ribs = (.0025 * cos(31 * a + 5 * t) + .0015 * sin(52 * a + t * 12))
      * t * (.4 + .6 * stain)
    const lines = master ? .5 + .5 * cos(31 * f + .83 * sin(a * 7 + t * 22) + speck) : .5
    const spread = smooth(clamp(t * 2.55))
    const rim = smooth(clamp((1 - t) * 28))
    const cup = top ? .067 * (1 - t * t) + .009 * phase * spread
      : (.072 * (1 - t * t) + .103 * phase * spread) * (1 - .62 * hinge)
    // Undercut the start of each sheet where a flake lifts clear.
    const flange = (.05 + .95 * spread) * min(1, start.distanceTo(end) * 27) * (under ? -previous * .53 : ledge ? lift * .41 : lift * .22 * f ** 8)
    q.addScaledVector(end.clone().sub(start).normalize(), flange)
    const step = under ? -.25 * previous : lift * f ** 6
    const grit = (.011 * crust + .0053 * speck + .0016 * fleck + .0014 * lines - .0093)
      * smooth(clamp(t * 6))
    const pit = clamp((speck + .46 * fleck + .5 * crust - 1.575) * 5)
    const scar = top ? 0 : smooth(clamp((.276 - Math.hypot(x + .126, z + .04) + .053 * (stain - .5)) * 6.45))
    const relief = (1 - scar) * (grit + spread * (ribs + .013 * (wash - .5) + step - .007 * pit))
    const hingeWear = smooth(clamp((.145 - Math.hypot(x + .322, z + .079)) * 9))
    const wornSurface = .082 + .016 * (wash - .5) + .008 * (stain - .5) + .006 * (crust - .5)
    q.y = h * t * spread + (top ? 1 : -1) * (.014 + cup + flute * phase * spread + relief * rim)
    if (top && hingeWear) q.y += (wornSurface - q.y) * hingeWear * rim
    if (!top) {
      const plane = -.194 + .003 * (crust - .5)
      q.y = max(plane, q.y + (plane - q.y) * scar)
    }

    // Buff and pewter under the crust, shell-white over the old cap.
    // In the outer folds the algae leave olive films on the high points.
    const green = smooth(clamp((wash + .57 * stain + .32 * crust - .59) * 1.65))
    const blush = clamp(1 - ((x + .146) / .17) ** 2 - ((z - .079) / .168) ** 2)
    const pink = clamp((stain + .29 * speck + .39 * wash + .52 * blush - 1.20) * 3)
    const c = mix(0x565763, 0xbaa78b, .22 + .52 * stain + .24 * crust)
    c.lerp(color(0xd7cdb5), .69 * old)
    c.lerp(mix(0x687343, 0xc3ca92, .6 * speck + .4 * crust), green * (top ? .91 : .38))
    c.lerp(color(0xc2838d), pink * .71)
    c.lerp(color(0xe6dec7), clamp((crust + .52 * speck - .96) * 1.52))
    c.lerp(color(0x31261c), .98 * pit)
    c.lerp(color(0x514331), .41 * hinge * (.53 + .47 * stain))
    c.lerp(mix(0x877761, 0xc7b79e, crust), scar)
    const fresh = smooth(clamp((f - .70) * 3.32)) * (master ? 1 : .58)
    c.lerp(color(outside ? 0xd5dbec : 0xeadebf), fresh * (outside ? .85 : .17 + lift * 18))
    const shade = under ? .93 - spread * (.24 + previous * 20) : .61 + .34 * fleck + .21 * speck + .14 * lines
    c.multiplyScalar(shade * (top ? 1 : .83))
    return m.add(q, c)
  })
}

function flatOyster(lod) {
  const m = surface()
  const n = [16, 35, 70, 302][lod]
  const master = lod === 3
  const edge = Array.from({ length: n }, (_, j) => {
    const a = tau * j / n, x = cos(a), z = sin(a)
    const fold = .56 * cos(a * 12 + 1.16 * sin(a * 3)) + .44 * sin(a * 17 + 2 * sin(a * 4))
    const warp = .021 * sin(a * 3 - .63) + .014 * cos(a * 5) + .009 * sin(a * 7)
      + .012 * fold + .013 * (noise(8 * x, 8 * z) - .5)
    const r = .484 + warp
    const p = v(r * x + .028 * z, 0, r * z * (.985 + .115 * x) + .019 * sin(2 * a))
    const hinge = smooth(clamp((-p.x - .40) * 13))
    p.x += (-.459 - .076 * p.z + .004 * fold - p.x) * hinge
    const serration = master ? .003 * sin(34 * a) + .002 * sin(73 * a) + .002 * grain(j) : 0
    p.lerp(v(-.33, 0, -.074), -.012 * fold - serration)
    const h = (.028 * fold + .012 * sin(5 * a) + .009 * cos(2 * a) + serration) * (.72 + .28 * x) * (1 - .87 * hinge)
    return { a, fold, p, h }
  })
  function valve(top) {
    const layers = (top ? [3, 5, 7, 11] : [2, 3, 5, 9])[lod]
    const hinge = top ? v(-.304, .081, -.073) : v(-.295, -.086, -.055)
    const rows = [[m.add(hinge, color(0xb6ae9a))]]
    const samples = [2, 3, 5, 16][lod]
    let from = front(hinge, edge, 0, layers, top)
    for (let i = 0; i < layers; i++) {
      const to = front(hinge, edge, i + 1, layers, top)
      for (let k = i === 0 ? 1 : 0; k < samples; k++) {
        rows.push(plate(m, k / (samples - 1), from, to, top, i, layers, master))
      }
      from = to
    }
    return rows
  }
  const top = valve(true), bottom = valve(false)
  // A pale, freshly deposited lip overhangs a darker, recessed mantle.
  const lip = side => !lod ? [] : (lod === 1 ? [1] : [0, 1, 2]).map(k =>
    edge.map(({ p, h, a, fold }, j) => {
      const hinge = smooth(clamp((-p.x - .29) * 5))
      const q = p.clone().lerp(v(-.3, 0, -.06), [-.001, .004, .016][k] + .003 * fold)
      q.y = h + side * ([.011, .006, .003][k] + .0011 * sin(a * 19))
      const c = mix([0xc9cde0, 0xb7ab92, 0x855131][k], 0x4b392b, hinge)
      return m.add(q, c.multiplyScalar(.75 + .31 * grain(j + k)))
    }))
  const seam = edge.map(({ p, h }) => m.add(v(p.x * .965, h, p.z * .965), color(0x382924)))
  m.join([...top, ...lip(1), seam, ...lip(-1).reverse(), ...bottom.reverse()])
  if (lod >= 2) {
    const settlers = [[.43, .895, .016], [.46, .874, .012], [.61, .068, .014],
      [.36, .135, .016], [.245, .215, .012], [.52, .155, .011], [.45, .765, .015],
      [.365, .804, .013], [.395, .806, .011], [.287, .727, .012], [.212, .05, .010],
      [.326, .214, .014], [.585, .932, .011], [.61, .925, .009], [.31, .889, .013]]
    for (const [r, a, size] of settlers.slice(0, master ? settlers.length : 3)) {
      // Keep each small coil away from a steep plate break.
      const steps = master ? 16 : 5
      const i = floor(r * top.length / steps) * steps + Math.round(steps * .46)
      const j = Math.round(a * n)
      spiral(m, top, i, j, size, master)
    }
  }
  return m.finish('flat-oyster', .107, .77)
}

export function build(id, detail) {
  const lod = detail === 'master' ? 3 : detail === 'low' ? 0 : detail === 'medium' ? 1 : 2
  if (id === 'horse-mussel') return horseMussel(lod)
  if (id === 'flat-oyster') return flatOyster(lod)
  throw new RangeError('Unknown bivalve ' + id)
}
