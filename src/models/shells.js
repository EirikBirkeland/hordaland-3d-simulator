import * as T from '../../vendor/three/three.module.js'

export const ids = ['limpet', 'common-whelk', 'common-periwinkle', 'dog-whelk']

const { PI, sin, cos, sqrt, max, min, abs, exp, floor } = Math
const tau = 2 * PI
const vec = (x, y, z) => new T.Vector3(x, y, z)
const paint = (a, b, amount) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, amount)))
function noise(i) {
  const x = 3984.19 * sin(i * 139.171 + 0.52)
  return x - floor(x)
}

// Each solid consists of successive closed sections, with a single vertex
// for a rounded end. Keep the very small meshes in local units until the end.
function sculpture() {
  const points = [], colors = [], faces = []
  function point(p, c) {
    colors.push(min(1, c.r), min(1, c.g), min(1, c.b))
    return points.push(p) - 1
  }
  function join(a, b, flip = false) {
    if (flip) [a, b] = [b, a]
    const n = max(a.length, b.length)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n
      if (a.length > 1) faces.push(a[j], b[j % b.length], a[k])
      if (b.length > 1) faces.push(a[k % a.length], b[j], b[k])
    }
  }
  function finish(length, roughness) {
    const center = new T.Box3().setFromPoints(points).getCenter(vec())
    center.y = 0
    const positions = new Float32Array(points.length * 3)
    points.forEach((p, i) => p.sub(center).multiplyScalar(length).toArray(positions, i * 3))
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.BufferAttribute(positions, 3))
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh.setIndex(faces)
    mesh.computeVertexNormals()
    const group = new T.Group()
    group.add(new T.Mesh(mesh, new T.MeshStandardMaterial({ vertexColors: true, roughness, side: T.DoubleSide })))
    return group
  }
  return { point, points, join, finish }
}

const sat = x => min(1, max(0, x))
// Overlapping, warped stains in surface coordinates. Angles use periodic
// arguments so that the discoloration can cross a seam without a straight cut.
function stain(x, y) {
  return .47 * sin(x + 1.3 * sin(y * .97 + .5 * x)) +
    .32 * cos(y + 1.7 * cos(x + .6 * y)) + .21 * sin(2.1 * x - 2.6 * y)
}

