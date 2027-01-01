// Densify the surveyed polylines in plan, retaining all shared junctions.
// The flat cross sections are shared by the markings and roadside fittings.
const separate = new Set([4, 6, 114, 117])
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
const mix = (a, b, t) => a + (b - a) * t
const clamp = x => Math.max(0, Math.min(1, x))

function subdivide(points, step) {
  const out = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], n = Math.ceil(length(a, b) / step)
    for (let j = 1; j < n; j++)
      out.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)])
    out.push(b)
  }
  return out
}

function transverse(a, b) {
  const d = length(a, b)
  return [(b[1] - a[1]) / d, (a[0] - b[0]) / d]
}

function miter(a, b) {
  const k = 1 / Math.max(1, 1 + a[0] * b[0] + a[1] * b[1])
  return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]
}

// Flatten service-road crossings on the major route. Cards from two
// intersecting ways must not compete for the same depth-buffer samples.
function subordinate(id) {
  return id === 24 || id === 26 || id === 27 || id === 36 || id === 37 ||
    id === 41 || id === 44 || id === 116
}

function profile(v) {
  const locked = new Map()
  const get = id => v.roads.find(r => r.id === id)
  for (const r of v.roads) {
    if (!separate.has(r.id))
      r.points = subdivide(r.points, r.kind === 'primary' ? 3 : 4)
    // Shorter spans at unusually sharp grade changes, such as the lane
    // winding down to the eastern boathouses.
    if (r.kind !== 'primary') {
      const dense = [r.points[0]]
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i]
        const [nx, nz] = transverse(a, b)
        for (const u of [0, -.5 * r.w, .5 * r.w]) {
          const x = a[0] + nx * u, z = a[1] + nz * u
          const s = b[0] + nx * u, t = b[1] + nz * u
          const mid = v.height((x + s) * .5, (z + t) * .5)
          if (mid > .5 * (v.height(x, z) + v.height(s, t)) + .039) {
            dense.push(...subdivide([a, b], 1).slice(1, -1))
            break
          }
        }
        dense.push(b)
      }
      r.points = dense
    }
    // The paired 50/60 plates stand at the second surveyed vertex.
    if (r.id === 23) {
      const change = r.points.findIndex(([x,z]) => x === 237.6 && z === 35.6)
      if (change > 0) r.limits = Array(change).fill(50)
    }
    const p = r.points, last = p.length - 1
    r.normals = p.map((q, i) => i === 0 ? transverse(q, p[1]) :
      i === last ? transverse(p[i - 1], q) :
      miter(transverse(p[i - 1], q), transverse(q, p[i + 1])))
    if (r.bridge || r.id === 114) {
      const h = r.id === 6 ? 5.85 : 6.25
      for (const q of p) {
        locked.set(String(q), r.id === 114 ? mix(1.55, 2.35, length(p[0], q) / length(p[0], p[last])) : h)
      }
    }
    if (r.id === 127) {
      locked.set(String(p[last]), 1.43)
      locked.set(String(p[last - 1]), 1.43)
    }
  }

  // Share one cross section at the breaks in the Fv570 way. Preserve
  // bearing of the slipway and both bridge decks at adjoining abutments.
  const chain = [114, 7, 115, 23, 6, 5, 4, 25].map(get)
  for (let i = 1; i < chain.length; i++) {
    const a = chain[i - 1], b = chain[i]
    if (!a || !b) continue
    const l = a.normals.length - 1, na = a.normals[l], nb = b.normals[0]
    a.normals[l] = b.normals[0] = separate.has(a.id) ? na :
      separate.has(b.id) ? nb : miter(na, nb)
  }

  for (const r of v.roads) {
    // Sample across the road as well as along its centre. This allows for
    // the 2 m terrain triangulation at bends, on verges and at junctions.
    r.ys = r.points.map(([x, z], i) => {
      const fixed = locked.get(String([x, z]))
      if (fixed !== undefined) return fixed
      const [nx, nz] = r.normals[i], base = v.height(x, z)
      if (r.kind !== 'primary' || r.id === 24) return base + .07
      let crest = base
      for (const u of [-.5, -.25, .25, .5])
        crest = Math.max(crest, v.height(x + nx * r.w * u, z + nz * r.w * u))
      return Math.max(base + .07, crest + .035)
    })
  }
}

