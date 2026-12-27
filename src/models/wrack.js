import * as T from '../../vendor/three/three.module.js'
import {foldBlade} from '../fjord/flora/folds.js'
import {perforatedGrid} from '../fjord/flora/perforations.js'

export const ids = ['knotted-wrack', 'toothed-wrack', 'winged-kelp', 'irish-moss']
const { PI, sin, cos, abs, sqrt, exp } = Math
const { smoothstep, lerp } = T.MathUtils
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const radial = a => vec(cos(a), 0, sin(a))
const shift = (p, d, amount) => p.clone().addScaledVector(d, amount)
const tint = (a, b, mix, light = 1) => new T.Color(a).lerp(new T.Color(b), mix).multiplyScalar(light)
const bezier = (...p) => new T.CubicBezierCurve3(...p)
const up = vec(0, 1, 0)
// A small-scale, non-periodic mottling field in material coordinates.
function mottle(x, y, seed) {
  const a = 1.7*x + 0.49*y + seed, b = 1.24*y - 0.41*x
  return 0.55*sin(a + 1.25*sin(b))*cos(b + 0.57*sin(x))
    + 0.28*sin(2.53*b + 1.9*a) + 0.17*cos(4.19*a - 1.7*b)
}

// Each fertile pocket has its own centre. The raised wall and darker pore
// follow the same coordinates through a fold and on both sides of the blade.
function pocket(x, y, seed) {
  let r2 = 1
  for (let i = Math.floor(x)-1; i <= Math.floor(x)+1; i++) {
    for (let j = Math.floor(y)-1; j <= Math.floor(y)+1; j++) {
      const h = i*31.42 + j*73.1 + seed
      const dx = x - i - 0.5 - 0.26*sin(h*3.1)
      const dy = y - j - 0.5 - 0.29*cos(h*2.33)
      r2 = Math.min(r2, (dx*dx+dy*dy)*(1 + 0.34*sin(h)))
    }
  }
  return exp(-10*r2)
}

function frame(curve, t, across, turn = 0) {
  const p = curve.getPoint(t), d = curve.getTangent(t)
  const w = shift(across, d, -across.dot(d)).normalize().applyAxisAngle(d, turn)
  return { p, d, w, n: w.clone().cross(d) }
}

