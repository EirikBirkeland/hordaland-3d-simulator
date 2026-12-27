import * as T from '../../../vendor/three/three.module.js'

const {sin, cos, PI, exp, min, max} = Math
const turn = PI*2
const v = (x,y,z) => new T.Vector3(x,y,z)
const clamp = x => max(0,min(1,x))
const ease = x => clamp(x)**2 * (3 - 2*clamp(x))
const bell = x => exp(-x*x)
const colour = rgb => new T.Color(rgb)
function noise(key) {
  const n = sin(97.031*key+3.992)*26517.946
  return n-Math.floor(n)
}

// Radius and height in mm, tissue colour, first visible detail level.
// Follow the pedal disc outwards, then the column up and over its rim,
// finally down the slit between the raised lips.
const profile = [
  [54,0,0x793331,0], [57,1,0xa7433c,2], [58,3,0xc45449,1],
  [57.6,5,0xe2735b,2], [55,9,0xe78b70,2], [51,16,0xe17660,1],
  [49,27,0xdc715b,0], [49.4,39,0xd57462,2], [51,51,0xd06d60,1],
  [55,61,0xc96058,2], [60,67,0xd26a60,2], [65,71,0xe28472,1],
  [67,75,0xee9b86,0], [66.7,77.5,0xf6b09b,2], [64,79,0xdf8879,1],
  [60,79,0xd38573,2], [52,78,0xcf7766,1], [43,77,0xd98572,2],
  [33,76,0xe99782,0], [26,76.4,0xf4ab95,2], [19,78,0xf3af99,1],
  [16,80.5,0xf0a690,2], [13,81,0xffc7a9,0], [11.5,79.5,0xce6957,1],
  [10,77,0x86293a,0], [8,72,0x451427,2]
]

// Common deformation of the body and all the tentacle sockets.
function bodyPoint(r,h,a,oral) {
  const u = h/79
  const skirt = bell(h/16)
  const lip = oral ? ease((27-r)/16) : 0
  const undulation = 3.1*cos(2*a-.56)+2.7*sin(3*a+1.2)+1.4*cos(6*a+.4)
  const fluting = cos(24*a+.42*sin(3*a)+r*.031)
  const fold = .023*cos(4*a+.84*u)+.013*sin(9*a-u)+.019*cos(2*a+.46)
  let width = r*(1 + fold + skirt*(.038*sin(7*a)+.016*cos(14*a+u)))
  let y = h + undulation * u*u*(oral ? r/67 : 1)
  if(oral) {
    const rim = ease((r-9)/5)
    y += rim*(.36*fluting + lip*(.81*sin(5*a+.71)+.53*cos(12*a+.4)))
    width += rim*lip*(.46*sin(6*a)+.27*cos(15*a))
  } else {
    width += .21*sin(16*a+.12*h)+.19*cos(.43*h+sin(3*a))
  }
  const x = width*cos(a) + 4*u
  const z = -width*sin(a)*(1-.76*lip) - 2*u + lip*.22*cos(3*a)
  return v(x,y,z)
}

// Five cycles of sixfold symmetry. Angles bisect the gaps in earlier
// cycles. The inner tentacles stand highest, the outside ones overhang.
const cycles = [
  // count, socket radius, height, shaft radius, length, inclination
  [6, 33, 76, 6.6, 108, .095],
  [6, 38, 76.5, 6.3, 106, .32],
  [12, 45, 77.2, 5.6, 105, .60],
  [24, 53, 78, 4.7, 99, .92],
  [48, 61, 79, 3.6, 91, 1.26]
]
const stride = [[2,2,2,4,8],[1,1,1,2,4],[1,1,1,1,1],[1,1,1,1,1]]
const offset = [[0,1,0,2,0],[0,0,0,1,0],[0,0,0,0,0],[0,0,0,0,0]]
const stations = [
  [0,.54],
  [0,.14,.34,.56,.76,.91],
  [0,.066,.18,.34,.51,.68,.81,.91,.98],
  [0,.034,.057,.075,.10,.14,.19,.24,.30,.36,.42,.48,.54,.60,.66,.72,.78,.83,.88,.92,.95,.973,.988,.996]
]

