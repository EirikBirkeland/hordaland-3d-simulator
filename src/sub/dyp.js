import * as T from '../../vendor/three/three.module.js'

// DYP · a one-man bathyscaphe. Metres, bow to −Z, centre of the sphere below the float.
const { PI, sin, cos, sqrt } = Math
const tau = 2 * PI, sides = [-1, 1]
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = V(0, 1), aft = V(0, 0, 1), bow = V(0, 0, -1)
const centre = V(0, -.076, -.573)
const from = (p, axis, d) => p.clone().addScaledVector(axis, d)
const onAxis = n => new T.Quaternion().setFromUnitVectors(aft, n)

export function build() {
  const group = new T.Group(), seat = [0, -.284, -.611]
  group.name = 'DYP'

  const finish = (color, metalness = .25, roughness = .36) =>
    new T.MeshStandardMaterial({ color, metalness, roughness })
  const red = finish(0xa62520, .21, .28), oxblood = finish(0x721e1b, .33)
  const cream = finish(0xf4e5bb, .15, .33), ivory = finish(0xfff5db, .16)
  const bronze = finish(0x995d29, .6), brass = finish(0xe5ae58, .65, .25)
  const steel = finish(0x5e737a, .65), titanium = finish(0xc8d7d7, .72, .25)
  const navy = finish(0x22343b, .42), rubber = finish(0x10181b, .06, .76)
  const lining = finish(0x6a827f, .08, .57), leather = finish(0x233230, .06, .74)
  const glass = new T.MeshStandardMaterial({ color: 0x92d7e5, metalness: .08,
    roughness: .09, transparent: true, opacity: .14, depthWrite: false, side: T.FrontSide })
  const lit = color => new T.MeshBasicMaterial({ color })
  const lamp = lit(0xfffaeb), orange = lit(0xff9632), green = lit(0x98eead)

  function mesh(g, m, p, axis) {
    const obj = new T.Mesh(g, m)
    if (p) obj.position.copy(p)
    if (axis) obj.quaternion.copy(onAxis(axis))
    group.add(obj)
    return obj
  }

  function rod(a, b, r, m, n = 10, end = r) {
    const d = b.clone().sub(a)
    const obj = mesh(new T.CylinderGeometry(end, r, d.length(), n), m, a.clone().lerp(b, .5))
    obj.quaternion.setFromUnitVectors(up, d.normalize())
    return obj
  }
  function disk(p, axis, start, end, r, m, n = 24, rEnd = r) {
    return rod(from(p, axis, start), from(p, axis, end), r, m, n, rEnd)
  }
  function pipe(points, r, m, segments = 15, n = 8) {
    const path = new T.CatmullRomCurve3(points)
    return mesh(new T.TubeGeometry(path, segments, r, n), m)
  }
  function block(p, w, h, d, m, radius = 0) {
    const n = radius ? 3 : 1
    const g = new T.BoxGeometry(w, h, d, n, n, n)
    if (radius) {
      const { position, normal } = g.attributes
      const inset = V(w, h, d).multiplyScalar(.5).addScalar(-radius)
      for (let i = 0; i < position.count; i++) {
        const a = V().fromBufferAttribute(position, i)
        const b = V(Math.sign(a.x), Math.sign(a.y), Math.sign(a.z)).multiply(inset)
        const dir = V(Math.abs(a.x) > w / 3 ? Math.sign(a.x) : 0,
          Math.abs(a.y) > h / 3 ? Math.sign(a.y) : 0, Math.abs(a.z) > d / 3 ? Math.sign(a.z) : 0).normalize()
        b.addScaledVector(dir, radius)
        position.setXYZ(i, b.x, b.y, b.z)
        normal.setXYZ(i, dir.x, dir.y, dir.z)
      }
    }
    return mesh(g, m, p)
  }

  // A closed ring of vertices at each station. Sampling the seam once keeps
  // the specular highlights continuous on the dome and on the turned fittings.
  function surface(n, steps, point, { reverse, omit, normal } = {}) {
    const vertices = [], normals = [], indices = []
    for (let j = 0; j <= steps; j++) {
      for (let i = 0; i < n; i++) {
        const p = point(i * tau / n, j)
        vertices.push(p.x, p.y, p.z)
        if (normal) normals.push(...normal(p).toArray())
        if (j === steps || omit?.((i + .5) * tau / n, j + .5)) continue
        const a = j * n + i, b = j * n + (i + 1) % n
        if (reverse) indices.push(a, b + n, b, a, a + n, b + n)
        else indices.push(a, b, b + n, a, b + n, a + n)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setIndex(indices)
    if (normal) g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    else g.computeVertexNormals()
    return g
  }
  // Each [distance along axis, radius] pair describes a section in a lathe.
  function turn(p, axis, profile, m, n = 32) {
    return mesh(surface(n, profile.length - 1, (u, j) => {
      const [z, r] = profile[j]
      return V(r * cos(u), r * sin(u), z)
    }), m, p, axis)
  }
  function bolts(p, axis, radius, count, r, m = titanium, phase = 0) {
    const q = onAxis(axis)
    for (let i = 0; i < count; i++) {
      const a = i * tau / count + phase
      const b = V(radius * cos(a), radius * sin(a)).applyQuaternion(q).add(p)
      disk(b, axis, -.002, r * .62, r, m, 6)
    }
  }
  function dome(p, axis, aperture, depth, n, rows) {
    const R = (aperture ** 2 + depth ** 2) / (2 * depth)
    const end = 2 * Math.atan(depth / aperture)
    const g = surface(n, rows, (u, j) => {
      const a = end * (1 - j / rows)
      return V(R * sin(a) * cos(u), R * sin(a) * sin(u), R * cos(a))
    }, { normal: v => v.clone().normalize() })
    return mesh(g, glass, from(p, axis, depth - R), axis)
  }

  // The three windows are actual apertures. The two side rims bridge the
  // opening in the outer skin and the one in the painted cabin lining.
  const ports = sides.map(s => V(s * .858, .508, -.076).normalize())
  const polar = (u, j) => {
    const a = PI * (.375 + .625 * j / 36)
    return V(sin(a) * cos(u), sin(a) * sin(u), -cos(a))
  }
  for (const inner of [false, true]) {
    const r = inner ? .886 : .924
    const shell = surface(104, 36, (u, j) => polar(u, j).multiplyScalar(r), {
      normal: p => p.clone().normalize().multiplyScalar(inner ? -1 : 1),
      reverse: inner,
      omit: (u, j) => ports.some(axis => polar(u, j).dot(axis) > cos(.187))
    })
    mesh(shell, inner ? lining : red, centre)
  }
  for (const n of ports) {
    turn(centre, n, [[.847,.127],[.847,.194],[.903,.218],[.915,.218],[.922,.209],
      [.922,.176],[.937,.166],[.937,.132],[.929,.127],[.847,.127]], brass, 32)
    turn(centre, n, [[.913,.128],[.94,.128],[.94,.12],[.915,.12]], rubber, 32)
    bolts(from(centre, n, .922), n, .193, 12, .012)
    dome(from(centre, n, .932), n, .124, .026, 32, 5)
  }

  // O-ring, cast flange, polished retaining lip and the main acrylic window.
  turn(centre, bow, [[.301,.788],[.301,.875],[.323,.898],[.355,.898],
    [.364,.891],[.364,.79],[.301,.788]], oxblood, 80)
  turn(centre, bow, [[.315,.777],[.315,.836],[.366,.878],[.383,.878],
    [.398,.862],[.398,.807],[.418,.805],[.425,.79],[.425,.776],[.315,.777]], brass, 96)
  turn(centre, bow, [[.381,.779],[.427,.779],[.431,.766],[.414,.758],[.381,.758]], rubber, 80)
  turn(centre, bow, [[.394,.864],[.405,.864],[.406,.859],[.396,.857]], bronze, 96)
  bolts(from(centre, bow, .398), bow, .833, 36, .021, titanium, PI / 36)
  dome(from(centre, bow, .418), bow, .769, .765, 72, 24)

  // The aft pressure bulkhead, padded bucket seat and two instrument panels.
  disk(centre, aft, .574, .724, .62, navy, 40, .445)
  disk(centre, aft, .566, .59, .534, steel, 40)
  disk(centre, aft, .557, .576, .485, lining, 40)
  block(V(0,-.492,-.49), .41,.39,.39, navy, .049)
  block(V(0,-.443,-.697), .529,.13,.578, leather, .054)
  block(V(0,.007,-.431), .485,.792,.153, leather, .059).rotation.x = -.087
  block(V(0,.392,-.502), .343,.186,.147, leather, .055)
  block(V(0,-.73,-1.067), .49,.022,.293, navy, .01)
  for (const s of sides) {
    block(V(s*.228,.012,-.456), .092,.634,.138, navy, .043).rotation.x = -.087
    block(V(s*.168,-.713,-1.114), .145,.015,.198, rubber, .007)
    rod(V(s*.167,-.73,-1.041),V(s*.161,-.645,-.631),.032,steel)
    rod(V(s*.413,.03,-.223),V(s*.313,.03,-.024),.042,steel)
    block(V(s*.459,.034,-.247), .26,.45,.125, navy, .038)
    for (const [y, r, angle] of [[.12,.087,s*.7],[-.044,.06,-s*.48]]) {
      const dial = V(s*.459, y, -.306)
      disk(dial, bow, 0, .023, r, brass, 20)
      disk(dial, bow, .023, .026, r*.83, ivory, 20)
      const hub = from(dial, bow, .029)
      rod(hub, hub.clone().add(V(r*.69*sin(angle),r*.69*cos(angle))), .005, red, 6)
      disk(hub, bow, -.004, .003, .011, navy, 8)
      for (let i = -2; i <= 2; i++) {
        const theta = i * .955
        disk(hub.clone().add(V(.65*r*sin(theta),.65*r*cos(theta))), bow, -.004, 0, .004, navy, 5)
      }
    }
    for (let i = -1; i <= 1; i++)
      disk(V(s*.459+i*.043,-.137,-.306), bow, 0, .016, .011, i ? green : orange, 8)
    const base = V(s*.391,-.313,-.818)
    block(base, .172,.225,.398, steel, .031)
    rod(from(base,up,-.05),V(s*.193,-.56,-.664),.032,steel)
    block(V(s*.391,-.198,-.841),.143,.012,.227,navy,.005)
    for (let k=-1;k<=1;k++) {
      const toggle=V(s*.391,-.191,-.891+k*.055)
      disk(toggle,up,0,.009,.019,brass,8)
      rod(toggle,from(toggle,up,.045).add(V(k*.012)),.008,titanium,8)
      disk(from(toggle,V(s),.043),up,0,.006,.01,k?green:orange,8)
    }
  }

  // Fit the flotation body and motor casing to the outside of the sphere.
  // Cells beyond the joint are removed so the float cannot enter the cabin.
  function hull(y, rx, ry, stations, m, cut = false, n = 48) {
    const pos = (u, j) => {
      const [z, k] = stations[j]
      return V(rx*k*cos(u), y + ry*k*sin(u), z)
    }
    const inside = (u, j) => pos(u, j).distanceTo(centre) < .905
    const g = surface(n, stations.length - 1, (u, j) => {
      const p = pos(u, j)
      if (cut && inside(u,j)) p.sub(centre).setLength(.905).add(centre)
      return p
    }, {
      omit: cut ? (u,j) => sides.every(i => sides.every(k => inside(u + i*PI/n, j + k*.5))) : null
    })
    mesh(g, m)
  }
  const fy = .649, fw = .614, fh = .352
  const float = [[-.895,0],[-.883,.215],[-.851,.401],[-.798,.567],[-.735,.692],
    [-.654,.799],[-.559,.884],[-.46,.947],[-.363,.984],[-.268,1],[-.183,1],
    [-.09,1],[0,1],[.10,1],[.2,1],[.75,1],[.885,.991],[1,.966],[1.168,.891],
    [1.313,.777],[1.436,.624],[1.522,.458],[1.588,.259],[1.614,.125],[1.62,0]]
  hull(fy,fw,fh,float,cream,true,64)
  for (const z of [-.156,.759]) {
    hull(fy,fw,fh,[[z-.027,1],[z-.021,1.019],[z+.021,1.019],[z+.027,1]],red,true,64)
    hull(fy,fw,fh,[[z-.005,1.021],[z+.005,1.021]],ivory,true,64)
  }
  hull(fy,fw,fh,[[1.308,.785],[1.348,.742],[1.393,.685]],red)
  hull(-.225,.497,.566,[[.016,.92],[.11,.955],[.19,.978],[.268,.996],[.35,1],
    [.63,1],[.746,.976],[.856,.896],[.973,.719],[1.092,.49],[1.201,.305],[1.274,.24]],red,true)
  hull(-.225,.497,.566,[[.401,1],[.417,1.027],[.459,1.027],[.475,1]],oxblood)

  // Painted markings conform to the ellipse on either side of the float.
  function paint(s, x0, x1, y0, y1, m, x2=x0, x3=x1) {
    const verts = [], faces = [], steps = Math.ceil((y1-y0)/.023)
    for (let j = 0; j <= steps; j++) {
      const q = j / steps, dy = y0 + (y1-y0)*q + .013
      const x = s*(fw*sqrt(1-(dy/fh)**2)+.003)
      for (const z of [x0+(x2-x0)*q, x1+(x3-x1)*q]) verts.push(x, fy+dy, .301-s*z)
      const i = 2*j
      if (j) faces.push(i-2,i-1,i+1, i-2,i+1,i)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts,3))
    g.setIndex(faces)
    g.computeVertexNormals()
    mesh(g,m)
  }
  for (const s of sides) {
    const cols = [-.344,-.284,-.274,-.254,-.244,-.124]
    const rows = [-.08,-.02,-.01,.01,.02,.08]
    for (let i=0; i<5; i++) for (let j=0; j<5; j++) {
      const m = i===2 || j===2 ? navy : i%2 || j%2 ? ivory : red
      paint(s,cols[i],cols[i+1],rows[j],rows[j+1],m)
    }
    for (const [x,d] of [[-.059,true],[.222,false]]) {
      const lo = d ? -.053 : .004
      paint(s,x,x+.029,-.081,.081,navy)
      paint(s,x+.029,x+.087,.054,.081,navy,x+.029,x+.084)
      paint(s,x+.086,x+.113,lo,.054,navy)
      paint(s,x+.086,x+.113,.054,.081,navy,x+.084,x+.084)
      paint(s,x+.029,x+.084,lo-.028,lo,navy,x+.029,x+.087)
      paint(s,x+.084,x+.084,lo-.028,lo,navy,x+.086,x+.113)
    }
    paint(s,.122,.151,-.081,-.009,navy)
    paint(s,.122,.1365,-.009,.081,navy,.073,.105)
    paint(s,.1365,.151,-.009,.081,navy,.168,.2)
  }

  // Access trunk, dogged hatch and low, protected handwheel.
  const hatch = V(0, .912, -.306)
  turn(hatch, up, [[-.081,.263],[.049,.263],[.068,.288],[.091,.288],[.091,0]], navy, 48)
  turn(hatch, up, [[.09,.289],[.112,.289],[.127,.277],[.127,.218],
    [.142,.198],[.159,.126],[.159,0]], cream, 48)
  bolts(from(hatch,up,.127), up, .249, 14, .015, steel)
  disk(hatch,up,.145,.214,.039,brass)
  const wheel = from(hatch,up,.212)
  mesh(new T.TorusGeometry(.141,.013,8,32),red,wheel,up)
  for (let i = 0; i < 3; i++) {
    const a = i*tau/3
    rod(wheel, wheel.clone().add(V(.141*cos(a),0,.141*sin(a))), .012, red)
  }
  disk(hatch,up,.214,.225,.021,titanium,6)
  for (const s of sides) {
    const rail = z => V(s*.382,1.087,z)
    pipe([V(s*.382,.83,-.514),rail(-.5),rail(-.382),rail(.433),rail(.551),
      V(s*.382,.87,.565)],.015,titanium,28)
    for (const z of [-.513,.565]) disk(V(s*.382,.927,z),up,-.067,.013,.034,steel,12)
  }
  const beacon = V(0,.953,1.033)
  disk(beacon,up,-.019,.051,.085,navy)
  disk(beacon,up,.051,.095,.064,brass)
  disk(beacon,up,.095,.224,.045,orange,16)
  disk(beacon,up,.224,.249,.068,navy,16,.051)
  for (const s of sides) for (const t of sides) {
    disk(V(s*.042,beacon.y,beacon.z+t*.042),up,.088,.232,.006,steel,6)
  }

  // The duct surrounds a swept four-bladed bronze screw. Blade pitch and
  // chord change along the radius. Both faces are closed at the trailing edge.
  const prop = V(0,-.225,1.44)
  const ring = [[-.22,.393],[-.218,.446],[-.193,.471],[-.124,.475],[.151,.456],
    [.183,.442],[.183,.404],[.149,.398],[-.132,.377],[-.181,.379],[-.22,.393]]
  turn(prop,aft,ring,red,64)
  turn(prop,aft,[[.094,.462],[.132,.46]],cream,64)
  turn(prop,aft,[[.178,.444],[.19,.441],[.19,.404],[.178,.402]],steel,64)
  bolts(from(prop,aft,.19),aft,.422,22,.011)
  disk(prop,aft,-.264,.012,.158,navy,36,.106)
  turn(prop,aft,[[-.08,.109],[.055,.109],[.112,.092],[.153,.056],[.165,0]],brass,32)
  disk(prop,aft,.14,.176,.047,bronze,6)
  for (let i=0;i<4;i++) {
    const a = i*tau/4 + PI/4
    const blade = surface(16,9,(u,j) => {
      const t=j/9, r=.08+.272*t, w=(.033+.07*sin(t*2.28))*sqrt(1-t**8)
      const b=a+.445*t*t, pitch=.881-.497*t
      const chord=w*cos(u), thickness=.013*(1-t)*sin(u)
      const offset=chord*cos(pitch)-thickness*sin(pitch)
      return V(r*cos(b)-offset*sin(b),r*sin(b)+offset*cos(b),
        chord*sin(pitch)+thickness*cos(pitch)+.031*t)
    })
    mesh(blade,brass,prop)
    const strut = r => V(r*cos(a),prop.y+r*sin(a),prop.z-.143)
    rod(strut(.123),strut(.403),.024,steel,10,.031)
  }
  for (const s of sides) {
    const fin = surface(20,5,(u,j) => {
      const k=[1,1,.94,.78,.59,0][j], x=[.41,.669,.935,1.025,1.052,1.053][j]
      return V(s*x, -.225 + .037*k*cos(u), 1.382+.071*j/4+.207*k*sin(u))
    }, {reverse:s<0})
    mesh(fin,red)
  }

  for (const s of sides) {
    const P = (x,y,z) => V(s*x,y,z), out = V(s)

    // Paired saddle tanks and their steel cradles. The smaller high-pressure
    // bottle has an isolated valve and copper hard line into the float.
    const tank = P(.788,-.257,0), bottle = P(.703,.153,.087)
    turn(tank,aft,[[.008,0],[.018,.063],[.052,.124],[.101,.166],[.162,.189],
      [.206,.194],[.898,.194],[.961,.183],[1.025,.144],[1.074,.085],[1.093,0]],titanium,32)
    turn(bottle,aft,[[.001,0],[.01,.047],[.036,.083],[.067,.104],[.115,.114],
      [.842,.114],[.898,.101],[.933,.062],[.949,.031]],navy,28)
    for (const z of [.288,.812]) {
      block(P(.56,-.122,z),.21,.606,.089,steel,.021)
      rod(P(.44,-.467,z),P(.758,-.428,z),.038,navy)
      rod(P(.451,.426,z),P(.722,.255,z),.027,bronze)
      for (const [p,r,d] of [[tank,.194,z],[bottle,.114,z-bottle.z]]) {
        disk(p,aft,d-.04,d+.04,r+.011,rubber,32)
        disk(p,aft,d-.025,d+.025,r+.016,steel,32)
        const buckle = P(s*p.x+r+.018,p.y,z)
        block(buckle,.031,.076,.057,steel,.009)
        for (const k of sides) disk(from(buckle,up,k*.021),out,.013,.023,.01,titanium,6)
      }
    }
    disk(tank,aft,.206,.241,.196,red,32)
    disk(tank,aft,.863,.898,.196,red,32)
    disk(bottle,aft,.921,.99,.047,brass,8)
    const valve=P(.703,.153,1.081)
    disk(valve,aft,-.031,.04,.036,brass)
    disk(valve,up,0,.072,.021,bronze)
    disk(valve,up,.072,.094,.059,red,12)
    disk(valve,up,.094,.1,.017,titanium,6)
    pipe([valve,P(.628,.152,1.088),P(.542,.204,1.092),P(.471,.464,1.08)],.017,brass)
    disk(P(.471,.454,1.08),up,-.021,.046,.036,steel,8)
    pipe([P(.847,-.026,.674),P(.92,-.042,.6),P(.941,-.076,.219),
      P(.925,-.092,-.025),P(.893,-.119,-.217)],.022,bronze,21)
    rod(P(.779,.052,.68),P(.871,-.053,.673),.03,brass)
    disk(P(.822,-.011,.677),up,-.029,.029,.041,steel,8)
    disk(tank,aft,1.056,1.113,.065,bronze,16)
    pipe([P(.788,-.257,1.1),P(.783,-.361,1.137),P(.693,-.461,1.154),
      P(.478,-.486,1.161),P(.289,-.446,1.096),P(.245,-.427,1.018)],.033,rubber)
    disk(P(.245,-.427,1.018),aft,-.058,.024,.056,bronze,8)

    // Twin pivoting searchlight housings, with an inset luminous reflector.
    const light = P(.991,-.147,-.833), aim = P(.056,-.121,-1).normalize()
    disk(P(.833,-.147,-.76),out,.062,.175,.072,steel)
    turn(light,aim,[[-.174,0],[-.151,.076],[-.096,.112],[.079,.121],
      [.109,.13],[.155,.13],[.155,.095],[.088,.095],[.088,0]],cream,32)
    turn(light,aim,[[.117,.131],[.159,.134],[.168,.128],[.168,.098],
      [.151,.094],[.115,.094]],navy,32)
    turn(light,aim,[[.163,.112],[.175,.11],[.175,.101],[.154,.091]],brass,32)
    disk(light,aim,.119,.151,.085,lamp,32,.096)
    bolts(from(light,aim,.168),aim,.121,8,.0065)
    disk(P(1.093,-.147,-.808),out,0,.025,.045,steel,16)
    disk(P(1.116,-.147,-.808),out,0,.012,.026,brass,6)
    pipe([from(light,aim,-.152),P(.99,-.139,-.522),P(.961,-.136,-.332),
      P(.9,-.117,-.217)],.021,rubber)
    disk(P(.893,-.119,-.217),out,-.055,.021,.043,steel,8)

    // Tubular landing sled. The red braces transfer loads into the casing.
    const foot = z => P(.555,-1.063,z)
    pipe([P(.555,-.836,-.999),P(.555,-.971,-1.054),foot(-.932),
      foot(-.654),foot(.93),foot(1.126),P(.555,-.992,1.233),
      P(.555,-.862,1.193)],.049,steel,40,12)
    block(P(.555,-1.106,.077),.119,.054,2.007,rubber,.017)
    for (const z of [-.578,.775]) {
      const a = foot(z)
      if (z<0) {
        rod(a,P(.491,-.865,z-.102),.058,red,12,.074)
        rod(a,P(.391,-.874,-.305),.041,oxblood)
      } else {
        pipe([a,P(.496,-.734,z-.15),P(.277,-.487,z-.15)],.068,red,12,12)
        rod(a,P(.269,-.51,z+.164),.041,oxblood)
      }
      disk(a,out,-.059,.062,.079,navy,16)
      disk(a,out,.062,.073,.056,steel,16)
      disk(a,out,.073,.086,.032,titanium,6)
    }
    rod(P(.555,-.86,1.194),P(.264,-.57,1.261),.047,steel)
    disk(P(.555,-.86,1.194),out,-.052,.054,.06,steel,12)
    disk(P(.555,-.86,1.194),out,.054,.067,.028,titanium,6)
    rod(P(.555,-.836,-.999),P(.499,-.793,-.873),.049,steel)
    rod(P(.557,-1.035,.457),P(.635,-.378,.288),.032,red)
  }
  for (const z of [-.529,.857]) rod(V(-.555,-1.036,z),V(.555,-1.036,z),.035,steel)
  return { group, seat }
}
