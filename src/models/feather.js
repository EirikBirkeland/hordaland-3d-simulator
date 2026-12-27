import * as T from '../../vendor/three/three.module.js'

export const ids = ['brittle-star', 'feather-star']

const { PI, sin, cos, abs, min, max, floor } = Math
const TAU = PI * 2
const V = (x, y, z) => new T.Vector3(x, y, z)
const radial = (a, r, y) => V(cos(a) * r, y, sin(a) * r)
const tint = (c, k = 1) => new T.Color(c).multiplyScalar(k)
const mix = (a, b, k) => tint(a).lerp(tint(b), k)
const grain = k => {
  const s = sin(k * 73.47 + 1.4) * 43758.5
  return s - floor(s)
}

// Work in millimetres. The positive normal of a ring faces the growing tip.
function surface() {
  const positions = [], colors = [], indices = []
  function vertex(p, c) {
    positions.push(p.x, p.y, p.z)
    colors.push(min(1, c.r), min(1, c.g), min(1, c.b))
    return positions.length / 3 - 1
  }
  function join(a, b) {
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      indices.push(a[j], a[k], b[k], a[j], b[k], b[j])
    }
  }
  function cap(loop, tip, reverse = false) {
    for (let j = 0; j < loop.length; j++) {
      const a = loop[j], b = loop[(j + 1) % loop.length]
      if (reverse) indices.push(b, a, tip)
      else indices.push(a, b, tip)
    }
  }
  function ring(p, u, v, r, sides, color, shape) {
    const loop = []
    for (let i = 0; i < sides; i++) {
      const phi = TAU * i / sides
      const radius = shape ? shape(phi) * r : r
      const q = p.clone().addScaledVector(u, cos(phi) * radius).addScaledVector(v, sin(phi) * radius)
      loop.push(vertex(q, typeof color === 'function' ? color(phi) : color))
    }
    return loop
  }
  // Embed each spine in its plate. A second, offset ring gives short
  // appendages such as the tube feet a bend.
  function spine(p, tip, r, base, apex, bend, sides = 3) {
    const d = tip.clone().sub(p).normalize()
    const u = V(0, 0, 0).crossVectors(d, abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize()
    const v = d.clone().cross(u)
    let loop = ring(p, u, v, r, sides, base)
    if (bend) {
      const middle = p.clone().lerp(tip, 0.55).add(bend)
      const neck = ring(middle, u, v, r * 0.65, sides, mix(base, apex, 0.27))
      join(loop, neck)
      loop = neck
    }
    cap(loop, vertex(tip, apex))
  }
  function finish(id, size) {
    let y0 = Infinity
    for (let j = 1; j < positions.length; j += 3) y0 = min(y0, positions[j])
    for (let j = 1; j < positions.length; j += 3) positions[j] -= y0
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    geometry.scale(0.001, 0.001, 0.001)
    geometry.computeVertexNormals()
    const group = new T.Group()
    group.name = id
    group.userData.size = size
    const material = new T.MeshStandardMaterial({
      vertexColors: true, roughness: id === 'brittle-star' ? 0.54 : 0.62, side: T.DoubleSide
    })
    group.add(new T.Mesh(geometry, material))
    return group
  }
  return { vertex, join, cap, ring, spine, finish }
}

// Integrate the heading with fixed steps, independent of the number of
// rendered joints. All levels share the same posture, including curled tips.
function armPath(start, length, heading, height) {
  const path = [start]
  for (let i = 1; i <= 96; i++) {
    const [yaw, pitch] = heading((i - 0.5) / 96)
    const p = path[i - 1].clone().addScaledVector(radial(yaw, cos(pitch), sin(pitch)), length / 96)
    if (height) p.y = height(i / 96)
    path.push(p)
  }
  return t => {
    const i = min(95, floor(t * 96))
    const p = path[i].clone().lerp(path[i + 1], t * 96 - i)
    const [yaw, pitch] = heading(t)
    const side = radial(yaw + PI / 2, 1, 0)
    const along = radial(yaw, cos(pitch), sin(pitch))
    const up = side.clone().cross(along)
    return { p, along, side, up }
  }
}