export function build(id,level='high') {
  const lod = ({low:0, medium:1, high:2, master:3})[level] ?? 2
  const positions = [], colors = [], indices = []
  function vertex(p,c) {
    colors.push(clamp(c.r),clamp(c.g),clamp(c.b))
    return positions.push(p.x*.001,p.y*.001,p.z*.001)/3-1
  }

  // Every closed surface starts and ends with a single pole. Successive
  // sections use a right-handed basis normal to the direction of growth.
  function strip(n,previous,at) {
    const row = positions.length/3
    for(let j=0;j<n;j++) {
      at(turn*j/n,j)
      const k = (j+1)%n
      if(previous === null) continue
      indices.push(previous+j,previous+k,row+j, previous+k,row+k,row+j)
    }
    return row
  }
  function cap(row,n,pole,start=false) {
    for(let j=0;j<n;j++) {
      const a = row+j, b = row+(j+1)%n
      if(start) indices.push(b,a,pole)
      else indices.push(a,b,pole)
    }
  }

  const circumference = [8,20,56,192][lod]
  let previous = null
  for(let i=0;i<profile.length;i++) {
    const [r,h,tint,detail] = profile[i]
    if(detail>lod) continue
    const oral = i>12
    const samples = lod===3 && i ? 2 : 1
    for(let j=1;j<=samples;j++) {
      const [r0,h0,tint0] = profile[max(0,i-1)]
      const t = j/samples, radius = r0+(r-r0)*t, height = h0+(h-h0)*t
      const base = colour(tint0).lerp(colour(tint),t)
      previous = strip(circumference,previous,(a,k)=>{
        const p = bodyPoint(radius,height,a,oral)
        const fibre = cos((oral ? 24 : 36)*a+.42*sin(3*a)+radius*.031)
        const soft = sin(5*a+height*.085)*cos(3*a-height*.11)
        const grain = noise(47*k+117*i+j)
        const c = base.clone().multiplyScalar(.969+.067*grain+.068*soft+.046*fibre)
        if(oral && radius>14) {
          const rib = (.5+.5*cos(48*a+sin(5*a)*.41))**4
          c.lerp(colour(0xffdbc6),rib*.084)
        }
        vertex(p,c)
      })
      if(i===0) cap(previous,circumference,vertex(v(0,0,0),colour(0x702d2a)),true)
    }
  }
  cap(previous,circumference,vertex(v(3.5,67,-1.7),colour(0x280e19)))

  const facets = [3,4,5,14][lod]
  const ivory = colour(0xffeddd)
  const up = v(0,1,0)
  for(const [cycle,[count,r,h,w,length,tilt]] of cycles.entries()) {
    for(let i=offset[lod][cycle];i<count;i+=stride[lod][cycle]) {
      const key = 1000*cycle+17*i+51
      const rand = n => noise(key+n)-.5
      const a = turn*(i+(cycle ? .5 : 0)+.19*rand(1))/count
      const radial = v(cos(a),0,-sin(a)), side = v(-sin(a),0,-cos(a))
      const anchor = bodyPoint(r+rand(2)*1.4,h,a,true)
      const width = w*(1+.14*rand(3))*[1.54,1.20,1.04,1][lod]
      const span = length*(1+.214*rand(4)+.041*cos(3*a-.6))
      const sway = .15*sin(3*a+cycle*.33)+.32*rand(5)
      const sweep = .47+.128*cycle+.6*rand(6)
      const hook = 2.25*rand(7)
      const turnSide = .74*rand(8)
      const phase = turn*rand(9)
      const rose = colour(0xe08b7a).lerp(colour(0xffbaa3),.5+rand(10))
      const blush = colour(0xf2aba3).lerp(colour(0xffd5bd),.5+rand(11))
      const centre = anchor.addScaledVector(up,-.91*width).addScaledVector(radial,-.3*width)
      const normal = side.clone()
      const tangent = v()
      // A shared lean in the current, with individual flexion towards
      // the tip. Integrate direction along the arc to preserve length.
      function direction(t) {
        const angle = tilt*(.55+.45*ease(t/.23)) + sway + sweep*t**1.6
          + .18*sin(turn*t+phase) + hook*ease((t-.69)/.31)
        tangent.copy(radial).multiplyScalar(sin(angle)).addScaledVector(up,cos(angle))
        tangent.addScaledVector(side,.18*sin(5*t+phase)+turnSide*ease((t-.3)/.68))
        tangent.x += .23*t
        tangent.z -= .13*t
        return tangent.normalize()
      }
      let last = 0, row = null
      for(const t of [...stations[lod],1]) {
        const steps = Math.ceil((t-last)*24)
        for(let s=0;s<steps;s++) {
          const dt = (t-last)/steps
          centre.addScaledVector(direction(last+(s+.5)*dt),span*dt)
        }
        last = t
        direction(t)
        const tissue = rose.clone().lerp(blush,ease(t*1.18))
        const neck = bell((t-.073)/.022)
        tissue.multiplyScalar(.59+.41*ease(t/.27)-.19*neck)
        tissue.lerp(ivory,.45*ease((t-.77)/.23))
        if(t===1) {
          cap(row,facets,vertex(centre,tissue))
          break
        }

        // The circular groove marks the sphincter. Thin lengthwise
        // flutes are strongest across the inflated proximal section.
        const radius = width*(.16+.84*(1-t**1.51)+.084*bell((t-.26)/.16)-.19*neck)
          * Math.sqrt(1-ease((t-.98)/.02)**2)
        normal.addScaledVector(tangent,-normal.dot(tangent)).normalize()
        const binormal = v().crossVectors(tangent,normal)
        row = strip(facets,row,(theta,j)=>{
          const flute = cos(6*theta+.54*sin(4*t+phase)+phase)*(1-t)
          const swell = 1+.046*flute+.035*cos(2*theta+phase+t*3)
          const p = centre.clone().addScaledVector(normal,cos(theta)*radius*swell)
            .addScaledVector(binormal,sin(theta)*radius*swell)
          const c = tissue.clone().multiplyScalar(.97+.047*flute+.062*noise(key+37*j+301*t))
          c.lerp(ivory,.085*(.5+.5*cos(theta*3+phase+t*.63))**6)
          vertex(p,c)
        })
        if(!t) cap(row,facets,vertex(centre.clone().addScaledVector(tangent,-width*.43),tissue),true)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const group = new T.Group()
  group.name = 'Deeplet sea anemone · Bolocera tuediae'
  group.userData.size = .30
  const material = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38})
  group.add(new T.Mesh(geometry,material))
  return group
}
