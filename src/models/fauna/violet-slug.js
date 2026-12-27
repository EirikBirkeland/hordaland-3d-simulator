import * as T from '../../../vendor/three/three.module.js'

const { PI, sin, cos, abs, min, max, exp, sqrt } = Math
const tau = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z)
const clamp = t => min(1, max(0, t))
const step = (a, b, t) => {
  const u = clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
const bell = x => exp(-x*x)
const tint = (a, b = a, f = 0) => new T.Color(a).lerp(new T.Color(b), clamp(f))

// Edmundsella pedata. All dimensions, including the foot and its turn, in mm.
export function build(id, level = 'high') {
  const lod = ({low:0, medium:1, high:2, master:3})[level] ?? 2
  const at = (a,b,c,d) => [a,b,c,d][lod]
  const position = [], color = [], index = []
  function vertex(p,c) {
    position.push(.001*p.x, .001*p.y, .001*p.z)
    color.push(clamp(c.r), clamp(c.g), clamp(c.b))
    return position.length/3-1
  }
  // Sections run counterclockwise when viewed from the free end.
  function shell(sides, bands, ringAt) {
    let prev
    for (let i = 0; i <= bands; i++) {
      const sample = ringAt(i/bands)
      const count = i === 0 || i === bands ? 1 : sides
      const ring = Array.from({length:count}, (_,j) => sample(j*tau/sides))
      if (prev) {
        for (let j = 0; j < sides; j++) {
          const k = (j+1)%sides
          if (prev.length > 1) index.push(prev[j], prev[k], ring[j] ?? ring[0])
          if (count > 1) index.push(prev[k] ?? prev[0], ring[k], ring[j])
        }
      }
      prev = ring
    }
  }

  function oval(p,rx,ry,rz,sides,bands,paint) {
    shell(sides,bands,t => {
      const r = sin(PI*t)
      return a => vertex(V(p.x-rx*cos(PI*t), p.y+r*ry*cos(a), p.z+r*rz*sin(a)),paint(t,a))
    })
  }

  // Transport a reference vector along each curved appendage so that its
  // pigment stripes stay on the same side through a bend.
  function tendril(sides, bands, path, radius, paint) {
    let axis
    shell(sides,bands,t => {
      const p = path(t)
      const d = path(min(1,t+.001)).sub(path(max(0,t-.001))).normalize()
      if (!axis) axis = abs(d.x)<.82 ? V(1,0,0) : V(0,1,0)
      const v = d.clone().cross(axis).normalize()
      axis = v.clone().cross(d)
      return a => {
        const r = t===0 || t===1 ? 0 : radius(t,a)
        return vertex(p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(v,r*sin(a)), paint(t,a))
      }
    })
  }

  const bend = x => .42*sin(.33*x+.3) + .29*sin(.51*x-1.6)
  function trunk(x) {
    const tail = clamp((x+13)/16)
    const front = sqrt(clamp((9.4-x)/1.12))
    const taper = (.04+.96*tail**.8)*front
    const cheek = bell((x-8.2)/1.12), neck = bell((x-6.76)/1.13)
    const w = taper*(1.52+.15*cheek-.19*neck+.07*sin(1.64*x))
    const h = taper*(2.64+.18*cheek-.45*neck+.09*cos(1.09*x))
    return {w,h,z:bend(x)}
  }

  // One continuous surface from the sole up past the curled pedal margin.
  shell(at(6,12,22,48),at(9,17,36,95),t => {
    const x = -1.8-11.2*cos(PI*t)
    const {w,h,z} = trunk(x)
    return a => {
      const up = cos(a), side = sin(a)
      const f = max(0, (up+.75)/1.75)
      const edge = bell((f-.107)/.091)
      const ripple = sin(5.7*x + 2*side)+.4*sin(12.6*x-3*side)
      const lip = 1 + edge*(.49+.06*ripple) - .093*bell((f-.28)/.095)
      const width = t===0 || t===1 ? 0 : w*side*lip*(1-.22*f)
      const y = t===0 ? 0 : h*f*(1+.041*edge*ripple+.012*sin(x*6+side*4))
      const p = V(x,y,z+width)
      const cloud = sin(1.6*x+4*side+.8*sin(4*x))+cos(7*a-2.1*x)
      const grain = .6*sin(19*x+17*a+2*sin(14*a))+.4*sin(27*a-37*x)
      const c = tint(0x922dac,0xed8bdc,.43+.16*cloud+.07*grain+.17*f)
      c.lerp(new T.Color(0xaf48bf),.4*bell((f-.37)/.17))
      c.lerp(new T.Color(0xfabde8),edge*(.62+.11*ripple))
      if (f===0) c.copy(tint(0xae6ab5,0xe5ade0,.53+.1*sin(14*x-5*side*side)))
      return vertex(p,c)
    }
  })

  for (const sign of [-1,1]) {
    // Oral feelers sweep ahead and outward. The upright rhinophores have
    // subdued transverse wrinkles and milk-white pigment in the last fifth.
    for (const upright of [false,true]) {
      const x = upright ? 7.66 : 8.53
      const p = V(x,upright ? 1.94 : 1.18,bend(x)+sign*(upright ? .67 : .84))
      const root = lod ? 0 : .66
      const path = upright ?
        t => p.clone().add(V(.54*t+.23*sin(4*t),4.6*t-root*(1-t)**2,sign*(.69*t-.2*sin(4*t))+.17*t*t)) :
        t => p.clone().add(V(4.47*t,.55*t+.42*sin(5*t+sign*.35)-.12*sign,sign*(1.92*t+.32*sin(3.8*t))))
      const wrinkle = (t,a) => upright && lod>1 ? sin(22*PI*t+.53*cos(a*3)+.7*sin(16*t)) : 0
      tendril(at(3,5,7,14),at(5,8,19,61),path,
        (t,a) => (.31+.11*exp(-8*t)-.19*t)*(1+.068*wrinkle(t,a))*sqrt(clamp((1-t)/.08)),
        (t,a) => {
          const fine = sin(37*t+5*a)+sin(69*t-3*a)
          const c = tint(0x9732bf,0xf49de7,.31+.25*t+.19*cos(2*a)+.04*fine+.067*wrinkle(t,a))
          return c.lerp(new T.Color(0xfffaff),step(.76,.96,t+.014*fine))
        })
    }
    if (lod) {
      // Paired pointed corners of the foot and fleshy oral lobes.
      tendril(at(0,4,7,13),at(0,5,9,21),
        t => V(8.38+.36*sin(PI*t)-.58*t*t,.28+.17*t+.09*sin(6*t),bend(8.38)+sign*(1+1.65*t)),
        t => .266*(1-t**1.2), (t,a) => tint(0xac42c5,0xfad4fc,.18+.64*t+.13*cos(a)))
      oval(V(9.03,.79,bend(9.03)+sign*.37),.46,.47,.38,at(0,5,8,16),at(0,4,6,13),
        (t,a) => tint(0xab44bd,0xfbabe7,.36+.29*cos(a)+.2*t))
    }
    if (lod >= 2) {
      const x = 6.89, {w,h,z} = trunk(x)
      oval(V(x,.851*h,z+sign*.56*w),.088,.078,.089,at(0,0,6,14),at(0,0,4,10),
        (t,a) => tint(0x28182d,0xa165aa,.05+.21*bell(7*(t-.62))*max(0,cos(a))))
    }
  }

  // A discontinuous row of low violet cushions on each side, each carrying
  // its own fan. The longer members are innermost, the short ones lateral.
  const groups = [
    [4.89, 5.02, 7, 5], [2.17, 4.67, 6, 4], [-.27, 4.21, 6, 4],
    [-2.48, 3.51, 5, 3], [-4.49, 2.78, 4, 3], [-6.24, 2.01, 3, 2], [-7.78, 1.46, 2, 1]
  ]
  for (const sign of [-1,1]) {
    groups.forEach(([base,length,full,medium],i) => {
      const x = base+.103*sin(7*i+sign)
      const {w,h,z} = trunk(x)
      const scale = sqrt(length/5)
      const hub = V(x,h*.76,z+sign*.56*w)
      if (lod) {
        oval(hub,.85*scale,.52*scale,.51*scale,at(0,4,7,15),at(0,3,5,12),
          (t,a) => tint(0x952cb3,0xf192d9,.45+.23*cos(a)+.1*sin(4*a+19*t)))
      }
      const count = at(i===0 ? 2 : 1,medium,full,full)
      for (let j=0; j<count; j++) {
        const phase = i*43.72+j*11.35+sign*1.37
        const u = count===1 ? 0 : 2*j/(count-1)-1
        const outer = (j%2===0 && count>2) ? 1 : 0
        const start = hub.clone().add(V(.63*u*scale,0,sign*(outer-.5)*.37*scale))
        // The distance mesh omits the cushions. Bury the roots in the trunk.
        const inset = lod ? V(0,0,0) : V(0,-.34*h,-sign*.29*w)
        const reach = length*(1-.31*outer-.14*u*u+.081*sin(phase))
        const sweep = -.21-.053*i+.29*u+.062*cos(phase)
        const flare = .18+.49*outer+.142*cos(phase*2.21)
        const path = t => start.clone().addScaledVector(inset,(1-t)**2).add(V(
          reach*(sweep*t + .09*t*t*sin(phase+.65) + .047*sin(PI*t+phase)*t),
          reach*(t-.075*t*t*outer),
          sign*reach*(flare*t+.074*sin(4*t)*cos(phase)+.041*t*sin(8*t+phase))
        ))
        const r = scale*(.244+.019*cos(phase*3))*(1-.08*outer)
        const hot = tint(0xd74064,0xf88543,.54+.43*sin(phase))
        const tip = at(.62,.753,.783,.783)+.031*cos(phase)
        tendril(at(3,4,6,15),at(3,5,10,29),path,
          (t,a) => r*(.84+.2*sin(PI*t)-.22*t-.62*t**6)*(1+.033*sin(4*a+9*t+phase)+.012*cos(17*t-2*a)),
          (t,a) => {
            // Warm streaks of digestive tissue seen through the violet wall,
            // a broken chalk band around the end and a translucent-looking tip.
            const vein = sin(2*a+.87*sin(t*9+phase)+phase)
            const motes = .5*sin(29*t+7*a+phase)+.5*sin(77*t-5*a)
            const tissue = step(.12,.51,t+.06*vein)*(.74+.23*vein+.08*motes)
            const c = tint(0xad37ba,0xf596c8,.32+.29*t+.19*cos(a+phase)+.086*motes)
            c.lerp(hot,clamp(tissue))
            c.lerp(new T.Color(0xfff9f4),step(tip-.036,tip+.074,t+.024*motes))
            return c.lerp(new T.Color(0xdca7e4),.48*step(.938,1,t))
          })
      }
    })
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position,3))
  g.setAttribute('color', new T.Float32BufferAttribute(color,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const group = new T.Group()
  group.name = 'Violet sea slug · Edmundsella pedata'
  group.userData.size = .026
  group.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.37})))
  return group
}