// The aboral disc has five pairs of bare, wedge-shaped radial shields.
// Short branched spinelets fill the channels between them.
function brittleDisc(mesh, lod) {
  const master = lod === 3
  const count = [10, 20, 70, 160][lod]
  const profile = [
    [[7.7, 1.2], [7.9, 5.5]],
    [[7.3, 0.8], [8.1, 4.1], [7.2, 5.9], [3.7, 6.4]],
    [[5.4, 0.25], [7.5, 0.8], [8.2, 3.4], [8.1, 4.9],
      [7.1, 5.7], [5.9, 6.1], [4.4, 6.4], [2.7, 6.5], [1.4, 6.6]],
    [[1.9, 0.44], [2.4, 0.54], [3.5, 0.33], [4.2, 0.41], [5.4, 0.28], [6.3, 0.43], [7.5, 0.8], [8, 1.8],
      [8.2, 3.4], [8.1, 4.9], [7.8, 5.3], [7.1, 5.7], [6.4, 5.96], [5.9, 6.1],
      [5, 6.32], [4.4, 6.4], [3.6, 6.46], [2.7, 6.5], [2, 6.57], [1.4, 6.6], [0.76, 6.61]]
  ][lod]
  let last
  for (const [radius, y] of profile) {
    const loop = []
    for (let j = 0; j < count; j++) {
      const k = j + y * 26
      const a = -TAU * (j + 0.32 * (grain(k + 8) - 0.5)) / count
      const r = radius * (1 + 0.038 * cos(5 * a) + 0.014 * grain(k))
      const p = radial(a, r, y + min(0.19, 0.047 * r) * grain(k + 1))
      const offset = Math.acos(cos(5 * a)) / 5
      const edge = min(0.395, 0.13 + (radius - 3.3) * 0.087) + 0.025 * sin(8 * a + 0.81 * radius)
      const smooth = r > 3 && y >= 4.9 && offset < edge
      const seam = smooth && offset < (master ? 0.052 : 0.087)
      const fleck = grain(k + 22)
      let c = mix(0x6e261f, 0xd37244, fleck ** 2)
      if (smooth) {
        const bulge = max(0, sin(PI * offset / edge))
        const shoulder = max(0, min(1, (radius - 5.83) / 1.72))
        const ridge = 0.41 * bulge + 0.33 * shoulder
        p.y += seam ? -0.085 : ridge
        c = seam ? mix(0xe69a64, 0xfff7d9, fleck) :
          mix(0x410d09, 0xe8440c, bulge ** 2 * (0.71 + fleck * 0.29)).lerp(tint(0xfbaf76), shoulder * 0.78)
        // Speckled margins frame the smooth areas of the shields.
        if (master && (seam || offset > edge - 0.052 || radius > 7.2)) {
          if (fleck > 0.66) c.lerp(tint(0x781f17), 0.73)
          const d = radial(a, 0.14 * shoulder, 0.19 + 0.17 * grain(k))
          mesh.spine(p.clone().addScaledVector(d, -0.36), p.clone().add(d), 0.11,
            c, mix(0x9c3517, 0xffdda9, fleck), null, 5)
        }
      } else if (y < 3) {
        const oralPlate = max(0, cos(10 * a))
        c = mix(0x8f4a30, 0xf4c996, 0.35 * fleck + 0.54 * oralPlate)
        p.y -= 0.12 * oralPlate
        if (master && radius >= 4.2 && y < 1.3 && offset > 0.23 && grain(k + 4) > 0.31) {
          const q = p.clone().add(radial(a, 0.19 * fleck, 0.09))
          mesh.spine(q, q.clone().add(radial(a, 0.18 + 0.19 * grain(k), -0.21 - fleck * 0.17)),
            0.12, c, tint(0xf6c698), null, 4)
        }
      } else if (r > 6.5) c.lerp(tint(0x91a498), 0.27 + 0.52 * grain(k))
      loop.push(mesh.vertex(p, c))
      if (lod < 2 || smooth || y < 1.5 || grain(k + 4) > min(0.72, r / 6.3)) continue
      // Scatter the short tufts across each patch to avoid concentric rows.
      if (r < 6.3 && y > 5.6) p.add(radial(k * 32.4, 0.39 * grain(57 + k), -0.08))
      const d = radial(a + 0.97 * sin(k), 0.04 * r + 0.44 * grain(k), y < 4 ? 0.06 : 0.36 + grain(k) * 0.86)
      const q = p.clone().addScaledVector(d, -0.24)
      const tip = p.clone().add(d)
      const apex = mix(0xc16c45, 0xffedd0, grain(k + 5) ** 2)
      const width = 0.096 + 0.067 * grain(k + 9)
      if (master) {
        mesh.spine(q, tip, width, c, apex, V(0, 0.04, 0), 4)
        for (const sign of [-1, 1]) {
          const fork = p.clone().addScaledVector(d, 0.49)
          const end = tip.clone().addScaledVector(d, -0.12).add(radial(a + PI / 2, width * sign, 0))
          mesh.spine(fork, end, width * 0.55, c, apex)
        }
      } else mesh.spine(q, tip, width * 1.65, c, apex)
    }
    if (last) mesh.join(last, loop)
    else mesh.cap(loop, mesh.vertex(V(0, master ? 1.6 : 0, 0), tint(master ? 0x271625 : 0x9c726a)), true)
    last = loop
  }
  mesh.cap(last, mesh.vertex(V(0, 6.6, 0), tint(0xb15126)))
  if (master) {
    // Five oral jaws on the underside, with a fringe of tooth papillae.
    for (let j = 0; j < 5; j++) {
      const a = (j + 0.5) * TAU / 5
      const base = radial(a, 4.24, 1.55)
      const end = radial(a, 0.81, 0.43)
      mesh.spine(base, end, 1.14, tint(0xa26444), tint(0xffdda6), V(0, -0.36, 0), 12)
      for (let b = -3; b <= 3; b++) {
        const p = radial(a + b * 0.112, 1.78 + abs(b) * 0.094, 0.42)
        const tip = radial(a + b * 0.14, 1.12 + abs(b) * 0.087, 0.015 + 0.09 * grain(j * 5 + b))
        mesh.spine(p, tip, 0.148, tint(0xce9a71), tint(0xffeecc), V(0, -0.13, 0), 6)
      }
      for (const side of [-1, 1]) {
        const angle = a + side * 0.48
        for (let i = 0; i < 2; i++) {
          const p = radial(angle, 2.35 + i, 0.74)
          const tip = radial(angle + 0.07 * side, 1.94 + i * 0.8, 0.01)
          mesh.spine(p, tip, 0.168, tint(0xc58263), tint(0xf8dfbb), V(0, -0.19, 0), 6)
        }
      }
    }
  }
}