function nearest(roads, x, z, junction = false) {
  let y, best = Infinity
  for (const { points, ys, w: width } of roads) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const dx = b[0] - a[0], dz = b[1] - a[1], u = x - a[0], w = z - a[1]
      if (junction && (Math.abs(u) > 10 || Math.abs(w) > 10)) continue
      const t = clamp((u * dx + w * dz) / (dx * dx + dz * dz))
      const d2 = (u - t * dx) ** 2 + (w - t * dz) ** 2
      if (d2 < best && (!junction || d2 < (width / 2 + .7) ** 2)) {
        best = d2
        y = mix(ys[i - 1], ys[i], t)
      }
    }
  }
  return junction && y !== undefined ? y - .027 : y
}

// Both wheel paths are a little darker than the coarse, unworn aggregate.
// The narrow joint between the two paving passes is part of the mesh.
const pavement = [.69, .94, .84, 1.03, .87, 1, 1, .87, 1.03, .84, .94, .69]
function roadTones(x, z, approach) {
  const light = 1 + .023 * Math.sin(.17 * x + .23 * z)
  // Ease back into the darker deck paving at each expansion joint.
  const scale = mix(.56, light, clamp(approach / 9))
  return [.71, ...pavement.map(t => t * scale), .74]
}

// The gravel turnoffs have two pale ruts and a grassy crown. Split only
// the finished mesh so the grade and junction samples remain unchanged.
function trackRow(row, distance) {
  const width = clamp((distance - 4) / 8) * (.27 + .075 * Math.sin(distance * .78))
  const fromCentre = side => row[3].map((c, i) => mix(c, row[side][i], width))
  return [...row.slice(0, 3), fromCentre(2), row[3], fromCentre(4), ...row.slice(4)]
}

