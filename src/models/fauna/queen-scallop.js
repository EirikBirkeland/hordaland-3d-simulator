import * as T from '../../../vendor/three/three.module.js'

const { PI, sin, cos, abs, min, max, sqrt, floor, exp } = Math
const tau = PI * 2
const clamp = t => max(0, min(1, t))
const sq = x => x*x
const colour = hex => new T.Color(hex)
function fleck(x) {
  const n = sin(x*51.673 + 4.81)*24773.33
  return n - floor(n)
}

// Angles sample the same twenty ribs even on the most distant shell.
const detail = {
  low:    [40, 2, 1, 1, 0, 0],
  medium: [40, 9, 5, 3, 22, 48],
  high:   [80, 18, 9, 5, 36, 88],
  master: [240, 58, 18, 14, 44, 212]
}

// From the beak at the hinge to the ventral margin. Opposing folds
// interlock when the two valves shut, so both have the same rim wave.
function margin(t) {
  const a = t*2.21
  const nx = cos(a), nz = sin(a)
  const rib = -cos(tau * (10*t + .035*sin(5*t)))
  const radius = (.006*rib + .003*sin(13*t + .8))*(1-t**4)
  const x = .6 + (.4 + radius)*nx
  const z = (.494 + radius)*nz*(1 + .018*t)
  const fade = 1 - t*t
  const gap = .014 + .124*x
  const y = .059*x + .0115*rib*fade
  return {x,z,nx,nz,rib,fade,gap,y}
}

function pigment(t,u,rib,side) {
  // Irregular pale flares, growth checks and fine cross-grain on the ribs.
  const ray = sin(21*t + .83*sin(7*t)) + .62*cos(48*t - .6*u)
  const grain = fleck(t*173 + u*329)
  const wave = u + .007*sin(13*t + u) + .002*grain
  const scallop = sin(69*wave + 1.2*cos(48*t)) + .55*sin(33*t + 29*u)
  const chips = clamp((scallop - .9)*2.8 + .28*grain)
  const pause = exp(-sq((wave - .57)*72)) + exp(-sq((wave - .81)*85))
  const chalk = clamp(.49*ray + .55*chips + .14*sin(3*t + u) + .08*grain)
  const pigment = colour(0x8c3042).lerp(colour(0xe88571), clamp(.55 + .23*rib + .21*sin(14*u - 4*t)))
    .lerp(colour(0xffe5c3), chalk)
    .lerp(colour(0xf3c5a7), clamp(1 - u*3.8))
  if (side < 0) pigment.lerp(colour(0xf9d7b8), .59 + .12*sin(15*t))
  if (u === 1) pigment.lerp(colour(0xffdec2), .45)
  return pigment.multiplyScalar(.84 + .09*rib + .12*grain + .058*sin(142*wave) - .32*pause)
}