// The long spines have a short porcelain collar, a granular, almost parallel
// sided shaft, small teeth and a blunt termination. The lower spines are finer.
function thorn(mesh, start, end, radius, base, shaft, key, fine) {
  const axis = end.clone().sub(start).normalize()
  const u = axis.clone().cross(abs(axis.y) > 0.85 ? V(1, 0, 0) : V(0, 1, 0)).normalize()
  const v = axis.clone().cross(u)
  const point = t => start.clone().lerp(end, t).addScaledVector(v, radius * sin(PI * t) * sin(key) * 0.47)
  const n = fine ? 4 : 5
  let last
  for (const [t, r] of [[0, 0.95], [0.18, 1.32], [0.29, 0.78], [0.935, fine ? 0.37 : 0.62]]) {
    const pigment = t < 0.2 ? mix(base, 0xfff2d7, t * 4.9) : mix(shaft, 0xf6bd89, (t - 0.29) * 0.29)
    const loop = mesh.ring(point(t), u, v, radius * r, n, phi =>
      mix(pigment, 0xfff5e0, max(0, cos(phi + key)) ** 3 * 0.24).multiplyScalar(0.47 + grain(key + t + phi) * 0.63))
    if (last) mesh.join(last, loop)
    last = loop
  }
  mesh.cap(last, mesh.vertex(end, mix(shaft, 0xffdeb9, 0.37)))
  for (let j = 0; j < (fine ? 2 : 5); j++) {
    const t = 0.37 + j * (fine ? 0.29 : 0.12)
    const a = key + 2.66 * j
    const p = point(t).addScaledVector(u, radius * cos(a) * 0.28).addScaledVector(v, radius * sin(a) * 0.28)
    const tip = p.clone().addScaledVector(axis, radius * (0.76 + grain(key + j) * 0.52))
      .addScaledVector(u, radius * cos(a) * 0.58).addScaledVector(v, radius * sin(a) * 0.58)
    mesh.spine(p, tip, radius * 0.235, shaft, mix(shaft, 0xffebd1, 0.64))
  }
}

