import * as T from '../../../vendor/three/three.module.js'

const {sin, cos, PI, abs, min, max, sqrt, floor} = Math
const tau = 2 * PI
const clamp = t => max(0, min(1, t))
const mix = (a, b, t) => a + (b - a) * t
const smooth = t => clamp(t)**2 * (3 - 2 * clamp(t))
const colour = hex => new T.Color(hex)
const cream = colour(0xffecd4), ink = colour(0x301822), russet = colour(0xc55b41)
const bend = x => .024*sin(8*x-.9) + .011*cos(12*x+.5)

// Stations from the tapering hind foot to the slightly raised oral veil.
// Each row gives x, lower and upper profiles, and half breadth.
const outline = [
  [-.476,.026,.026,0], [-.44,.014,.061,.036], [-.38,.012,.096,.063],
  [-.32,.014,.16,.093], [-.245,.017,.24,.124], [-.16,.02,.275,.145],
  [-.075,.019,.276,.148], [.002,.018,.246,.136], [.093,.018,.188,.102],
  [.179,.021,.173,.079], [.255,.027,.205,.081], [.313,.038,.224,.092],
  [.365,.05,.213,.095], [.409,.064,.176,.084], [.436,.081,.148,.055],
  [.45,.11,.11,0]
]

function station(x) {
  let i = 1
  while (i < outline.length - 1 && x > outline[i][0]) i++
  const a = outline[max(0,i-2)], b = outline[i-1], c = outline[i], d = outline[min(outline.length-1,i+1)]
  const span = c[0]-b[0], u = clamp((x-b[0])/span)
  return [1,2,3].map(k => mix(b[k], c[k], smooth(u)) + span*u*(1-u)*(
    (1-u)*(c[k]-a[k])/(c[0]-a[0]) - u*(d[k]-b[k])/(d[0]-b[0])))
}

// Jittered pigment cells let the markings continue across overlapping folds.
function stipple(x,y,z) {
  const i=floor(x), j=floor(y), k=floor(z)
  let seed = Math.imul(i,73856093) ^ Math.imul(j,19349663) ^ Math.imul(k,83492791)
  seed = Math.imul(seed^(seed>>>16), 0x45d9f3b)
  const a = x-i-.5 + ((seed & 255)-127)*.0017
  const b = y-j-.5 + (((seed>>>8) & 255)-127)*.0017
  const c = z-k-.5 + (((seed>>>16) & 255)-127)*.0017
  return smooth(1.36 - 15*(a*a+b*b+c*c)) * (.45 + (seed>>>24)*.0021)
}

