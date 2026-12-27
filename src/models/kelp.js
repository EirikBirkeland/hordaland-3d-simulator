import * as T from '../../vendor/three/three.module.js'
import { bladeOutline } from '../fjord/flora/outline.js'
import { foldBlade } from '../fjord/flora/folds.js'
import { perforatedGrid } from '../fjord/flora/perforations.js'
import { thickenBlades } from '../fjord/flora/thickness.js'

export const ids = ['oarweed', 'forest-kelp', 'sugar-kelp', 'eelgrass', 'bladderwrack', 'dulse']
const heights = [1.71, 2.79, 2.06, 0.84, 0.51, 0.35]
const { PI, sin, cos, abs, pow, sqrt } = Math
const v = (x, y, z) => new T.Vector3(x, y, z)
const horizontal = a => v(cos(a), 0, sin(a))
const add = (p, axis, d) => p.clone().addScaledVector(axis, d)
const bezier = (...points) => new T.CubicBezierCurve3(...points)
const mix = (a, b, t) => a + t * (b - a)
const smooth = T.MathUtils.smoothstep
const shade = (a, b, t, light = 1) => new T.Color(a).lerp(new T.Color(b), t).multiplyScalar(light)

// Coherent pigmentation in blade coordinates. Keep the noise independent of
// mesh resolution, build order and the surrounding scene's random generator.
function grain(x, y) {
  let h = Math.imul(x, 17597113) ^ Math.imul(y, 982451653)
  h = Math.imul(h ^ h >>> 16, 2246822507)
  h = Math.imul(h ^ h >>> 13, 3266489909)
  return ((h ^ h >>> 16) >>> 0) / 4294967295
}
function field(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  const a = smooth(x - i, 0, 1), b = smooth(y - j, 0, 1)
  return mix(mix(grain(i, j), grain(i+1, j), a), mix(grain(i, j+1), grain(i+1, j+1), a), b)
}
const bell = x => Math.exp(-x*x)
const pigments = {
  honey: new T.Color(0xbd9135), ivory: new T.Color(0xe7daac), russet: new T.Color(0x653015),
  wine: new T.Color(0x45152d), vermilion: new T.Color(0xb74f3b), lime: new T.Color(0xd0ca70),
  saffron: new T.Color(0xe9ab35), plum: new T.Color(0x361427), kelp: new T.Color(0x462111)
}

// Fluctuations in blade thickness, pigment and surface deposits. Palmaria
// lacks a midrib, so its relief comes from folds and scattered darker sori.
function lamina(p, normal, c, u, t, seed, relief, red = false, breadth = 1, speckle = 1) {
  const x = u*breadth + 0.072*sin(17*t + seed) + 0.029*sin(39*t+5*u)
  const y = t + 0.021*cos(3*u + seed)
  const bloom = field(x*2.8 + seed, y*17)
  const fleck = field(x*10, y*71 + seed)
  const grainy = field(x*27 + seed, t*147)
  const rib = sin(32*x + 3*bloom + seed)
  const edge = pow(abs(u), 4)
  const wrinkle = edge*sin(73*t + seed + 4*u + 3*bloom)
  const fold = (bloom-0.5) + 0.31*(fleck-0.5) + 0.13*rib
  p.addScaledVector(normal, relief*(fold + 0.72*wrinkle))
  c.multiplyScalar(0.78 + 0.25*bloom + 0.13*grainy + 0.055*fleck + 0.036*rib)
  c.lerp(red ? pigments.wine : pigments.russet, 0.36*smooth(bloom-0.23*fleck, 0.47, 0.82))
  c.lerp(red ? pigments.vermilion : pigments.honey, 0.22*edge + 0.10*speckle*smooth(fleck, 0.70, 0.94))
  const spots = smooth(grainy + 0.3*fleck, 1.01, 1.22)
  c.lerp(red ? pigments.wine : pigments.ivory, (red ? 0.6 : 0.19)*speckle*spots)
}

// Sample a shorter section of the growth curve where the distal margin
// has torn. This leaves a curved lip and avoids holes through the surface.
function wornTip(rows, seed, damage) {
  const notch = 0.55*sin(seed)
  return t => {
    if (t < 0.76) return rows(t)
    return u => {
      const cut = damage*(0.036*bell((u-notch)*7) + 0.023*bell((u+0.43)*9)
        + 0.009*field(10*u, seed) + 0.009*abs(u))
      return rows(t - cut*smooth(t, 0.76, 1))(u)
    }
  }
}

// A split begins below the end of a blade. Shortening the longitudinal
// fibres through a narrow band cuts an open V with no extra mesh or cap.
function splitEnd(rows, centre, depth, sharpness, taper, seed, columns = 0) {
  // Put a sample at the bottom of the tear even on a coarse ribbon.
  // Fall back to the regular spacing at the two outer edges.
  const knot = columns ? 2*Math.round((centre+1)*columns/2)/columns - 1 : centre
  return t => {
    if (t <= 0.60) return rows(t)
    const bend = smooth(t, 0.60, 1)
    return u => {
      if (columns) {
        const weight = smooth(t, 0.60, 0.82)*Math.min(1, (1-abs(u))*columns/2)
        const pinch = columns === 5 ? 0.24*(u-knot) : 0
        u += weight*(centre-knot-pinch)
      }
      const cut = depth*bell((u-centre)*sharpness)
      const lip = taper*(1-sqrt(1-0.997*u*u))
      const rip = 0.008*(1+sin(13*u+seed))*field(23*u, seed)
      return rows(t - bend*(cut + lip + rip))(u)
    }
  }
}

// Work in the plane transverse to a blade's tangent, including at curled tips.
function frame(curve, t, axis, twist = 0) {
  const p = curve.getPoint(t)
  const d = curve.getTangent(t)
  const w = axis.clone().addScaledVector(d, -axis.dot(d)).normalize().applyAxisAngle(d, twist)
  return { p, w, d, n: w.clone().cross(d) }
}