function brittle(lod) {
  const mesh = surface()
  const master = lod === 3
  brittleDisc(mesh, lod)
  const rows = [12, 20, 84, 224][lod], sides = [3, 5, 8, 18][lod]
  const steps = [2, 2, 2, 4][lod]
  for (let arm = 0; arm < 5; arm++) {
    const a = arm * TAU / 5
    const phase = [0.2, 3.7, 1.8, 5.1, 2.7][arm]
    const turn = [3.34, -1.26, -2.2, 0.84, 2.17][arm]
    const wave = [0.56, 0.76, 0.48, 0.36, 0.63][arm]
    const width = t => 0.16 + 1.76 * (1 - t) ** 0.75
    const height = t => width(t) + 0.35 + 0.28 * sin(t * 12 + phase) + 0.98 * max(0, 1 - t * 21) ** 2
      + [1.2, 0.75, 4.1, 12, 0.45][arm] * t ** 3
    const heading = t => [a + wave * sin(phase + t * (9 + arm)) * min(1, t * 5)
      + turn * t ** 4 + 0.12 * sin(20 * t), Math.atan((height(min(t + 0.01, 1)) - height(max(0, t - 0.01))) / 1.6)]
    const path = armPath(radial(a, 6, height(0)), 78 + 5 * grain(arm), heading, height)
    let last
    for (let i = 0; i < rows; i++) {
      const t = lod >= 2 ? 1 - (1 - i / rows) ** 1.26 : i / rows
      const { p, along, side, up } = path(t)
      const key = i + 331 * arm
      const joint = floor(i / steps)
      const band = (0.5 + 0.5 * sin(45 * t + phase + 1.28 * sin(t * 11 + phase))) ** 3
      const notch = lod >= 2 && !(i % steps)
      const r = width(t)
      const radius = r * (notch ? 0.88 : i % steps === 2 ? 1.06 : 1)
      const loop = []
      // Rake the dorsal seams into shallow V shapes. A central keel runs
      // down the tiles, between contrasting pairs of lateral plates.
      for (let j = 0; j < sides; j++) {
        const phi = TAU * j / sides
        const v = cos(phi), w = sin(phi)
        const dorsal = max(0, v)
        const keel = dorsal ** 30
        const tile = 1 + 0.085 * keel - 0.075 * sin(2 * phi) ** 2
        const q = p.clone().addScaledVector(up, v * tile * radius).addScaledVector(side, w * tile * radius)
        if (lod >= 2) q.addScaledVector(along, r * (0.28 * dorsal ** 4 - 0.1 * v ** 2))
        const speck = grain(j + 39 * joint + arm)
        const c = mix(0x352420, 0xd73a0d, band).lerp(tint(0xdaac75), 0.19 * speck)
        if (v > 0.72) c.lerp(tint(0xffe4be), (0.11 + keel * 0.54) * (1 - 0.64 * band))
        else if (v < -0.51) c.lerp(tint(0xffd594), 0.63)
        else c.lerp(tint(0xe4ddc1), 0.21 * (1 - band))
        if (notch) c.multiplyScalar(0.29)
        if (master && i % steps === 3 && v > 0.64) c.lerp(tint(0xffebcd), 0.54)
        loop.push(mesh.vertex(q, c.multiplyScalar(0.7 + 0.42 * grain(key * 3.47 + j))))
      }
      if (last) mesh.join(last, loop)
      last = loop
      if (i % steps !== floor(steps / 2) || t < 0.034) continue
      const n = [1, 2, 5, 7][lod]
      for (const sign of [-1, 1]) {
        for (let j = 0; j < n; j++) {
          const seed = key * 17 + sign * (j + 1)
          const f = n > 1 ? j / (n - 1) : 0.45
          const angle = -0.35 + 1.53 * f + 0.062 * sin(seed)
          const across = side.clone().multiplyScalar(sign * cos(angle)).addScaledVector(up, sin(angle))
          const origin = p.clone().addScaledVector(across, r * 0.81).addScaledVector(along, r * (0.24 - 0.45 * f))
          const spread = 0.53 + 0.55 * sin(PI * f)
          const len = (2.02 + 0.52 * grain(seed)) * r ** 0.91 * spread
          const tip = origin.clone().addScaledVector(across, len)
            .addScaledVector(along, (0.34 - f * 0.54 + 0.19 * sin(seed + 16)) * len)
          const base = mix(0xc9a37f, 0xfa7134, band)
          const shaft = mix(0x875b47, 0xe89e65, 0.43 * grain(seed + 21) + 0.32 * band)
            .lerp(tint(0xcecbc1), grain(seed + 3) ** 3 * 0.66)
          if (master) thorn(mesh, origin, tip, (0.076 + spread * 0.091) * r ** 0.73, base, shaft, seed, f < 0.3 || f > 0.82)
          else mesh.spine(origin, tip, [0.49, 0.33, 0.23][lod] * r ** 0.71, tint(0xffe7c5), shaft, null, 3)
        }
        if (master) {
          const p0 = p.clone().addScaledVector(side, sign * r * 0.72).addScaledVector(up, -r * 0.43)
          const foot = p0.clone().addScaledVector(side, sign * r * (0.93 + grain(key) * 1.14)).addScaledVector(up, -0.53 * r)
          const arc = along.clone().multiplyScalar(r * 0.34).addScaledVector(up, 0.16 * r)
          mesh.spine(p0, foot, 0.106 * r, tint(0xc58263), tint(0xacc9cb), arc, 4)
        }
      }
    }
    mesh.cap(last, mesh.vertex(path(1).p, tint(0xf0c391)))
  }
  return mesh.finish('brittle-star', 0.16)
}

