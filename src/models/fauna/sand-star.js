import * as T from '../../../vendor/three/three.module.js'

const { PI, sin, cos, abs, floor, hypot, min, max } = Math
const turn = 2 * PI / 5
const base = .275 * cos(turn / 2), breadth = .275 * sin(turn / 2)
const lerp = (a, b, f) => a + (b - a) * f
const mix = (a, b, f) => a.map((c, i) => lerp(c, b[i], f))
const shade = (a, k) => a.map(c => min(1, c * k))
const grain = (x, z) => {
  const s = 12671.81 * sin(x * 250.32 + z * 19.37)
  return s - floor(s)
}
function smooth(a, b, x) {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const apricot = [.9, .33, .11], coral = [.69, .155, .081], cream = [.99, .755, .51]
const rose = [.73, .17, .24], plum = [.27, .045, .097], ochre = [.46, .16, .065]
const ventral = [.87, .66, .45], groove = [.30, .114, .064]

// The orange field of paxillae continues across the central disc. Pigment
// gathers in the centre and spills onto the ends of the five rays.
function dorsal(x, z) {
  const r = hypot(x, z), g = grain(x, z)
  const fleck = cos(92*x + 55*z) * sin(64*z - 12*x)
  const cloud = sin(21*x + sin(37*z)) * cos(19*z - 6*x)
  const spot = smooth(.107, .022, r + .011 * fleck + .017 * cos(5 * Math.atan2(z, x)))
  let c = mix(apricot, coral, .46 + .31*cloud + .2*fleck)
  c = mix(c, rose, smooth(.66, .92, r + .035*cloud))
  c = mix(c, plum, .76*spot + .48*smooth(.87, .99, r))
  if (g < .049) c = mix(c, ochre, .61)
  if (g > .938) c = mix(c, cream, .43)
  return shade(c, .83 + .29*g)
}

// Each ray has its own taper, slight drift and raised sensory tip.
// Measurements are fractions of the longest radius.
function section(arm, t) {
  const x = lerp(base, [1, .963, .984, .95, .992][arm], t)
  const z = [.018, -.036, -.012, .041, -.026][arm] * t*t + .008*sin(PI*t)*sin(arm*4 + 6*t)
  const w = breadth * (1-t)**.83 * (1 - .06*smooth(0, .12, t) + .056*sin(PI*t))
  const y = .006 + .002*sin(arm + 7*t)**2*t + [.031,.013,.047,.022,.014][arm]*t**10
  const h = .132 * (1 - .46*t - .19*t*t)
  return { x, z, w, y, h }
}
function crown(s, u) {
  return s.y + s.h * (1 - .26*u*u - .07*smooth(.86, 1, abs(u)))
}
function rotate(arm, x, y, z) {
  const a = turn * arm
  return [x*cos(a)-z*sin(a), y, z*cos(a)+x*sin(a)]
}

export function build(id, level='high') {
  const lod = {low:0, medium:1, high:2, master:3}[level] ?? 2
  const pick = (...values) => values[lod]
  const size = .13, pos = [], color = [], index = []
  const upper = pick(4, 8, 10, 20), lower = pick(2, 4, 6, 10)
  const flank = pick(0, 1, 1, 2), rings = pick(4, 9, 26, 56)
  const divisions = pick(1, 3, 4, 11)
  function vertex(p, c) {
    pos.push(...p)
    color.push(...c)
    return color.length / 3 - 1
  }
  // The first and last rings of a strip may collapse to a single pole.
  function join(a, b, reverse = false) {
    const n = max(a.length, b.length)
    for (let i=0; i<n; i++) {
      const j=(i+1)%n
      const p=a[i%a.length], q=a[j%a.length], r=b[i%b.length], s=b[j%b.length]
      if (p !== q) index.push(p, reverse?r:q, reverse?q:r)
      if (r !== s) index.push(q, reverse?r:s, reverse?s:r)
    }
  }

  // The five polygon sides are also the first rows of the arm meshes.
  // Each interradius has a single, shared vertical line of vertices.
  const seams = new Map(), rim = [[], []]
  for (let arm=0; arm<5; arm++) {
    let prev
    for (let i=0; i<rings; i++) {
      const t = i/rings, s = section(arm, t), row=[]
      function point(u, y, c, slot) {
        const key = i===0 && abs(u)===1 ? ((arm + (u>0?1:0))%5)+'/'+slot : null
        let v = seams.get(key)
        if (v === undefined) {
          v = vertex(rotate(arm, s.x, y, s.z + u*s.w), c)
          if (key) seams.set(key, v)
        }
        row.push(v)
        return v
      }
      function wall(side, j) {
        const f = j/(flank+1)
        const y = s.y + s.h*lerp(.67, .13, f)
        point(side, y, shade(ochre, .84 + .18*cos(i*PI)), j)
      }
      for (let j=0; j<=upper; j++) {
        const u = 2*j/upper - 1
        const [x,,z] = rotate(arm, s.x, 0, s.z + s.w*u)
        const g = grain(x,z)
        const band = smooth(.69, .87, abs(u))
        const c = mix(dorsal(x,z), mix(cream, rose, .23 + .28*t), band)
        const ridge = band*(i%2 ? .045 : -.025)
        const y = crown(s,u) + s.h*(ridge + (i ? (g-.5)*.036 : 0))
        const v = point(u, y, shade(c, 1 + 3.5*ridge), 0)
        if (!i && j<upper) rim[0].push(v)
      }
      for (let j=1; j<=flank; j++) wall(1,j)
      const underside = []
      for (let j=0; j<=lower; j++) {
        const u = 1 - 2*j/lower
        const channel = smooth(.37, .04, abs(u))
        const y = s.y + s.h*(.13*u**4 + .19*channel)
        const v = point(u, y, mix(ventral, groove, channel), flank+1)
        if (!i && j>0) underside.push(v)
      }
      if (!i) rim[1].push(...underside.reverse())
      for (let j=flank; j>0; j--) wall(-1,j)
      if (prev) join(prev,row)
      prev=row
    }
    const tip = section(arm, 1)
    join(prev, [vertex(rotate(arm,tip.x,tip.y + tip.h*.48,tip.z), plum)])
  }
  for (let side=0; side<2; side++) {
    const edge = rim[side]
    let last = [vertex([0,side ? .058 : .153,0], side ? [.088,.022,.018] : plum)]
    for (let i=1; i<=divisions; i++) {
      const f = i / divisions
      const row = i===divisions ? edge : edge.map((v, k) => {
        const x = pos[3*v]*f, z = pos[3*v+2]*f, g = grain(x,z)
        const y = lerp(side ? .018 : .153, pos[3*v+1], f*f)
        if (!side) return vertex([x, y+.004*(g-.5), z], dorsal(x,z))
        const channel = smooth(.6,1,cos(2*PI*k/lower + PI))
        return vertex([x, y+.026*smooth(.31,.06,f), z],
          mix(ventral,groove,max(channel,smooth(.32,.09,f))))
      })
      join(last,row,side===1)
      last=row
    }
  }

  // A flattened spindle. The two transverse radii can differ, e.g. for
  // a blade in a comb. Parallel rectangular rings form the paired plates.
  function relief(arm, x, y, z, dx, dy, dz, a, b, c, style='point', facets=4) {
    const length = hypot(dy,dz), ny=dz/length, nz=-dy/length
    const phase = style==='grain' ? PI*grain(x,z) : 0
    const axis = f => rotate(arm,x+dx*f,y+dy*f,z+dz*f)
    let prev = [vertex(axis(0),shade(c,.51))]
    function ring(f, scale, brightness) {
      const next=[]
      for (let i=0; i<facets; i++) {
        const theta = phase + 2*PI*(i+.5)/facets
        const pore = style==='sieve' && f>.5 && i%2
        const radius = scale * (pore ? .96 : 1)
        const u = a*radius*cos(theta), v = b*radius*sin(theta)
        const p = rotate(arm,x+dx*f+u,y+dy*f+ny*v-(pore ? .0016 : 0),z+dz*f+nz*v)
        next.push(vertex(p, shade(c, brightness*(pore ? .38 : .92+.11*grain(i,x+z)))))
      }
      join(prev,next)
      prev=next
    }
    if (style==='sieve') {
      ring(.38,.98,.69)
      ring(.82,1,1.13)
      ring(.97,.43,1.03)
    } else if (style==='plate') {
      ring(.21,1.4,.72)
      ring(.85,1.25,1.06)
    } else if (style==='blade') {
      ring(.23,1.35,.82)
      ring(.74,.81,1.07)
    } else ring(.35,1.35,.92)
    join(prev,[vertex(axis(1),mix(c,cream,.41))])
  }

  const count = pick(0, 15, 23, 34)
  for (let arm=0; arm<5; arm++) {
    for (const side of [-1,1]) {
      for (let i=0; i<count; i++) {
        const seed = arm*13+side*2
        const g = grain(i,seed)
        const t = .012 + min(.965,1-1/rings)*(i+.47+.16*g)/count
        const s = section(arm,t), span = 1-.48*t*t
        const edge = s.z + side*s.w, width = min(.021*span, .49*s.w)
        const pigment = mix(apricot,rose,smooth(.46,.89,t))
        const plate = shade(mix(cream,pigment,.28 + .28*g),.83+.25*g)
        if (lod === 3) {
          // Ossicles overlap the body wall at their roots. The lower
          // row protrudes a little further and carries three comb teeth.
          relief(arm, s.x,s.y+.05*s.h,edge-side*width*.31,
            .004,.41*s.h,0,.012,width,shade(cream,.74+.17*g),'plate')
          relief(arm, s.x,s.y+.32*s.h,edge-side*width*.57,
            .002,(.51+.055*g)*s.h,0,.012,width*1.27,plate,'plate')
          relief(arm, s.x,s.y+.67*s.h,edge-side*width*.53,
            .004,.026*span,side*.011*span,.006*span,.005*span,plate)
        } else if (lod === 2) {
          relief(arm, s.x,s.y+.42*s.h,edge-side*width*.42,
            .003,.44*s.h,0,.016,width*1.2,plate,'point',3)
        }
        // Shorten the fringe at the meeting of two rays.
        const blade = span * (.84+.24*g) * (.45+.55*smooth(.01,.125,t))
        const tint = mix(cream,pigment,.21+.17*g)
        for (let row=lod>=2 ? -1 : 0; row<=(lod===3 ? 1 : 0); row++) {
          const primary = row===0
          const length = blade*(primary ? .062 : .043)
          const w = (lod===1 ? .015 : primary ? .0095 : .007)*span
          relief(arm, s.x+row*.005,s.y+(.31+.117*row)*s.h,edge-side*width*.24,
            length*(.31+.15*g),length*(.19*row+.09*g-.018),side*length,
            w,.58*w,primary ? tint : plate,primary&&lod===3 ? 'blade' : 'point')
        }
      }

      // The pointed podia flank the food groove and lack terminal suckers.
      if (lod===3) {
        for (let i=0; i<6; i++) {
          const x = .083 + .024*i
          relief(arm,x,.032,side*(.013+.002*i),.004,-.031,side*.006,
            .008,.007,ventral,'blade')
        }
      }
      const feet = pick(0,0,9,33)
      for (let i=0; i<feet; i++) {
        const t = (i+.42)/feet * .92, s = section(arm,t)
        const length = s.y+.24*s.h
        const r = min(.009, .23*s.w)
        relief(arm, s.x,length,s.z+side*.143*s.w,
          .013*(grain(arm,i)-.5),-length*(1-.4*t*t),side*r,
          r,.81*r,ventral,lod===3 ? 'blade' : 'point')
      }
    }
    if (lod===3) {
      for (let j=0; j<5; j++) {
        const z=(j-2)*.016
        relief(arm+.5, .087,.029,z,-.036,-.025,-.35*z,.012,.009,ventral,'blade')
      }
    }
  }

  if (lod===3) {
    // Scatter tiny raised paxillae across the actual triangles of the back,
    // with density proportional to projected area, including near the tips.
    const body = 5*(upper+lower+2+flank*2)*(2*rings-1)
    const dorsalEnd = body + 5*upper*(2*divisions-1)
    for (let i=0; i<dorsalEnd*3; i+=3) {
      const p=3*index[i], q=3*index[i+1], r=3*index[i+2]
      const area = (pos[q+2]-pos[p+2])*(pos[r]-pos[p]) - (pos[q]-pos[p])*(pos[r+2]-pos[p+2])
      if (area<=0) continue
      const count = floor(2500*area + grain(i,72))
      for (let j=0; j<count; j++) {
        const u=.1+.79*grain(i,j+9), v=(1-u)*(.12+.76*grain(i,j+5))
        const sample = k => pos[p+k]*(1-u-v)+pos[q+k]*u+pos[r+k]*v
        const x=sample(0), y=sample(1), z=sample(2), g=grain(x,z)
        const a=.003+.0035*g
        const c = mix(dorsal(x,z),cream,.08+.28*grain(i,3))
        relief(0,x,y-.45*a,z,0,1.43*a,0,a,.87*a,c,'grain',g>.66 ? 5 : 4)
      }
    }
  }
  if (lod>=2) {
    // An off-centre madreporite set in the granular upper surface.
    relief(.5,.132,.127,0,0,.025,0,.018,.017,cream,'sieve',lod===3 ? 48 : 14)
  }

  let floorY = Infinity
  for (let i=1; i<pos.length; i+=3) floorY = min(floorY,pos[i])
  for (let i=0; i<pos.length; i++) pos[i] = (pos[i] - (i%3===1 ? floorY : 0))*size*.5
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness:.81
  }))
  mesh.name = 'Granular disc and five comb-fringed rays'
  const root = new T.Group()
  root.name = 'Sand star (Astropecten irregularis)'
  root.userData.size = size
  root.add(mesh)
  return root
}