function surface(v, road, priority) {
  const { points, normals, ys, id, kind, w } = road, g = v.g
  const main = kind === 'primary'
  const rural = id === 23 || id === 5 || id === 25
  const track = id === 41 || id === 36
  const paved = main || kind === 'residential' || [44, 45, 116].includes(id)
  const asphalt = rural ? 0x747573 : main ? 0x585956 : paved ? 0x686964 : 0x928b7d
  const edge = main ? 0x535450 : paved ? 0x636360 : 0x888373
  const shoulder = main ? .45 : .27
  const ballast = rural ? 0x97948c : paved ? 0x817e73 : 0x817865
  const half = w * .5
  const offsets = [-half], shades = [ballast]
  if (rural) {
    offsets.push(-2.63, -2.16, -1.42, -.68, -.012, .012, .68, 1.42, 2.16, 2.63)
    for (let i = 1; i < pavement.length; i++) shades.push(i === 6 ? 0x626360 : asphalt)
  } else if (main) {
    const lanes = id === 7 ? 3 : 2
    const lane = (w - .54) / lanes
    for (let k = 0; k < lanes; k++) {
      const center = -half + .27 + (k + .5) * lane
      for (const u of [-.78, .78]) {
        offsets.push(center + u - .21, center + u + .21)
        shades.push(asphalt, 0x5b5c59)
      }
    }
    shades.push(asphalt)
  } else {
    offsets.push(-.77 * half, 0, .77 * half)
    if (track) shades.push(0x8c866f, 0xa4a196, 0x888358, 0x888358, 0xa4a196, 0x8c866f)
    else shades.push(edge, asphalt, asphalt, edge)
  }
  offsets.push(half)
  shades.push(ballast)
  // Follow the narrowing of the ferry queue and two-lane approach.
  const spans = [], remaining = []
  for (let i = points.length - 1, left = 0; i >= 0; i--) {
    remaining[i] = left
    spans[i] = id === 7 ? mix(3.5, half, clamp(left / 21)) :
      id === 115 ? mix(3.05, half, clamp(left / 12)) : half
    if (i) left += length(points[i - 1], points[i])
  }
  road.halfWidths = spans
  const atJunction = subordinate(id)
  const rows = []
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i], [nx, nz] = normals[i], y = ys[i]
    const offset = u => {
      const a = x + nx * u, b = z + nz * u
      // Bend into the local camber on cross-sloping side roads. The
      // embankment heights remain fixed at the landing and ferry joins.
      let h = y
      if ((!main || id === 24) && id !== 127 && !(id === 116 && !i)) {
        const ground = v.height(a, b)
        if (Math.abs(ground - y + .07) > .035) h = ground + .07
      }
      if (atJunction) h = nearest(priority, a, b, true) ?? h
      return [a, h, b]
    }
    // A loose-stone batter embeds the outer edges into the graded terrain.
    let lift = y - v.height(x, z)
    function toe(s) {
      const a = offset(s * spans[i])
      lift = Math.max(lift, a[1] - v.height(a[0], a[2]))
      const b = offset(s * (spans[i] + shoulder))
      b[1] = Math.min(a[1] - .045, v.height(b[0], b[2]) - .04)
      return b
    }
    const row = [toe(-1), ...offsets.map(u => offset(u * spans[i] / half)), toe(1)]
    rows.push({row,lift})
  }

  // A diagonal ridge on the two-metre terrain grid can rise above the
  // straight chord of a gravel lane. Raise the adjoining cross sections
  // together, retaining camber and the original junction elevations.
  if (!main) {
    const fill = new Float32Array(rows.length)
    for (let i = 1; i < rows.length; i++) {
      const front = rows[i].row, back = rows[i - 1].row
      let raise = 0
      for (let j = 1; j < front.length - 1; j++) {
        const a = back[j]
        const edges = j < front.length - 2 ? [front[j], front[j + 1], back[j + 1]] : [front[j]]
        for (const b of edges) {
          for (let sample = 1; sample < 6; sample++) {
            const t = sample / 6
            const h = v.height(mix(a[0], b[0], t), mix(a[2], b[2], t))
            raise = Math.max(raise, h - mix(a[1], b[1], t) + .032)
          }
        }
      }
      if (raise > 0) {
        const margin = raise * 1.12 + .012
        fill[i - 1] = Math.max(fill[i - 1], margin)
        fill[i] = Math.max(fill[i], margin)
      }
    }
    const limit = rows.length - (id === 127 ? 2 : 1)
    for (let i = 1; i < limit; i++) if (fill[i]) {
      const {row} = rows[i]
      for (let j = 1; j < row.length - 1; j++) row[j][1] += fill[i]
      ys[i] += fill[i]
      rows[i].lift += fill[i]
    }
  }
  if (rural || track) rows.forEach((item, i) => {
    const along = remaining[0] - remaining[i]
    const end = id === 25 ? along : Math.min(along, remaining[i])
    if (rural) item.tones = roadTones(...points[i], end)
    else {
      item.row = trackRow(item.row, end)
      item.tones = [.68, .79, .98, .94, .78, .94, .98, .79, .68]
    }
  })
  for (let i = 1; i < rows.length; i++) {
    const {row,lift} = rows[i], {row:previous,lift:rise} = rows[i - 1]
    const [x, z] = points[i], y = ys[i]
    const a = rows[i - 1].tones, b = rows[i].tones
    for (let j = 0; j < shades.length; j++) {
      const tones = a && [a[j], a[j + 1], b[j + 1], b[j]]
      g.quad(previous[j], previous[j + 1], row[j + 1], row[j], shades[j], tones)
    }
    if (Math.max(rise, lift) > .15) {
      const [x0, z0] = points[i - 1], y0 = ys[i - 1]
      const dx = x - x0, dz = z - z0, d2 = dx * dx + dz * dz
      v.ctx.decks.push({
        x: (x0 + x) * .5, z: (z0 + z) * .5, y: (y0 + y) * .5,
        w, d: Math.sqrt(d2) + .15, yaw: Math.atan2(dx, dz),
        height: (u, f) => mix(y0, y, clamp(((u - x0) * dx + (f - z0) * dz) / d2))
      })
    }
  }
}

export function roads(v) {
  profile(v)
  v.roadY = (x, z) => nearest(v.roads, x, z)
  const priority = v.roads.filter(r => r.kind === 'primary' && r.id !== 24)
  for (const r of v.roads) if (!separate.has(r.id)) surface(v, r, priority)
}