function featherBase(mesh, lod) {
  const master = lod === 3
  const count = [6, 14, 50, 60][lod]
  const segments = [2, 4, 8, 30][lod]
  // Fifteen articulated red and ivory segments on each mature cirrus. The
  // outer whorl arches over the shorter, more tightly curled inner hooks.
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996323
    const tier = 1 - j / count
    const reach = 4.1 + 6.5 * tier + 2.1 * grain(j + 27)
    const y0 = 8.6 + 3.1 * tier
    const swing = 0.38 * sin(j * 54.3)
    const grip = grain(j + 53)
    const point = t => radial(a + swing * t * t, 1.96 + 1.26 * tier + reach * sin((2.08 + grip * 0.39) * t),
      y0 * (1 - t) ** 1.51 + 0.49 + 1.12 * sin(5 * t) * t + (1.3 + 1.65 * grip) * t ** 7)
    let last
    for (let i = 0; i < segments; i++) {
      const t = i / segments, p = point(t)
      const along = point(t + 0.5 / segments).sub(point(max(0, t - 0.5 / segments))).normalize()
      const side = radial(a + swing * t * t + PI / 2, 1, 0)
      const up = side.clone().cross(along).normalize()
      const ringRadius = [1.5, 1.1, 0.66, 0.53][lod] * (1 - 0.56 * t ** 2.5) * (master && !(i % 2) ? 0.79 : 1)
      const pale = master ? i % 2 === 1 : i % 2 === 0
      const loop = mesh.ring(p, up, along.clone().cross(up), ringRadius, master ? 6 : 3,
        phi => mix(0x881417, 0xd3291c, grain(j + phi)).lerp(tint(0xffdebf),
          pale ? 0.084 + 0.56 * max(0, cos(phi + j)) : 0).multiplyScalar(pale ? 1 : 0.67))
      if (last) mesh.join(last, loop)
      last = loop
    }
    mesh.cap(last, mesh.vertex(point(1), tint(0xffce91)))
    if (master) {
      const root = point(0.92)
      mesh.spine(root, root.clone().add(radial(a + swing, -0.72, 0.81)), 0.19,
        tint(0xb14a31), tint(0xffe7bc), radial(a, -0.15, -0.12), 5)
    }
  }
  const profile = master ? [[2.3, 8], [3.8, 9.25], [5.3, 11], [5.75, 12.4], [5.7, 13.5], [4.5, 14.15],
    [3.2, 14.4], [2.4, 14.53], [1.21, 14.58], [0.94, 14.27]] :
    lod ? [[2.3, 8], [5.3, 11], [5.7, 13.5], [3.2, 14.4]] : [[5.4, 10], [5.3, 13.5]]
  let last
  for (const [r, y] of profile) {
    const loop = []
    const n = [5, 10, 25, 80][lod]
    for (let j = 0; j < n; j++) {
      const a = TAU * j / n
      const g = (0.5 + 0.5 * cos(5 * (a - 0.5 * (1 - r / 5) ** 2))) ** 6
      const q = radial(-a, r * (1 + 0.05 * cos(5 * a)), y - (y > 13 ? 0.29 * g : 0))
      const c = mix(0x8a1618, 0xd74331, grain(a + r)).lerp(tint(0xffe7c4), 0.43 * max(0, sin(a * 5)))
      loop.push(mesh.vertex(q, c.multiplyScalar(1 - 0.79 * g)))
    }
    if (last) mesh.join(last, loop)
    else mesh.cap(loop, mesh.vertex(V(0, 7.5, 0), tint(0x771c20)), true)
    last = loop
  }
  mesh.cap(last, mesh.vertex(V(0, 13.8, 0), tint(0x451015)))
  if (master) {
    // Food grooves continue from the paired arm bases across the tegmen.
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 13; i++) {
        const t = i / 12
        for (const side of [-1, 1]) {
          const a = j * TAU / 5 + side * (0.16 + t ** 4 * 0.19)
          const p = radial(a - 0.31 * (1 - t) ** 2, 1.1 + 3.9 * t, 14.2 - t ** 3 * 0.83)
          const tip = p.clone().add(radial(a + PI / 2, 0.24 * side, 0.55 + grain(i + a) * 0.48))
          mesh.spine(p, tip, 0.146, tint(0xd54a26), tint(0xffcf83), null, 5)
        }
      }
    }
  }
}

