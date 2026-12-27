import * as T from '../../vendor/three/three.module.js'

export const ids = ['sea-lemon']

const { PI, sin, cos, abs, max, min, floor, hypot, sqrt } = Math
const tau = 2 * PI
const vec = (x, y, z) => new T.Vector3(x, y, z)
const tint = (a, b = a, t = 0) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)))

// Archidoris pseudoargus. Dimensions below are fractions of the mantle length.
export function build(id, detail = 'high') {
  const master = detail === 'master'
  const lod = detail === 'low' ? 0 : detail === 'medium' ? 1 : master ? 3 : 2
  const size = 0.098
  let seed = 138
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const pos = [], rgb = [], idx = []
  function vertex(p, c) {
    rgb.push(min(1, c.r), min(1, c.g), min(1, c.b))
    return pos.push(p) - 1
  }
  // Each section winds about its growth axis. A point section closes a tip.
  function section(n, fn) {
    return Array.from({ length: n }, (_, i) => fn(tau * i / n))
  }
  function join(a, b) {
    for (let i = 0; i < max(a.length, b.length); i++) {
      const j = (i + 1) % max(a.length, b.length)
      if (a.length > 1) idx.push(a[i], a[j], b[i] ?? b[0])
      if (b.length > 1) idx.push(a[j] ?? a[0], b[j], b[i])
    }
    return b
  }
  function ring(p, r, n, c) {
    return section(n, a => vertex(vec(p.x + r*cos(a), p.y, p.z - r*sin(a)), c))
  }

  // The mantle turns gently ahead of the gill pocket and flares at the head.
  const bend = x => 0.027*sin(7*x - 0.5) + 0.009*sin(13*x + 0.18)
  const gillX = -0.293, headX = 0.338, headZ = 0.113
  const clamp = x => min(1, max(0, x))
  const mix = (a,b,t) => a + (b-a)*t
  const ease = t => t*t*(3-2*t)
  function grain(x,z) {
    let value = Math.imul(x, 31566187) ^ Math.imul(z, 10585037)
    value = Math.imul(value ^ value >>> 16, 0x45d9f3b)
    return (value ^ value >>> 15)/2147483648
  }
  function cloud(x,z) {
    const i = floor(x), j = floor(z), u = ease(x-i), v = ease(z-j)
    return mix(mix(grain(i,j), grain(i+1,j), u), mix(grain(i,j+1), grain(i+1,j+1), u), v)
  }
  // Sulphur-yellow ground, patches of salmon and ochre, then much finer
  // rust flecks. Let the same pigment pass over the crowns and through
  // the spaces between them. Y keeps the fields varied on steep flanks.
  function pigment(p) {
    const {x,y,z} = p
    const u = x + 0.028*cloud(16*x, 17*z-3*y) + 0.006*cloud(79*z,72*x)
    const v = z + 0.025*cloud(21*z,17*x-7*y) + 0.006*cloud(61*x,83*z)
    const field = cloud(6*u+31, 8*v-4*y) + 0.44*cloud(13*v+8*y,17*u)
    const broken = cloud(23*u+21*y, 34*v) + 0.45*cloud(46*v-31*y, 63*u)
    const speck = cloud(139*x-104*y, 141*z) + 0.49*cloud(303*z+175*y, 282*x)
    const yellow = tint(0xe97828, 0xffcf51, 0.67 + 0.43*field + 0.42*broken)
    const coral = ease(clamp(0.33 - 0.64*field + 0.57*broken + 0.31*speck + 0.15*clamp(5*y)))
    yellow.lerp(tint(0xe97a3c, 0xbd442d, 0.58 - 0.44*broken), coral)
    yellow.lerp(tint(0xffeab1), 0.58*ease(clamp(0.78*field - 0.51*broken + 0.54*speck)))
    yellow.lerp(tint(0x702d1c), 0.76*ease(clamp(-1.27*broken - 1.03*speck - 0.88)))
    return yellow.multiplyScalar(0.88 + 0.17*speck)
  }

  // The foot is pinched in under a broad, gently folded lip. Continue the
  // same surface over the dorsum, keeping the exact triangles for the warts.
  const sides = [14, 28, 58, 256][lod], bands = [5, 9, 16, 75][lod]
  const dorsal = []
  let last = [vertex(vec(0, 0, bend(0)), tint(0xd6a657))]
  function contour(rx, rz, h, fold, color) {
    last = join(last, section(sides, a => {
      const ripple = 0.009*sin(7*a+0.7) + 0.006*sin(13*a-1.6) + 0.005*cos(4*a)
        + (lod > 1 ? 0.0025*sin(23*a + cos(9*a)) + 0.0014*sin(39*a-2.3) : 0)
      const cheek = max(0,cos(a))**8
      const wave = ripple + cheek*(0.017 + 0.023*cos(11*a+0.6))
      const x = 0.5*rx*cos(a)*(1 + fold*(0.62*ripple - 0.028*cheek*cos(11*a+0.6)))
      const z = -0.264*rz*sin(a)*(1 + 0.23*x + 0.69*x*x + fold*ripple*2)
      let y = h + fold*wave
      let c
      if (color) {
        c = tint(color)
        if (master && h === 0) {
          // Transverse muscular folds on the broad sole. Keep the contact
          // patch coplanar and round just the perimeter up into the foot.
          const sole = sin(109*x + 36*z*z + sin(27*x))
          const margin = (rx/0.782)**3
          c.lerp(tint(0xffdf96), 0.21*sole*sole + 0.38*margin)
          c.multiplyScalar(0.96 + 0.06*sole + 0.04*sin(33*a + sin(11*a))*margin)
          y += 0.002*max(0, margin - 0.24)*(1 + sole)
        } else if (master) c.multiplyScalar(0.93 + 0.052*sin(33*a + 4*sin(11*a)) + 0.08*cos(6*a))
      } else {
        const socket = min(hypot(x - headX, abs(z) - headZ), hypot(x - gillX, z) - 0.032)
        const texture = cloud(52*x+41*y,58*z) + 0.44*cloud(143*z-76*y,121*x)
        y += 0.008*cloud(6*x,8*z) + 0.003*cloud(18*x+7*y,21*z) + 0.0012*texture
        y -= 0.01*ease(clamp(1 - 19*socket))
        c = pigment(vec(x, y, z+bend(x))).multiplyScalar(0.96 + 0.074*texture)
        c.lerp(tint(0xffd483), 0.37*clamp(1 - 12*y))
        c.lerp(tint(0x9d502a), 0.69*ease(clamp(0.99 - 17*socket)))
      }
      return vertex(vec(x, y, z + bend(x)), c)
    }))
  }
  if (master) {
    for (let i = 1; i < 16; i++) contour(0.782*i/16, 0.58*i/16, 0, 0, 0xd6a657)
  }
  contour(0.782, 0.58, 0, 0, 0xd6a657)
  if (master) contour(0.826, 0.652, 0.006, 0.055, 0xf5cd76)
  if (lod) contour(0.835, 0.68, 0.015, 0, 0xffdc87)
  if (master) contour(0.828, 0.667, 0.023, 0.156, 0xda9d4c)
  contour(0.807, 0.65, 0.04, 0.25, 0x934927)
  contour(0.953, 0.949, 0.023, 0.74, 0xd89133)
  if (master) {
    contour(0.983, 0.977, 0.024, 0.87, 0xf4b443)
    contour(0.996, 0.994, 0.029, 0.96, 0xffd27c)
  }
  contour(1, 1, 0.038, 1, null)
  const dorsalStart = idx.length
  dorsal.push(last)
  for (let i = 1; i < bands; i++) {
    const t = i*PI/(2*bands), r = cos(t)
    contour(r, r, 0.038 + 0.201*sin(t)**1.21, r**6, null)
    dorsal.push(last)
  }
  const apex = vec(0, last.reduce((sum,i) => sum+pos[i].y, 0)/sides, bend(0))
  dorsal.push(join(last, [vertex(apex, pigment(apex))]))
  const dorsalEnd = idx.length

  // Locate each sheath and gill origin on the actual triangulated dorsum,
  // even when a distance level has very few supporting vertices.
  function surface(x,z) {
    z += bend(x)
    for (let i = dorsalStart; i < dorsalEnd; i+=3) {
      const a = pos[idx[i]], b = pos[idx[i+1]], c = pos[idx[i+2]]
      if (x < min(a.x,b.x,c.x) || x > max(a.x,b.x,c.x)) continue
      if (z < min(a.z,b.z,c.z) || z > max(a.z,b.z,c.z)) continue
      const du = b.clone().sub(a), dv = c.clone().sub(a)
      const det = du.x*dv.z - du.z*dv.x
      if (abs(det) < 1e-14) continue
      const u = ((x-a.x)*dv.z - (z-a.z)*dv.x)/det
      const v = (du.x*(z-a.z) - du.z*(x-a.x))/det
      if (u >= -1e-8 && v >= -1e-8 && u+v <= 1+1e-8) return vec(x, a.y+u*du.y+v*dv.y, z)
    }
    throw new Error('Sea lemon mantle misses a socket')
  }

  function skinSample(r, angle) {
    const u = angle/tau*sides, v = (1 - r)*bands
    const j = floor(u), k = (j + 1) % sides, i = floor(v)
    const outer = dorsal[i], inner = dorsal[i+1]
    let ia = outer[j], ib = outer[k], ic = inner[j] ?? inner[0]
    let s = u-j, t = v-i
    if (inner.length === 1) s *= 1-t
    else if (s+t > 1) {
      ia = inner[k]
      ib = inner[j]
      ic = outer[k]
      s = 1-s
      t = 1-t
    }
    const a = pos[ia], du = pos[ib].clone().sub(a), dv = pos[ic].clone().sub(a)
    const p = a.clone().addScaledVector(du, s).addScaledVector(dv, t)
    const channel = k => (1-s-t)*rgb[3*ia+k] + s*rgb[3*ib+k] + t*rgb[3*ic+k]
    const color = new T.Color(channel(0), channel(1), channel(2))
    return {p, n:du.cross(dv).normalize(), color}
  }

  // Use a spatial grid so thousands of small, closely packed tubercles
  // can fill the mantle without overlap checks against the whole animal.
  const cells = new Map()
  const key = p => 4096*floor(28*p.x) + 64*floor(28*p.y) + floor(28*p.z)
  const offsets = []
  for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) for (let k=-1; k<=1; k++) {
    offsets.push(4096*i+64*j+k)
  }
  function crowding(p,r) {
    const center = key(p)
    let d2 = Infinity
    for (const offset of offsets) {
      const row = cells.get(center+offset)
      if (!row) continue
      for (const spot of row) {
        const separation = spot.r + r
        d2 = min(d2, spot.p.distanceToSquared(p)/(separation*separation))
        if (r && d2 < 0.93) return d2
      }
    }
    return d2
  }

  // Largest, low domes over the shoulders, grading down to minute grains
  // right over the hem. Sample a mixture of plan and curved surface area.
  let placed = 0
  const target = [18, 87, 432, 3500][lod]
  for (let attempt = 0; attempt < target*7 && placed < target; attempt++) {
    const latitude = random() < 0.53 ? Math.asin(sqrt(random())) : Math.acos(random())
    const {p,n,color} = skinSample(2*latitude/PI, tau*random())
    const z = p.z - bend(p.x)
    const large = placed < 110, small = placed >= 753, fine = placed >= 2175
    const width = large ? 0.012 : fine ? 0.00355 : small ? 0.0052 : 0.0079
    const r = width*(0.77 + 0.46*random())*(0.8 + 0.2*clamp(6*p.y))
    if (hypot(p.x-gillX, z) < 0.057+r || hypot(p.x-headX, abs(z)-headZ) < 0.027+r) continue
    if (crowding(p,r) < 0.93) continue
    const bucket = key(p)
    if (!cells.has(bucket)) cells.set(bucket, [])
    const dome = {p,r,n,start:pos.length}
    cells.get(bucket).push(dome)
    placed++
    const u = vec(0,0,1).cross(n).normalize(), v = n.clone().cross(u)
    const c = pigment(p).lerp(color, master ? 0.54 : 0.28)
    const pale = clamp(0.45 + 0.38*cloud(p.x*13, p.z*16) + 0.63*random())
    const crown = c.clone().lerp(tint(0xffefc4), (large ? 0.42 : 0.28)*pale)
    const seedColor = crown.clone().lerp(tint(0xfffae4), (large ? 0.72 : 0.38)*random())
    const offset = random()*tau, height = 0.32 + 0.32*random()
    const count = master ? (large ? 12 : fine ? 6 : small ? 7 : 9) : lod === 2 ? 5 : 4
    function row(radius, h, color) {
      return section(count, a => {
        const w = 1 + 0.047*sin(3*a + offset) + 0.084*cos(2*a)
        const q = p.clone().addScaledVector(n, r*h)
          .addScaledVector(u, w*radius*r*cos(a + offset)+0.09*r*h)
          .addScaledVector(v, w*radius*r*sin(a + offset))
        const paint = master && !small ? color.clone()
          .lerp(pigment(q), 0.29*(1-h)).multiplyScalar(0.96 + 0.12*cloud(309*q.x,316*q.z+132*q.y)) : color
        return vertex(q, paint)
      })
    }
    let edge = row(1.19, -0.21, color.multiplyScalar(master ? 0.81 : 1))
    if (master) {
      if (!small) edge = join(edge, row(1.02, 0.03*height, c.clone().multiplyScalar(0.86)))
      if (large) edge = join(edge, row(0.92, 0.23*height, c))
      if (!fine) edge = join(edge, row(0.82, 0.51*height, c.clone().lerp(crown,0.24)))
      edge = join(edge, row(0.58, 0.82*height, crown))
      if (!small) edge = join(edge, row(0.33, 0.96*height, crown))
      if (large) edge = join(edge, row(0.16, 0.995*height, seedColor))
    } else if (lod) edge = join(edge, row(0.66, 0.74*height, crown))
    join(edge, [vertex(p.clone().addScaledVector(n, r*height), seedColor)])
    dome.end = pos.length
  }
  if (master) for (const row of dorsal) for (const i of row) {
    const shade = 0.81 + 0.19*clamp(crowding(pos[i],0)*0.55)
    for (let j=0; j<3; j++) rgb[3*i+j] *= shade
  }

  // Each sheath follows the local slope of the head. Shallow scallops
  // continue the mantle texture onto a pale, rolled lip and fleshy shaft.
  for (const side of [-1,1]) {
    const n = [5, 7, 12, 32][lod], count = [0, 5, 10, 17][lod]
    const base = surface(headX, side*headZ)
    const tilt = side === 1 ? 0.24 : 0.32
    const shaft = h => base.clone().add(vec(tilt*h + 1.4*h*h, h*(0.95-0.043*side),
      side*(0.126*h + 0.005*sin(26*h))))
    const lip = Array.from({length:n}, (_,i) => {
      const a = tau*i/n
      const x = headX+0.026*cos(a), z = base.z-0.026*sin(a)
      return surface(x,z-bend(x)).y-base.y
    })
    const sheath = (r,h,color) => section(n, a => {
      const squiggle = cos(6*a + side) + 0.56*sin(9*a)
      const radius = r*(1 + 0.055*squiggle)
      const y = h + (lip[Math.round(a*n/tau)] + 0.0019*squiggle)*r/0.026
      const p = base.clone().add(vec(radius*cos(a), y, -radius*sin(a)))
      return vertex(p, tint(color).lerp(pigment(p),0.24 + 0.09*squiggle))
    })
    let end = sheath(0.033,-0.015,0xc98036)
    if (lod) {
      if (master) {
        end = join(end, sheath(0.031, -0.001, 0xc7782c))
        end = join(end, sheath(0.028, 0.004, 0xe8a046))
      }
      end = join(end, sheath(0.025,0.007,0xffcf78))
      if (master) end = join(end, sheath(0.022,0.008,0xffe9aa))
      end = join(end, sheath(0.018,0.004,0xa1552b))
      if (master) end = join(end, sheath(0.017,-0.002,0x783524))
    }
    end = join(end, ring(shaft(-0.008), 0.015, n, tint(0xb57443)))
    // Soft longitudinal streaks are visible through the translucent stalk.
    const stalk = (h,r) => section(n, a => {
      const ripple = sin(9*a+1.41*side+13*h)
      const radius = r*(1+0.024*ripple)
      const tissue = tint(0xe7ad60,0xffefce,0.45 + 0.19*ripple + 0.14*cloud(4*a,138*h))
      return vertex(shaft(h).add(vec(radius*cos(a),0,-radius*sin(a))), tissue)
    })
    if (master) end = join(end,stalk(0.01,0.016))
    end = join(end,stalk(0.021,0.017))
    if (master) end = join(end,stalk(0.028,0.016))
    if (lod) end = join(end, ring(shaft(0.036), 0.0145, n, tint(0xffdc90)))
    if (!lod) end = join(end, ring(shaft(0.064), 0.018, n, tint(0xfdb629)))
    for (let i=0; i<count; i++) {
      const t = i/count, h = 0.044 + 0.067*t
      const r = 0.0175 + 0.0027*sin(t*PI) - 0.011*t**1.36
      // The lamellae taper into the undivided anterior seam. Round the
      // leading edge of each pleat, and fade it out before the tip.
      const profile = master ? [[0,0.78,0xbc6827], [0.25,0.95,0xe99129],
        [0.5,1,0xffc65c], [0.69,0.96,0xffce68], [0.78,0.8,0xe2962b]]
        : [[0,0.81,0xc16c24], [0.51,1,0xffca5f]]
      for (const [rise,width,color] of profile) {
        end = join(end, section(n, a => {
          const seam = max(0,cos(a + 0.31*side))**14
          const w = (width + (0.88-width)*seam)*r*(1 + 0.025*cos(5*a + 9*t + side))
          const y = h + rise*0.067/count - 0.008*cos(a)*(1-t*t) + 0.0012*sin(3*a+4*t+side)
          const paint = tint(color,0xffeca2,0.21*t*t + 0.52*seam + 0.08*cloud(2.6*a,13*t))
          return vertex(shaft(y).add(vec(w*cos(a),0,-w*sin(a))), paint)
        }))
      }
    }
    end = join(end, ring(shaft(0.111), 0.0061, n, tint(0xf8c65c)))
    if (master) end = join(end, ring(shaft(0.115), 0.0039, n, tint(0xffdc85)))
    join(end, [vertex(shaft(0.116), tint(0xffeeb0))])
  }

  // A common folded branchial pocket sits low in the posterior slope.
  const center = surface(gillX,0)
  if (lod) {
    const count = master ? 72 : 10*lod
    const edge = Array.from({length:count}, (_,i) => {
      const a = tau*i/count
      const x = gillX+0.058*cos(a), z = center.z-0.058*sin(a)
      return surface(x,z-bend(x)).y-center.y
    })
    const rim = (radius,color,h=0) => section(count, a => {
      const r = radius*(1 + 0.048*sin(8*a+0.2) + 0.057*sin(3*a))
      const y = h + r*(edge[Math.round(a*count/tau)]/0.058 + 0.041*sin(7*a))
      const c = tint(color, 0xffda8d, 0.21 + 0.17*cos(8*a+2*sin(5*a)))
      return vertex(center.clone().add(vec(r*cos(a), y, -r*sin(a))), c)
    })
    let neck = rim(0.069,0xad5726,-0.019)
    if (master) {
      neck = join(neck, rim(0.063,0x9d5227,-0.003))
      neck = join(neck, rim(0.06,0xde8841,0.003))
      neck = join(neck, rim(0.057,0xeea25d,0.006))
    }
    let lip = join(neck, rim(0.054,0xf9bf75,0.008))
    if (master) lip = join(lip, rim(0.049,0xffe6a8,0.007))
    let throat = join(lip, rim(0.042,0x914122,0.002))
    if (master) {
      // Short central papilla within the branchial ring.
      for (const [r,h,color] of [[0.026,0.002,0x80391d], [0.015,0.012,0xcd8251],
        [0.011,0.028,0xfcb767], [0.008,0.031,0xffdc94], [0.005,0.03,0xac692e]]) {
        throat = join(throat, ring(center.clone().add(vec(0,h,0)), r,count,tint(color)))
      }
    }
    join(throat, [vertex(center.clone().add(vec(0,0.026,0)), tint(master ? 0x6d341d : 0xffdf6c))])
  }

  // Each flattened branch follows a local frame. Round off the terminal
  // lobes and put a lighter line along their margins.
  function plume(path, reference, n, steps, radius, flatness, color, leaflet=false) {
    let prev
    for (let k=0; k<steps; k++) {
      const t = leaflet ? sin(k/steps*PI/2) : k/steps
      const axis = path(t+0.001).sub(path(t-0.001)).normalize()
      const u = axis.clone().cross(reference).normalize(), v = axis.clone().cross(u)
      const p = path(t)
      const r = radius*(leaflet ? (0.71+0.38*sin(t*PI))*sqrt(1-t**7) : (1-t**1.85)**0.5)
      const row = section(n, angle => {
        const c = color(t).multiplyScalar(0.93 + 0.07*sin(angle))
        if (leaflet) c.lerp(tint(0xfff8d2), 0.24*abs(cos(angle))**4)
        return vertex(p.clone().addScaledVector(u, r*cos(angle))
          .addScaledVector(v, r*flatness*sin(angle)), c)
      })
      prev = prev ? join(prev,row) : row
    }
    join(prev, [vertex(path(1),color(1))])
  }
  // The front plumes clear the arch of the back, while the rear ones
  // sweep out lower. Vary their twist and length around the open rosette.
  seed = 675
  for (let j=0; j<8; j++) {
    const a = tau*j/8 + 0.27 + 0.083*sin(j*2.2)
    const radial = vec(cos(a),0,-sin(a)), tangent = vec(-sin(a),0,-cos(a))
    const height = 0.058 + 0.012*sin(1.67*j) + 0.023*cos(a)
    const length = 0.083 + 0.016*sin(2.52*j)
    function rachis(t) {
      const curl = (0.011+0.025*sin(3*a))*t*t + 0.005*sin(5*t + a)
      return center.clone().addScaledVector(radial,0.019+length*t+0.016*sin(PI*t))
        .addScaledVector(tangent,curl).add(vec(-0.012*t*t, height*t + 0.009*cos(a) + 0.008*sin(PI*t),0))
    }
    const stem = t => rachis(-0.12 + t*1.12)
    plume(stem, tangent, [3,4,6,10][lod],[2,3,5,15][lod],lod ? 0.0105 : 0.018,0.84,
      t => tint(0xb95a21,0xf7be6a, t**0.77))
    const rows = [0,3,6,10][lod]
    for (const s of [-1,1]) for (let k=0; k<rows; k++) {
      const t = 0.045 + 0.87*(k+0.15*random())/rows + s*0.011
      const magnitude = (0.019 + 0.019*sin(PI*t) - 0.009*t*t)*(0.77 + 0.34*random())
      const twist = 0.008*sin(1.9*k + a) + 0.006*s*cos(3*a)
      const tilt = 0.011*sin(2.2*k+a)
      function pinna(f) {
        const y = (0.009+tilt)*f + 0.006*f*sin(PI*f + 2*a + k*1.3)
        return rachis(t + 0.106*f).addScaledVector(tangent, magnitude*s*f)
          .addScaledVector(radial, f*twist+0.006*sin(PI*f)).add(vec(0,y,0))
      }
      plume(pinna,radial,master ? 6 : 3, master ? 6 : 2, master ? 0.0052 : 0.0077,0.79,
        f => tint(0xa55324,0xfcc673,0.065 + 0.22*t + f*0.64),true)
      const leafCount = [0,0,3,9][lod]
      for (let l=0; l<leafCount; l++) {
        const start = 0.079 + 0.84*(l + 0.46*random())/leafCount
        const face = l%2 === 0 ? 1 : -1
        const spread = (0.011 + 0.011*random())*(1-start*start*0.39)
        const sweep = random()*0.014 - 0.004
        const rise = 0.009 + 0.009*random()
        const tone = random()*0.19
        const tip = f => pinna(start + 0.117*f).addScaledVector(radial, face*spread*(1.57*f - 0.57*f*f))
          .addScaledVector(tangent,s*sweep*f*f).add(vec(0,rise*f+0.002*sin(4*f),0))
        plume(tip,tangent,master ? 6 : 3,master ? 5 : 2,(0.0039+0.0013*random()),0.44,
          f => tint(0xa06224,0xffebbf,0.081*t + tone + 0.52*f**3),true)
      }
    }
  }

  const geometry = new T.BufferGeometry()
  const xyz = new Float32Array(3*pos.length)
  pos.forEach((p, i) => p.multiplyScalar(size).toArray(xyz, 3*i))
  geometry.setAttribute('position', new T.BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  // Continue the underlying surface normal into the foot of each dome.
  // This avoids a hard shading seam where the two surfaces meet.
  const normal = geometry.attributes.normal, direction = vec(0,0,0)
  for (const bucket of cells.values()) for (const {start,end,n,r,p} of bucket) {
    for (let i=start; i<end; i++) {
      const h = ((xyz[3*i]-p.x)*n.x + (xyz[3*i+1]-p.y)*n.y + (xyz[3*i+2]-p.z)*n.z)/(r*size)
      direction.fromBufferAttribute(normal,i).lerp(n, 0.58 - 0.46*ease(clamp(3.5*h))).normalize()
      normal.setXYZ(i,direction.x,direction.y,direction.z)
    }
  }
  const group = new T.Group()
  group.userData.size = size
  group.add(new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.42, side: T.DoubleSide
  })))
  return group
}