export function build(id, level='high') {
  const [angles, radii, earWidth, earLength, eyes, threads] = detail[level]
  const master = level === 'master', high = level === 'high'
  const size = .066, xyz = [], rgb = [], indices = []
  let floorY = Infinity
  function add(x,y,z,c) {
    floorY = min(floorY, y)
    rgb.push(clamp(c.r), clamp(c.g), clamp(c.b))
    return xyz.push(x,y,z)/3 - 1
  }
  function tri(a,b,c,flip=false) {
    if (flip) indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  // A single point at either end is welded into a fan.
  function join(a,b,loop=false,flip=false) {
    const n = max(a.length,b.length)
    for (let j=0; j<n-(loop ? 0 : 1); j++) {
      const k = (j+1)%n
      if (a.length>1) tri(a[j],a[k],b[j%b.length],flip)
      if (b.length>1) tri(a[k%a.length],b[k],b[j],flip)
    }
  }
  const samples = Array.from({length:angles+1}, (_,j) => {
    const t = 2*j/angles - 1
    return {t,...margin(t)}
  })
  function valve(side) {
    const rows = [[add(-.5, .007*side, 0, colour(0xe8ae92))]]
    for (let i=1; i<=radii; i++) {
      const u = i/radii
      const row = samples.map(({t,x,z,rib,fade}) => {
        const convex = (side>0 ? .171 : .147)*sin(PI*u)**.85*fade
        const stria = master ? .0017*cos(60*PI*t) + .0013*sin(137*u + 2*t) : 0
        const crest = (.0115*rib + stria)*u*fade
        const height = .059*x*u + crest + side*(convex + .007 + .062*x*u)
        return add(-.5 + u*x, height, u*z, pigment(t,u,rib*side,side))
      })
      join(rows[i-1],row,false,side<0)
      rows.push(row)
    }
    return rows
  }
  const upper = valve(1), lower = valve(-1)
  // Follow the porcelain lip, the two folds of live mantle and the shaded
  // opening between them. Entries are depth, fraction of gape, and hue.
  const folds = [
    [.000,.957,0xffebd5], [.012,.947,0xffd7ad], [.024,.888,0xa0453b],
    [.010,.85,0xd66f4e], [.006,.80,0xf6b87f], [.015,.748,0xb0573d],
    [.036,.704,0x793638], [.069,.63,0x351e24], [.087,.5,0x1d111b],
    [.074,.365,0x301823], [.046,.302,0x703339], [.019,.266,0xba6345],
    [.006,.2,0xffc595], [.010,.15,0xdb7446], [.026,.11,0xaa5e49],
    [.012,.058,0xffdfa7], [.000,.04,0xffead6]
  ]
  const steps = master ? folds : high ? [0,1,4,6,8,10,12,15,16].map(i=>folds[i])
    : level==='medium' ? [0,4,8,12,16].map(i=>folds[i]) : []
  const seam = [upper[radii]]
  for (const [depth,fraction,hex] of steps) {
    seam.push(samples.map(({t,nx,nz,x,z,gap,y}) => {
      const inset = depth*(1 - t**8)
      const h = y + (fraction - .5)*gap
      const c = colour(hex).multiplyScalar(.78 + .21*fleck(63*t + fraction))
      return add(-.5+x - inset*nx,h,z - inset*nz,c)
    }))
  }
  seam.push(lower[radii])
  for (let i=1; i<seam.length; i++) join(seam[i-1],seam[i])
  for (const side of [-1,1]) {
    // Close both radial shoulders up to the thin hinge.
    const at = row => side<0 ? row[0] : row[row.length-1]
    for (let i=1; i<=radii; i++) {
      const a = at(upper[i-1]), b = at(lower[i-1])
      const c = at(upper[i]), d = at(lower[i])
      tri(a,b,c,side<0)
      if (i<radii) tri(c,b,d,side<0)
      else for (let j=1; j<seam.length; j++) tri(at(seam[j-1]),b,at(seam[j]),side<0)
    }
  }

  // Unequal, finely ridged ears. A hollow beneath the longer ear leaves
  // a byssal notch just before the shell broadens into its fan.
  const hinge = []
  for (const sign of [-1,1]) {
    const layers = []
    for (const side of [1,-1]) {
      const rows = []
      for (let i=0; i<=earLength; i++) {
        const u = i/earLength
        if (i===0 && sign>0) {
          rows.push(hinge[layers.length])
          continue
        }
        const row = []
        for (let j=0; j<=earWidth; j++) {
          const f = j/earWidth
          const notch = sign>0 ? .034*exp(-sq((u - .74)*7)) : .008*u
          const x = (.171 - .025*u - notch)*f + .006
          const z = (.238 + sign*.013 - .018*f)*u
          const flute = cos(24*f + 6*u)
          const relief = .007 + .009*f + .002*flute + .001*sin(53*u + 8*f)
          const shade = .76 + .10*flute + .09*cos(51*u + 5*f)
          const c = colour(0xae5347).lerp(colour(0xffdfb3),clamp(.36*u + .45*f + .13*side))
          row.push(add(-.5+x, .059*x + side*relief, sign*z,c.multiplyScalar(shade)))
        }
        if (i) join(rows[i-1],row,false,sign*side>0)
        else hinge.push(row)
        rows.push(row)
      }
      layers.push(rows)
    }
    const [top,base] = layers
    join(top[earLength],base[earLength],false,sign>0)
    for (const j of [0,earWidth]) {
      join(top.map(r=>r[j]),base.map(r=>r[j]),false,(j===0)===(sign>0))
    }
  }

  // Sweep a socket and blue lens or a tapering, curling sensory tentacle
  // from a fold of the mantle. Direction follows the local shell margin.
  function fringe(i,count,eye) {
    const seed = i*1.49 + (eye ? 42 : 0)
    const side = i%2 ? 1 : -1
    const t = 1.83*((i + .3 + .4*fleck(seed))/count - .5)
    const {x,y,z,nx,nz,gap} = margin(t)
    const h = y + side*gap*(.273 + .022*fleck(seed+1))
    const length = (.049 + .076*fleck(seed+2))*(1 - .38*t*t)
    const bend = .4*fleck(seed+3) - .2
    const lift = side*(.08 + .32*fleck(seed+4))
    const slices = master ? (eye ? 9 : 6) : high ? (eye ? 5 : 4) : 3
    const rounds = master ? (eye ? 8 : 6) : high ? (eye ? 5 : 3) : 1
    const radius = (eye ? .0076 : .0041)*(.82 + .26*fleck(seed+5))
    function ring(d,r,c,lean=0,rise=0) {
      const row = []
      for (let j=0; j<(r ? slices : 1); j++) {
        const a = tau*j/slices
        const lateral = lean + r*cos(a)
        const tint = colour(c).multiplyScalar(.88 - .12*sin(a))
        if (eye && c===0x319ac7 && j===slices-1) tint.setHex(0xe2faff)
        row.push(add(-.5+x + d*nx - lateral*nz,h + rise - r*sin(a),z + d*nz + lateral*nx,tint))
      }
      return row
    }
    let prev = ring(-.026,0,0x903732)
    const profile = [
      [-.015,.9,0xbc5b41],[-.005,.68,0xffc689],[.002,.62,0xf9d29e],
      [.005,.94,0x512d38],[.008,1,0x161a2c],[.012,.87,0x17486b],
      [.014,.70,0x319ac7],[.015,.40,0x142f48]
    ]
    for (let k=0; k<=rounds; k++) {
      let next
      if (eye) {
        const [d,r,c] = k===rounds ? [.016,0,0x0e1e30] :
          profile[rounds===1 ? 6 : rounds===5 ? [1,3,4,6,7][k] : k]
        next = ring(d, r*radius, c)
      } else {
        const f = k/rounds
        const c = colour(0xe08256).lerp(colour(0xffebce),.19 + .8*sqrt(f))
        next = ring(-.013 + f*length, radius*(1 - f**1.8), c,
          length*(bend*f*f + .052*sin(tau*f)*f), length*lift*f*f)
      }
      join(prev,next,true)
      prev = next
    }
  }
  for (let i=0; i<eyes; i++) fringe(i,eyes,true)
  for (let i=0; i<threads; i++) fringe(i,threads,false)

  for (let i=0; i<xyz.length; i+=3) {
    xyz[i] *= size
    xyz[i+1] = (xyz[i+1] - floorY)*size
    xyz[i+2] *= size
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.55})
  const group = new T.Group()
  group.name = 'Queen scallop · Aequipecten opercularis'
  group.userData.size = size
  group.add(new T.Mesh(geometry,material))
  return group
}