// Patella. Pale calcite eroded through the top of the ribs, interrupted
// chestnut rays in the intervening valleys and a scalloped, darkened edge.
function limpet(lod) {
  const m = sculpture()
  const master = lod === 3
  const rays = 19
  const n = rays * [2, 4, 8, 28][lod]
  const steps = [4, 8, 18, 119][lod]
  let ring = [m.point(vec(.177, .714, 0), new T.Color(0xd3cdc0))]
  const shell = [ring]
  for (let i = 1; i <= steps + 1; i++) {
    const r = min(i / steps, 1)
    const next = []
    for (let j = 0; j < n; j++) {
      const a = tau * j / n
      const x = r * cos(a), z = r * sin(a)
      const angle = a + .026 * sin(4 * a) + .038 * sin(7 * a + r * .7) + .017 * cos(11 * a)
      const grain = noise(j + i * n), scuff = stain(18 * x, 18 * z)
      const chips = stain(69 * x + 2 * scuff, 63 * z)
      const phase = rays * a + .24 * sin(9 * a + 2 * r) + .19 * scuff
      const ridge = (.5 + .5 * cos(phase)) ** 1.6
      const shoulder = .72 + .24 * cos(7 * a - .6) + .16 * sin(5 * a + r * 2)
      const ribs = ridge * shoulder * sat((r - .11) * 3)
      const thread = master ? (.009 * cos(2 * phase) + .005 * cos(4 * phase + 2 * r)) * r : 0
      const shellAge = r + .017 * sin(3 * a + 4 * r) + .008 * cos(phase) + .005 * scuff
      const layer = .5 + .5 * cos(42 * shellAge + 1.3 * sin(18 * r))
      const scar = layer ** 6
      const line = master ? (.5 + .5 * sin(187 * shellAge + 6 * layer)) ** 3 : 0
      const rough = master ? .006 * (grain - .5) + .009 * chips : 0
      const lip = i > steps
      const fluting = .077 * ribs + thread + rough
      const radius = r * (.95 + fluting + .017 * cos(4 * a) + .013 * sin(9 * a) - (lip ? .021 : 0))
      const y = lip ? .018 + .009 * scuff : .042 + .672 * (1 - r ** 1.6) +
        r * (.45 * fluting + .019 * scar + .009 * line + .013 * scuff + .01 * sin(3 * a))
      const rust = sat((.52 - .61 * cos(phase + .32) + .32 * sin(8 * a) +
        .33 * scuff + .18 * chips) * (1.14 - .59 * layer)) * sat((r - .19) * 8)
      const chalk = sat((.255 - r + .04 * scuff + .026 * chips) * 21)
      const margin = sat((r - .88 + .027 * scuff) * 11)
      const algae = sat((stain(7 * x, 8 * z) + .34 * chips + .31 * scuff - .48) * 2)
      const c = paint(0xb29a65, 0xe2dbc4, .4 + .35 * ridge + .25 * scuff)
        .lerp(new T.Color(0x7d4123), rust * (.77 + .17 * scuff))
        .lerp(new T.Color(0x382e25), margin * (.25 + .69 * rust))
        .lerp(new T.Color(0x645e2b), algae * .82)
        .lerp(paint(0x847b67, 0xe6decd, .68 + .7 * scuff + .28 * chips), chalk)
        .multiplyScalar(.84 + .19 * ridge + .18 * grain + .12 * chips - .19 * scar - .19 * line)
      if (master && grain + .28 * chips > 1.07) c.multiplyScalar(.36)
      if (lip) c.multiplyScalar(.49)
      next.push(m.point(vec(.177 * (1 - r) + radius * cos(angle), y, radius * sin(angle) * .815), c))
    }
    m.join(next, ring)
    shell.push(next)
    ring = next
  }
  // Fold the mantle in behind the lower shell edge and turn back out to a
  // broad, pale pad. The fringe has alternating long and short projections.
  const folds = [[.893,.039],[.86,.028],[.809,.05],[.781,.071],[.763,.043],
    [.749,.024],[.723,.012],[.68,0],[.57,0],[.41,0],[.21,0]]
  for (let i = 0; i < folds.length; i++) {
    if (!master && i !== 1 && i !== 7) continue
    const [r, h] = folds[i], inner = []
    for (let j = 0; j < n; j++) {
      const a = tau * j / n
      const fringe = (.5 + .5 * cos(107 * a + cos(7 * a))) ** 2 * (.86 + .22 * sin(36 * a))
      const c = i < 4 ? paint(0x392e21, 0xd4b585, fringe) :
        paint(0xb38a58, 0xeddcb9, .68 + .17 * stain(12 * r * cos(a), 9 * r * sin(a)))
      const angle = a + r * (.026 * sin(4 * a) + .038 * sin(7 * a + .7))
      const w = r + (i === 1 ? .042 * fringe : 0)
      inner.push(m.point(vec(w * cos(angle), h - (i < 4 ? .012 * fringe : 0), .815 * w * sin(angle)), c))
    }
    m.join(inner, ring)
    ring = inner
  }
  m.join([m.point(vec(0, 0, 0), new T.Color(0xe3cca4))], ring)

  // A small irregular group of encrusting barnacles, as in the Étretat
  // specimen. Seat each base in the actual sculpted surface.
  if (lod >= 2) {
    const sides = master ? 36 : 9
    for (const [radius, a, w] of [[.49,1.87,.074],[.61,1.89,.067],[.54,1.64,.048],
      [.66,1.73,.035],[.805,4.95,.059],[.868,5.04,.036],[.811,5.075,.03]]) {
      const row = Math.round(radius * steps), col = Math.round(a * n / tau)
      const origin = m.points[shell[row][col]]
      const u = m.points[shell[row+2][col]].clone().sub(m.points[shell[row-2][col]]).normalize()
      const normal = m.points[shell[row][col+4]].clone().sub(m.points[shell[row][col-4]]).cross(u).normalize()
      const v = normal.clone().cross(u)
      let prev
      for (const [h, scale, tone] of [[-.55,1,0x4a3924],[.08,1,0x86704d],[.49,.81,0xb4a074],
        [.69,.63,0xded0ad],[.62,.47,0x594127],[.49,.4,0x37291f],[.57,.34,0xb8a482],[.52,0,0x362a21]]) {
        const loop = []
        for (let k = 0; k < (scale ? sides : 1); k++) {
          const b = tau * k / sides, seam = (.5 + .5 * cos(6 * b + a)) ** 4
          const wt = w * scale * (1 - .15 * seam + .056 * cos(13 * b))
          const p = origin.clone().addScaledVector(u, wt * cos(b)).addScaledVector(v, wt * .85 * sin(b))
            .addScaledVector(normal, w * (h + .11 * scale * cos(3 * b)))
          loop.push(m.point(p, new T.Color(tone).multiplyScalar(.92 - .48 * seam + .19 * noise(row + k))))
        }
        if (prev) m.join(loop, prev)
        prev = loop
      }
    }
  }
  return m.finish(.024, .77)
}

