import * as T from '../../vendor/three/three.module.js'

// KRABBE • single-operator rock sampling submersible. Local bow is −Z.
export function build() {
  const group = new T.Group()
  group.name = 'KRABBE'
  const seat = [0, -.19, -.32]
  const v = a => new T.Vector3(...a)
  const up = v([0, 1, 0]), axis = v([0, 0, 1])
  const pi = Math.PI, tau = pi * 2
  const sides = [-1, 1]
  const finish = (color, metalness = .32, roughness = .37) =>
    new T.MeshStandardMaterial({color, metalness, roughness})
  const orange = finish(0xff5e0b, .2, .32), flame = finish(0xff8c19, .18, .35)
  const oxide = finish(0xb7350c), cream = finish(0xffecc9, .14)
  const blue = finish(0x203749, .46), ink = finish(0x0f202c, .43)
  const rubber = finish(0x0b131b, .035, .74), slate = finish(0x385361)
  const ti = finish(0xaac2c8, .73, .31), steel = finish(0x587785, .63)
  const brass = finish(0xd99544, .65), chrome = finish(0xd0e8ec, .75, .19)
  const vinyl = finish(0x21343d, .04, .67), trim = finish(0x51707a, .04, .62)
  const glass = new T.MeshStandardMaterial({color:0x8cdce6, transparent:true,
    opacity:.14, metalness:.17, roughness:.09, depthWrite:false, side:T.FrontSide})
  const glow = color => new T.MeshBasicMaterial({color})
  const white = glow(0xe6ffff), ice = glow(0x6cfcff), amber = glow(0xffac24)
  const red = glow(0xff4833)
  const part = (geometry, mat, pos = [0,0,0], rot) => {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.fromArray(pos)
    if (rot) mesh.rotation.set(...rot)
    group.add(mesh)
    return mesh
  }
  // Each block has planar sides and one chamfer along the exposed edges.
  function box(p, dimensions, material, bevel = 0, rot) {
    const n = bevel ? 3 : 1
    const geo = new T.BoxGeometry(...dimensions, n,n,n)
    if (bevel) {
      const {position, normal} = geo.attributes
      const radius = Math.min(bevel, Math.min(...dimensions) * .49)
      const inner = dimensions.map(d => d/2-radius)
      const w = new T.Vector3(), c = new T.Vector3()
      for (let i=0;i<position.count;i++) {
        w.fromBufferAttribute(position, i)
        c.set(...w.toArray().map((a,j) => Math.sign(a)*inner[j]))
        w.set(...w.toArray().map((a,j) => Math.abs(a)>dimensions[j]*.4 ? Math.sign(a) : 0)).normalize()
        normal.setXYZ(i,w.x,w.y,w.z)
        c.addScaledVector(w, radius)
        position.setXYZ(i,c.x,c.y,c.z)
      }
    }
    return part(geo, material, p, rot)
  }
  function rod(a,b,r,mat,n=12,end=r,open=false) {
    const d=v(b).sub(v(a))
    const m=part(new T.CylinderGeometry(end,r,d.length(),n,1,open), mat)
    m.position.lerpVectors(v(a),v(b),.5)
    m.quaternion.setFromUnitVectors(up, d.normalize())
    return m
  }
  function bar(a,b,w,h,mat,bevel=0) {
    const d=v(b).sub(v(a))
    const m=box(v(a).lerp(v(b),.5).toArray(), [w,h,d.length()], mat, bevel)
    m.quaternion.setFromUnitVectors(axis,d.normalize())
    return m
  }
  function pipe(path,r,mat,n=18,sides=8) {
    const curve=new T.CatmullRomCurve3(path.map(v))
    return part(new T.TubeGeometry(curve,n,r,sides,false),mat)
  }
  function ring(p,r,t,mat,rot,n=32) {
    return part(new T.TorusGeometry(r,t,7,n),mat,p,rot)
  }
  // A turned profile, specified as ordered [axial distance, radius] stations.
  function turn(p, stations, mat, rot=[0,0,0], n=32) {
    return part(new T.LatheGeometry(stations.map(([d,r]) => new T.Vector2(r,d)),n),mat,p,rot)
  }
  const bow = [-pi/2,0,0]

  // Clear pressure dome. The almost cylindrical sill gives the pilot toe room.
  const cy=-.06, cz=-.14, radius=.862, squash=.897
  const dome=[[0,radius]]
  for(let i=1;i<=32;i++) {
    const a = i*pi/64
    dome.push([1.15*Math.sin(a)**.8, radius*Math.cos(a)**.8])
  }
  turn([0,cy,cz],dome,glass,bow,64).scale.x=squash
  function collar(profile,mat) {
    turn([0,cy,cz],profile,mat,bow,64).scale.x=squash
  }
  collar([[-.97,0],[-.97,.285],[-.91,.445],[-.78,.57],[-.55,.724],[-.29,.82],
    [-.07,.86],[-.065,.822],[-.31,.77],[-.56,.658],[-.73,.51],[-.80,0]],blue)
  collar([[-.12,.848],[-.11,.896],[-.092,.918],[-.016,.918],[.022,.9],[.026,.854],
    [.022,.832],[-.02,.829],[-.12,.848]],orange)
  for (const [z,r,t,m] of [[-.189,.858,.018,rubber],[-.205,.867,.01,ti],[-.171,.897,.011,oxide],[.006,.887,.02,ink]])
    ring([0,cy,z],r,t,m,undefined,64).scale.x=squash
  for (let i=0;i<24;i++) {
    const a=tau*i/24, x=.88*squash*Math.sin(a), y=cy+.88*Math.cos(a)
    rod([x,y,-.165],[x,y,-.181],.016,ti,6)
  }
  // Follow the dome at knee level with a thin protective rail. Its outward
  // offset is constant even where the acrylic turns in sharply at the nose.
  const sill = dome.flatMap(([d,r])=>r>.46
    ? [[Math.sqrt(r*r-.46*.46)*squash+.021,cy-.46,cz-d-.022]] : [])
  const tip = 1.15*(1-(.46/radius)**2.5)**.4
  const rail = [...sill, [0,cy-.46,cz-tip-.022], ...sill.slice().reverse().map(([x,y,z])=>[-x,y,z])]
  pipe(rail,.019,steel,64,8)
  for(const s of sides) {
    rod([s*.671,-.52,-.16],[s*.722,-.518,-.077],.036,ink)
    rod([s*.391,-.52,-1.077],[s*.395,-.743,-1.098],.022,blue)
  }

  // Dry cabin, bucket seat, elbow consoles and toe controls.
  box([0,-.56,-.22],[.44,.59,.48],ink,.055)
  box([0,-.37,-.458],[.804,.099,.227],slate,.024)
  box([0,-.732,-.459],[.453,.077,.558],blue,.025)
  box([0,-.286,-.375],[.49,.131,.426],trim,.05)
  box([0,.074,-.12],[.47,.76,.154],vinyl,.07,[-.1,0,0])
  box([0,.194,-.193],[.375,.539,.076],trim,.034,[-.1,0,0])
  box([0,.49,-.08],[.316,.25,.146],orange,.055,[-.1,0,0])
  box([0,.49,-.155],[.264,.188,.071],vinyl,.035,[-.1,0,0])
  for (const s of sides) {
    box([s*.23,.125,-.203],[.094,.557,.172],vinyl,.042,[-.075,s*.28,0])
    box([s*.234,.252,-.268],[.081,.228,.044],flame,.018,[-.075,s*.28,0])
    box([s*.38,-.275,-.53],[.168,.23,.526],blue,.05)
    box([s*.38,-.151,-.507],[.164,.041,.432],slate,.018)
    box([s*.38,-.124,-.466],[.129,.044,.244],vinyl,.018)
    // Pilot-facing screen tilted toward the operator, with status lamps on its rim.
    const panel=box([s*.397,-.07,-.751],[.185,.148,.055],ink,.02,[-.48,-s*.39,0])
    const face=box([0,0,0],[.148,.09,.011],ice)
    face.quaternion.copy(panel.quaternion)
    face.position.copy(panel.position).add(v([0,.004,.027]).applyQuaternion(face.quaternion))
    for(let j=0;j<3;j++) {
      box([s*(.34+j*.044),-.126,-.654],[.026,.012,.026],[ice,amber,rubber][j])
    }
    box([s*.169,-.636,-.867],[.145,.027,.242],steel,.012)
    box([s*.169,-.617,-.867],[.141,.012,.242],rubber,.005)
    rod([s*.169,-.729,-.57],[s*.169,-.645,-.861],.024,slate)
    pipe([[s*.49,-.44,-.21],[s*.567,-.028,-.114],[s*.488,.366,-.124],[s*.32,.544,-.127]],.018,steel)
    rod([s*.519,.288,-.14],[s*.453,.419,-.143],.014,white,8)
  }

  // Shrouded thrusters with a rolled intake, pitched paddles, hub and rear braces.
  // Axis runs from outlet to intake, local +Y.
  function jet(center, rot, r) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const loc=(x,y,z)=>v([x*r,y*r,z*r]).applyQuaternion(q).add(v(center)).toArray()
    function shell(stations,mat) {
      turn(center,stations.map(([z,a])=>[z*r,a*r]),mat,rot,32)
    }
    shell([[-.82,.876],[-.82,.953],[-.728,.99],[.565,.99],[.737,1],[.812,.935],[.778,.895]],blue)
    shell([[-.779,.936],[-.717,.997],[-.611,.998]],steel)
    shell([[.482,1],[.588,1.025],[.716,1.025],[.807,.972],[.824,.902],[.756,.845],[.71,.848]],orange)
    shell([[.751,.854],[.486,.806],[-.315,.806],[-.77,.872],[-.82,.883]],rubber)
    shell([[-.36,0],[-.36,.312],[.1,.294],[.272,.207],[.308,0]],steel)
    rod(loc(0,.295,0),loc(0,.379,0),.147*r,flame,10,.114*r)
    for(let i=0;i<6;i++) {
      const a=i*tau/6, b=a+.29
      const at=(d,y,t=a) => loc(d*Math.cos(t),y,d*Math.sin(t))
      const blade=box(at(.515,0,b), [r*.535,r*.082,r*.29], ti,.008)
      blade.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(.46,-b,.13,'YXZ')))
      if(i%2===0) {
        rod(at(.21,-.302),at(.861,-.526),r*.077,steel,7)
        rod(at(.034,.366),at(.879,.737,a+.27),r*.041,ink,7)
      }
    }
  }

  // Moulded syntactic foam cassettes and their steel retention bands.
  function pod(s,stations,mat,slant=0) {
    const pts=[], idx=[], n=36
    const power=t=>Math.sign(t)*Math.sqrt(Math.abs(t))
    stations.forEach(([z,r],i)=>{
      for(let j=0;j<n;j++) {
        const a=j*tau/n, x=.218*power(Math.cos(a)), y=.253*power(Math.sin(a))
        pts.push(s*.861+x*r,.378+y*r,z+slant*y)
        if(i) {
          const u=(i-1)*n+j, w=(i-1)*n+(j+1)%n
          idx.push(u,w,u+n,w,w+n,u+n)
        }
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    part(g,mat)
  }
  for(const s of sides) {
    pod(s,[[-.593,0],[-.593,.525],[-.577,.672],[-.512,.848],[-.404,.972],[-.313,1],
      [.394,1],[.488,.961],[.548,.865],[.588,.69],[.593,0]],orange)
    pod(s,[[-.262,1.003],[-.142,1.003]],cream,.16)
    pod(s,[[-.116,1.003],[-.071,1.003]],cream,.16)
    for(const z of [-.34,.351]) {
      pod(s,[[z-.051,.988],[z-.045,1.027],[z+.045,1.027],[z+.051,.988]],ink)
      pod(s,[[z-.025,1.032],[z+.025,1.032]],steel)
      box([s*1.095,.388,z],[.034,.136,.121],blue,.011)
      for(const y of [.349,.427]) rod([s*1.096,y,z],[s*1.121,y,z],.018,ti,6)
    }
    for(const y of [.34,.392,.444])
      box([s*1.078,y,.14],[.013,.022,.215],oxide,.006)
    // Horizontal jets on the four lower corners, vertical jets behind the foam.
    jet([s*.897,-.336,-.581],[-pi/2,0,-s*.338],.24)
    jet([s*.841,-.276,1.064],[pi/2,0,-s*.395],.281)
    jet([s*.844,.428,.861],[0,0,0],.244)
    // Retaining collars, saddle brackets and through-bolts for the lift jets.
    rod([s*.844,.338,.861],[s*.844,.408,.861],.248,steel,32,.248,true)
    rod([s*.844,.354,.861],[s*.844,.392,.861],.25,ink,32,.25,true)
    box([s*1.083,.374,.861],[.046,.136,.103],steel,.017)
    bar([s*1.082,.376,.861],[s*1.109,.083,.827],.048,.054,slate,.012)
    rod([s*1.094,.373,.861],[s*1.117,.373,.861],.026,ti,6)
    box([s*.553,.371,.861],[.165,.139,.13],blue,.028)
    for(const z of [-.523,1.005]) {
      box([s*.849,-.069,z],[.122,.157,.155],steel,.023)
      rod([s*.86,-.054,z],[s*(z<0?1.032:1.11),.092,z-.057],.039,slate)
    }
    box([s*.794,.012,.257],[.392,.273,1.515],ink,.072)
    box([s*.759,-.435,.221],[.353,.424,1.074],blue,.062)
    box([s*.951,-.322,.193],[.045,.451,.735],steel,.021)
    box([s*.977,-.319,.193],[.04,.377,.653],ink,.019)
    // Recessed rack of pressure-compensated battery canisters and bus connections.
    for(let j=0;j<4;j++) {
      const z=-.039+.155*j, x=s*1.004
      rod([x,-.513,z],[x,-.184,z],.058,slate)
      rod([x,-.247,z],[x,-.177,z],.06,ti)
      rod([x,-.187,z],[x,-.141,z],.036,brass,8)
      pipe([[x,-.138,z],[x,-.096,z],[s*.988,-.048,z],[s*.93,-.026,z]],.014,rubber,6,6)
    }
    box([s*1.048,-.399,.201],[.033,.064,.724],orange,.013)
    // Outer guards are sacrificial. Short end returns protect the foam corners.
    pipe([[s*.801,.094,-.584],[s*1.036,.094,-.584],[s*1.118,.094,-.454],
      [s*1.118,.094,.887],[s*1.048,.094,1.113],[s*.824,.094,1.127]],.037,blue,28,9)
    for(const z of [-.33,.358,.81])
      rod([s*.972,.067,z],[s*1.11,.094,z],.035,steel)
    for(const z of [-.425,.595]) rod([s*1.118,.094,z],[s*1.118,.094,z+.165],.041,flame)
  }

  // Twin rock runners; upright members tie the forward saddle into both skids.
  for(const z of [-.384,.526]) {
    box([0,-.963,z],[1.682,.119,.144],ink,.027)
    box([0,-.894,z],[.766,.044,.162],steel,.012)
  }
  for(const s of sides) {
    const x=s*.792
    pipe([[x,-.768,-1.086],[x,-.91,-1.01],[x,-1.002,-.839],[x,-1.014,-.616],
      [x,-1.014,.918],[x,-.998,1.074],[x,-.876,1.202],[x,-.704,1.215]],.064,steel,34,12)
    box([x,-1.066,.01],[.173,.073,1.895],rubber,.028)
    box([x,-1.101,.012],[.136,.027,1.859],ti,.01)
    for(const z of [-.773,.718]) {
      box([x,-.93,z],[.19,.148,.221],blue,.025)
      box([x,-.963,z],[.199,.027,.184],orange,.011)
      rod([x,-.893,z],[x,-.605,z*.824],.065,ink)
      rod([x,-.846,z],[x,-.716,z*.908],.074,orange)
      bar([x,-.928,z],[x,-.603,z*.433],.073,.081,slate,.018)
      for(const dz of [-.059,.059])
        rod([x+s*.086,-.91,z+dz],[x+s*.11,-.91,z+dz],.021,ti,6)
    }
    pipe([[x,-.879,-.932],[s*.928,-.719,-.771],[s*1.096,-.62,-.502],
      [s*1.099,-.599,.561],[s*1.036,-.666,1.082],[x,-.819,1.214]],.042,ink,32,10)
    for(const z of [-.147,.613]) {
      rod([x,-.998,z],[s*1.097,-.597,z],.031,steel)
      rod([s*1.085,-.609,z],[s*1.111,.094,z],.026,steel)
    }
    rod([s*1.103,-.593,-.224],[s*1.103,-.593,.289],.048,orange)
    // Small auxiliary bottle under each battery box.
    rod([s*.592,-.703,-.295],[s*.592,-.703,.801],.124,cream,20)
    for(const z of [-.13,.534])
      rod([s*.592,-.703,z],[s*.592,-.703,z+.068],.134,blue,18)
    // Aft triangulation and hose loops.
    rod([x,-.84,1.221],[s*.396,-.402,.953],.054,blue)
    pipe([[s*.587,-.711,.81],[s*.57,-.71,.949],[s*.505,-.614,.994],
      [s*.507,-.294,.826],[s*.424,-.117,.699]],.026,rubber)
    rod([s*.592,-.703,.781],[s*.592,-.703,.87],.062,brass,8)
  }

  // Tubular roll cage around the acrylic lens and over the hatch.
  for(const s of sides) {
    const cage=[[s*.785,-.799,-1.036],[s*.719,-.512,-.961],[s*.727,-.09,-.791],
      [s*.695,.336,-.738],[s*.548,.681,-.551],[s*.42,.821,-.332],
      [s*.42,.84,.471],[s*.429,.797,.813],[s*.486,.459,1.041],
      [s*.526,-.077,1.113],[s*.523,-.419,1.051]]
    pipe(cage,.038,blue,64,10)
    const curve=new T.CatmullRomCurve3(cage.map(v))
    pipe(Array.from({length:9},(_,j)=>curve.getPoint(.177+.01*j).toArray()),.043,flame,16,10)
    rod([s*.47,.764,-.44],[s*.736,.572,-.201],.034,ink)
    rod([s*.725,.034,-.758],[s*.848,.034,-.512],.036,steel)
    rod([s*.43,.776,.81],[s*.714,.572,.557],.031,steel)
    pipe([[s*.726,.543,-.222],[s*.735,.707,-.164],[s*.74,.733,.009],
      [s*.74,.733,.303],[s*.732,.681,.419],[s*.73,.541,.429]],.022,flame,22)
    rod([s*.42,.84,.08],[s*.42,.84,.381],.042,ti)
  }
  // Nose bumper with contrasting bands and a lower recovery hoop.
  pipe([[-.788,-.761,-1.064],[-.51,-.744,-1.078],[0,-.729,-1.151],
    [.51,-.744,-1.078],[.788,-.761,-1.064]],.052,blue,22,10)
  for(const s of sides) {
    rod([s*.25,-.735,-1.123],[s*.446,-.742,-1.087],.055,flame)
    rod([s*.462,-.747,-1.074],[s*.542,-.966,-.384],.042,ink)
  }
  box([0,-.742,-1.151],[.45,.13,.129],steel,.024)
  for(let j=-2;j<=2;j++) box([.08*j,-.742,-1.217],[.044,.094,.006],flame,0,[0,0,-.425])
  ring([0,-.853,-1.131],.067,.021,orange)

  // Hatch coaming and stepped access lid.
  rod([0,.394,.293],[0,.756,.293],.356,ink,40,.328)
  rod([0,.706,.293],[0,.805,.293],.377,orange,48,.349)
  rod([0,.805,.293],[0,.826,.293],.337,rubber,48)
  rod([0,.826,.293],[0,.916,.293],.329,orange,48,.273)
  rod([0,.916,.293],[0,.946,.293],.214,oxide,32,.171)
  rod([0,.919,.293],[0,1,.293],.041,ti,12)
  ring([0,.999,.293],.124,.018,flame,bow)
  for(let i=0;i<3;i++) {
    const a=i*tau/3
    rod([0,.999,.293],[.122*Math.cos(a),.999,.293+.122*Math.sin(a)],.012,steel,8)
  }
  for(let i=0;i<12;i++) {
    const a=i*tau/12,x=.314*Math.cos(a),z=.293+.314*Math.sin(a)
    rod([x,.837,z],[x,.869,z],.016,ti,6)
  }
  for (const s of sides)
    rod([s*.101,.833,.631],[s*.217,.833,.596],.045,steel)
  // Rear pressure bulkhead, fairing and stern strobes.
  turn([0,cy,.751],[[0,.476],[.106,.48],[.163,.452],[.225,.376],
    [.281,.261],[.295,.185],[.295,0]],orange,[pi/2,0,0],40)
  ring([0,cy,.932],.443,.026,ink)
  rod([0,cy,1.021],[0,cy,1.096],.228,blue,28,.193)
  rod([0,cy,1.087],[0,cy,1.115],.143,ti,28)
  rod([0,cy,1.11],[0,cy,1.135],.098,ink,16)
  for(let i=0;i<8;i++){
    const a=tau*i/8, x=.173*Math.cos(a), y=cy+.173*Math.sin(a)
    rod([x,y,1.081],[x,y,1.11],.018,brass,6)
  }
  box([0,.481,.722],[.909,.383,.501],orange,.091)
  box([0,.609,.734],[.776,.162,.502],oxide,.058)
  for (const s of sides) {
    box([s*.297,.485,.965],[.187,.154,.057],ink,.018)
    box([s*.297,.486,1.002],[.139,.064,.021],red,.01)
    box([s*.297,.443,1.002],[.139,.012,.02],ti)
    for(let i=0;i<3;i++) {
      const x=s*(.355+.035*i)
      pipe([[x,.446,.901],[x,.32,.971],[x,.14,1.063],[x,-.159,1.077],
        [x,-.406,1.008],[x,-.51,.783]],.015,i===1?brass:rubber,25)
    }
  }
  for(let i=0;i<4;i++)
    box([0,.455+i*.046,.975],[.331,.023,.017],blue,.008)
  rod([0,.643,.834],[0,.83,.834],.123,ink,24,.079)
  rod([0,.81,.834],[0,.88,.834],.083,ti,20)
  rod([0,.88,.834],[0,1.028,.834],.067,amber,20,.061)
  rod([0,1.027,.834],[0,1.054,.834],.072,ink,16)
  ring([0,.954,.834],.068,.006,steel,bow,20)

  // Floodlight pair above the cabin, inspection lamps on the cassettes.
  function flood(x,y,z,r,mat) {
    const p=d=>[x,y,z+d*r]
    rod(p(.7),p(-.45),.96*r,mat,24,1.026*r)
    rod(p(-.433),p(-.691),r,ink,24)
    rod(p(-.68),p(-.731),.867*r,ti,24)
    rod(p(-.715),p(-.764),.712*r,white,24)
    ring(p(-.754),.694*r,r*.027,ice,undefined,24)
    for(const d of [-.123,.139,.385])
      rod(p(d),p(d+.111),r,blue,24)
  }
  for(const s of sides) {
    box([s*.441,.82,-.357],[.127,.147,.189],steel,.029,[0,0,s*.153])
    flood(s*.433,.918,-.384,.099,orange)
    flood(s*.888,.383,-.585,.097,blue)
    box([s*.766,.394,-.599],[.067,.16,.059],ink,.021)
    box([s*.766,.395,-.628],[.026,.125,.013],s<0?red:ice)
    pipe([[s*.427,.924,-.318],[s*.436,.924,-.221],[s*.448,.877,-.109],
      [s*.473,.686,.008]],.013,rubber,13)
    pipe([[s*.441,.875,-.396],[s*.35,.883,-.392],[s*.23,.838,-.382],[0,.833,-.379]],.028,ink)
  }
  box([0,.827,-.389],[.178,.107,.113],steel,.026)
  rod([0,.827,-.421],[0,.827,-.482],.047,blue,16)
  rod([0,.827,-.48],[0,.827,-.49],.032,ice,16)

  // Starboard sampling arm. Work in its own vertical plane, yawed inward to
  // keep the tool just in view of the pilot, clear of the acrylic.
  const yaw=.137, sn=Math.sin(yaw), cs=Math.cos(yaw)
  const arm=(x,y,f)=>[.825+cs*x-sn*f,y,-1.028-sn*x-cs*f]
  const link=(x,y,f,w,h,d,angle,m,b=.01)=>
    box(arm(x,y,f),[w,h,d],m,b,[angle,yaw,0,'YXZ'])
  function pin(y,f,r,w) {
    const axle=(a,b,k,m,n=16)=>rod(arm(a,y,f),arm(b,y,f),k,m,n)
    axle(-w,w,r,orange,24)
    for(const s of sides) {
      axle(s*w,s*(w+.014),r*.818,ink,24)
      axle(s*(w+.012),s*(w+.025),r*.61,ti,20)
      axle(s*(w+.024),s*(w+.034),r*.302,brass,6)
      for(let i=0;i<4;i++){
        const a=tau*i/4+pi/4, y1=y+r*.475*Math.cos(a),f1=f+r*.475*Math.sin(a)
        rod(arm(s*(w+.024),y1,f1),arm(s*(w+.029),y1,f1),r*.065,rubber,6)
      }
    }
  }
  function ram(x,y1,f1,y2,f2,r) {
    const p=t=>arm(x,T.MathUtils.lerp(y1,y2,t),T.MathUtils.lerp(f1,f2,t))
    rod(p(0),p(1),r*.527,chrome)
    rod(p(.016),p(.65),r,orange)
    for (const t of [.052,.561]) rod(p(t),p(t+.077),1.12*r,steel)
    for (const [y,f] of [[y1,f1],[y2,f2]]) {
      rod(arm(x-r,y,f),arm(x+r,y,f),r*1.26,blue)
      rod(arm(x-r*1.11,y,f),arm(x+r*1.11,y,f),r*.67,ti,6)
    }
  }
  // Slew bearing and paired plate booms.
  rod(arm(0,-.888,0),arm(0,-.77,0),.153,ink,24)
  rod(arm(0,-.777,0),arm(0,-.725,0),.157,orange,24)
  rod(arm(0,-.724,0),arm(0,-.613,0),.121,steel,20)
  link(0,-.472,.23,.124,.111,.568,.675,steel,.019)
  link(0,-.396,.678,.105,.09,.475,-.515,ink,.017)
  for(const s of sides) {
    link(s*.072,-.472,.23,.042,.139,.596,.675,orange,.016)
    link(s*.071,-.396,.678,.038,.119,.474,-.515,orange,.014)
    link(s*.095,-.449,.254,.009,.053,.224,.675,oxide,.004)
    link(s*.091,-.409,.69,.006,.051,.194,-.515,cream,.002)
    ram(s*.119,-.724,.033,-.471,.313,.029)
    ram(s*.108,-.331,.401,-.569,.857,.024)
  }
  pin(-.658,0,.118,.123)
  pin(-.286,.461,.109,.111)
  pin(-.526,.887,.08,.091)
  // Service loops allow the elbow to close without kinking a hydraulic line.
  for(let j=0;j<3;j++){
    const x=(j-1)*.038
    pipe([[.849+x,-.764,-.61],arm(x,-.491,-.12),arm(x,-.442,-.019),
      arm(x,-.316,.193),arm(x,-.134,.332),arm(x,-.124,.49),
      arm(x,-.23,.611),arm(x,-.33,.725),arm(x,-.441,.884)],
      .016,j===0?flame:rubber,32)
    rod(arm(x,-.441,.884),arm(x,-.482,.931),.02,brass,8)
  }
  link(0,-.318,.203,.149,.051,.038,.698,steel)
  link(0,-.289,.673,.147,.06,.035,-.772,ti)
  // A rotary wrist and three tapered, raked jaws on individual knuckles.
  const wrist=-.364, cw=Math.cos(wrist), sw=Math.sin(wrist)
  const tool=(z,r=0,a=0,t=0)=>{
    const u=r*Math.cos(a)-t*Math.sin(a), h=r*Math.sin(a)+t*Math.cos(a)
    return arm(u,-.526+sw*z+cw*h,.887+cw*z-sw*h)
  }
  for(const [a,b,r,m] of [[0,.099,.074,ink],[.067,.131,.084,ti],
    [.086,.113,.086,blue],[.131,.181,.062,brass],[.173,.217,.087,blue]])
    rod(tool(a),tool(b),r,m,20)
  for(let i=0;i<3;i++){
    const a=tau*i/3+pi/2
    const pad=(z,r,t=0)=>tool(z,r,a,t)
    rod(pad(.187,.048),pad(.212,.085),.032,flame,10)
    rod(pad(.206,.079,-.033),pad(.206,.079,.033),.034,orange,16)
    rod(pad(.206,.079,-.038),pad(.206,.079,.038),.018,ti,6)
    // Swept trapezoid sections with a sharp inward return at the tip.
    const xyz=[], indices=[]
    const stations=[[.201,.085,.022,.026],[.256,.128,.021,.024],
      [.325,.137,.018,.023],[.387,.108,.015,.018],[.437,.056,.005,.011]]
    for(const [j,[z,r,b,h]] of stations.entries()) {
      for(const [dr,t] of [[-b,-h],[b,-h],[b,h],[-b,h]]) xyz.push(...pad(z,r+dr,t))
      if(j) for(let k=0;k<4;k++) {
        const u=(j-1)*4+k, w=(j-1)*4+(k+1)%4
        indices.push(u,u+4,w,w,u+4,w+4)
      }
    }
    indices.push(0,1,2,2,3,0,16,18,17,18,16,19)
    const jaw=new T.BufferGeometry()
    jaw.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    jaw.setIndex(indices)
    const faceted=jaw.toNonIndexed()
    faceted.computeVertexNormals()
    part(faceted,steel)
    rod(pad(.227,.126),pad(.309,.151),.011,orange,7,.009)
    for(let j=0;j<3;j++)
      rod(pad(.373+j*.019,.094-j*.015,-.019),pad(.373+j*.019,.094-j*.015,.019),.009,chrome,6)
  }

  // Port inspection package and guarded optical port on the opposite skid.
  rod([-.792,-.81,-1.07],[-.792,-.681,-1.07],.11,steel,20)
  box([-.792,-.593,-1.065],[.251,.221,.249],orange,.05)
  for(const [d,r,mat] of [[1.183,.099,ink],[1.216,.083,ti],[1.233,.067,blue],[1.243,.049,rubber]])
    rod([-.792,-.586,-(d-.019)],[-.792,-.586,-(d+.022)],r,mat,20)
  rod([-.782,-.573,-1.262],[-.782,-.573,-1.267],.017,ice,12)
  pipe([[-.738,-.52,-.967],[-.689,-.479,-.891],[-.679,-.534,-.745],
    [-.723,-.715,-.537]],.018,rubber)
  return {group,seat}
} // KRABBE