export function build(id, detail = 'high') {
  const species = ids.indexOf(id)
  if (species < 0) throw new RangeError('Unknown alga or seagrass ' + id)
  const low = detail === 'low'
  const master = detail === 'master'
  const close = master || detail === 'high'
  const lod = (l, m, h, full = h) => master ? full : low ? l : detail === 'medium' ? m : h
  const positions = [], colors = [], indices = [], bladeCoords = []
  let firstBlade

  // Each finger has its own transverse interval. The shared palm, stipes
  // and holdfast stay at zero so they move as a unit at the attachment.
  function vertex(p, color, u = 0, t = 0) {
    positions.push(p.x, Math.max(0, p.y), p.z)
    colors.push(color.r, color.g, color.b)
    bladeCoords.push(u, t)
    return positions.length / 3 - 1
  }

  // Split fronds share their first row of vertices with the parent, keeping
  // the join continuous even when a current displaces individual vertices.
  function grid(nx, ny, getRow, seam = null, closed = false) {
    let prev = seam
    const stride = closed ? nx : nx + 1
    for (let j = seam ? 1 : 0; j <= ny; j++) {
      const row = getRow(j / ny), current = []
      for (let i = 0; i < stride; i++) current.push(vertex(...row(i / nx * 2 - 1)))
      if (prev && prev.length !== stride) {
        // Stitch a narrow stem to the denser torn end without duplicating
        // vertices or leaving a crack at the change in resolution.
        const n = prev.length - 1
        let i = 0, k = 0
        while (i < n || k < nx) {
          if ((i+1)*nx <= (k+1)*n) {
            indices.push(prev[i], prev[i+1], current[k])
            i++
          } else {
            indices.push(prev[i], current[k+1], current[k])
            k++
          }
        }
      } else if (prev) {
        for (let i = 0; i < nx; i++) {
          const k = (i+1) % stride
          indices.push(prev[i], prev[k], current[k], prev[i], current[k], current[i])
        }
      }
      prev = current
    }
    return prev
  }

  function stalk(curve, radius, color, nx, ny, flat = 1, axis = v(1, 0, 0), neck = null) {
    const coarse = neck && species === 1
    const ring = grid(nx, ny, t => {
      const {p, w, n} = frame(curve, t, axis)
      // Flatten the last few rings in the plane of the emerging sheet.
      const opening = neck ? smooth(t, 0.77, 1) : 0
      if (opening) {
        w.lerp(neck.w, opening).normalize()
        n.lerp(neck.n, opening).normalize()
      }
      const depth = typeof flat === 'function' ? flat(t) : flat
      const width = radius(t)
      const tint = color(t)
      return u => {
        const a = u * PI, r = width * (1 + 0.045 * sin(3*a + 12*t))
        const q = add(p, w, r * cos(a)).addScaledVector(n, -r * sin(a) * depth)
        const c = tint.clone().multiplyScalar(0.94 + 0.07*sin(a*4 + t*5) + 0.05*cos(t*19 + a))
        if (close && neck) {
          // Longitudinal fluting gives way to smooth, pale new tissue.
          const flute = cos(5*a + 0.9*sin(8*t) + 0.32*sin(3*a+11*t))
          const mottling = field(1.7*cos(a)+3*t, 1.7*sin(a)+t*(coarse ? 14 : 7))
          const relief = (0.43*flute + mottling-0.55)*(1-opening)
          q.lerp(p, -(coarse ? 0.096 : 0.033)*relief)
          c.multiplyScalar(1 + (coarse ? 0.33 : 0.16)*relief)
          if (coarse) {
            const colony = smooth(mottling, 0.67, 0.9)*(1-smooth(t, 0.59, 0.78))
            c.lerp(pigments.ivory, 0.32*colony)
            q.lerp(p, -0.073*colony)
          }
        }
        if (master) {
          const patches = field(4*cos(a)+7*t, 4*sin(a)+ny*0.32*t)
          const pits = field(8*cos(a)+10*t, 9*sin(a)+t*ny)
          const ridge = cos(13*a + 2*sin(7*t) + 1.1*patches)
          const bark = 0.14*ridge + patches + 0.65*pits - 0.8
          const rough = coarse ? 1-smooth(t, 0.72, 0.92) : 0
          q.lerp(p, -mix(0.045, 0.16, rough)*bark)
          c.multiplyScalar(1 + (coarse ? mix(0.096, 0.56, rough) : 0.26)*bark)
          if (coarse) {
            // Encrustation stops short of the newer tissue at the neck.
            const crust = smooth(patches + 0.45*pits, 0.93, 1.16)*(1-smooth(t, 0.53, 0.84))
            c.lerp(pigments.ivory, 0.64*crust)
            q.lerp(p, -0.092*crust)
          }
        }
        return [q, c]
      }
    }, null, true)
    const end = curve.getPoint(1)
    if (end.y > 0) {
      const cap = vertex(end, color(1))
      const rim = master ? ring.map(i => vertex(v(0, 0, 0).fromArray(positions, 3*i),
        new T.Color().fromArray(colors, 3*i))) : ring
      for (let i = 0; i < nx; i++) indices.push(rim[i], rim[(i+1)%nx], cap)
    }
  }

  // Root-like haptera clasp the rock in several overlapping tiers.
  function holdfast(stem, size) {
    if (low) return
    const count = lod(0, 7, 13, 19)
    const height = stem.getPoint(1).y
    for (let i = 0; i < count; i++) {
      const a = i*2.4 + 1.43*species + 0.18*sin(3.1*i+species)
      const direction = horizontal(a)
      const age = 0.5 + 0.5*sin(1.77*i+a)
      const d = size * (0.74 + 0.24*age + 0.15*cos(i*7))
      const bend = 0.59*sin(a*2.1)
      const joint = stem.getPoint(size*(0.82 - 0.43*age)/height)
      const c = bezier(joint,
        add(v(0, size*(0.21+0.36*age), 0), horizontal(a-bend), 0.41*d),
        add(v(0, size*(0.33+0.16*sin(a)), 0), horizontal(a+0.5*bend), 0.89*d),
        direction.multiplyScalar(d))
      const fresh = age < (species === 0 ? 0.26 : 0.1)
      const tint = t => shade(0x644127, fresh ? 0xdca659 : 0x442617, t*t, 0.94+0.17*cos(a))
      stalk(c, t => size * (mix(0.14, fresh ? 0.05 : 0.027, t) + 0.027*t**9),
        tint, lod(0, 4, 4, 14), lod(0, 4, 5, 20), t => 1-0.45*t**4, horizontal(a+PI/2))
      // Secondary fingers fan out to either side. Show one branch on
      // alternate arms in the diving mesh and all three in the guide.
      const forks = master ? 3 : close && i%2 === 0 ? 1 : 0
      for (let k = 0; k < forks; k++) {
        const t = 0.42 + 0.16*k + 0.06*cos(a+2*k)
        const side = horizontal(a + (k === 1 ? -1 : 1)*(0.87 + 0.31*cos(i+k)))
        const base = c.getPoint(t)
        const end = add(base, side, size*(0.41 + 0.13*cos(a+k)))
        end.y = 0
        const b = bezier(base, add(base, side, 0.18*size),
          add(end, v(0, 1, 0), 0.17*size).addScaledVector(horizontal(a), -0.08*size), end)
        stalk(b, z => size*(mix(0.061, 0.012, z) + 0.012*z**6),
          z => tint(mix(t, 1, z)), master ? 8 : 3, master ? 10 : 4, 0.86, v(side.z, 0, -side.x))
      }
    }
  }

  function basalDisc(size, color) {
    const up = v(0, 1, 0)
    stalk(new T.LineCurve3(v(0, 0, 0), up.multiplyScalar(size*0.42)),
      t => size*sqrt(1 - 0.92*t*t), t => shade(0x402019, color, t), lod(5, 6, 9, 40), lod(1, 2, 3, 10))
  }

  // A single palm, split distally. The basal row of each finger is sampled
  // from the same curved surface as the palm, so that the splits stay closed.
  function kelp(forest) {
    const count = forest ? 9 : 7
    const h = forest ? 1.43 : 0.43
    const base = v(forest ? 0.17 : 0.14, h, forest ? 0.055 : 0.19)
    const stem = bezier(v(0, 0, 0), v(-0.045, h*0.4, 0.02),
      v(base.x*(forest ? 0.87 : 0.31), h*(forest ? 0.71 : 0.88), base.z*0.35), base)
    const r = forest ? 0.023 : 0.014
    const wrist = forest ? 0.31 : 0.48
    const bend = forest ? 0.041 : 0.17
    const across = v(1, 0, 0)
    holdfast(stem, r * 5.5)
    stalk(stem, t => r*(1.15 - t*0.49 + 0.5*pow(1-t, 7) + (forest ? 1.39 : 0.89)*pow(t, 11)),
      t => forest ? shade(0x66332a, 0xa45822, t).lerp(pigments.saffron, smooth(t, 0.76, 1))
        : shade(0x302121, 0x744322, t*t),
      lod(5, 7, 11, 44), lod(5, 10, forest ? 34 : 21, forest ? 188 : 94),
      forest ? t => 0.99-0.94*smooth(t, 0.87, 1) : t => 0.92-0.65*t*t-0.19*smooth(t, 0.83, 1),
      across, {w: across, n: v(0, -bend, wrist).normalize()})

    if (forest && !low) epiphytes(stem)

    const half = forest ? 0.46 : 0.37
    const phase = forest ? 0.54 : 2
    const palm = (u, t, paint = true) => {
      const width = forest ? mix(1.94*r, half, 0.43*t + 0.57*t*t*(2-t))
        : mix(1.53*r, half, 1-(1-t)**1.89)
      const corrugation = forest ? 0.021 : 0.009
      const p = base.clone().add(v(
        u*width + 0.045*sin(1.9*t) + (forest ? 0 : 0.082*t),
        wrist*t - t*t*(0.087*u*u + 0.022*u + 0.048*sin(6.4*u+phase)),
        0.123*t*t + bend*t + t*t*(0.064*u*u + 0.06*u + corrugation*sin(PI*count*u + phase))
      ))
      const c = shade(forest ? 0xe9ae37 : 0x764723, forest ? 0x99541e : 0x663217,
        smooth(t + 0.07*u*u, 0.08, 0.93), 0.99 + t*0.086*cos(PI*count*u + phase))
      if (close) {
        const flute = cos(PI*count*u + phase + 0.72*sin(8*t+u))
        p.z += t*((forest ? 0.008 : 0.003)*flute + 0.002*cos(51*u+3*t))
        if (paint) lamina(p, v(0, -0.42, 0.9), c, u, t, phase, 0.0024*t*(1-0.84*u**4), false, 4.2,
          (forest ? 0.56 : 0.23)*t)
        c.multiplyScalar(1 + 0.09*t*flute)
        if (forest) c.lerp(pigments.saffron, 0.77*(1-smooth(t+0.15*u*u, 0.19, 0.53)))
      }
      return [p, c]
    }
    const divisions = lod(1, 2, 5, 32)
    firstBlade = positions.length / 3
    const distal = grid(count*divisions, lod(4, 6, 11, 68), t => u => palm(u, t))
    for (let i = 0; i < count; i++) {
      const s = (i+0.5)*2/count - 1
      const f = i * 2.399 + phase
      const outline = bladeOutline(f, 0.58 + 0.12*sin(f))
      const length = (forest ? 1.23 : 1.04) * (0.99 - 0.17*s*s + 0.16*sin(f*1.72))
      const origin = palm(s, 1, false)[0]
      const drift = (forest ? 0.63 : 0.23)*s + 0.084*sin(f) + (forest ? 0 : 0.14)
      const tip = forest ? v(drift + 0.15*cos(f), 0.62 - 0.52*s*s + 0.23*cos(f),
        0.78 + 0.26*sin(f) + 0.11*s) : v(drift + 0.079*cos(f), 0.23 - 0.41*s*s + 0.22*cos(f),
        0.85 + 0.16*sin(f) + 0.081*s)
      const blade = bezier(origin,
        add(origin, v(drift*0.42, 0.43 - 0.15*s*s, 0.21 + 0.11*cos(f)), length),
        add(origin, v(drift*0.8, (forest ? 0.87 : 0.78) - 0.47*s*s, 0.49 + 0.22*sin(f)), length),
        add(origin, tip, length))
      const rows = t => {
        const angle = 0.28*sin(11*t + f) + t*(0.92*sin(5*t + f) + 0.58*cos(f)) + 0.68*t**4*sin(f*3)
        const {p, w, n, d} = frame(blade, t, v(1, 0, 0), angle)
        const wave = 11*t + f
        p.addScaledVector(n, t*(0.044*sin(wave) + 0.021*sin(1.72*wave)))
        const width = half/count * (1.17 + 0.064*sin(18*t+f) + 0.22*sin(f))
          * (1 + 0.21*sin(PI*t) - (0.23 + 0.17*cos(f))*t*t - 0.08*pow(t, 9))
        return u => {
          const [seam, seamColor] = palm(s + u/count, 1, false)
          const spring = smooth(t, 0, 0.24)
          const {span, retreat} = outline(t, u)
          const q = add(p, seam.sub(origin), 1-spring)
          q.addScaledVector(w, spring*width*(span*u + 0.29*sin(15*t+f) + 0.09*u*sin(32*t+u+f)))
          q.addScaledVector(n, spring*width*u*u*(0.28 + 0.23*sin(29*t+f+u)))
          q.addScaledVector(d, (master ? 0.004 : 0.009)*pow(t, 9)*(1-u*u + 0.6*u*sin(f)) - length*retreat)
          const c = shade(forest ? 0x95501f : 0x673318, forest ? 0x58290e : 0x391b11, t,
            1.11 + 0.28*sin(f) + 0.12*sin(t*23+u*2+f))
          c.lerp(pigments.honey, 0.12*pow(t, 8) + 0.072*abs(u))
          if (close) {
            // Continue the flutes of the palm up into each separate blade.
            if (t < 0.16) {
              const joint = seam.add(origin)
              const below = palm(s+u/count, 0.96, false)[0]
              const tangent = joint.clone().sub(below).normalize()
              q.lerp(add(joint, tangent, t*length), 1-smooth(t, 0, 0.16))
            }
            c.lerp(seamColor, 1-spring)
            const wear = t*(0.7 + 0.3*sin(f))
            const flank = u > 0 ? 1 : -1
            const bite = bell(68*(t-0.77-0.14*sin(f+flank)))
            const cut = 0.12*bite + 0.08*smooth(field(64*t, f+flank), 0.33, 0.94)
            q.addScaledVector(w, -width*wear*cut*u**3)
            lamina(q, n, c, u, t, f, width*(forest ? 0.058 : 0.033)*smooth(t, 0, 0.12),
              false, 1, (forest ? 0.49 : 0.23) + 0.17*t)
            c.lerp(pigments.kelp, (forest ? 0.23 : 0.48)*spring*(1-u**6)*smooth(t, 0.2, 0.72))
            c.lerp(pigments.honey, wear*cut*u*u)
            // On old tissue small, chalky encrusting colonies interrupt the
            // continuous brown pigment, with a paler active rim.
            if (i%3 === 1) {
              const x = (u-0.38*cos(f))*(i === 1 ? 3.4 : 6), y = (t-0.56-0.16*cos(f))*(i === 1 ? 46 : 75)
              const distance = sqrt(x*x+y*y) + 0.24*(field(6*x, 4*y)-0.5)
              c.lerp(pigments.ivory, (0.25 + 0.23*bell((distance-0.8)*7))*(1-smooth(distance, 0.9, 1.15)))
            }
            foldBlade(q, w, n, c, u, t, f, width, id, master)
          } else c.lerp(seamColor, 1-spring)
          return [q, c, 4*(i+1)+u, t]
        }
      }
      const split = (forest ? i%3 !== 0 : i === 2 || i === 5)
      const ny = lod(15, forest ? 23 : 26, forest ? 46 : 52, 208)
      const seam = distal.slice(i*divisions, (i+1)*divisions+1)
      // Match the split centre to the nearest column on the master grid.
      const centre = Math.round(4*sin(f))/16
      const torn = splitEnd(rows, centre, split ? 0.12+0.05*cos(f) : 0.022, split ? 6 : 3,
        0.026+0.014*sin(f), f, split && !master ? 5 : 0)
      if (close) perforatedGrid(divisions, ny, torn, seam, vertex, indices, f)
      else if (split) {
        const join = grid(divisions, Math.round(0.6*ny), t => rows(0.6*t), seam)
        grid(5, low ? 3 : 8, t => torn(0.6+0.4*t), join)
      } else grid(divisions, ny, torn, seam)
    }
  }

  function epiphytes(stem) {
    for (let j = 0; j < lod(0, 3, 6); j++) {
      const t = 0.27 + 0.082*j + 0.04*sin(6*j)
      const a = 2.21*j
      const p = add(stem.getPoint(t), horizontal(a), 0.014)
      if (master) redTuft(p, a)
      // Wine-red sheets share the older, crusted portion of the stipe
      // with fine branched tufts. Many extend beyond the smaller tufts.
      for (let i = -1; i <= 1; i++) {
        const f = a+i*0.79, axis = horizontal(f + PI/2)
        const direction = horizontal(f)
        const reach = 0.15 + 0.06*sin(j+2*i)
        const blade = bezier(p, add(p, direction, 0.052),
          add(p, direction, reach*0.79).add(v(0, 0.12, 0.02)),
          add(p, direction, reach).add(v(0, 0.034+0.092*cos(2*f), 0.054)))
        const rows = t => {
          const {p, w, n} = frame(blade, t, axis, 0.66*sin(f+t*6))
          return u => {
            const width = 0.004 + (0.027 + 0.009*sin(2*f))*sin(t*2.59)
            const q = add(p, w, u*width*(1 + 0.13*sin(21*t + f + u)))
            q.addScaledVector(n, width*(0.34*sin(5*u + 5*t + f) + 0.16*u*u*cos(18*t)))
            const c = shade(0x391521, 0x842a27, t, 0.92 + 0.23*sin(f+u*2))
            const cover = field(3*u+f, 7*t)
            if (j%3 === 1 || i === -1) c.lerp(pigments.ivory, 0.74*smooth(cover, 0.69, 0.84))
            return [q, c]
          }
        }
        grid(lod(1, 1, 2, 12), lod(2, 4, 6, 31), close ? splitEnd(rows, 0.12*sin(f), 0.14, 5, 0.081, f) : rows)
      }
    }
  }

  function redTuft(base, a) {
    // A branched epiphyte with paired leaflets on the rough stipe of
    // Laminaria hyperborea. The youngest tips are more orange.
    for (let j = -2; j <= 2; j++) {
      const az = a + 0.54*j
      const side = horizontal(az + PI/2), axis = horizontal(az)
      const length = 0.098 + 0.028*sin(az*3)
      const tip = add(base, axis, length)
      tip.y += 0.08 + 0.04*cos(j)
      const twig = bezier(base, add(base, axis, length*0.61), add(tip, axis, -0.029), tip)
      stalk(twig, t => mix(0.0018, 0.00034, t), t => shade(0x54252b, 0xbb4b2c, t), 6, 14, 0.65, side)
      for (let k = 0; k < 12; k++) {
        const along = (k+3)/16, s = k%2 ? -1 : 1
        const {p, d, n} = frame(twig, along, side)
        const reach = (0.022 + 0.01*sin(k*7+a))*sqrt(1-along)
        grid(4, 10, t => u => {
          const q = add(p, side, s*reach*t)
          q.addScaledVector(d, reach*(1.64*t + u*0.43*sqrt(0.011 + sin(PI*t))))
          q.addScaledVector(n, reach*t*(0.61*sin(az+k) + 0.12*sin(7*t+u)))
          const c = shade(0x531727, 0xa64028, 0.66*t + 0.29*along, 1 - 0.24*u*u)
          return [q, c]
        })
      }
    }
  }

  function sugar() {
    const heel = v(0.026, 0.17, 0.036)
    const stem = bezier(v(0, 0, 0), v(0, 0.064, 0), v(0.012, 0.123, 0.021), heel)
    // One continuous blade with a quilted central band and thin ruffled edges.
    const blade = bezier(heel, v(0.26, 0.94, 0.13), v(-0.32, 2.48, 0.44), v(0.27, 1.73, 1.14))
    const across = v(1, 0, 0)
    holdfast(stem, 0.059)
    stalk(stem, t => 0.009*(1 - 0.35*t + 0.49*pow(t, 5)), t => shade(0x604423, 0xb09739, t),
      lod(4, 6, 9, 34), lod(3, 6, 11, 57), t => 0.87-0.72*smooth(t, 0.73, 1),
      across, frame(blade, 0, across))
    const seed = 3.81, outline = bladeOutline(seed, 0.67)
    const rows = t => {
      const turn = 0.53*sin(7*t) + 0.2*sin(14*t) - 0.83*t
      const {p, w, n, d} = frame(blade, t, v(1, 0, 0), turn)
      p.addScaledVector(n, (0.039*sin(12*t) + 0.019*sin(23*t))*sin(PI*t))
      const fullness = sqrt(smooth(t, 0, 0.16)) * (1 - 0.23*pow(t, 5) - 0.31*pow(t, 26))
      const width = 0.01 + fullness*(0.153 + 0.012*sin(24*t) + 0.016*cos(9*t))
      return u => {
        const edge = smooth(abs(u), 0.48, 1)
        const ripple = (low ? 46 : 72)*t + 3.2*u + 1.4*sin(15*t+u) + 0.84*sin(27*t+4*u)
        const wave = sin(ripple) + 0.31*cos(1.72*ripple)
        // The paired transverse puckers stop at a smooth, darker strip,
        // and fade into curling wings well before the margin.
        const band = abs(u + 0.024*sin(27*t))
        const arch = (close ? 151 : 83)*t + 0.77*sin(25*t+u) + 0.79*u + 2.8*band
        const row = pow(0.5+0.5*cos(arch), 1.82)
        const lane = bell((band - 0.31)*5.6)
        const blister = lane*(row - 0.28)
        const wear = smooth(t, 0.54, 1)
        const {span, retreat} = outline(t, u)
        const cut = wear*(0.087*field(63*t, 4*u) + 0.14*bell((t-0.867+0.035*u)*58))
        const r = width * span * (1 + edge*(0.097*wave + 0.079*cos(31*t - 7*u) - cut))
        const q = add(p, w, u*r).addScaledVector(d, -2.5*retreat)
        q.addScaledVector(n, fullness*(0.016*u*u + 0.047*edge*wave
          + 0.016*blister + 0.006*sin(PI*2.5*u + 0.65*sin(21*t))))
        const base = shade(0xad7b29, 0x673715, smooth(t, 0.02, 0.41),
          0.96 + 0.23*blister + 0.056*cos(11*t) + 0.06*sin(21*u+5*t))
        base.lerp(pigments.kelp, 0.65*smooth(t, 0.42, 1) + 0.22*bell(u*6))
        base.lerp(pigments.honey, (0.12 + 0.043*wave + 0.12*wear)*edge)
        if (close) {
          const ruffle = sin(191*t + 11*u + 1.13*sin(51*t+u))
          q.addScaledVector(n, fullness*edge*(0.0092*ruffle + 0.002*sin(322*t+3*u)))
          q.addScaledVector(w, width*edge*u**5*0.044*ruffle)
          lamina(q, n, base, u, t, seed, fullness*0.0038)
          base.lerp(pigments.honey, 0.12*row*lane)
          // Tiny patches of bleached tissue follow the corrugated surface.
          // Use broader spots across the blade to avoid bright slivers.
          base.lerp(pigments.ivory, wear*0.24*smooth(field(13*u, 139*t), 0.82, 0.98))
          base.multiplyScalar(0.93 + 0.14*field(48*u, 71*t))
          foldBlade(q, w, n, base, u, t, seed, width, id, master)
        }
        return [q, base, 4+u, t]
      }
    }
    const nx = lod(4, 9, 19, 128), ny = lod(52, 82, 158, 520)
    firstBlade = positions.length / 3
    const torn = splitEnd(rows, -0.375, 0.051, 8, 0.025, seed, nx)
    if (close) perforatedGrid(nx, ny, torn, null, vertex, indices, seed, true)
    else grid(nx, ny, torn)
  }

  function grass() {
    // Each shoot is a flat fan of straps. Successive leaves alternate
    // sides, with short young leaves tucked between older, bowed leaves.
    const shoots = lod(5, 7, 7)
    for (let i = 0; i < shoots; i++) {
      const az = i*2.4 + 0.45
      const foot = horizontal(az).multiplyScalar(0.058*sqrt(i))
      const side = horizontal(az + PI/2)
      const height = 0.73 + 0.12*cos(az)
      const angle = 0.52*sin(3.27*i)
      if (master) grassSheath(foot, az, side)
      for (let j = 0; j < 5; j++) {
        const f = 2.11*i + 2.79*j
        const age = j/4
        const s = (j%2 ? -1 : 1) * (0.078 + j*0.064)*(0.91+0.25*cos(2*f))
        const h = height * (0.76 + 0.19*sin(0.94*j) + 0.059*cos(2*f))
        const base = add(foot, horizontal(az), 0.009*s)
        const drift = horizontal(az + 0.27*cos(f)).multiplyScalar(s)
        // Long ribbons turn over at unequal heights. Older leaves stream
        // nearly horizontally beyond the bend and can end below the crown.
        const fall = age**2*(0.31+0.27*sin(f*3.1)) + 0.09*(1+cos(az+f))
        const tip = add(base, drift, 1).add(v(0.096 + 0.081*age, h*(1-fall), 0.17 + 0.13*age + 0.06*cos(f)))
        const blade = bezier(base, add(base, drift, 0.017).add(v(0, h*0.39, 0)),
          add(base, drift, 0.19).add(v(0.04, h*(0.88 + 0.048*j), 0.08)), tip)
        const oldLeaf = j === 4 || (j === 3 && i%2)
        const bladeWidth = 0.0048 + 0.0011*sin(f)
        const rows = t => {
          const {p, w, d, n} = frame(blade, t, side, angle + 0.89*t*sin(5*t + f) + 1.18*t*t*cos(3*f))
          p.addScaledVector(n, 0.012*t*(1 - 0.58*t*t)*sin(10*t + f))
          const width = bladeWidth*(1 - 0.046*t - 0.061*pow(t, 22))
          return u => {
            const q = add(p, w, width*u).addScaledVector(n, width*u*u*0.14)
            const tipCut = oldLeaf ? 0.33*u*sin(f) : 1-sqrt(1-0.994*u*u)
            q.addScaledVector(d, -width*pow(t, 55)*tipCut)
            const c = shade(0xb1ba72, j<2 ? 0x498832 : 0x2b602e, smooth(t, 0, 0.16),
              (0.76 + 0.37*sin(f) + 0.23*t)*(1.16 - 0.15*u*u + 0.04*cos(2*PI*u)))
            c.lerp(new T.Color(oldLeaf ? 0x837529 : 0x7aa645),
              smooth(t, oldLeaf ? 0.58 : 0.42, 1)*(0.49 + 0.29*cos(f)))
            if (close) {
              // Five long parallel veins and fine transverse connections.
              const cross = pow(0.5 + 0.5*cos(238*t+0.78*u+f), 6)
              const vein = pow(0.5 + 0.5*cos(5*PI*u), 5)
              const streak = field(22*u+f, 8*t)
              const spot = field(6*u+f, 112*t)
              const old = oldLeaf ? t : 0.17*t
              q.addScaledVector(n, width*(0.031*vein + 0.014*streak))
              q.addScaledVector(w, width*u**3*old*0.04*(spot-0.5))
              c.multiplyScalar(0.73 + 0.32*streak + 0.14*spot + 0.077*cross)
              c.lerp(pigments.lime, 0.137*vein + 0.079*u**8)
              const senescent = smooth(t + 0.082*spot + 0.055*streak - 0.035*u, 0.91, 1.03)
              c.lerp(pigments.russet, (oldLeaf ? 0.84 : 0.043)*senescent)
              const deposit = smooth(spot + 0.36*field(3*u+f, 44*t), 0.87, 1.12)
              q.addScaledVector(n, 0.00038*old*deposit)
              c.lerp(pigments.ivory, (0.15*t + 0.63*old)*deposit)
            }
            return [q, c, 4*(5*i+j+1)+u, t]
          }
        }
        grid(lod(1, 2, 4, 24), lod(9, 13, 24, 106),
          close && oldLeaf ? wornTip(rows, f, 0.26) : rows)
      }
    }
  }

  function grassSheath(foot, az, side) {
    const axis = horizontal(az)
    // Overlapping sheaths clasp the blades at their base. The outermost
    // one has dried and starts to peel back from the living shoot.
    for (let i = 0; i < 3; i++) {
      const sign = i === 1 ? -1 : 1, age = i*0.5
      grid(18, 20, t => u => {
        const a = (u*0.88 + 0.09*i)*PI
        const r = 0.006 + i*0.00085 + 0.0007*t
        const q = add(foot, side, r*sin(a))
        q.addScaledVector(axis, sign*(r*cos(a) + 0.006*age*t*t))
        q.y = t*(0.078 - 0.021*i + 0.011*sin(az*3+i))*(1-0.45*u*u + 0.076*sin(az+5*u))
        const c = shade(0x888047, 0xb9bd74, t, 0.76 + 0.29*grain(i, Math.floor(u*10)))
        c.lerp(pigments.russet, age*(0.57+0.29*t))
        return [q, c]
      })
    }
    const length = 0.071 + 0.023*cos(az)
    const base = add(foot, axis, 0.006)
    const heel = add(base, axis, length)
    heel.y = 0.037
    const leaf = bezier(base, add(base, v(0, 1, 0), 0.18), add(heel, v(0, 1, 0), 0.034), heel)
    grid(10, 40, t => {
      const {p, w, n, d} = frame(leaf, t, side, 0.43*sin(9*t+az))
      return u => {
        const q = add(p, w, 0.0047*u*(1-0.42*t))
        q.addScaledVector(n, 0.00055*u*u + 0.00071*sin(32*t + u))
        q.addScaledVector(d, -0.004*t**7*field(6*u, az))
        return [q, shade(0x9a883d, 0x63421e, t, 0.74 + 0.35*field(9*u, 7*t))]
      }
    })
  }

  function vesicle(curve, axis, twist, t, u, seed, blade, length) {
    const {p, w, d, n} = frame(curve, t, axis, twist)
    p.addScaledVector(w, u)
    const r = 0.0085 * (1 + 0.112*sin(seed + 36*u))
    const rings = lod(2, 3, 5, 16), sides = lod(4, 5, 8, 24)
    // The pale centre of each bladder merges into a darker amber neck.
    const age = 0.79 + 0.19*sin(3*seed+0.12)
    const col = a => shade(0x80501d, 0xffda67, a*age)
    // The bladder flexes with the strip of tissue crossing its equator.
    const centre = blade ? blade + u/0.02 : 0
    const at = latitude => blade ? t + latitude*1.34*r/length : 0
    let start = vertex(add(p, d, -1.34*r), col(0), centre, at(-1))
    for (let j = 1; j <= rings; j++) {
      const lat = PI*(j/(rings+1) - 0.5)
      const base = add(p, d, r*1.34*sin(lat))
      const k = positions.length/3
      for (let i = 0; i < sides; i++) {
        const a = PI*2*i/sides
        const radius = r*cos(lat)*(1-0.21*sin(lat))
        const q = add(base, w, radius*cos(a)).addScaledVector(n, -0.86*radius*sin(a))
        const color = col(0.09 + 0.90*cos(lat)*abs(sin(a))**0.66 + 0.064*cos(3*a+seed))
        if (master) {
          const pore = field(5*cos(a)+seed, 4*sin(a)+9*lat)
          const streak = cos(9*a+0.4*sin(lat*4)+seed)
          q.lerp(base, (0.037*(pore-0.5) + 0.014*streak)*cos(lat))
          color.multiplyScalar(0.84 + 0.28*pore + 0.044*streak)
          color.lerp(pigments.lime, 0.13*smooth(cos(lat), 0.5, 1))
        }
        vertex(q, color, centre, at(sin(lat)))
        const next = (i+1)%sides
        if (j === 1) indices.push(start, k+next, k+i)
        else indices.push(start+i, start+next, k+next, start+i, k+next, k+i)
      }
      start = k
    }
    const tip = vertex(add(p, d, 1.34*r), col(0.44), centre, at(1))
    for (let i = 0; i < sides; i++) indices.push(start+i, start+(i+1)%sides, tip)
  }

  function receptacles(curve, axis, twist, seed, blade) {
    // The fertile terminal forks are longer and much more textured than
    // a gas bladder. Each swollen lobe carries recessed, dark openings.
    const {p, w, d, n} = frame(curve, 0.82, axis, twist(0.82))
    for (const s of [-1, 1]) {
      const base = add(p, w, s*0.003)
      const length = 0.033 + 0.006*sin(seed+s*1.41)
      const tip = add(base, w, s*(0.013+0.005*cos(seed+s))).addScaledVector(d, length)
      tip.addScaledVector(n, 0.009*cos(seed*3+s))
      const lobe = bezier(base, add(base, d, length*0.31),
        add(tip, d, -length*0.37).addScaledVector(n, 0.004*sin(seed+s)), tip)
      const sides = lod(4, 5, 8, 48)
      const end = grid(sides, lod(3, 4, 7, 52), t => {
        const {p, w, n} = frame(lobe, t, axis, twist(0.82) + 0.24*t)
        const r = 0.0084*sqrt(1-0.989*(2*t-1)**2)*(1.07-0.31*t)
        return u => {
          const a = PI*u
          const x = 5*u + 0.29*cos(29*t + 4*a + seed)
          const y = 11*t + 0.21*sin(4*a + 3*t) + 0.12*sin(9*a + 2*t)
          const distance = (x-Math.round(x))**2 + (y-Math.round(y))**2
          const pore = Math.exp(-distance*34)
          const lip = Math.exp(-distance*11)
          const grain = field(6*cos(a) + s, 5*sin(a) + t*15)
          const radius = r*(0.95 + 0.083*grain + 0.13*lip - 0.19*pore)
          const q = add(p, w, radius*cos(a)).addScaledVector(n, -0.78*radius*sin(a))
          const c = shade(0x7e4b17, 0xc9902b, smooth(t, 0.03, 0.67), 0.8 + grain*0.31)
          c.lerp(pigments.ivory, 0.37*lip)
          c.lerp(pigments.russet, 0.87*pore)
          return [q, c, blade+s*0.48, 0.82+0.18*t]
        }
      }, null, true)
      const cap = vertex(tip, pigments.honey, blade+s*0.48, 1)
      for (let i = 0; i < sides; i++) indices.push(end[i], end[(i+1)%sides], cap)
    }
  }

  // Paired air bladders flank the pale midrib. Each successive fork
  // inherits the two halves of its parent's distal margin.
  function wrack() {
    if (close) basalDisc(0.017, 0x452712)
    const branches = lod(3, 4, 5)
    let fingers = 0
    for (let i = 0; i < branches; i++) {
      const az = 2.32*i + 0.19
      const axis = horizontal(az), out = horizontal(az + PI/2)
      const foot = add(v(0, 0, 0), out, 0.002)
      const h = 0.96 + 0.12*cos(az) + 0.08*sin(az*4.7)
      const root = u => add(foot, axis, u*0.003)

      function fork(depth, seed, a, seam, shared = null) {
        const leaf = depth === 2
        const blade = leaf ? 4*(++fingers) : 0
        const l = [0.123, 0.116, 0.134][depth] * h * (1 + 0.14*sin(seed*2))
        const start = seam(0)
        const dir = add(v(0, cos(a), 0), axis, sin(a))
        const outward = 0.32 + 0.23*cos(seed) + 0.077*depth
        const end = add(start, dir, l).addScaledVector(out, outward*l)
        end.z += 0.014*depth
        const shoulder = add(end, dir, -l*0.3).addScaledVector(out, -l*0.26)
        if (leaf) {
          shoulder.addScaledVector(axis, 0.029*sin(seed)).addScaledVector(out, -0.041)
          shoulder.y += 0.032
          end.y -= 0.017*(1+cos(seed))
        }
        const curve = bezier(start,
          add(start, dir, l*0.33).addScaledVector(out, l*0.09), shoulder, end)
        const twist = t => 0.36*sin(5*t + seed) + 0.35*sin(seed) + 0.31*t*t*cos(2*seed)
        const fertile = leaf && sin(seed) < -0.82
        const hasPair = depth < 2 || (!low && !fertile && cos(seed) > -0.7)
        const pairAt = (depth === 0 ? 0.66 : leaf ? 0.40 : 0.57) + 0.038*cos(3*seed)
        const row = t => {
          const {p, w, n} = frame(curve, t, axis, twist(t))
          const swell = hasPair ? bell((t-pairAt)*12) : 0
          const r = 0.0159*(1 + 0.12*sin(seed) + 0.074*cos(17*t+seed))
            * (leaf ? 1 + (fertile ? -0.59 : 0.29)*pow(t, 6) : 1 + 0.47*pow(t, 3))
            + 0.0041*swell
          return u => {
            const free = smooth(t, 0, depth === 0 ? 0.34 : 0.27)
            const q = add(p, w, r*u*free)
            q.addScaledVector(n, free*(0.0014*(1-abs(u))**4 + (1-swell)*0.0037*u*u*sin(13*t+seed+u)))
            if (free < 1) q.addScaledVector(seam(u).sub(start), 1-free)
            const c = shade(0x402211, 0xb37b24, ((depth+t)/3)**1.36,
              0.86 + 0.20*sin(seed) + 0.070*cos(t*18+u) + 0.14*swell)
            if (leaf) c.lerp(pigments.honey, 0.32*smooth(t, 0.72, 1))
            c.lerp(pigments.honey, 0.32*(1-abs(u))**7)
            c.lerp(pigments.ivory, 0.115*(1-abs(u))**10 + 0.064*u**8)
            if (close) {
              const pores = field(8*u+seed, 32*t)
              const freckle = field(23*u+seed, 95*t)
              const dimple = smooth(pores, 0.71, 0.96)
              const rim = u**6
              const ridge = bell(u*9)
              const corrugation = sin(51*t+seed+3*u)
              q.addScaledVector(n, free*(0.0009*ridge + 0.00049*rim*corrugation - 0.00051*dimple))
              q.addScaledVector(w, free*r*u*rim*0.046*corrugation)
              c.multiplyScalar(0.69 + 0.23*pores + 0.17*freckle + 0.21*field(3*u, 11*t+seed))
              c.lerp(pigments.honey, 0.11*rim + 0.053*ridge)
              c.lerp(pigments.ivory, 0.16*dimple*(1-ridge))
              c.lerp(pigments.russet, 0.44*smooth(pores, 0.91, 0.99))
            }
            return leaf ? [q, c, blade+u, t] : [q, c]
          }
        }
        const nx = lod(1, 2, 6, 20) * 2**(2-depth)
        const ny = leaf ? lod(5, 8, 17, 72) : depth === 0 ? lod(3, 5, 10, 44) : lod(4, 6, 12, 54)
        const surface = !low && fertile ? t => row(t*0.88) : row
        const edge = grid(nx, ny, !low && leaf && !fertile ? splitEnd(surface, 0, 0.23, 3.7, 0.059, seed) : surface, shared)
        if (hasPair) {
          for (const s of [-1, 1]) vesicle(curve, axis, twist(pairAt), pairAt, 0.0095*s, seed, blade, l)
        }
        if (leaf) {
          if (!low && fertile) receptacles(curve, axis, twist, seed, blade)
          return
        }
        const distal = row(1)
        const angle = depth === 0 ? 0.38 : 0.32
        for (const s of [-1, 1]) fork(depth+1, seed*1.32 + 1.44*s, a + s*angle + 0.091*cos(seed),
          u => distal((u+s)/2)[0], s < 0 ? edge.slice(0, nx/2+1) : edge.slice(nx/2))
      }
      fork(0, 1.53 + i*4.35, 0.16*cos(az), root)
    }
  }

  function dulse() {
    if (close) basalDisc(0.013, 0x5a2323)
    const shoots = lod(5, 7, 7)
    let fingers = 0
    for (let i = 0; i < shoots; i++) {
      const f = i*2.4 + 0.7
      const axis = horizontal(f), out = horizontal(f + PI/2)
      const h = 0.143*(1 + 0.27*cos(f))
      const drift = 0.063 + 0.034*sin(f)
      const root = add(v(0, 0, 0), out, 0.004)
      const base = add(v(0, h, 0), out, drift)
      const blade = bezier(root, v(0, 0.054, 0),
        add(v(0, h*0.84, 0), out, drift*0.49), base)
      const width = 0.045 + 0.015*sin(8*f)
      // Some blades divide just once, others three ways. Keep seam
      // vertices coincident where each lobe breaks free of the palm.
      const lobes = i%3 === 1 || i === 0 ? 2 : 3
      const tone = 0.83+0.24*sin(2*f)
      const row = (t, paint = true) => {
        const {p, w, n} = frame(blade, t, axis, 0.28*sin(f+t*3.1))
        return u => {
          const q = add(p, w, (0.003 + width*t**0.78*(1+0.11*sin(8*t+f)))*u)
          q.addScaledVector(n, 0.007*t*t*sin(u*5 + 4*t + f))
          const c = shade(0x371529, 0x762336, t, tone + 0.16*sin(f+u*4))
          if (close) {
            q.addScaledVector(n, 0.0024*t*sin(7*u+5*t+f) + 0.0014*u**4*t*sin(19*t+f))
            lamina(q, n, paint ? c : c.clone(), u, t, f, 0.0011*t, true)
          }
          return [q, c]
        }
      }
      const nx = lod(1, 2, 4, 28)
      const edge = grid(lobes*nx, lod(3, 5, 7, 56), row)
      const distal = row(1, false)
      if (master) {
        for (const s of [-1, 1]) {
          const start = row(0.71 + 0.075*cos(f+s))(0.96*s)[0]
          lobule(start, axis.clone().multiplyScalar(s), out, f+2*s, 0.055)
        }
      }
      for (let k = 0; k < lobes; k++) {
        const j = k*2/(lobes-1)-1
        const centre = 4*(++fingers)
        const section = u => (2*k+1+u)/lobes-1
        const seed = f + 2.1*j
        const start = distal(section(0))[0]
        const reach = 0.137 + 0.044*cos(seed) - 0.027*abs(j)
        const tip = add(start, axis, j*0.055 + 0.023*cos(seed)).addScaledVector(out, 0.089 + 0.049*sin(seed))
        tip.z += 0.031
        tip.y += reach
        const finger = bezier(start,
          add(start, axis, j*0.027).add(v(0, reach*0.43, 0)),
          add(tip, out, -0.041).add(v(0, -0.029+0.047*sin(seed), 0)), tip)
        const rows = t => {
          const {p, w, n} = frame(finger, t, axis, 0.52*sin(4.2*t+seed))
          const r = width/lobes * (1 + 0.33*sin(PI*t) - 0.23*pow(t, 7) + 0.117*cos(11*t+seed))
          p.addScaledVector(n, 0.007*sin(8*t+seed)*sin(PI*t))
          return u => {
            const [seam, c] = distal(section(u))
            const spring = smooth(t, 0, 0.28)
            const q = add(p, seam.sub(start), 1-spring)
            q.addScaledVector(w, r*u*spring)
            q.addScaledVector(n, r*u*u*0.31*sin(t*16+seed+u)*spring)
            const color = shade(0x692036, 0x9e3d36, t*t, tone + 0.19*sin(seed) + 0.046*cos(t*15+u))
            color.lerp(pigments.vermilion, 0.16*u**4)
            c.lerp(color, spring)
            if (close) {
              const change = field(3*u+seed, 9*t)
              const lobe = 0.12*sin(13*t + 2*u+seed) + 0.052*sin(25*t+seed)
              q.addScaledVector(w, spring*r*u**3*lobe)
              q.addScaledVector(n, spring*r*0.15*sin(13*t+3*u+seed))
              c.lerp(pigments.plum, 0.54*change)
              lamina(q, n, c, u, t, seed, 0.038*r*spring, true)
              const stipple = smooth(field(17*u, 58*t+seed)+0.36*change, 1.064, 1.23)
              c.lerp(pigments.ivory, 0.079*stipple*t)
            }
            return [q, c, centre+u, t]
          }
        }
        const cleft = sin(seed*3) > -0.26 ? 0.188+0.027*cos(seed) : 0.015
        grid(nx, lod(8, 13, 23, 82), splitEnd(rows, 0.16*sin(seed), cleft, 3.41, 0.133, seed),
          edge.slice(k*nx, (k+1)*nx+1))
        if (master && j && cos(seed) > -0.55) {
          const t = 0.51 + 0.12*sin(seed)
          const {w, n} = frame(finger, t, axis, 0.52*sin(4.2*t+seed))
          lobule(rows(t)(j*0.96)[0], w.multiplyScalar(j), n, seed, 0.035, centre+j*0.96, t)
        }
      }
    }
  }

  // New marginal proliferations on an older dulse blade. The attachment
  // stays narrow while the free end flares into its own small fan.
  function lobule(start, axis, normal, seed, size, parentU = 0, along = 0) {
    const up = v(0, 1, 0)
    const tip = add(start, axis, size).addScaledVector(up, 1.19*size)
    tip.addScaledVector(normal, size*(0.49 + 0.37*sin(seed)))
    const shoulder = add(tip, normal, -size*0.49).addScaledVector(up, -0.32*size)
    const blade = bezier(start, add(start, axis, 0.52*size), shoulder, tip)
    const side = axis.clone().addScaledVector(up, -1.2).normalize()
    const rows = t => {
      const {p, w, n} = frame(blade, t, side, 0.32*sin(7*t + seed))
      const width = size*(0.05 + 0.33*sin(0.93*PI*t)**1.14)
      return u => {
        const q = add(p, w, u*width*(1+0.125*sin(13*t+u+seed)))
        q.addScaledVector(n, t*width*0.17*sin(6*u + 11*t + seed))
        const c = shade(0x621b33, 0x993437, t, 1 - 0.16*u*u)
        lamina(q, n, c, u, t, seed, width*0.067, true)
        return [q, c, parentU, along]
      }
    }
    grid(16, 32, splitEnd(rows, 0.1, 0.067, 4.2, 0.086, seed))
  }

  switch (id) {
    case 'oarweed': kelp(false); break
    case 'forest-kelp': kelp(true); break
    case 'sugar-kelp': sugar(); break
    case 'eelgrass': grass(); break
    case 'bladderwrack': wrack(); break
    case 'dulse': dulse(); break
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(bladeCoords, 2))
  geometry.computeVertexNormals()
  if (close && firstBlade !== undefined) thickenBlades(geometry, id, detail, firstBlade)
  const roughness = [0.41, 0.54, 0.49, 0.67, 0.45, 0.48][species]
  const material = new T.MeshStandardMaterial({side: T.DoubleSide, vertexColors: true, roughness})
  const group = new T.Group()
  group.name = id
  group.userData.size = heights[species]
  group.add(new T.Mesh(geometry, material))
  return group
}