export function build(id, detail = 'high') {
  const master = detail === 'master'
  const lod = (lo, mid, hi, close = hi) => master ? close : detail === 'low' ? lo : detail === 'medium' ? mid : hi
  const pos = [], rgb = [], uv = [], faces = []
  const thickness = new Map()
  // A free blade occupies its own four-unit strip. The rigid parts and
  // shared forks have zero coordinates, so motion starts at the seam.
  function mark(p, c, depth, s = 0, t = 0) {
    if (master && depth) thickness.set(pos.length / 3, depth)
    pos.push(p.x, Math.max(master && depth ? 0.002 : 0, p.y), p.z)
    rgb.push(c.r, c.g, c.b)
    uv.push(s, t)
    return pos.length / 3 - 1
  }

  // Give close-up blades two surfaces and a rounded cortex at free margins.
  // Oppositely directed edges cancel, including the seams inside each fork.
  function thicken() {
    const initial = faces.length, back = new Map(), border = new Map()
    const normals = new Map(), outward = new Map(), rim = new Map()
    const xyz = i => vec().fromArray(pos, 3*i)
    const color = i => new T.Color().fromArray(rgb, 3*i)
    const accumulate = (map, i, axis) => {
      if (!map.has(i)) map.set(i, vec())
      map.get(i).add(axis)
    }
    const stride = pos.length / 3
    function edge(a, b) {
      if (!border.delete(b*stride+a)) border.set(a*stride+b, [a,b])
    }
    for (let j = 0; j < initial; j+=3) {
      const a = faces[j], b = faces[j+1], c = faces[j+2]
      if (!thickness.has(a)) continue
      const p = xyz(a), normal = xyz(b).sub(p).cross(xyz(c).sub(p)).normalize()
      for (const i of [a,b,c]) accumulate(normals, i, normal)
      edge(a,b); edge(b,c); edge(c,a)
    }
    for (const [a,b] of border.values()) {
      const out = xyz(b).sub(xyz(a)).cross(normals.get(a).clone().add(normals.get(b))).normalize()
      accumulate(outward, a, out); accumulate(outward, b, out)
    }
    for (const [i, normal] of normals) {
      const p = xyz(i), r = thickness.get(i)*0.5
      normal.normalize()
      if (outward.has(i)) {
        const out = outward.get(i).normalize()
        const tangent = shift(out, normal, -out.dot(normal)).normalize()
        rim.set(i, mark(shift(p, tangent, 0.64*r), color(i).multiplyScalar(1.11), 0, uv[2*i], uv[2*i+1]))
      }
      back.set(i, mark(shift(p, normal, -r), color(i).multiplyScalar(0.91), 0, uv[2*i], uv[2*i+1]))
      p.addScaledVector(normal, r).toArray(pos, i*3)
    }
    for (let j = 0; j < initial; j+=3) {
      if (back.has(faces[j])) faces.push(back.get(faces[j]), back.get(faces[j+2]), back.get(faces[j+1]))
    }
    for (const [a,b] of border.values()) {
      const r = rim.get(a), s = rim.get(b), x = back.get(a), y = back.get(b)
      faces.push(b,a,r, b,r,s, s,r,x, s,x,y)
    }
  }

  // At a fork, bisect the last row's cells so both daughters can inherit
  // full-width seams with the same resolution as the parent.
  function blade(cols, steps, sample, seam, fork = false) {
    let prev = seam
    for (let j = prev ? 1 : 0; j <= steps; j++) {
      const double = fork && j === steps
      const nx = double ? cols * 2 : cols
      const row = sample(j / steps, j), next = []
      for (let i = 0; i <= nx; i++) next.push(mark(...row(i / nx * 2 - 1)))
      if (prev) for (let i = 0; i < cols; i++) {
        const a = prev[i], b = prev[i+1], k = double ? 2*i : i
        faces.push(a, b, next[k+1], a, next[k+1], next[k])
        if (double) faces.push(b, next[k+2], next[k+1])
      }
      prev = next
    }
    return prev
  }

  function solid(sides, steps, sample, cap) {
    let prev
    for (let j = 0; j <= steps; j++) {
      const row = sample(j / steps), next = []
      for (let i = 0; i < sides; i++) next.push(mark(...row(2 * PI * i / sides)))
      if (prev) for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        faces.push(prev[i], prev[k], next[k], prev[i], next[k], next[i])
      }
      prev = next
    }
    const end = mark(...cap)
    for (let i = 0; i < sides; i++) faces.push(prev[i], prev[(i+1)%sides], end)
  }

  function holdfast(r) {
    solid(lod(6, 13, 26, 70), lod(1, 3, 5, 13), t => a => {
      const ridges = cos(7*a + 2*t) + 0.5*sin(4*a)
      const grain = master ? mottle(cos(a)*8, sin(a)*8+t*3, 1) : 0
      const p = radial(a).multiplyScalar(r * (1-0.8*t) * (1 + 0.18*ridges + 0.095*grain))
      p.y = r * (0.55 + 0.07*ridges + 0.044*grain) * t**1.6
      return [p, tint(0x362117, 0x745224, t, 0.95 + ridges*0.17 + 0.19*grain)]
    }, [vec(0, r*0.61), new T.Color(0x684424)])
  }

  // Chondrus and Fucus both divide into paired flattened branches.
  // The former has frilled rounded lobes, the latter a rib and sawteeth.
  function fans(moss) {
    holdfast(moss ? 0.012 : 0.029)
    const count = moss ? lod(3, 4, 4) : 2
    const cols = lod(1, 2, 5, moss ? 14 : 16)
    let tipIndex = 0
    for (let i = 0; i < count; i++) {
      const az = (moss ? 2.36 : 2.03)*i + 0.13
      const axis = radial(az), out = radial(az + PI/2)
      const scale = 0.92 + 0.13*cos(i*2.13)
      const reach = (moss ? 0.16 + 0.11*i : 0.17 + 0.1*i)
      const along = a => shift(vec(0, cos(a)), axis, sin(a))

      function branch(start, level, angle, seed, seam, roll) {
        // Some ends have just begun another division. A short common neck
        // opens into two unequal lobes, with the older tips still undivided.
        const divides = level === 3 && sin(seed*5.37) > (moss ? -0.52 : 0.06)
        const last = level >= 3 && !divides
        const tag = last ? 4*(++tipIndex) : 0
        const ripe = !moss && last && sin(seed*2.3)>-0.36
        const worn = last && !ripe ? smoothstep(cos(3.38*seed), 0.12, 0.84) : 0
        const length = (moss ? [0.04, 0.042, 0.04, divides ? 0.023 : 0.041, 0.023]
          : [0.146, 0.145, 0.126, divides ? 0.066 : 0.14, 0.085])[level]
          * scale * (1 + (level > 2 ? 0.21 : 0.12)*cos(2.2*seed)) * (1 - 0.23*worn)
        // A short terminal fork flexes over only part of a full blade's
        // arc. This keeps the fork from stretching away from its parent.
        const flex = last ? Math.min(1, Math.max(0.12, length/(moss ? 0.099 : 0.308))) : 0
        const width = (moss ? [0.0032, 0.0038, 0.0046, 0.0054, 0.004][level]
          : [0.0136, 0.0152, 0.0139, 0.0128, 0.0091][level]) * (1 + 0.14*sin(2.67*seed))
        const heading = along(angle), across = along(angle + PI/2)
        const drift = reach + 0.16*cos(seed) + 0.047*level
        const end = shift(start, heading, length).addScaledVector(out, drift*length)
        end.z += length*level*0.058
        const bow = shift(end, heading, -0.34*length).addScaledVector(out, -length*(drift*0.55 + 0.13*sin(seed)))
        bow.addScaledVector(across, 0.17*length*sin(4.2*seed))
        if (last) {
          bow.y += 0.12*length
          end.y -= 0.2*length*(0.55 + 0.45*cos(seed))
        }
        const curve = bezier(start, shift(start, heading, length*0.34)
          .addScaledVector(out, drift*length*0.24), bow, end)
        const turn = (moss ? 0.59 : 0.43)*sin(3.74*seed)
        const teeth = Math.round(length*(102 + 13*sin(seed*1.6)))
        const steps = moss ? (level === 4 ? lod(2, 4, 9, 21) : lod(3, 6, 8, last ? 34 : 23))
          : (level === 0 ? lod(5, 12, 18, teeth*6) : lod(4, 10, 2*teeth, teeth*6))
        const warmth = 0.5 + 0.5*cos(seed*1.94)
        const edge = blade(cols, steps, (t, j) => {
          const release = seam ? smoothstep(t, 0, level === 4 ? 0.34 : 0.22) : 1
          const twist = lerp(roll, turn, t) + 0.37*sin(t*PI)*sin(seed + 6*t)
          const {p, w, d, n} = frame(curve, t, across, twist)
          const stage = (level === 4 ? 3.5+t*0.5 : level + (divides ? t*0.5 : t))/4
          const base = level ? 1 : 0.18 + 0.82*smoothstep(t, 0, 0.79)
          const fan = last ? (moss ? 0.86 + (0.69+0.41*warmth)*smoothstep(t, 0, 0.84) - 0.16*t**9
            : 0.89 + 0.23*sin(PI*t) - (ripe ? 0.44 : 0.23)*t**5) : 0.91 + (moss ? 0.72 : 0.46)*t**3
          const r = width*base*fan
          const fertile = ripe ? smoothstep(t, 0.08, 0.48) : 0
          // A crescent grazed from one margin interrupts the row of teeth.
          const bite = worn*smoothstep(0.13-abs(t-0.66-0.14*sin(seed)), 0, 0.13)
          return u => {
            const rim = u**4, phase = 11*t + seed + 1.9*u
            const missing = bite*Math.max(0, u*Math.sign(cos(seed)))
            const grain = master ? mottle(6*u, 27*t, seed) : 0
            // Teeth rise gradually and end with a short cut back toward the rib.
            const fraction = t*teeth + 0.17*sin(19*t+seed+u) + 0.21*u + 0.36*sin(5*t+seed)
            const z = fraction - Math.floor(fraction)
            const cusp = Math.min(z*1.45, (1-z)*3.23) * (0.92+0.22*sin(24*t+seed+u))
            const tooth = moss ? 0 : (master ? cusp*smoothstep(1-t, 0, 0.067)
              : (j%2 && j < steps ? 0.88 + 0.22*cos(33*t+seed+u) : 0))
              * smoothstep(stage, 0.09, 0.22)*(1 - 0.69*fertile)*(1 - missing)
            const s = 0.077*cos(phase) + 0.059*sin(18*t+2*u) + 0.045*grain
            const q = shift(p, w, r*u*(1 - 0.28*missing)*(1 + rim*(s + 0.31*tooth)))
            // Divide the midrib before the lamina itself splits.
            const rib = abs(u) - (last ? 0 : 0.5*smoothstep(t, 0.68, 1))
            const raised = moss ? 0 : (master ? exp(-58*rib*rib) : (1-abs(rib))**4)*(1-fertile)
            q.addScaledVector(n, r*(u*u*(0.17 + (moss ? 0.32 : 0.16)*cos(phase))
              + (master ? 0.07 : 0.16)*raised))
            const round = !last ? 0 : moss ? 0.31*t**3 : 0.46*t**7
            q.addScaledVector(d, rim*r*((master ? 0.17 : 0.21)*tooth - round))
            const tone = 0.88 + 0.18*cos(2.8*seed) + 0.09*sin(phase*1.54) + 0.08*cos(7*u + seed) + 0.21*grain
            let c, depth
            if (moss) {
              // Broad tips pucker across their whole width. Each shallow
              // indentation and the blue sheen follow a curled scallop.
              const scallop = cos((5.4 + 2.6*warmth)*u + 0.52*sin(seed))
              const tip = last ? t**3 : 0
              const notch = 0.5 + 0.5*scallop
              q.addScaledVector(d, r*tip*(0.13 - 0.37*notch - 0.12*u*sin(seed)))
              q.addScaledVector(n, r*(0.16*tip*sin(u*6+seed) + 0.12*rim*sin(21*t + 3.6*u + seed)))
              c = tint(0x2c1722, 0x823244, stage**1.6, tone)
              c.lerp(new T.Color(0xba5541), (0.11*rim+0.56*warmth)*stage**3)
              const sheen = (0.35 + 0.31*cos(2.16*seed))*smoothstep(tip, 0.27, 1)
              c.lerp(new T.Color(0x9384fa), sheen*(0.52+0.48*(1-notch)))
              depth = 0.00032 + 0.00039*(1-rim)*(1-0.5*stage)
              if (master) {
                const spot = stage > 0.69 && warmth > 0.44 ?
                  pocket(2.8*u, length*t/0.003, seed)*smoothstep(stage, 0.69, 0.86) : 0
                depth += 0.00026*spot
                q.addScaledVector(n, r*(0.023*grain + 0.04*tip*sin(12*u+seed)))
                c.lerp(new T.Color(0x4b1c2d), 0.5*spot)
                c.lerp(new T.Color(0xf7c8bd), 0.48*smoothstep(grain, 0.68, 0.96)*stage)
              }
            } else {
              c = tint(0x44361d, 0x747130, stage, tone)
              c.lerp(new T.Color(0xb9a656), 0.58*raised + 0.27*tooth*rim)
              c.lerp(tint(0x98702b, 0xd39d3e, warmth, tone), 0.88*fertile)
              depth = 0.0005 + 0.0018*raised + 0.0021*fertile*(1-rim)
              if (last && !ripe) q.addScaledVector(d, -0.39*r*t**7*exp(-17*u*u))
              if (master) {
                const pit = fertile ? pocket(2.6*u, t*length/0.0051, seed)*(1-rim) : 0
                depth += fertile*(0.0022*pit - 0.0015*pit**6)
                q.addScaledVector(n, r*(0.014*grain + 0.038*rim*sin(39*t+seed+u)))
                c.lerp(new T.Color(0x492813), fertile*pit**2*0.82)
                c.lerp(new T.Color(0xeac060), 0.25*fertile*sin(PI*pit))
                c.lerp(new T.Color(0xdccb70), 0.31*abs(u)*smoothstep(grain, 0.49, 0.81))
              }
            }
            if (missing) {
              c.lerp(new T.Color(moss ? 0xd68d79 : 0xc99540), 0.48*missing*rim)
              depth *= 1-0.38*missing
            }
            if (release < 1) {
              const from = seam[Math.round((u+1)*cols/2)]
              const parent = vec().fromArray(pos, 3*from).sub(start).add(p)
              q.lerp(parent, 1-release)
              c.lerp(new T.Color().fromArray(rgb, from*3), 1-release)
              if (master) depth = lerp(thickness.get(from), depth, release)
            }
            return [q, c, depth, last ? tag + u : 0, flex*t]
          }
        }, seam, !last || (moss && (master || detail === 'high')))
        if (last) return
        for (const sign of [-1, 1]) {
          const section = sign < 0 ? edge.slice(0, cols+1) : edge.slice(cols)
          const left = vec().fromArray(pos, section[0]*3)
          const right = vec().fromArray(pos, section[cols]*3)
          const spread = (moss ? [0.48, 0.39, 0.37, 0.36] : [0.38, 0.30, 0.23, 0.18])[level]
          branch(left.lerp(right, 0.5), level+1, angle*0.82 + spread*sign*(1 + 0.17*sin(seed*2.67)) + 0.068*cos(seed),
            seed*1.77 + 1.13*sign, section, turn)
        }
      }
      branch(shift(vec(), out, 0.001), 0, 0.13*sin(az), 1.17 + 4.27*i, null, 0)
    }
  }

  // Flattened lateral receptacle with a narrow stalk end and porous skin.
  function receptacle({p, d, w, n}, size, seed) {
    const rings = lod(1, 2, 4, 10)
    const sides = lod(3, 4, 6, 12)
    const h = size*(1.59 + 0.23*sin(1.4*seed))
    const ripe = 0.5 + 0.47*cos(seed*1.71)
    const paint = (t, a) => tint(0x623f16, tint(0x997028,0xf2b946,ripe), t,
      0.9 + 0.15*cos(seed+3*a+t*4) + 0.13*sin(7*a+seed))
    const foot = mark(shift(p, d, -h), paint(0, 0))
    let prev
    for (let j = 1; j <= rings; j++) {
      const t = j/(rings+1), lat = (t - 0.5)*PI
      const center = shift(p, d, h*sin(lat)).addScaledVector(w, 0.22*size*cos(lat)*cos(seed)), row = []
      const r = size*cos(lat)*(1 + 0.43*sin(lat))
      for (let k = 0; k < sides; k++) {
        const a = k*PI*2/sides
        const grain = master ? mottle(4*cos(a)+seed, t*12 + 2*sin(a), seed) : 0
        const pit = smoothstep(grain, 0.28, 0.73)
        const bumps = master ? 0.047*grain + 0.046*cos(4*a+t) - 0.11*pit : 0
        const width = r*(1 + bumps)
        const q = shift(center, w, width*cos(a)).addScaledVector(n, -(0.35+0.36*ripe)*width*sin(a))
        const c = paint(t, a).multiplyScalar(1+0.17*grain)
        if (master) c.lerp(new T.Color(0x573e19), pit*0.62)
        row.push(mark(q, c))
      }
      for (let i = 0; i < sides; i++) {
        const k = (i+1)%sides
        if (prev) faces.push(prev[i], prev[k], row[k], prev[i], row[k], row[i])
        else faces.push(foot, row[k], row[i])
      }
      prev = row
    }
    const tip = mark(shift(p, d, h), paint(1, 0))
    for (let i = 0; i < sides; i++) faces.push(prev[i], prev[(i+1)%sides], tip)
  }

  // Fine red filaments attached to the lower straps on older shoots.
  function tuft({p,w,n,d}, seed) {
    for (let i = 0; i < 24; i++) {
      const angle = i*2.4
      const axis = w.clone().multiplyScalar(cos(angle)).addScaledVector(d, sin(angle))
      const length = 0.028 + 0.014*sin(4.1*i+seed)
      const end = shift(p, axis, length*(0.76+0.24*sin(seed+angle))).addScaledVector(n, length*0.79)
      end.y += 0.009
      const strand = bezier(p, shift(p, n, length*0.49), shift(end, d, -0.016), end)
      const c = new T.Color(0x813633)
      solid(5, 7, t => {
        const f = frame(strand, t, axis)
        const r = 0.00071*(1 - t*0.82)
        return a => [shift(f.p, f.w, r*cos(a)).addScaledVector(f.n, -r*sin(a)),
          tint(0x3d1421, c, t, 0.92 + 0.22*sin(i))]
      }, [end, c])
    }
  }

  function cluster({p,w,d,n}, seed) {
    const count = 2 + (sin(seed)>0 ? 1 : 0)
    for (let i = 0; i < count; i++) {
      const a = seed + i*PI*2/count
      const sign = i%2 ? 1 : -1
      const arm = w.clone().multiplyScalar(sign).addScaledVector(n, i === 2 ? 1.96 : 0.48*sin(a)).normalize()
      const start = shift(p, d, 0.003*i)
      const size = 0.0079 + 0.0021*sin(2.14*a)
      const tip = shift(start, d, 0.009 + 0.006*cos(3*a)).addScaledVector(arm, 0.013+0.003*sin(a))
      const branch = bezier(start, shift(start, arm, 0.008), shift(tip, d, -0.007), tip)
      const side = d.clone().cross(arm).normalize()
      solid(lod(3, 3, 4, 6), master ? 4 : 2, t => {
        const f = frame(branch, t, side)
        return a => [shift(f.p, f.w, 0.0011*cos(a)).addScaledVector(f.n, -0.0011*sin(a)),
          tint(0x594418, 0x997221, t)]
      }, [tip, new T.Color(0x95761f)])
      const f = frame(branch, 0.74, side)
      f.p.copy(tip).addScaledVector(f.d, size*1.08)
      receptacle(f, size, seed+i)
    }
  }

  function knotted() {
    holdfast(0.035)
    const shoots = [
      [0.24, 1.10, 0.14], [2.84, 0.94, 0.17],
      [1.57, 0.83, -0.27], [4.72, 0.71, -0.19]
    ]
    for (let i = 0; i < lod(3, 4, 4); i++) {
      const [az, h, spread] = shoots[i]
      const axis = radial(az), out = radial(az + PI/2)
      const nodes = []
      for (let j = 0; j <= 8; j++) {
        const t = j/8
        const p = shift(vec(0, h*t, 0.19*t*t), axis, spread*(t + 0.15*sin(6*t)))
        p.addScaledVector(out, t*(0.06 + 0.035*cos(11*t+az)))
        p.addScaledVector(axis, 0.021*sin(PI*t)*sin(15*t+az))
        nodes.push(p)
      }
      const main = new T.CatmullRomCurve3(nodes)
      const strand = t => frame(main, t, axis, 0.66*sin(13*t + az) + 0.47*sin(5*t+az))
      const sideColor = (u, t, seed) => tint(0x302015, 0x937027, t*t*0.75+0.12*(1+cos(az+5.1*t)),
        0.94 + 0.17*sin(seed + 22*t) + 0.12*cos(u*4.4+seed) + 0.14*u*u)
      const floats = Array.from({length: i < 2 ? 4 : 3}, (_, j) => ({
        t: (j + 0.63)/(i < 2 ? 4 : 3) + 0.023*sin(az+2*j),
        r: 0.0154*(1.14 - 0.26*j/4 + 0.1*sin(az+j)),
        elongation: 2.12 + 0.23*cos(az+2.86*j)
      }))
      // Locally inflate the same skin as the strap. Add rings at both necks
      // so the transition survives even the coarser dive meshes.
      const steps = lod(9, 19, 34, 164)
      const rows = Array.from({length:steps+1}, (_, j) => j/steps)
      const rings = lod(1, 2, 5, 9)
      for (const f of floats) for (let k = -rings; k <= rings; k++) {
        const t = f.t + f.elongation*f.r*k/(rings*h)
        if (t>0 && t<1 && rows.every(v=>abs(v-t) > 0.00075)) rows.push(t)
      }
      rows.sort((a,b) => a-b)
      solid(lod(4, 6, 10, 20), rows.length-1, s => {
        const t = rows[Math.round(s*(rows.length-1))]
        const {p, w, n} = strand(t)
        const strap = 0.0085*(0.98 + 0.14*cos(37*t+az) - 0.68*t**14)
        let radius = strap, deep = 0.0018*(1-0.42*t), swell = 0
        for (const f of floats) {
          const z = (t-f.t)*h/(f.elongation*f.r)
          if (abs(z)>=1) continue
          swell = (1-z*z)**1.65
          radius = lerp(strap, f.r*(1-0.14*z), swell)
          deep = lerp(deep, 0.89*f.r*(1-0.19*z), (1-z*z)**1.36)
        }
        return a => {
          const u = cos(a), v = sin(a)
          const grain = master ? mottle(4*u + 2*v, 124*t, az) : 0
          const q = shift(p, w, u*radius*(1+0.024*grain))
            .addScaledVector(n, -deep*v*(1+0.026*grain) + strap*u*u*0.16*(1-swell))
          const c = sideColor(u, t, az).lerp(new T.Color(0xc48a36), swell*(0.26+0.31*t))
          return [q, c.multiplyScalar(1 + 0.19*grain - 0.17*v*v*(1-swell))]
        }
      }, [main.getPoint(1), sideColor(0,1,az)])
      if (master) {
        tuft(strand(0.26 + 0.042*cos(az)), az)
        if (i === 0 || i === 2) tuft(strand(0.54), az+2.4)
      }
      if (detail !== 'low') for (let j = 0; j < 10; j += detail === 'medium' ? 3 : 1) {
        const t = 0.103 + 0.087*j + 0.014*cos(az+5*j)
        if (floats.some(f => abs(t-f.t)*h < (f.elongation+0.13)*f.r)) continue
        cluster(strand(t), az+j*3.98)
      }

      for (let j = 0; j < 12; j++) {
        if (detail === 'low' && j%4 > 1) continue
        const t = 0.074 + j*0.078 + 0.017*sin(az+3.6*j)
        const seed = az + 2.11*j, sign = j%2 ? 1 : -1
        const {p, w, n, d} = strand(t)
        const length = (0.215 + 0.062*sin(1.71*seed))*(1.19 - 0.71*t)
        const tag = 4*(12*i+j+1)
        const flex = Math.min(1, length/0.32)
        const end = shift(p, w, sign*length*(0.34 + 0.16*sin(seed)))
          .addScaledVector(d, length).addScaledVector(n, 0.052*cos(2*seed))
        const lateral = bezier(p, shift(p, w, sign*0.035).addScaledVector(d, 0.029),
          shift(end, d, -length*0.28).addScaledVector(w, 0.027*sign), end)

        function sprig(curve, primary) {
          const band = u => frame(curve, u, w, 0.56*sin(6*u+seed))
          const old = primary && length > 0.19 && j%3 !== 0
          blade(lod(1, 1, 2, 8), primary ? lod(4, 7, 12, 32) : lod(0, 4, 7, 17), u => {
            const {p, w, n} = band(u)
            const float = old ? Math.max(0, 1 - ((u-0.63)*length/0.023)**2)**1.5 : 0
            const r = (primary ? 0.0069 : 0.0049)*(0.94 + 0.15*sin(14*u+seed) - 0.48*u**9) + float*0.0058
            return x => {
              const grain = master ? mottle(3*x, 19*u, seed) : 0
              return [shift(p, w, x*r*(1+0.063*grain)).addScaledVector(n, r*(x*x*0.21*(1-float)+0.034*grain)),
                sideColor(x, t*0.7 + u*0.3, seed).multiplyScalar(1+grain*0.22),
                0.00069 + 0.0011*(1-x*x)*(1-u*0.41) + 0.018*float*sqrt(Math.max(0,1-x*x)),
                tag + (primary ? x : x*u), flex*(primary ? u : 0.49 + 0.43*u)]
            }
          })
          return band
        }
        const sample = sprig(lateral, true)
        if (detail !== 'low' && j%2 === 1) {
          const a = sample(0.49)
          const b = shift(a.p, a.w, 0.045*sign).addScaledVector(a.d, length*0.43).addScaledVector(a.n, 0.021)
          sprig(bezier(a.p, shift(a.p, a.w, 0.024*sign), shift(b, a.d, -0.041), b), false)
        }
        // The stalks and receptacles follow the point where they attach
        // to the lateral. They must not acquire an independent flutter.
        if ((master && j%3 !== 1) || (detail === 'medium' && j%3 === 0)) {
          const at = 0.39 + 0.19*sin(seed), first = uv.length
          if (master) cluster(sample(at), seed)
          else receptacle(sample(at), 0.0073, seed)
          for (let k = first; k < uv.length; k += 2) {
            uv[k] = tag
            uv[k+1] = flex*at
          }
        }
      }
    }
  }

  function winged() {
    const x = vec(1)
    const heel = vec(0.023, 0.36, 0.041)
    const stem = bezier(vec(), vec(-0.014, 0.12, 0.008), vec(0.018, 0.23, 0.039), heel)
    const amber = t => tint(0x573318, 0xc49445, t)
    solid(lod(4, 6, 10, 34), lod(4, 6, 12, 41), t => {
      const {p, w, n} = frame(stem, t, x)
      const r = 0.0092*(1 - 0.13*t + 0.62*(1-t)**6 + 0.18*t**5)
      return a => {
        const grain = master ? mottle(6*cos(a), t*17 + 4*sin(a), 1) + 0.54*sin(13*a+6*t) : 0
        const radius = r*(1+0.034*grain)
        return [shift(p, w, radius*cos(a)).addScaledVector(n, -0.7*radius*sin(a)),
          amber(t).multiplyScalar(0.91 + 0.14*cos(3*a) + 0.14*grain)]
      }
    }, [heel, amber(1)])

    for (let j = 0; j < lod(0, 7, 11, 16); j++) {
      const a = 2.4*j
      const r = 0.062 + 0.016*sin(7.2*j)
      const root = bezier(stem.getPoint(0.09 + 0.02*cos(a)), shift(vec(0, 0.019), radial(a), 0.37*r),
        shift(vec(0, 0.033), radial(a+0.41), 0.89*r), radial(a).multiplyScalar(r))
      function hapteron(curve, size, length) {
        const at = curve.getPoint(1)
        solid(lod(4, 4, 4, 10), length, t => {
          const {p, w, n} = frame(curve, t, radial(a+PI/2))
          const radius = size*(1 - 0.8*t)
          return b => {
            const grain = master ? mottle(cos(b)*3, t*7, a) : 0
            const f = radius*(1 + 0.16*grain)
            return [shift(p, w, f*cos(b)).addScaledVector(n, -f*sin(b)),
              tint(0x82582a, 0x3a2016, t, 1+0.21*grain)]
          }
        }, [at, amber(0)])
      }
      hapteron(root, 0.007, lod(0, 3, 5, 15))
      if (master) for (const sign of [-1,1]) {
        const p = root.getPoint(0.51+0.16*sign)
        const arm = radial(a + sign*0.91)
        const tip = shift(p, arm, 0.031)
        tip.y = 0
        hapteron(bezier(p, shift(p, arm, 0.011),
          shift(tip, up, 0.009).addScaledVector(arm, -0.006), tip), 0.0031, 8)
      }
    }

    // Dense rows of curved, fleshy sporophylls. Younger, shorter blades
    // sit close to the stipe near the transition into the main wing.
    const pairs = lod(4, 7, 10)
    for (let k = 0; k < pairs; k++) for (const s of [-1, 1]) {
      const j = Math.round(9*k/(pairs-1))
      const tag = 4*(2 + 2*j + (s > 0 ? 1 : 0))
      const phase = 2.27*j + 1.12*s
      const age = 1 - j/9
      const base = stem.getPoint(0.89 - 0.43*age + 0.012*s)
      const spread = radial(0.54*sin(phase)).multiplyScalar(s)
      const length = 0.125 + 0.064*age + 0.023*cos(phase)
      const end = shift(base, spread, length*(0.7+0.27*sin(phase)))
        .addScaledVector(up, length*(0.63 - 0.38*age + 0.36*cos(phase)))
      end.z += 0.049 + 0.026*cos(j*3.28)
      const flap = bezier(base, shift(base, spread, length*0.43).addScaledVector(up, 0.016*sin(phase)),
        shift(end, up, -length*(0.23+0.16*sin(phase))).addScaledVector(spread, -length*0.18), end)
      const axis = radial(1.57 + 0.24*sin(phase))
      blade(lod(1, 2, 4, 12), lod(5, 7, 10, 27), t => {
        const {p, d, w, n} = frame(flap, t, axis, 0.67*sin(4*t + phase) + s*0.5)
        const r = 0.0019 + (0.011 + 0.006*age)*sqrt(smoothstep(t, 0, 0.39))*(1 - 0.78*t**5)
        return u => {
          const grain = master ? mottle(7*u, 17*t, phase) : 0
          const q = shift(p, w, r*u*(1 + 0.034*grain)).addScaledVector(n, r*u*u*(0.44+0.18*sin(phase + 8*t)))
          q.addScaledVector(d, -0.004*u*u*t**6)
          const c = tint(0x925822, 0xd69a48, smoothstep(t, 0.05, 0.8),
            0.87 + 0.15*cos(phase) + 0.08*sin(phase + t*16))
          const stain = smoothstep(t, 0.17, 0.42)*(1 - smoothstep(t, 0.75, 0.96))
            * (1 - smoothstep(abs(u), 0.44 + 0.076*grain, 0.8))
          c.lerp(new T.Color(0x533015), stain*age*0.84)
          if (master) {
            c.multiplyScalar(1 + 0.15*grain)
            q.addScaledVector(n, 0.00035*grain)
          }
          return [q, c.lerp(new T.Color(0xf2c770), u**4*0.32), 0.00081 + 0.0017*(1-u*u) + 0.001*stain, tag+u, t]
        }
      })
    }

    // Concentrate samples at the rib to retain the pale ridge and at the
    // margins for asymmetric waves and tattered outer edges.
    const path = new T.CatmullRomCurve3([
      heel, vec(0.027, 0.63, 0.081), vec(-0.03, 0.91, 0.047),
      vec(-0.07, 1.29, 0.16), vec(0.051, 1.61, 0.29),
      vec(0.146, 1.76, 0.59), vec(0.132, 1.70, 0.92), vec(0.19, 1.55, 1.24)
    ])
    const fractions = lod([0, 0.09, 1], [0, 0.08, 0.43, 0.79, 1],
      [0, 0.066, 0.14, 0.37, 0.64, 0.86, 1],
      [0, 0.018, 0.036, 0.05, 0.063, 0.074, 0.093, 0.129, 0.18, 0.25, 0.31,
        0.37, 0.43, 0.49, 0.55, 0.61, 0.675, 0.73, 0.785, 0.84, 0.89, 0.94, 0.975, 1])
    const steps = lod(47, 81, 164, 396)
    // A gap in the sheet makes each rip a real open edge. Its two lips
    // curl away independently and receive rounded margins in thicken().
    const tears = [[0.47, 1, 0.59], [0.64, -1, 0.35], [0.71, 1, 0.18],
      [0.79, -1, 0.26], [0.84, 1, 0.66], [0.91, 1, 0.23], [0.94, -1, 0.46], [0.97, 1, 0.17]]
    const cols = fractions.length - 1
    const slits = new Map(tears.map(([at,side,stop]) => [Math.round(at*steps), [side, stop]]))
    const open = (j, i) => {
      const cut = slits.get(j)
      if (!cut || (i < cols ? -1 : 1) !== cut[0]) return false
      return fractions[i < cols ? cols-i-1 : i-cols] >= cut[1]
    }
    const wing = (t, j) => {
      const {p, w, n, d} = frame(path, t, x, 0.58*sin(10*t) + 0.13*sin(19*t) - 1.35*t*t)
      const fullness = sqrt(smoothstep(t, 0, 0.12))*(1 - 0.54*t**7 - 0.34*t**29)
      const rib = 0.0082*(1 - 0.65*t*t)
      const width = 0.107*fullness*(1 + 0.087*cos(21*t))
      return f => {
        // Vertices along a hole rim lie between columns of this uneven
        // grid. Interpolate on the same width profile as the surrounding wing.
        const column = abs(f)*cols, i = Math.min(cols-1, Math.floor(column)), sign = Math.sign(f)
        const u = lerp(fractions[i], fractions[i+1], column-i)*sign, edge = u**4
        const phase = 58*t + 2.7*u + 1.48*sin(18*t)
        const ripple = sin(phase) + 0.32*sin(1.81*phase)
        let cut = 0, lip = 0
        if (detail !== 'low') for (const [at, side, stop] of tears) {
          if (side !== sign) continue
          const delta = j - Math.round(at*steps) + 0.5
          if (abs(delta)>steps*0.033) continue
          const pull = smoothstep(abs(u), stop, 1)*exp(-abs(delta)/(0.008*steps))
          cut = Math.max(cut,pull)
          lip += Math.sign(delta)*pull
        }
        const ridge = master ? 0.063 : fractions[1]
        const point = Math.min(1, abs(u)/ridge)
        const sheet = Math.max(0, (abs(u)-ridge)/(1-ridge))
        const profile = 1 - cut*(detail === 'medium' ? 0.77 : 0.24)
        const grain = master ? mottle(11*u, 187*t, 1.31) : 0
        const dx = sign*(rib*point + sheet*profile*(width*(1 + 0.066*edge*ripple + 0.012*edge*grain)
          + (master ? 0.005 : 0)))
        const q = shift(p, w, dx + u*0.0017)
        const crest = sqrt(1-point*point)
        const fold = (master ? 238 : 174)*t + 2.6*sin(26*t+u) + 4.3*u*u + 0.59*sin(12*u+47*t)
        const ridgelet = detail === 'low' ? 0 : sin(fold)*(0.6 + 0.4*cos(phase+u))
        q.addScaledVector(d, fullness*(0.009*lip + 0.0031*sheet*ripple + 0.012*t**12*sin(11*u)))
        q.addScaledVector(n, (master ? 0.054 : 0.69)*rib*crest + fullness*profile*(
          0.011*u*u + 0.023*edge*ripple + 0.012*lip + 0.008*sheet*ridgelet + 0.003*u*sin(7*u+30*t)))
        const c = tint(0x945a21, 0x402115, smoothstep(t, 0.01, 0.95),
          0.91 + 0.14*ripple + 0.12*ridgelet + 0.074*sin(21*u + 71*t))
        c.lerp(new T.Color(0xce8e35), (0.19+0.3*cut)*edge)
        c.lerp(tint(0xe4b953, 0x995329, t), 0.75*crest + 0.25*(1-smoothstep(abs(u), ridge, ridge+0.034)))
        if (master || detail === 'high') foldBlade(q, w, n, c, u, t, 1.31, width, id, master)
        if (master) {
          const vein = sin(53*u + 7*sin(17*t+u) + 0.71*grain)
          q.addScaledVector(n, fullness*sheet*(0.0013*grain + 0.0008*vein + 0.0039*edge*sin(173*t+u)))
          c.multiplyScalar(1 + 0.16*grain + 0.051*vein)
          c.lerp(new T.Color(0xe59435), 0.21*smoothstep(grain, 0.46, 0.83))
        }
        const skin = 0.00072*(1 - 0.31*edge - 0.18*cut + 0.09*grain + 0.06*ridgelet)
        return [q, c, skin + 1.69*rib*crest, 4+u, t]
      }
    }
    if (master || detail === 'high') {
      // Localised damage on the older wing, clear of the midrib and slits.
      const holes = [[-0.62, 0.55, 0.043, 0.0042], [0.54, 0.68, 0.065, 0.0095],
        [0.65, 0.755, 0.038, 0.0034], [-0.56, 0.863, 0.074, 0.0071]]
      perforatedGrid(2*cols, steps, wing, null, mark, faces, 1.31, holes, open)
    } else blade(2*cols, steps, wing)
  }

  switch (id) {
    case 'knotted-wrack': knotted(); break
    case 'toothed-wrack': fans(false); break
    case 'winged-kelp': winged(); break
    case 'irish-moss': fans(true); break
    default: throw new RangeError('Unknown alga ' + id)
  }
  if (master) thicken()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  const group = new T.Group()
  group.name = id
  group.userData.size = [1.1, 0.56, 1.8, 0.18][ids.indexOf(id)]
  group.add(new T.Mesh(g, new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: 0.73
  })))
  return group
}