export function build(id, level='high') {
  const lod = {low:0,medium:1,high:2,master:3}[level] ?? 2
  const count = (...v) => v[lod]
  const size = .07, positions = [], colours = [], faces = []
  const clarity = count(.23,.48,.74,1)

  function skin(x,y,z) {
    const a = x + .016*sin(33*z+21*y) + .005*cos(120*y-61*x)
    const b = y + .009*cos(37*x+13*z) + .003*sin(91*z+117*y)
    const c = z + .013*cos(33*y-26*x) + .003*sin(103*x)
    const umber = sin(21*a + 9*b)*cos(29*c-15*b) + .42*cos(44*a+51*c-17*b)
    const lace = sin(75*a+44*c)*cos(99*b-47*c) + .6*sin(121*c-33*b+75*a)
    const shade = colour(0x532634).lerp(colour(0xb0603c),clamp(.45+.35*umber+.18*lace))
    const dark = stipple(68*a,85*b,81*c)
    const white = stipple(28*a+1,34*b,33*c)
    const grain = stipple(111*x,115*y,109*z)
    shade.lerp(ink,clamp(.6*smooth(1-4*abs(lace)) + dark*clarity))
    shade.lerp(cream,clamp(clarity*(.96*white + .69*grain*smooth(.1+umber))))
    return shade.multiplyScalar(.81+.19*smooth(y/.12)+.055*sin(453*a+365*c-241*b))
  }

  const point = (x,y,z,c=skin(x,y,z)) => {
    positions.push(x*size,y*size,(z+bend(x))*size)
    colours.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  // Rings sweep along the positive axis, with angular tangent crossed
  // into longitudinal tangent. Single-vertex rings close the two poles.
  function sweep(n,m,fn,flip=false,rolled=false) {
    const tri = (a,b,c) => flip ? faces.push(a,c,b) : faces.push(a,b,c)
    let prev
    for(let i=0;i<=n;i++) {
      const pole = !rolled && (i===0 || i===n)
      const row = Array.from({length:pole?1:m},(_,j)=>fn(i/n,j/m))
      if(prev) for(let j=0;j<m;j++) {
        const k=(j+1)%m
        const a=prev[j]??prev[0], b=prev[k]??prev[0], c=row[k]??row[0], d=row[j]??row[0]
        if(a!==b) tri(a,b,d)
        if(c!==d) tri(b,c,d)
      }
      if(rolled && (i===0 || i===n)) {
        const cap = (a,b,c) => i===0 ? tri(row[a],row[c],row[b]) : tri(row[a],row[b],row[c])
        for(let j=0;j<m/2-1;j++) {
          cap(j,j+1,m-1-j)
          cap(j+1,m-2-j,m-1-j)
        }
      }
      prev=row
    }
  }

  function contour(x,a) {
    const [lo,hi,w] = station(x)
    const q = cos(a)
    const roll = 1+.013*sin(55*x+3*a)+.008*cos(12*a-81*x)+.004*sin(171*x-7*a)
    return [mix(lo,hi,(q+1)/2), w*sin(a)*(1-.085*q)*roll]
  }

  sweep(count(12,25,54,146),count(7,16,32,88),(t,u)=>{
    const x = -.013-.463*cos(t*PI)
    const [y,z] = contour(x,u*tau)
    const pigment = skin(x,y,z)
    // Pale pocket beneath the folds.
    pigment.lerp(colour(0xb37f69),.54*smooth((y-.206)*23)*smooth((.102-abs(z))*27))
    return point(x,y,z,pigment)
  })

  // Muscular sole, broad at the front and ending in a slender tail.
  sweep(count(9,18,40,102),count(6,8,14,34),(t,u)=>{
    const x=-.029-.471*cos(PI*t), q=cos(u*tau), s=sin(u*tau)
    const w = (.075+.025*cos(8*x+1)+.024*smooth((x-.26)*12)) *
      sqrt(smooth((x+.50)*4.1)*smooth((.442-x)*13))
    const z = w*s*(1+.035*sin(48*x+s)+.012*sin(114*x))
    const y = max(0,(.026+.014*smooth((x-.22)*8))*(.73+q*min(1,24*w))+.003*s*sin(49*x))
    const pigment = skin(x,y,z).lerp(colour(0xdba487),.68*smooth(.58-q))
    pigment.lerp(cream,.65*smooth(1-5*abs(q)))
    return point(x,y,z,pigment)
  })

  for(const side of [-1,1]) {
    // Each parapodium curls inwards high on the hind body. The muted
    // inner surface turns into a fine white lip edged with dark red.
    sweep(count(6,14,32,94),count(5,10,20,58),(t,u)=>{
      const x = -.102-.202*cos(PI*t)
      const [,h,w] = station(x)
      const lift = sin(PI*t)**.85
      const f = (1+cos(tau*u))/2, across = sin(tau*u)
      const fold = .018*sin(36*x+side*.8)+.007*cos(71*x+side)
      const mouth = .043+.014*side+fold-.101*Math.exp(-((x+.237)**2)/.0016)
      const rim = h-.027+.091*lift+fold*.56+.004*sin(121*x+side)
      const y = mix(h*.46, mix(h*.46,rim,lift**.43),f)
      const thickness = (.019+.008*(1-f))*across
      const z = side * (w*.79 + lift*(mix(0,max(.004,mouth)-.79*w,f**2.65)
        + .049*sin(f*PI)+thickness))
      const pigment = skin(x,y,z)
      if (across<0) pigment.lerp(colour(0xe5c9b6),.78*smooth(6*(.97-f)))
      pigment.lerp(russet,.61*smooth(12*(f-.83)))
      pigment.lerp(ink,.88*smooth(1-24*abs(f-.95)))
      pigment.lerp(cream,.92*smooth(1-57*(1-f)))
      return point(x,y,z,pigment)
    },side<0)

    // Two pairs of sensory folds. Each is a curled sheet with thickness,
    // an open lateral slit and a dark lumen, broad and loose at the mouth.
    for(const oral of [false,true]) {
      const n = count(2,5,12,31), m = count(5,10,20,42)
      sweep(n,m,(t,u)=>{
        const inner = u>=.5
        const a = lod ? (inner ? 1-1/m-u : u)/(.5-1/m)-.5 : u-.5
        const gap = !lod ? 0 : oral ? .52+.69*t : .032+.81*smooth((t-.32)*1.5)
        const angle = a*2*(PI-gap) + (oral ? -.97+.52*t : -.39*t)
        const outer = oral ? .049-.023*t-.005*t**6 : .036-.023*t+.004*sin(t*tau+1)
        const r = !lod && (t===0 || t===1) ? 0 : outer*(inner && lod ? .48+.26*t : 1)
        const tip = lod ? t - (oral ? .20 : .16)*t**3*(2*a)**4 : t
        const s = r*sin(angle), c = r*cos(angle)
        let x,y,z
        if(oral) {
          x=.389+.103*tip-.4*c+.008*sin(PI*t)
          y=.129-.029*t+.014*sin(PI*t)+s*1.29
          z=side*(.045+.067*tip+c)
        } else {
          x=.308-.024*tip-.029*tip*tip+side*.012*t+s
          y=.185+(.181+side*.009)*tip+.35*s-.26*c
          z=side*(.041+.042*t+.006*sin(PI*t)+c*.76)
        }
        const pigment = skin(x,y,z)
        if(inner && lod) pigment.lerp(ink,.76)
        pigment.lerp(ink,.8*smooth(9*(t-.77)))
        if(lod) pigment.lerp(cream,.80*max(smooth(26*(t-.959)),smooth(31*(abs(a)-.465))*t))
        return point(x,y,z,pigment)
      },oral ? side>0 : side<0, lod>0)
    }
    if(!lod) continue

    // A minute blue-black eye beneath a translucent pale mound.
    const [ey,ez] = contour(.362,side*.95)
    sweep(count(0,5,9,18),count(0,6,10,24),(t,u)=>{
      const a=tau*u, r=.009*sin(t*PI), h=-.005*cos(t*PI)
      const pigment = colour(0xe9c998).lerp(colour(0x110f21),smooth((t-.63)*15))
      return point(.362+r*cos(a),ey+.63*h+.78*r*sin(a),side*(abs(ez)+.78*h-.63*r*sin(a)),pigment)
    },side<0)

    // Paired lobes of the oral veil curl down around the mouth slit.
    sweep(count(0,5,11,28),count(0,8,14,32),(t,u)=>{
      const a=tau*u, r=sin(t*PI)
      const x=.431+.028*r*cos(a)
      const y=.068+.073*t+.019*t*t
      const z=side*(.023+.012*t)-.023*r*sin(a)
      const pigment=skin(x,y,z).lerp(colour(0xd98d70),.65*(1-t))
      pigment.lerp(ink,.87*smooth(1-abs(z)*92))
      return point(x,y,z,pigment)
    })
  }

  if(lod) {
    // A small amber glimpse of shell through the round mantle foramen.
    // The rim follows the curvature of the back between the parapodia.
    sweep(count(0,7,14,32),count(0,10,22,52),(t,u)=>{
      const a=u*tau, r=.037*sin(t*PI)
      const x=-.112+r*cos(a), z=-r*sin(a)
      const [,height,width] = station(x)
      const lip = Math.exp(-((t-.746)**2)/.0028)
      const y=height-.082*(z/width)**2-.010*cos(PI*t)+.006*lip-.003
      const pigment = skin(x,y,z).lerp(colour(0xf7ccb1),lip)
      pigment.lerp(colour(0xb97d39),smooth(30*(t-.772)))
      pigment.multiplyScalar(.86+.1*sin(850*r)+.04*sin(14*a)*sin(PI*t))
      return point(x,y,z,pigment)
    })
    // Siphon on the right edge of the mantle, just ahead of the join.
    sweep(count(0,4,8,20),count(0,12,22,50),(t,u)=>{
      const inside=u>=.5
      const a=(inside?1-u:u)*2*tau
      const r=(.022-.008*t+.003*t**4)*(inside ? .61 : 1)
      const x=-.182-.037*t+r*sin(a)
      const z=.021+.005*t+r*cos(a)
      const y=.247+.097*t+.33*r*sin(a)+.004*t*sin(2*a)
      const pigment=skin(x,y,z).lerp(inside?ink:colour(0xd7ac93),.73)
      pigment.lerp(cream,smooth(18*(t-.94)))
      return point(x,y,z,pigment)
    },false,true)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const group = new T.Group()
  group.name = 'Dotted sea hare • Aplysia punctata'
  group.userData.size = size
  const mesh = new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.41}))
  mesh.name=id
  group.add(mesh)
  return group
}