const clamp = v => min(1, max(0, v))

// Pinnules thicken at the proximal reproductive joints, then narrow
// abruptly into a filament. The oral edges carry two rows of tube feet.
function pinnule(mesh, p, tip, curve, up, radius, base, apex, seed, fertility, master) {
  const delta = tip.clone().sub(p)
  const segments = master ? 5 + floor(delta.length() * 0.42) : 3
  const shaft = t => p.clone().addScaledVector(delta, t).addScaledVector(curve, 4 * t * (1 - t))
  const boundary = 0.36 + 0.48 * grain(seed + 130)
  let last
  for (let i = 0; i < segments; i++) {
    const t = 1 - (1 - i / segments) ** 1.26
    const center = shaft(t)
    const axis = delta.clone().addScaledVector(curve, 4 - 8 * t).normalize()
    const side = axis.clone().cross(up).normalize()
    const normal = side.clone().cross(axis)
    const bulb = 1 + fertility * 0.56 * max(0, sin(TAU * min(t, 0.5)))
    const r = radius * (1 - 0.87 * t ** 1.34) * (i % 2 ? 1.04 : 0.92)
    const c = mix(base, apex, clamp(6 * (t - boundary) + 0.5)).multiplyScalar(i % 2 ? 1.04 : 0.78)
    const loop = mesh.ring(center, normal.clone().multiplyScalar(bulb), side, r, master ? 6 : 3, phi => {
      if (master && cos(phi) > 0.96) return c.clone().multiplyScalar(0.53)
      if (i % 2 && grain(seed + phi + i) > 0.59) return mix(c, 0xffbb80, 0.19)
      return c
    }, phi => master && cos(phi) > 0.96 ? 0.64 : 1)
    if (last) mesh.join(last, loop)
    last = loop
    if (!master || !i) continue
    for (const sign of [-1, 1]) {
      const k = i * 31 + sign * 7 + seed
      const root = center.clone().addScaledVector(normal, 0.34 * r).addScaledVector(side, sign * r * 0.45)
      const end = root.clone().addScaledVector(normal, r * (0.91 + 1.06 * grain(k)))
        .addScaledVector(side, sign * r * (0.41 + 0.66 * grain(k + 3))).addScaledVector(axis, 0.67 * r)
      mesh.spine(root, end, r * 0.135, c, mix(c, 0xffddad, 0.53))
    }
  }
  mesh.cap(last, mesh.vertex(tip, apex))
}