// Relative expansion per turn, spire length, backward lean, siphonal notch,
// nominal shell length, axis height and phase of the aperture.
const form = {
  'common-whelk': [1.535, 2.47, .976, .345, .093, 1.405, -1.00],
  'dog-whelk': [1.815, 1.88, .89, .288, .034, 1.10, -.841],
  'common-periwinkle': [1.99, 1.43, .815, 0, .019, .981, -.818]
}

function snail(id, lod) {
  const m = sculpture()
  const master = lod === 3
  const [expansion, height, lean, notch, length, lift, phase] = form[id]
  const up = sqrt(1 - lean * lean)
  const dark = id === 'common-periwinkle'
  const dog = id === 'dog-whelk'
  const whelk = !dark && !dog
  const z0 = dark ? -.105 : -.09
  // The axial section is fullest above the equator in Nucella, and
  // undercuts the preceding turn. Reserve most samples for the outer face.
  const degrees = [
    [0, 68, 168, 268, 320],
    [0, 37, 72, 119, 198, 258, 277, 300, 332],
    [0,8,16,24,32,40,48,56,64,79,95,130,185,227,252,267,276,286,296,304,312,320,328,336,344,352],
    [...Array.from({length: 65}, (_, j) => j * 1.5), 106, 118, 130, 145, 160, 175, 190, 205, 219, 231,
      ...Array.from({length: 80}, (_, j) => 240 + j * 1.5)]
  ][lod]
  function section(t, lip = 0) {
    const f = expansion ** -t
    const a = tau * t + phase
    return degrees.map((degrees, j) => {
      const b = degrees * PI / 180
      const u = sin(b), v = cos(b)
      const grain = noise(t * 83 + j * 41)
      const cloud = stain(t * 24 + sin(3 * b), 5 * u + 3 * v)
      const dust = stain(t * 91 + .75 * cloud, 21 * u - 11 * v)
      const wave = 11 * a + 1.49 * sin(3 * b + .4) - 1.7 * u + .17 * cloud
      const rib = (.5 + .5 * cos(wave)) ** 1.28
      const cord = (.5 + .5 * cos((dark ? 17 : dog ? 15 : 18) * b + .25 * sin(2 * b) + .09 * cloud)) ** 1.6
      const stria = (.5 + .5 * cos((dark ? 43 : 66) * a + 4 * u + .76 * sin(11 * a) + cloud)) ** 4
      const thread = (.5 + .5 * cos((dark ? 51 : dog ? 43 : 54) * b + .23 * cloud + .28 * sin(4 * b))) ** 2
      const outer = sat(1.37 * v + .11)
      const exposed = sat(4 * f) * outer
      const scar = (.5 + .5 * cos(9 * a + .42 * cos(4 * b) + 1.98 * u + .55 * sin(4 * a))) ** 25
      const relief = dark ? .009 * cord : dog ? .014 * cord :
        .123 * (1 - .5 * f) * rib * sat(.75 + 1.3 * u) + .025 * cord
      const texture = master ? (.009 * thread + .005 * stria + .008 * dust + .005 * (grain - .5)) : 0
      const raised = exposed * (relief + .008 * scar + texture)
      const edge = [1, dog ? 1.034 : 1.014, .96, .83][lip]
      const neck = max(-u, 0) ** 13
      const bulge = dark ? 1 + .032 * u - .074 * u ** 2 :
        dog ? 1 + .22 * u - .19 * max(0, u) ** 2 - .156 * neck :
          1 + .125 * u - .072 * max(0, u) ** 2 - .102 * neck
      const radius = f * (.48 + edge * (.519 * v + raised)) * bulge
      const axial = height * (1 - f) + edge * f * ((dark ? .741 : .836) * u - notch * f * neck)
      const x = up * radius * sin(a) - lean * axial
      const y = lift + lean * radius * sin(a) + up * axial
      const z = radius * cos(a) + z0

      let c
      if (dark) {
        // Fine dark cords below a worn, much smoother brown-violet shoulder.
        const line = (.5 + .5 * cos(17 * b + .1 * cloud)) ** 3
        const band = sat(.68 - .82 * u + .26 * cloud)
        c = paint(0x342e33, 0x917660, .33 + .23 * cloud + .16 * dust + .26 * band)
          .lerp(new T.Color(0x201c22), line * (.34 + .59 * band))
          .lerp(new T.Color(0xcdbca0), scar * (.24 + .22 * dust))
          .lerp(new T.Color(0x79636a), sat(.8 * u - .18 + .25 * cloud))
      } else if (dog) {
        // Paired red-brown spiral bands on the striped morph. Their outer
        // margins thin and break towards the pale siphonal canal.
        const angle = b > PI ? b - tau : b
        const band = angle + .009 * cloud + .008 * dust + .024 * sin(8 * b) + .021 * sin(5 * b)
        const pair = lod < 2 ? sat(.44 + .48 * cos(5 * angle + .1 * cloud)) :
          sat((.29 + .20 * sin(6 * b) + cos(16.1 * band + .16 * sin(4 * b))) * (master ? 4.1 : 1.5))
        const border = (.5 - .5 * cos(32.2 * band + .32 * sin(4 * b))) ** .86
        c = paint(0xdfd6c4, 0xf6f0e4, .62 + .24 * dust + .18 * cloud)
          .lerp(paint(0x44282c, 0xad875d, .56 + .33 * cloud - .69 * border + .31 * dust),
            pair * sat((angle + 1.44) * 4))
          .lerp(new T.Color(0xe3c79f), stria * (.079 + .11 * grain) + .12 * (1 - f))
      } else {
        // Crossed growth lines and raised, sinuous axial folds. Old turns
        // carry more dark deposits while the lip and canal stay pale.
        const rust = .36 + .35 * cloud + .18 * dust + .22 * cos(5 * b + .63 * sin(4 * a))
        c = paint(0xdaa564, 0x80371e, rust)
          .lerp(new T.Color(0xf1dfb8), .29 * rib + .22 * cord)
          .lerp(new T.Color(0x5a4629), sat(.38 - f + .57 * cloud + .27 * dust))
          .lerp(new T.Color(0xf6e5ca), sat(-u * 1.75 - .9) * f)
          .multiplyScalar(.63 + .24 * rib + .24 * cord + .07 * grain)
      }
      const erosion = sat((.22 - f + .13 * cloud + .047 * dust) * 5.5)
      c.lerp(new T.Color(dark ? 0xc6b89f : 0xe6d8b9), erosion)
        .multiplyScalar((.41 + .59 * outer ** .42) * (.93 + .17 * grain + .13 * dust - .18 * scar))
      if (master) {
        const pit = sat((grain + .39 * dust + .22 * cloud - 1.13) * 5)
        c.multiplyScalar(1 + exposed * (.145 * thread - .22 * stria - .61 * pit))
      }
      if (lip) c.set(lip === 3 ? 0x51382c : lip === 2 ? 0xc4a17c : dark ? 0x9c896a : 0xeddcc0)
      return m.point(vec(x, y, z), c)
    })
  }

  // A continuous dextral coil, sampled more densely near the mouth.
  const turns = [[10, 8, 6, 5], [28, 21, 15, 11, 8, 6], [54, 39, 27, 20, 14, 10, 8],
    [244, 158, 101, 70, 46, 32, 20]][lod]
  const count = min(turns.length, dark ? 5 : dog ? 6 : 7)
  const mouth = section(0)
  let previous = mouth
  for (let i = 0; i < count; i++) {
    for (let j = 1; j <= turns[i]; j++) {
      const loop = section(i + j / turns[i])
      m.join(previous, loop)
      previous = loop
    }
  }
  const apex = height * (1 - .76 * expansion ** -count)
  m.join(previous, [m.point(vec(-lean * apex, lift + up * apex, z0),
    new T.Color(dark ? 0xbba687 : 0xd0bea8))])
  previous = mouth
  if (lod) {
    for (const [a, lip] of [[-.009, 1], [-.018, 2], [.028, 3]]) {
      const loop = section(a, lip)
      m.join(loop, previous)
      previous = loop
    }
  }
  m.join([m.point(vec(-.16, lift - .17, .28), new T.Color(0x1b100b))], previous)

  const skin = dark ? 0x69644c : dog ? 0xd2bc99 : 0xd2d0c8
  const shadow = dark ? 0x181a17 : dog ? 0x997856 : 0xaba289
  const tail = dark ? -1.05 : dog ? -1.38 : -2.15
  const front = dark ? .752 : dog ? 1.038 : 1.226
  let sole = [m.point(vec(tail, .052, 0), new T.Color(shadow))]
  // Broad sole with a rounded fore-edge. The softer neck rises behind
  // the head, turning toward the columella to occupy the aperture.
  const profile = [
    [-.989,.064,.046],[-.943,.17,.11],[-.787,.34,.255],[-.59,.45,.47],
    [-.42,.51,.72],[-.19,.578,1.01],[.057,.592,1.067],[.33,.57,.882],
    [.56,.526,.576],[.79,.494,.33],[.93,.395,.192],[.988,.196,.106]
  ]
  const sections = lod >= 2 ? new T.CatmullRomCurve3(profile.map(p => vec(...p))).getPoints(master ? 191 : whelk ? 53 : 27).map(p => p.toArray()) : profile
  for (let i = 0; i < sections.length; i++) {
    if ((!lod && ![2,5,8,10].includes(i)) || (lod === 1 && ![1,2,4,5,7,9,10].includes(i))) continue
    const [s, w, h] = sections[i]
    const loop = []
    const sides = [6,12,whelk ? 34 : 24,128][lod]
    for (let j = 0; j < sides; j++) {
      const angle = tau * j / sides
      const speck = noise(i * 31 + j * 27)
      const v = sin(angle), side = cos(angle), top = max(0, v)
      const rim = exp(-59 * (v + .014) ** 2)
      const neck = exp(-5 * (s + .066) ** 2) * top
      const fold = cos(44 * s + v + 1.6 * sin(7 * s + 2 * side))
      const scallop = sin(15 * s + 3 * side + 1.5 * v)
      const x = s * (s < 0 ? -tail : front) - .145 * neck + .056 * side ** 2 * max(0,s) ** 4
      const y = v >= 0 ? .071 + h * (whelk ? 1.18 : dog ? .875 : .829) * v ** 1.31 :
        .071 * max(0, 1 + 1.45 * v) ** 1.64
      const z = w * (whelk ? 1.26 : dog ? .98 : .87) * side *
          (1 - .21 * top + .033 * scallop + .042 * rim + .009 * fold) + .186 * neck
      const mottling = stain(11 * x + 2 * z, 12 * y + 4 * side) +
        .62 * stain(31 * x + 8 * y, 31 * y - 5 * z) + .36 * (speck - .5)
      const c = paint(shadow, skin, .84 + .13 * speck + .12 * mottling - .22 * neck)
      if (v > -.05) {
        if (whelk) c.lerp(new T.Color(0x181820), sat((mottling - (lod < 2 ? .24 : .451)) * 8) * sat((v + .06) * 8))
        else if (dark) c.lerp(new T.Color(0x242626), .56 + .37 * mottling)
        else c.lerp(new T.Color(0xfff8da), sat((mottling - .46) * 4))
      } else c.lerp(new T.Color(dark ? 0xa99c70 : 0xe5cda1), .57)
      c.lerp(new T.Color(dark ? 0xbca770 : 0xf0dfb2), .36 * rim)
        .multiplyScalar(.86 + .041 * fold + .053 * scallop + .074 * speck - .27 * neck)
      loop.push(m.point(vec(x, y * (1 + .055 * scallop * rim + .015 * fold), z), c))
    }
    m.join(sole, loop)
    sole = loop
  }
  m.join(sole, [m.point(vec(front, .067, 0), new T.Color(skin))])

  if (whelk && lod >= 2) {
    // Horny claw-shaped lid carried on the rear of the foot. Successive
    // amber growth arcs spread out from a dark eccentric nucleus.
    const center = vec(-1.67, .351, .162)
    const normal = vec(-.43, .73, .55).normalize()
    const u = vec(1,.49,.13).normalize(), v = normal.clone().cross(u).normalize()
    const sides = master ? 76 : 22
    const layers = master ? 38 : 6
    let base = [m.point(center.clone().addScaledVector(normal, .1), new T.Color(0x654123))]
    for (let i = 1; i <= layers + 2; i++) {
      const r = min(1, i/layers), loop = []
      for (let j = 0; j < sides; j++) {
        const a = tau * j / sides
        const arcs = (.5 + .5 * cos(54*r + 2 * sin(a) + cos(4*a))) ** 2
        const h = i > layers ? -.046 * (i - layers) : .10 * (1 - r*r) + .008 * arcs
        const p = center.clone().addScaledVector(u, .314 * r * (cos(a) - .23))
          .addScaledVector(v, .246 * r * sin(a) * (1 - .24 * cos(a))).addScaledVector(normal, h)
        const c = paint(0x613f20, 0xd1b272, .15 + .26 * arcs + .34 * r + .15 * noise(i + 32*j))
        if (i >= layers) c.lerp(new T.Color(0xdac49c), .7)
        loop.push(m.point(p,c))
      }
      m.join(base, loop)
      base = loop
    }
    m.join(base,[m.point(center.clone().addScaledVector(normal,-.18),new T.Color(0x634327))])
  }

  function tube(path, sides, kind = '', steps = 1) {
    const inside = kind === 'siphon'
    if (!master) steps = lod === 2 && steps > 1 ? (kind === 'feeler' ? 5 : 2) : 1
    if (steps > 1) {
      const curve = new T.CatmullRomCurve3(path.map(p => vec(...p)))
      const span = path.length - 1
      path = curve.getPoints(span * steps).map((p, i) => {
        const start = min(span - 1, floor(i / steps))
        const u = i / steps - start
        const a = path[start], b = path[start + 1]
        const r = a[3] * (1 - u) + b[3] * u
        return [...p.toArray(), r, paint(a[4], b[4], u)]
      })
    }
    const line = path.map(([x, y, z]) => vec(x, y, z))
    let prev
    for (let i = 0; i < path.length; i++) {
      const tangent = line[min(i + 1, line.length - 1)].clone().sub(line[max(0, i - 1)]).normalize()
      const u = tangent.clone().cross(vec(0, 0, 1)).normalize()
      const v = u.clone().cross(tangent)
      const [, , , r, color] = path[i]
      const t = i / (path.length - 1)
      const loop = []
      for (let j = 0; j < (r ? sides : 1); j++) {
        const a = tau * j / sides
        const fleck = master ? noise(i + j * 732) : .5
        const grain = stain(17 * t + 2 * sin(a), 3 * cos(a) + 1.9 * sin(3 * a))
        const furrow = (.5 + .5 * cos(a - 1.17 - 1.02 * t)) ** 20
        const stretch = inside ? 1 - .24 * furrow + .086 * cos(2 * a + 2 * t) : 1
        const flatten = kind === 'head' ? (dark ? .81 : .67) : kind === 'feeler' && dark ? .67 : 1
        const s = r * stretch * (1 + .023 * grain + .018 * (fleck - .5))
        const p = line[i].clone().addScaledVector(u, flatten * s * cos(a)).addScaledVector(v, s * sin(a))
        const c = new T.Color(color)
        if (kind === 'feeler' && dark) {
          const band = sat(.34 + 1.2 * cos(13.3 * PI * t + .75 * sin(a) + .27 * grain))
          c.lerp(new T.Color(0x141611), .93 * band)
        } else if (kind && whelk) {
          if (inside) {
            c.lerp(new T.Color(0xe3dbbd), sat((grain + .28 * sin(3 * a) - .25) * 5))
          } else {
            const shade = kind === 'feeler' ? .14 : .41
            c.lerp(new T.Color(0x13151a), sat((grain + .16 * fleck - shade) * 7))
          }
        }
        if (inside) c.multiplyScalar(1 - .59 * furrow)
        loop.push(m.point(p, c.multiplyScalar(.81 + .095 * sin(a) + fleck * .22)))
      }
      if (prev) m.join(prev, loop)
      prev = loop
    }
    if (inside) {
      const center = line.at(-1)
      if (lod >= 2) {
        const dir = center.clone().sub(line.at(-2)).normalize()
        const rim = prev
        for (const [d, radius, c] of [
          [.009, .86, whelk ? 0xc9c0a3 : 0xe5c390],
          [-.003, .68, whelk ? 0x665f50 : 0x94734b], [-.057, .59, 0x2f2018]
        ]) {
          const edge = rim.map(k => m.point(m.points[k].clone().sub(center).multiplyScalar(radius).add(center).addScaledVector(dir, d), new T.Color(c)))
          m.join(prev, edge)
          prev = edge
        }
        m.join(prev, [m.point(center.clone().addScaledVector(dir, -.075), new T.Color(0x19110c))])
      } else m.join(prev, [m.point(line.at(-2).clone(), new T.Color(0x19110c))])
    }
  }

  const tip = dark ? 0xc4b291 : dog ? 0xf4daa0 : 0xe4dfcb
  const snout = dark ? front + .213 : dog ? front + .11 : front + .067
  const head = [[front * .41, .34, 0, .223, shadow], [front * .815, .313, 0, .258, skin],
    [snout - .106, .232, 0, .183, skin], [snout, .13, 0, 0, shadow]]
  if (lod >= 2) head.splice(3, 0, [snout - .04, .169, 0, .143, skin],
    [snout, .127, 0, .108, tip], [snout + .008, .121, 0, .046, shadow])
  tube(head, [5, 8, 15, 42][lod], 'head', 8)

  for (const s of [-1, 1]) {
    const reach = dark ? .55 : dog ? .42 : .49
    const feeler = [[front * .68, .308, s * .092, .119, shadow],
      [front - .015, .38, s * .243, .068, dark ? tip : skin],
      [front + .42 * reach, .421 + s * .037, s * .386, .046, tip],
      [front + .78 * reach, .398 + s * .078, s * .534, .024, tip],
      [front + reach, .42 + s * .105, s * .621, 0, tip]]
    if (!lod) feeler.splice(2,2)
    tube(feeler, [4, 6, 9, 24][lod], 'feeler', 14)
    if (lod >= 2) {
      tube([[front - .124, .336, s * .175, .086, skin], [front - .036, .39, s * .253, .055, skin],
        [front - .009, .404, s * .279, .041, tip], [front + .009, .414, s * .304, 0, shadow]], master ? 20 : 9, '', 4)
      tube([[front - .035, .417, s * .3, 0, shadow], [front - .022, .417, s * .3, .021, 0x281f18],
        [front - .008, .417, s * .3, .027, 0x130f0c], [front + .009, .417, s * .3, .017, 0x0a0807],
        [front + .017, .417, s * .3, 0, 0x181311]], master ? 18 : 8, '', 3)
    } else if (lod) tube([[front - .048, .402, s * .284, 0, shadow], [front, .414, s * .295, .034, 0x12100c],
      [front + .024, .417, s * .306, 0, 0x080706]], 7)
  }
  if (!dark) {
    // A curled, folded siphon emerging from each shell's own canal.
    const siphon = dog ? [
      [.547,.342,.086,.113,shadow],[.773,.358,.096,.094,skin],
      [.93,.391,.137,.082,skin],[1.053,.455,.188,.073,skin],
      [1.119,.567,.215,.062,tip],[1.15,.658,.226,.063,skin]
    ] : [
      [.546,.59,.084,.153,shadow],[.818,.709,.078,.136,0x232120],
      [1.021,.819,.088,.118,0x121419],[1.25,.857,.14,.106,0x18191d],
      [1.451,.953,.177,.093,0x111318],[1.568,1.087,.185,.081,0x17171d],
      [1.651,1.159,.179,.079,0x363535]
    ]
    if (!lod) siphon.splice(1, siphon.length - 2)
    tube(siphon, [5, 8, 16, 44][lod], 'siphon', 14)
  }
  return m.finish(length / (height + (dark ? .741 : .836) + notch), dark ? .48 : .68)
}

export function build(id, detail = 'high') {
  const lod = detail === 'master' ? 3 : detail === 'high' ? 2 : detail === 'medium' ? 1 : 0
  const group = id === 'limpet' ? limpet(lod) : snail(id, lod)
  group.userData.size = id === 'limpet' ? .048 : form[id][4]
  return group
}
