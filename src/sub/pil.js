// PIL • single-seat survey glider. All loft stations are in metres, +Z aft.
import * as T from '../../vendor/three/three.module.js'

const { sin, cos, PI, sqrt } = Math
const axis = new T.Vector3(0, 1, 0)
const mix = (a, b, t) => a + (b - a) * t
const steps = (n, a = 0, b = 1) => Array.from({length:n + 1}, (_, i) => mix(a, b, i/n))
const circle = n => steps(n, 0, 2*PI).slice(0, -1)

// Shape-preserving cubic interpolation. One knot vector drives the outer shell,
// the pressure window, the well liner and the marking masks.
function loft(data) {
  const slope = data.slice(1).map((row, i) => row.map((v, j) =>
    (v - data[i][j]) / (row[0] - data[i][0])))
  const tangent = data.map((row, i) => row.map((_, j) => {
    const a = (slope[i-1] || slope[0])[j], b = (slope[i] || slope.at(-1))[j]
    return a*b <= 0 ? 0 : 2*a*b / (a + b)
  }))
  return x => {
    let i = 0
    while (i + 2 < data.length && x > data[i+1][0]) ++i
    const a = data[i], b = data[i+1], h = b[0] - a[0], t = (x - a[0])/h
    return a.slice(1).map((v, j) => mix(v, b[j+1], t*t*(3-2*t)) +
      h*t*(1-t)*((1-t)*tangent[i][j+1] - t*tangent[i+1][j+1]))
  }
}

// half beam, crown, keel, half-width of cutout, glazing / turtleback rise
const body = loft([
  [-2.000, .082,-.118,-.264, 0, 0],
  [-1.969, .170,-.067,-.315, 0, 0],
  [-1.898, .268,-.006,-.386, 0, 0],
  [-1.745, .375, .058,-.484, 0, 0],
  [-1.730, .383, .063,-.492,.066,.054],
  [-1.674, .406, .081,-.517,.141,.137],
  [-1.485, .466, .124,-.586,.254,.315],
  [-1.195, .527, .161,-.634,.352,.515],
  [ -.785, .571, .206,-.672,.433,.718],
  [ -.399, .593, .235,-.685,.468,.823],
  [ -.215, .598, .251,-.683,.472,.831],
  [  .130, .595, .278,-.663,.450,.734],
  [  .405, .576, .295,-.625,.401,.547],
  [  .750, .519, .276,-.571,.320,.315],
  [ 1.055, .447, .216,-.525,.233,.147],
  [ 1.330, .352, .120,-.475,.134,.050],
  [ 1.520, .248, .039,-.392,0,0],
  [ 1.658, .153,-.039,-.306,0,0],
  [ 1.811, .103,-.070,-.276,0,0]
])

function shell(z, a, d = 0) {
  const [r, top, base] = body(z)
  return [(r+d)*sin(a), (top+base)/2 + ((top-base)/2+d)*cos(a), z]
}
function sill(z) {
  const [r, top, base, w] = body(z)
  return (top+base + (top-base)*sqrt(1-(w/r)**2))/2
}
function bubble(z, a, d = 0) {
  const [, , , w, h] = body(z)
  return [(w+d)*sin(a), sill(z)+(h+d)*cos(a), z]
}