// Individual arm pitches, in radians, sampled at successive quarter lengths.
// Some tips turn back into the feeding current while others run low over rock.
const pitches = [
  [0.36, 0.42, 0.1, -0.22, 0.8], [0.64, 0.63, 0.12, 0.42, 2.65],
  [0.45, 0.08, -0.22, 0.16, 0.18], [0.58, 0.32, 0.92, 1.15, 2.97],
  [0.91, 0.57, 0.38, -0.32, -0.93], [0.37, 0.14, 0.3, 0.1, 0.2],
  [0.59, 1.23, 0.8, 1.34, 2.49], [0.22, 0.63, 0.26, -0.31, 0.03],
  [0.55, 0.12, -0.04, 0.04, 1.56], [0.72, 0.53, 0.27, 0.79, 3.6]
]
function pitchAt(arm, t) {
  const values = pitches[arm], j = min(3, floor(t * 4)), s = t * 4 - j
  const a = values[j], b = values[j + 1]
  const start = (b - values[max(0, j - 1)]) * 0.5
  const end = (values[min(4, j + 2)] - a) * 0.5
  return a + (b - a) * s * s * (3 - 2 * s) + s * (1 - s) * (start * (1 - s) - end * s)
}

function feather(lod) {
  const mesh = surface()
  const master = lod === 3
  featherBase(mesh, lod)
  const rows = [7, 14, 49, 190][lod], sides = [3, 4, 6, 12][lod]
  const plumes = [12, 34, 68, 90][lod]
  for (let arm = 0; arm < 10; arm++) {
    const root = floor(arm / 2) * TAU / 5
    const sign = arm % 2 ? 1 : -1
    const a = root + PI / 10 * sign
    const phase = arm * 3.87
    const heading = t => [a + 0.29 * sin(phase + t * 7.3) * min(1, t * 4.7) +
      sin(phase + 0.043) * 0.74 * t ** 3 + 0.12 * sin(14.4 * t - phase), pitchAt(arm, t)]
    const start = radial(root, 3.7, 12.6).addScaledVector(radial(root + PI / 2, 1, 0), sign * 0.68)
    const path = armPath(start, 86 + 13 * grain(arm + 7), heading)
    // Twist both the groove and its attached pinnules as a single structure.
    const frame = t => {
      const { p, along, up, side } = path(t)
      const roll = 0.58 * sin(phase + 6.2 * t) + 0.34 * sin(phase * 4 + 11 * t) + sign * 0.8 * t ** 3
      up.applyAxisAngle(along, -roll)
      side.applyAxisAngle(along, -roll)
      return { p, along, up, side }
    }
    // Large patches of unpigmented ivory cut through entire groups of joints.
    const patch = t => clamp(7 * (sin(phase + (12 + 6 * grain(arm + 9)) * t + 1.38 * sin(8 * t + phase))
      - 0.69 + 0.19 * cos(4.5 * phase + t * 12)) + 0.5)
    const core = [1.85, 1.41, 1.11, 1.04][lod]
    let last
    const points = []
    for (let i = 0; i < rows; i++) {
      const t = i / rows
      const { p, up, side } = frame(t)
      points.push(p)
      const joint = i % 2 === 0
      const r = core * (1.16 - t ** 1.67) * (joint ? 0.912 : 1.04)
      const loop = mesh.ring(p, up, side, r, sides, phi => {
        const seed = i + arm * 176 + phi * 71
        const c = mix(0x761117, 0xc4291c, 0.52 - 0.29 * cos(phi) + 0.18 * grain(seed))
        c.lerp(tint(0xfff1d9), patch(t + 0.006 * sin(phi) + 0.004 * grain(seed)))
        if (master) {
          if (cos(phi) > 0.97) c.multiplyScalar(0.32)
          if (grain(seed + 34) > 0.84) c.lerp(tint(0xffbe92), 0.27)
          if (joint) c.multiplyScalar(0.6 + 0.3 * max(0, -cos(phi)))
        }
        return c
      }, master ? phi => cos(phi) > 0.98 ? 0.47 : (cos(phi) > 0.83 ? 1.12 : 1) : null)
      if (last) mesh.join(last, loop)
      last = loop
    }
    points.push(path(1).p)
    mesh.cap(last, mesh.vertex(points[rows], mix(0x9b1812, 0xffddbf, patch(1))))
    for (let i = 0; i < plumes; i++) {
      const t = 0.037 + 0.95 * (i + 0.5) / plumes
      const k = i + arm * 121
      const hand = i % 2 ? 1 : -1
      const { along, up, side } = frame(t)
      const j = floor(t * rows)
      const p = points[j].clone().lerp(points[j + 1], t * rows - j)
      const oral = clamp(1.9 - 11 * t)
      const fertility = clamp((t - 0.074) * 12) * clamp((0.5 - t) * 9)
      const len = (1.2 + 10.5 * sin(PI * t ** 0.78) ** 0.72 + oral * 2.7) *
        (0.94 + 0.08 * sin(phase + 17 * t) + 0.18 * (grain(k) - 0.5))
      const twist = 0.24 + 0.23 * sin(phase + 9 * t) + 0.23 * (grain(k + 2) - 0.5) + 0.95 * oral
      const sweep = 0.13 + t * 0.48 + 0.16 * sin(phase + t * 18) - 0.47 * oral + 0.156 * (grain(k + 12) - 0.5)
      const tip = p.clone().addScaledVector(side, hand * len * cos(twist))
        .addScaledVector(up, len * sin(twist)).addScaledVector(along, sweep * len)
      const r = [1.28, 0.76, 0.53, 0.43][lod] * (1.03 - t ** 3 * 0.76 + 0.17 * fertility)
      const cream = patch(t + 0.009 * hand)
      const base = mix(0x7a0d1d, 0xcf261c, 0.22 + 0.67 * grain(k + 7)).lerp(tint(0xfff4df), cream)
      const tipWhite = grain(k + 33) < 0.19 ? 1 - cream : patch(t + 0.025 * hand)
      const apex = mix(0x9e1616, 0xfcecd5, tipWhite)
      const curve = along.clone().multiplyScalar(-len * (0.106 + 0.055 * sin(phase + t * 8)))
        .addScaledVector(up, len * (0.052 + 0.11 * sin(phase + 14 * t + hand)))
        .addScaledVector(side, hand * len * (0.06 + 0.13 * oral))
      if (lod >= 2) pinnule(mesh, p, tip, curve, up, r, base, apex, k, fertility, master)
      else mesh.spine(p, tip, r, base, apex)
    }
  }
  return mesh.finish('feather-star', 0.18)
}

export function build(id, detail) {
  const lod = detail === 'low' ? 0 : detail === 'medium' ? 1 : detail === 'master' ? 3 : 2
  if (id === 'brittle-star') return brittle(lod)
  if (id === 'feather-star') return feather(lod)
  throw new RangeError('Unknown species ' + id)
}