export function build() {
  const group = new T.Group(), seat = [0, -.092, -.282]
  group.name = 'PIL'
  const finish = (color, metalness=.18, roughness=.32) =>
    new T.MeshStandardMaterial({color, metalness, roughness})
  const pearl = finish(0xe9eff1,.32,.245), shadow = finish(0xb6c7ce,.4)
  const white = finish(0xfaffff), scarlet = finish(0xf43c20,.21,.24)
  const navy = finish(0x10243f,.36,.265), slate = finish(0x30465b,.4)
  const steel = finish(0xa8bcc4,.81,.26), titanium = finish(0x526877,.68)
  const dark = finish(0x0b141e,.19,.45), rubber = finish(0x16222d,.04,.72)
  const fabric = finish(0x344455,.07,.8), amber = finish(0xe99538)
  const lamp = color => new T.MeshBasicMaterial({color})
  const ice = lamp(0xe2fcff), cyan = lamp(0x6fdae9)
  const glass = new T.MeshStandardMaterial({
    color:0x82c5db, metalness:.21, roughness:.095, opacity:.14,
    transparent:true, depthWrite:false, side:T.FrontSide
  })

  function add(geometry, material, pos = [0,0,0]) {
    const m = new T.Mesh(geometry, material)
    m.position.set(...pos)
    group.add(m)
    return m
  }
  function pod(p, scale, m, n=16) {
    const o = add(new T.SphereGeometry(1, n, n/2), m, p)
    o.scale.set(...scale)
    return o
  }
  function block(p, size, m, tilt=0) {
    const o = add(new T.BoxGeometry(...size), m, p)
    o.rotation.x = tilt
    return o
  }
  function rod(a,b,r,m,n=16,end=r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const o = add(new T.CylinderGeometry(end,r,v.length(),n), m, a)
    o.position.addScaledVector(v,.5)
    o.quaternion.setFromUnitVectors(axis,v.normalize())
    return o
  }
  function hose(points,r,m,n=8,closed=false) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
    add(new T.TubeGeometry(path, points.length*2,r,n,closed),m)
  }

  // Shade the whole panel before separating materials to keep the normals
  // continuous across painted stripes. No second skins or depth offsets.
  function panel(us, vs, sample, paint, flip=false, wrap=false) {
    const xyz = [], grid = [], faces = [], subsets = new Map(), n = vs.length
    // A row may converge to a single pole, e.g. at the nose of the canopy.
    for (const u of us) for (const v of vs) {
      const p=sample(u,v)
      const same=k=>k!==undefined && p.every((x,i)=>Math.abs(x-xyz[3*k+i])<1e-9)
      const prev=grid.at(-1), above=grid[grid.length-n]
      if (same(prev)) grid.push(prev)
      else if (same(above)) grid.push(above)
      else grid.push(xyz.push(...p)/3-1)
    }
    for (let i=0; i<us.length-1; i++) for (let j=0; j<n-(wrap?0:1); j++) {
      const a=i*n+j, b=i*n+(j+1)%n
      const quad = []
      if (grid[a]!==grid[b] && grid[a]!==grid[a+n])
        quad.push(grid[a],grid[a+n],grid[b])
      if (grid[b+n]!==grid[b] && grid[b+n]!==grid[a+n])
        quad.push(grid[b],grid[a+n],grid[b+n])
      if (flip) quad.reverse()
      faces.push(...quad)
      if (typeof paint === 'function') {
        const m=paint((us[i]+us[i+1])/2, (vs[j]+(vs[j+1] ?? 2*PI))/2)
        if (!subsets.has(m)) subsets.set(m, [])
        subsets.get(m).push(...quad)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz,3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    if (!subsets.size) return add(geo,paint)
    const normal = geo.getAttribute('normal').array
    for (const [m, indices] of subsets) {
      const out = new T.BufferGeometry(), ids = new Map(), p=[], norm=[]
      out.setIndex(indices.map(k=>{
        if (!ids.has(k)) {
          ids.set(k, ids.size)
          p.push(xyz[3*k],xyz[3*k+1],xyz[3*k+2])
          norm.push(normal[3*k],normal[3*k+1],normal[3*k+2])
        }
        return ids.get(k)
      }))
      out.setAttribute('position',new T.Float32BufferAttribute(p,3))
      out.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
      add(out,m)
    }
    geo.dispose()
  }

  const front = -1.745, hoop = .098, rear = 1.52
  const windshield = steps(47,0,PI/2).map(a=>mix(front,hoop,1-cos(a)))
  const spine = steps(31,hoop,rear)
  const stations = [
    ...steps(10,-2,front).slice(0,-1), ...windshield.slice(0,-1),
    ...spine.slice(0,-1), ...steps(7,rear,1.811)
  ]
  const around = steps(80,-40,40)
  function outer(z,v,d=0) {
    const [r,,,w] = body(z), cut = Math.asin(w/r)
    const q=40-Math.abs(v)
    const shear = .12*Math.exp(-((z-.3)**2)) - .11*z
    const band = 1.54 + shear
    const theta = q<19 ? mix(cut,band,q/19) :
      q<20 ? band + (q-19)*.115 :
      q<21 ? band + .115 + (q-20)*.048 :
      q<26 ? band + .163 + (q-21)*.067 :
      mix(band+.498,PI,(q-26)/14)
    return shell(z, v<0 ? theta : 2*PI-theta, d)
  }
  panel(stations,around,outer,(z,v)=>{
    const q=40-Math.abs(v)
    if (q<19) return pearl
    if (q<20) return scarlet
    if (q<21) return white
    if (q<26) return navy
    return q<34 ? slate : navy
  })
  panel(windshield.concat([.19]),steps(34,-40,40),(z,a)=>outer(z,a,-.012),rubber,true)
  const arc = steps(42,-PI/2,PI/2)
  panel(windshield,arc,bubble,glass)
  panel(spine,arc,bubble,(_,a)=>{
    const q=Math.abs(a)
    return q<.157 ? navy : q<.231 ? scarlet : pearl
  })
  panel(steps(6,hoop,.22),arc,(z,a)=>bubble(z,a,-.009),rubber,true)
  panel(steps(4,hoop-.026,hoop+.067),arc,(z,a)=>bubble(z,a,.012),
    z=>z<hoop ? dark : z<hoop+.025 ? steel : navy)
  hose(arc.map(a=>bubble(hoop-.025,a)),.016,dark,10)
  hose(arc.map(a=>bubble(hoop+.066,a)),.013,navy)
  const lip = windshield.slice(1)
  const seal = [ ...lip.slice().reverse().map(z=>bubble(z,-PI/2)),
    bubble(front,0), ...lip.map(z=>bubble(z,PI/2)) ]
  hose(seal,.026,navy,10)
  hose(seal.map(([x,y,z])=>[x,y+.022,z]),.006,steel)
  for (const s of [-1,1]) {
    hose(spine.map(z=>bubble(z,s*PI/2)),.012,titanium)
    for (const z of [-1.57,-1.34,-1.08,-.81,-.54,-.27,0]) {
      const [x,y] = bubble(z,s*PI/2)
      pod([x+s*.021,y+.005,z],[.008,.009,.009],steel,8)
    }
  }

  // Pressure bulkhead, suspended seat and controls.
  const back = .184
  const [radius,deck,bottom,span,rise] = body(back)
  const angle = Math.asin(span/radius)
  const outline = new T.Shape()
  outline.moveTo(-span,sill(back))
  for (const a of arc.slice(1)) outline.lineTo(span*sin(a),sill(back)+rise*cos(a))
  for (const a of steps(48,angle,2*PI-angle).slice(1,-1))
    outline.lineTo(radius*sin(a),(deck+bottom+(deck-bottom)*cos(a))/2)
  outline.closePath()
  add(new T.ShapeGeometry(outline),slate,[0,0,back]).rotation.y=PI
  rod([0,.226,.190],[0,.226,.151],.332,titanium,36)
  rod([0,.226,.148],[0,.226,.137],.304,dark,36)
  pod([0,.234,-.095],[.286,.444,.074],rubber,24).rotation.x=-.14
  pod([0,.26,-.130],[.232,.354,.067],fabric,20).rotation.x=-.14
  block([0,-.405,-.334],[.309,.373,.358],rubber)
  pod([0,-.245,-.363],[.278,.075,.291],fabric,20)
  pod([0,.568,-.138],[.177,.158,.084],rubber,20)
  pod([0,.569,-.187],[.151,.128,.052],fabric,20)
  for (const s of [-1,1]) {
    pod([s*.245,.196,-.084],[.062,.303,.116],navy).rotation.x=.14
    pod([s*.247,.395,-.052],[.059,.078,.107],scarlet)
    pod([s*.34,-.095,-.487],[.094,.148,.404],rubber,20)
    block([s*.334,.036,-.443],[.107,.028,.286],slate)
    for (let i=0;i<4;i++) {
      block([s*.352,.057,-.344-.04*i],[.035,.014,.023], [dark,scarlet,steel,steel][i])
    }
    rod([s*.347,.043,-.548],[s*.347,.057,-.548],.032,titanium)
    rod([s*.347,.057,-.548],[s*.347,.076,-.548],.024,rubber)
    block([s*.347,.077,-.563],[.004,.003,.014],white)
  }
  for (const s of [-1,1]) {
    rod([s*.255,-.025,-1.058],[s*.419,-.222,-1.353],.047,rubber,12,.066)
    rod([s*.296,-.115,-.448],[s*.336,-.418,-.451],.044,titanium,12,.079)
    rod([s*.336,-.418,-.451],[s*.112,-.427,-.369],.043,slate,12)
  }
  pod([0,.004,-1.062],[.365,.124,.184],dark,24)
  block([0,.045,-.901],[.36,.153,.061],slate,-.41)
  block([0,.052,-.864],[.325,.119,.015],navy,-.41)
  for (let i=0;i<4;i++) {
    block([-.095,.08-.018*i,-.843+.008*i],[.086-.014*i,.006,.009],i===0?amber:cyan,-.41)
  }
  for (const x of [.047,.117]) {
    rod([x,.061,-.869],[x,.061,-.845],.031,titanium,16)
    rod([x,.061,-.845],[x,.061,-.841],.025,cyan,16)
  }

  // Section data are span fraction, lateral and vertical offsets, leading
  // and trailing edge Z and the half-thickness of the foil.
  const wing = loft([
    [0, .367,-.157,-1.207, 1.121,.143],
    [.23,.563,-.166,-.882, 1.022,.091],
    [.49,.798,-.195,-.415, .948,.057],
    [.77,1.036,-.192, .103, .881,.036],
    [.94,1.179,-.131, .409, .845,.022],
    [.99,1.215,-.102, .536, .827,.014],
    [1,1.220,-.097, .574,.819,.002]
  ])
  const rudder = loft([
    [0,.224,-.135,.581,1.652,.083],
    [.32,.328,.087,.906,1.674,.051],
    [.77,.483,.422,1.357,1.736,.032],
    [.97,.541,.555,1.514,1.751,.021],
    [1,.548,.567,1.553,1.741,.002]
  ])
  const spans = steps(27).concat([.79,.82,.833,.844,.875,.927,.95,.965,.99]).sort((a,b)=>a-b)
  const foilAngles = circle(36)
  function foil(section,s,u,a) {
    const [x,y,lead,trail,h] = section(u)
    const f=(1-cos(a))/2, thick=h*sin(a)*(1+.43*cos(a))
    const fin=section===rudder
    return [s*(x+(fin?thick:0)),y+(fin?-.38*thick:thick),mix(lead,trail,f)]
  }
  function wingPaint(u,a) {
    const f=(1-cos(a))/2
    if (u>.95 || f<.018) return navy
    if (u>.875) return scarlet
    if (u>.844) return white
    if (u>.79) return navy
    if (f>.94) return shadow
    return pearl
  }
  function tailPaint(u,a) {
    const f=(1-cos(a))/2
    if (u<.32) return navy
    if (u<.37 || u>.95) return scarlet
    if (u<.41 || u>.844) return white
    return navy
  }
  const lamps = [lamp(0xff3924),lamp(0x54ffce)]
  for (const s of [-1,1]) {
    for (const section of [wing,rudder]) {
      const main = section===wing
      panel(spans,foilAngles,(u,a)=>foil(section,s,u,a),main?wingPaint:tailPaint,
        main ? s>0 : s<0,true)
      panel([0,1],steps(18,0,PI),(u,a)=>foil(section,s,1,u===0?-a:a),navy,main?s<0:s>0)
    }
    // The outboard elevons and the rudders each have a flush hinge line.
    for (const t of [-1,1]) {
      hose(steps(12,.42,.902).map(u=>foil(wing,s,u,2.277*t)),.0045,slate,6)
      hose(steps(11,.19,.93).map(u=>foil(rudder,s,u,2.275*t)),.004,titanium,6)
      for (const u of [.42,.902])
        hose(steps(5,2.277,PI).map(a=>foil(wing,s,u,a*t)),.0045,slate,6)
    }
    pod([s*1.204,-.111,.566],[.026,.026,.114],navy,16)
    pod([s*1.209,-.109,.494],[.023,.021,.064],lamps[(s+1)/2],16)

    // Optical instruments in blended, forward-looking cheek pods.
    const cheek = loft([
      [-1.735,.435,-.141,.087,.082],[-1.695,.438,-.145,.106,.101],
      [-1.506,.452,-.15,.113,.108],[-1.291,.474,-.157,.107,.093],
      [-.939,.493,-.160,.103,.083],[-.62,.499,-.167,.077,.046],
      [-.463,.482,-.175,.026,.021]
    ])
    const cheekPoint=(z,a)=>{
      const [x,y,w,h] = cheek(z)
      return [s*(x+w*sin(a)),y+h*cos(a),z]
    }
    panel(steps(31,-1.735,-.463),circle(30),cheekPoint,
      (z,a)=>z< -1.69 ? navy : a>1.45 && a<1.75 ? scarlet : pearl, s<0,true)
    const light = (z0,z1,r,m,r1=r)=>rod([s*.435,-.141,z0],[s*.435,-.141,z1],r,m,28,r1)
    light(-1.70,-1.746,.094,navy,.086)
    light(-1.745,-1.761,.078,steel,.074)
    light(-1.761,-1.764,.065,dark)
    light(-1.764,-1.768,.053,ice)
    pod([s*.435,-.141,-1.768],[.047,.047,.012],ice)
    for (let i=0;i<3;i++) {
      const z=-1.375+i*.061
      hose(steps(7,.38,1.16).map(a=>cheekPoint(z+.044*(a-.38),a)),.009,navy,6)
    }
    // Low grounding runners protect the instrument shell on deck.
    const shoe = steps(18,-1.22,1.14).map(z=>shell(z,s*2.69,.016))
    shoe.unshift(shell(-1.33,s*2.69,-.039))
    shoe.push(shell(1.25,s*2.69,-.039))
    hose(shoe,.036,navy)
    hose(shoe.map(([x,y,z])=>[x,y-.021,z]),.019,titanium)

    // The flag and the geometric PIL stencil follow the fairing's curvature.
    function badge(x,y) {
      const z=.441-s*(x-.194), a=Math.acos((y+.336-sill(z))/body(z)[4])
      return bubble(z,s*a,.003)
    }
    const units = .0065
    panel([0,3,6,7,9,10,13,16,19,22],[0,3,6,7,9,10,13,16],
      (x,y)=>badge(x*units,y*units),(x,y)=>{
        const d=Math.min(Math.abs(x-8),Math.abs(y-8))
        return d<1 ? navy : d<2 ? white : scarlet
      })
    function ink(x0,x1,y0,y1) {
      panel(steps(4,x0,x1),steps(4,y0,y1),(x,y)=>badge(x+y*.16,y),navy)
    }
    ink(.174,.195,0,.104)
    ink(.195,.255,.085,.104)
    ink(.195,.255,.039,.058)
    ink(.235,.255,.058,.085)
    ink(.275,.297,0,.104)
    ink(.317,.339,0,.104)
    ink(.339,.386,0,.019)

    // Paired cooling louvers just aft of the identification panel.
    for (let i=0;i<5;i++) {
      const z=.802+i*.064
      const slot = steps(9,.68,1.268).map(a=>bubble(z-.071*(a-.68),a*s))
      hose(slot,.012,navy,8)
      hose(slot.map(([x,y,z])=>[x,y,z+.012]),.005,steel,6)
    }
  }
  // Central imaging sonar and optical range finder.
  const axial = (a,b,r,m,end=r,y=-.191) => rod([0,y,a],[0,y,b],r,m,32,end)
  axial(-1.964,-2.007,.126,navy,.087)
  axial(-2.007,-2.017,.078,steel,.074)
  axial(-2.017,-2.023,.066,dark)
  pod([0,-.191,-2.023],[.044,.044,.016],slate)
  pod([-.009,-.185,-2.037],[.014,.014,.004],cyan,12)

  // The annular pump intake sits clear of the tapered afterbody.
  const ring = [
    [1.555,.321],[1.564,.343],[1.589,.359],[1.633,.364],
    [1.705,.36],[1.820,.346],[1.886,.331],[1.93,.318],
    [1.953,.309],[1.961,.301],[1.957,.289],[1.945,.284],
    [1.884,.278],[1.797,.274],[1.675,.281],[1.613,.288],
    [1.575,.295],[1.559,.307],[1.555,.321]
  ]
  const driveY=-.173
  panel(steps(18,0,18),circle(52),(i,a)=>{
    const [z,r]=ring[Math.round(i)]
    return [r*sin(a),driveY+r*cos(a),z]
  },i=>i<2 ? steel : i<5 ? pearl : i<6 ? scarlet : i<7 ? navy :
    i<10 ? steel : i<16 ? dark : titanium,false,true)
  axial(1.65,1.867,.148,navy,.098,driveY)
  axial(1.865,1.939,.098,steel,.068,driveY)
  pod([0,driveY,1.934],[.068,.068,.067],navy,20)
  axial(1.982,2.001,.043,scarlet,.022,driveY)
  for (let i=0;i<7;i++) {
    const a=2*PI*i/7
    panel(steps(6),circle(12),(u,v)=>{
      const theta=a+u*u*.61+.31*cos(v)
      const r=.085+u*.191
      return [r*sin(theta),driveY+r*cos(theta),1.834+.036*cos(v)+.009*sin(v)]
    },titanium,false,true)
  }
  for (let i=0;i<4;i++) {
    const a=2*PI*(i+.5)/4
    rod([.106*sin(a),driveY+.106*cos(a),1.661],[.313*sin(a),driveY+.313*cos(a),1.717],
      .029,slate,10,.021)
  }
  return {group,seat}
}
