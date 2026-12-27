// SKATE • a single-seat flying wing. Metres, +Y up, nose along -Z.
import * as T from '../../vendor/three/three.module.js'

const { sin, cos, PI, sqrt, pow } = Math
const tau = 2 * PI
const vec = (x,y,z) => new T.Vector3(x,y,z)
const up = vec(0,1,0)
const mix = (a,b,t) => a + (b-a)*t
const paint = (color, metalness=.38, roughness=.33) =>
  new T.MeshStandardMaterial({color, metalness, roughness})
const lamp = color => new T.MeshBasicMaterial({color})

// A surface sampled along two parameters. Circular sweeps share the last seam.
function panel(cols, rows, at, reverse=false, loop=false) {
  const stride = loop ? cols : cols+1
  const vertices = [], uv = [], indices = [], grid = []
  // Tapered panels and the dome collapse to a shared vertex at their poles.
  const same = (i,p)=>i!==undefined && Math.abs(vertices[i*3]-p.x)<1e-8 &&
    Math.abs(vertices[i*3+1]-p.y)<1e-8 && Math.abs(vertices[i*3+2]-p.z)<1e-8
  for (let j=0;j<=rows;j++) for(let i=0;i<stride;i++) {
    const p = at(i/cols,j/rows)
    const left = grid[grid.length-1], above = grid[grid.length-stride]
    if(i && same(left,p)) { grid.push(left); continue }
    if(same(above,p)) { grid.push(above); continue }
    grid.push(vertices.length/3)
    vertices.push(p.x,p.y,p.z)
    uv.push(i/cols,j/rows)
  }
  function face(a,b,c) {
    if(a===b||a===c||b===c) return
    if(reverse) indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const a = j*stride+i, b = j*stride+(i+1)%stride
    face(grid[a],grid[b],grid[a+stride])
    face(grid[b],grid[b+stride],grid[a+stride])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function build() {
  const group = new T.Group()
  group.name = 'Skate'
  const seat = [0,-.062,-.145]
  const turquoise = paint(0x16adaf,.48,.23), lagoon = paint(0x057d88,.50,.22)
  const enamel = paint(0x026072,.47,.23), jade = paint(0x66e7d9,.37,.2)
  const titanium = paint(0xb5cbce,.76,.26), nickel = paint(0x63818c,.68,.3)
  const basalt = paint(0x253744,.44,.31), carbon = paint(0x142334,.32,.34)
  const gasket = paint(0x081723,.14,.49), rubber = paint(0x0c121b,.07,.61)
  const grey = paint(0x86999d,.09,.57), pad = paint(0x394953,.1,.69)
  const orange = paint(0xff792b,.27,.31), optic = paint(0x044766,.62,.12)
  const white = lamp(0xf3fffb), ice = lamp(0x7aefff), amber = lamp(0xffb652)
  const glass = new T.MeshStandardMaterial({
    color:0x9eeff6, metalness:.09, roughness:.1,
    transparent:true, opacity:.14, depthWrite:false, side:T.FrontSide
  })
  const sides = [-1,1]
  function put(g,m,p) {
    const mesh = new T.Mesh(g,m)
    if(p) mesh.position.copy(p)
    group.add(mesh)
    return mesh
  }
  function tube(m,r,n,at,segments=6,closed=false) {
    const pts = Array.from({length:closed?n:n+1},(_,i)=>at(i/n))
    const line = new T.CatmullRomCurve3(pts,closed)
    return put(new T.TubeGeometry(line,n,r,segments,closed),m)
  }
  function cyl(m,p,axis,length,radius,other=radius,n=16) {
    const a = put(new T.CylinderGeometry(other,radius,length,n),m,p)
    a.quaternion.setFromUnitVectors(up,axis.clone().normalize())
    return a
  }
  function oval(m,p,x,y,z,n=16) {
    const a = put(new T.SphereGeometry(1,n,n/2),m,p)
    a.scale.set(x,y,z)
    return a
  }
  function softBox(m,p,x,y,z,r=.012,tilt=0) {
    const g = new T.BoxGeometry(x,y,z,3,3,3)
    const pos = g.attributes.position, normals = g.attributes.normal
    const h = vec(x/2-r,y/2-r,z/2-r)
    const lo = h.clone().negate()
    for(let i=0;i<pos.count;i++) {
      const v = vec().fromBufferAttribute(pos,i)
      const q = v.clone().clamp(lo,h)
      v.sub(q).normalize()
      normals.setXYZ(i,v.x,v.y,v.z)
      q.addScaledVector(v,r)
      pos.setXYZ(i,q.x,q.y,q.z)
    }
    g.computeBoundingSphere()
    const a = put(g,m,p)
    a.rotation.x = tilt
    return a
  }
  // Each station sets beam, sheer at midships, bow and stern heights, ends,
  // and forward bias of the beam. The same loft makes the cockpit recess.
  function hull(t,[beam,mid,bow,aft,front,back,bias]) {
    const a = tau*t, c = cos(a), k = (1-c)/2
    return vec(beam*sin(a)*(1+bias*c),
      mix(bow,aft,k)+(mid-(bow+aft)/2)*(1-c*c),mix(front,back,k))
  }
  function shell(m,stations,n=80) {
    put(panel(n,stations.length-1,(u,v)=>
      hull(u,stations[Math.round(v*(stations.length-1))]),false,true),m)
  }
  const seal = [.555,.048,-.18,.235,-1.398,.778,.12]
  const lip  = [.58,.053,-.182,.24,-1.427,.816,.126]
  const lock = [.608,.045,-.191,.234,-1.454,.844,.13]
  const deck = [.616,.037,-.199,.225,-1.464,.86,.13]
  const rub  = [.735,-.119,-.328,.014,-1.688,1.652,.27]
  const rail = [.736,-.16,-.373,-.024,-1.699,1.657,.27]
  shell(gasket,[seal,[.566,.055,-.175,.244,-1.412,.8,.12],lip])
  shell(titanium,[lip,[.599,.051,-.184,.238,-1.445,.836,.127],lock])
  shell(carbon,[lock,deck])
  const shoulders = [deck,
    [.632,.033,-.204,.221,-1.495,.91,.132],
    [.662,.017,-.218,.207,-1.56,1.05,.14],
    [.693,-.012,-.24,.175,-1.616,1.235,.172],
    [.716,-.054,-.274,.12,-1.661,1.444,.213],
    [.731,-.095,-.303,.055,-1.68,1.598,.25],rub]
  shell(turquoise,shoulders)
  shell(titanium,[rub,[.736,-.13,-.341,.002,-1.694,1.656,.27],rail])
  shell(carbon,[rail,
    [.732,-.207,-.421,-.055,-1.692,1.609,.27],
    [.713,-.293,-.472,-.105,-1.637,1.505,.26],
    [.682,-.39,-.523,-.161,-1.561,1.366,.245],
    [.633,-.48,-.571,-.242,-1.474,1.212,.23],
    [.574,-.551,-.609,-.316,-1.386,1.079,.21],
    [.515,-.6,-.633,-.401,-1.31,.949,.185],
    [.443,-.647,-.65,-.477,-1.212,.829,.16],
    [.346,-.686,-.671,-.574,-1.068,.694,.13],
    [.222,-.71,-.698,-.655,-.864,.52,.089],
    [.092,-.723,-.72,-.71,-.516,.225,.06],
    [0,-.727,-.727,-.727,-.15,-.15,0]])
  shell(basalt,[[0,-.574,-.574,-.574,-.28,-.28,0],
    [.367,-.574,-.574,-.554,-.992,.39,.12],
    [.46,-.487,-.486,-.394,-1.155,.558,.12],
    [.527,-.26,-.32,-.133,-1.327,.684,.12],
    [.553,.005,-.203,.18,-1.384,.764,.12],seal],56)

  // Continuous, optically clear forward dome. Its only arch is behind the seat.
  function bubble(u,v) {
    const a = (u-.5)*PI, b = v*PI, q = sin(b), c = cos(b), h = q*cos(a)
    const p = hull(v/2,seal)
    p.x *= sin(a)
    p.y += h*(.858+.1*c)
    p.z += .155*h*h
    return p
  }
  put(panel(42,54,bubble,true),glass)
  tube(carbon,.023,40,u=>bubble(u,.795),8)
  tube(nickel,.013,40,u=>bubble(u,.802),8)
  for(let i=0;i<36;i++) {
    const p = hull((i+.5)/36,[.593,.052,-.183,.239,-1.44,.831,.127])
    cyl(basalt,p,up,.004,.007,.007,6)
  }
  for(const s of sides) {
    for(const a of [.153,.256,.352]) {
      const p = hull(a*s,lock)
      const l = softBox(basalt,p,.055,.027,.105,.01,-.185)
      l.rotateY(s*(.29-2.9*(a-.153)))
      const latch = l.localToWorld(vec(.006*s,.014,0))
      softBox(titanium,latch,.032,.011,.054,.004).rotation.copy(l.rotation)
    }
    const a = bubble((s+1)/2,.795)
    cyl(carbon,a,vec(s,0,0),.097,.052)
    cyl(titanium,a.clone().add(vec(s*.053,0,0)),vec(s,0,0),.014,.033)
    cyl(gasket,a.clone().add(vec(s*.061,0,0)),vec(s,0,0),.008,.016,.016,8)
  }

  // Cockpit tub, contoured seat, controls and instrument binnacles.
  softBox(rubber,vec(0,-.556,-.387),.68,.041,1.117,.016)
  softBox(nickel,vec(0,-.39,-.084),.356,.315,.317,.061)
  softBox(carbon,vec(0,-.242,-.209),.51,.143,.49,.059)
  softBox(pad,vec(0,-.19,-.24),.467,.113,.455,.05)
  softBox(carbon,vec(0,.225,.047),.505,.864,.111,.053,.143)
  softBox(pad,vec(0,.227,.003),.4,.69,.102,.04,.143)
  softBox(carbon,vec(0,.624,.036),.29,.261,.131,.054,.136)
  softBox(grey,vec(0,.622,-.014),.253,.21,.104,.047,.136)
  for(const s of sides) {
    softBox(grey,vec(s*.214,.19,-.017),.083,.63,.146,.041,.143)
    softBox(grey,vec(s*.227,-.16,-.195),.066,.105,.42,.032)
    softBox(orange,vec(s*.167,.432,-.008),.042,.116,.031,.012,.14)
    softBox(carbon,vec(s*.327,-.171,-.271),.113,.202,.47,.04)
    softBox(basalt,vec(s*.253,-.235,-.223),.128,.071,.221,.025)
    softBox(pad,vec(s*.327,-.068,-.181),.115,.053,.255,.026)
    for(let i=0;i<4;i++)
      softBox(i===0?orange:nickel,vec(s*.326,-.065,-.35-.031*i),.057,.014,.02,.004)
    softBox(gasket,vec(s*.172,-.517,-.696),.17,.052,.299,.024)
    for(let i=0;i<6;i++)
      softBox(nickel,vec(s*.172,-.488,-.819+i*.049),.158,.009,.016,.004)

    // Angled displays see the pilot, including two bars and a bank of switches.
    const bezel = softBox(carbon,vec(s*.293,.001,-.776),.196,.158,.059,.025,-.565)
    bezel.rotateY(-s*.452)
    const instrument = (m,x,y,w,h,z=.035) => {
      const part = put(new T.BoxGeometry(w,h,.009),m,bezel.localToWorld(vec(x,y,z)))
      part.rotation.copy(bezel.rotation)
    }
    instrument(gasket,0,.011,.163,.1)
    instrument(ice,-.018,.038,.106,.006,.04)
    instrument(jade,-.035,.021,.073,.007,.04)
    for(let i=0;i<6;i++) {
      instrument(i===5?amber:optic,-.062+.024*i,-.019,.015,.024,.04)
      instrument(i===1?orange:nickel,-.062+.024*i,-.055,.014,.013)
    }
    cyl(basalt,vec(s*.362,-.242,-.773),vec(.28*s,-1,0),.506,.028)
    cyl(nickel,vec(s*.423,-.452,-.773),vec(.28*s,-1,0),.04,.045)
    tube(gasket,.021,22,t=>vec(s*(.432+.131*(2*t-1)**6),-.038+.072*sin(t*PI),
                               .231-.45*t))
  }

  for (const s of sides) {
    // A flared, obliquely cut inlet and contracting outlet share an open bore.
    // The blade sweep and pitch reverse on the opposite side.
    const dx = s*.97, dy = -.046
    const duct = (u,r,z,slope=0) => {
      const a = tau*u, x = r*cos(a), y = .936*r*sin(a)
      return vec(dx+x,dy+y,z+slope*(.52*y+.365*s*x))
    }
    function sweep(m,sections,n=56) {
      put(panel(n,sections.length-1,(u,t)=>{
        const [r,z,k] = sections[Math.round(t*(sections.length-1))]
        return duct(u,r,z,k)
      },false,true),m)
    }
    const inlet = [.224,-.783,1], chin = [.261,-.836,1]
    const mouth = [.291,-.799,1], throat = [.207,-.555,0]
    const flange = [.261,.814,0], exhaust = [.231,.92,0]
    sweep(gasket,[throat,[.209,-.608,.3],[.214,-.724,.8],inlet])
    sweep(nickel,[inlet,[.233,-.815,1],[.244,-.831,1],chin])
    sweep(titanium,[chin,[.272,-.832,1],[.283,-.82,1],mouth])
    sweep(carbon,[mouth,[.296,-.781,1]])
    const housing = [[.296,-.781,1],[.31,-.715,.985],[.331,-.576,.85],
      [.347,-.383,.57],[.353,-.142,.26],[.348,.09,.05],
      [.331,.305,0],[.305,.51,0],[.28,.687,0],flange]
    sweep(lagoon,housing)
    sweep(basalt,[flange,[.245,.885,0],exhaust])
    sweep(titanium,[exhaust,[.227,.937,0],[.218,.949,0],[.208,.953,0],[.197,.949,0]])
    sweep(gasket,[[.197,.949,0],[.185,.936,0],[.181,.901,0],
      [.182,.765,0],[.196,.31,0],[.205,-.129,0],throat])
    tube(carbon,.006,54,t=>duct(t,.281,.687),5,true)
    tube(nickel,.0045,54,t=>duct(t,.25,.871),5,true)

    // Axial motor, swept stators and scimitar rotor, recessed behind the lip.
    const along = vec(0,0,1)
    cyl(basalt,vec(dx,dy,.01),along,1.239,.062,.045)
    oval(nickel,vec(dx,dy,.657),.047,.047,.133)
    oval(titanium,vec(dx,dy,-.592),.062,.062,.095)
    cyl(gasket,vec(dx,dy,-.677),along,.018,.023)
    cyl(nickel,vec(dx,dy,-.69),along,.012,.013,.013,6)
    for (let j=0;j<5;j++) {
      for (const z of [-.36,.61]) {
        const a = j*tau/5
        const blade = softBox(basalt,vec(dx+.125*cos(a),dy+.12*sin(a),z),
                              .18,.017,.074,.008)
        blade.rotateZ(a)
        blade.rotateX(s*.205)
      }
    }
    for(let j=0;j<9;j++) {
      put(panel(8,8,(u,t)=>{
        const r = .048+.152*t
        const k = .65+.47*sin(PI*t*.77)
        const a = j*tau/9+s*(.61*t*t-.13*t+.29*k*cos(tau*u))
        const z = -.587+k*(.023*cos(tau*u)+.006*sin(tau*u))
        return duct(a/tau,r,z)
      },s<0,true),j%3===0?titanium:nickel)
    }

    // Scalloped cooling slots follow the nacelle shoulder.
    function grate(u,v) {
      const t = .25+s*(u-.5)*.194
      const z = -.23+.508*v+.11*(u-.5)
      let a = duct(t,...housing[2])
      for(let j=3;j<housing.length;j++) {
        const b = duct(t,...housing[j])
        if(z<=b.z) return a.lerp(b,(z-a.z)/(b.z-a.z)).add(vec(0,.0012,0))
        a = b
      }
      return a
    }
    for(let i=0;i<5;i++) {
      const l = .468-.041*i
      put(panel(16,4,(u,v)=>grate(.5+(2*u-1)*l,
        .196*i+.073+.069*(2*v-1)*sqrt(Math.max(0,4*u*(1-u)))),s<0),gasket)
      tube(enamel,.007,15,t=>grate(.5+(2*t-1)*l,.196*i+.077+.046*sin(PI*t)),5)
    }

    // The outer foil flexes down through mid-span, then rolls up at the tips.
    // Span samples crowd near the tight return of the leading edge.
    function wing(u,v) {
      const f = 1-pow(1-v,1.58), bend = v**4, a = tau*u
      const nose = -.614+.259*f+.716*f*f+.277*bend
      const tail = .638+.336*(1-f)-.268*sin(PI*f)
      const thickness = .179*(1-.74*f-.26*bend)
      const y = -.052-.084*sin(PI*f)+.242*f**4
        +thickness*sin(a)*(1+.312*cos(a))
        +(.042*cos(a)+.029*cos(a)**2)*(1-f)
      return vec(s*(1.19+.88*f),y,mix(nose,tail,(1-cos(a))*.5))
    }
    function skin(m,start,end,n) {
      put(panel(n,29,(u,v)=>wing(mix(start,end,u),v),s<0),m)
    }
    skin(carbon,-.5,-.022,19)
    skin(titanium,-.022,.031,5)
    skin(gasket,.031,.043,1)
    skin(turquoise,.043,.5,23)
    const high = (u,v,d=.004)=>wing(u,v).add(vec(0,d,0))
    tube(enamel,.004,24,t=>high(.318+.079*t,.045+.60*t,0),5)
    tube(enamel,.004,15,t=>high(.318+.182*t,.045,0),5)
    tube(enamel,.004,15,t=>high(.397+.103*t,.645,0),5)
    tube(enamel,.003,22,t=>high(.043+.457*t,.703,0),5)
    // Two unequal enamel inlays trace the sweep into the wingtip.
    for(const [start,width,end] of [[.029,.086,.79],[.031,.017,.555]]) {
      put(panel(36,2,(u,v)=>{
        const t = mix(start,end,u)
        const l = .066+.108*(1-u)**2+(width<.02?.109-.04*u:0)
        return high(l+width*(1-u)*v,t,.0035)
      },s>0),width<.02?enamel:jade)
    }
    const nav = lamp(s<0?0xff3341:0x4bff98)
    tube(basalt,.018,20,t=>wing(0,.623+.292*t),8)
    tube(nav,.011,18,t=>wing(0,.646+.251*t).add(vec(.008*s,.008,-.007)),8)
    const tip = wing(.077,.902)
    oval(titanium,tip,.024,.023,.067)
    oval(nav,tip.clone().add(vec(s*.006,.01,-.026)),.021,.021,.042)
    tube(gasket,.011,20,t=>wing(.04,.094+.352*t),6)
    tube(white,.006,20,t=>wing(.04,.105+.332*t).add(vec(.003*s,.005,-.007)),6)

    // A load-bearing fairing carries the pumps into the pressure hull.
    function root(u,v) {
      const a = tau*u, p = .5-.5*cos(a)
      return vec(s*(.558+.195*v),
        -.171+.107*v+(.059+.126*v)*sin(a),
        mix(-1.043+.455*v,.608+.203*v+.142*sin(PI*v),p))
    }
    put(panel(22,14,(u,v)=>root(u*.5,v),s<0),lagoon)
    put(panel(22,14,(u,v)=>root(.5+u*.5,v),s<0),basalt)
    tube(titanium,.01,18,t=>root(.5,t),6)
    // Tapered ventral stabilizers, slanted outboard to clear the keel.
    function fin(u,v) {
      const a = u*tau, p = (1-cos(a))*.5
      return vec(s*(.416+.319*v+.036*(1-v**4)*sin(a)),
        -.192-.409*v+.022*p, mix(.222+.812*v,.878+.48*v,p))
    }
    put(panel(26,10,fin,s<0,true),enamel)
    put(panel(26,1,(u,v)=>fin(u,.956+.044*v).add(vec(s*.0014*sin(tau*u),0,0)),s<0,true),jade)
    tube(titanium,.005,14,t=>fin(0,t),5)
  }
  // The forward floodlights and aft hatch markings follow the hull loft.
  function onDeck(u,v,offset) {
    const j = Math.min(5,Math.floor(v))
    return hull(u,shoulders[j]).lerp(hull(u,shoulders[j+1]),v-j)
      .add(vec(sin(tau*u),1,-cos(tau*u)).multiplyScalar(offset))
  }
  for(const s of sides) {
    function brow(m,start,end,half,d) {
      put(panel(38,6,(u,v)=>{
        const k = mix(start,end,u)
        const w = half*pow(Math.max(0,4*u*(1-u)),.4)
        return onDeck(s*k,4.44-13.4*k+w*(2*v-1),d)
      },s<0),m)
    }
    brow(nickel,.016,.143,1.398,.004)
    brow(gasket,.018,.14,1.254,.006)
    brow(ice,.025,.105,.544,.009)
    brow(white,.027,.091,.35,.011)
    brow(white,.107,.127,.32,.009)
    tube(enamel,.0029,34,t=>onDeck(s*(.015+.154*t),1.04+.172*t,.001),5)
    // Twin high-intensity lamps, protected by a machined bezel.
    const axis = vec(.335*s,-.167,-1).normalize()
    const base = vec(.301*s,-.418,-1.548)
    const mount = d => base.clone().addScaledVector(axis,d)
    cyl(carbon,base,axis,.118,.094,.072,24)
    cyl(nickel,mount(.062),axis,.026,.073,.069,24)
    cyl(gasket,mount(.078),axis,.01,.063,.063,24)
    cyl(ice,mount(.084),axis,.009,.052,.043,24)
    cyl(white,mount(.09),axis,.008,.039,.039,24)

    // Inset strips on the aft service panel and the lifting eyes.
    put(panel(18,4,(u,v)=>onDeck(.5+s*(.076-.07*u+v*(.012-.01*u)),
      1+4.73*u,.004),s>0),jade)
    tube(enamel,.004,32,t=>onDeck(.5+s*(.081-.074*t),1+4.91*t,.002),6)
    for(let j=0;j<3;j++) {
      const p = onDeck(.5+s*(.048-j*.012),2.83+j*.53,.003)
      cyl(gasket,p,up,.011,.018)
      cyl(titanium,p.add(vec(0,.007,0)),up,.008,.012,.012,6)
    }
    tube(nickel,.015,16,t=>onDeck(.5+s*.107,1.54+t*1.36,-.03+.115*sin(PI*t)),8)
    for(const z of [-.774,.436]) {
      const axis = vec(s*.13,-1,-.22).normalize()
      const a = vec(.355*s,-.56,z)
      cyl(basalt,a.clone().addScaledVector(axis,z<0?.087:.046),axis,z<0?.147:.228,.078,.054)
      cyl(titanium,a.clone().addScaledVector(axis,.144),axis,.096,.041)
      cyl(orange,a.clone().addScaledVector(axis,.107),axis,.023,.058)
      cyl(rubber,a.clone().addScaledVector(axis,.189),axis,.044,.069)
    }
    // Fair the skid ends upwards, with a separate replaceable sole.
    const skid = t=>vec(.38*s,-.766+.121*pow(2*t-1,8),-1.2+2.016*t)
    tube(basalt,.051,30,skid,12)
    tube(nickel,.011,27,t=>skid(t).add(vec(.047*s,.004,0)),6)
    tube(rubber,.029,26,t=>skid(.084+.832*t).add(vec(0,-.034,0)),10)
    for(const t of [0,1]) oval(basalt,skid(t),.051,.051,.051,12)
  }

  // Down-looking colour camera recessed in the chin, and a locator at the tail.
  const aim = vec(0,-.397,-1).normalize(), pivot = vec(0,-.446,-1.621)
  oval(gasket,pivot,.163,.116,.104,24)
  for(const [m,r,d] of [[nickel,.091,.075],[carbon,.081,.094],
    [titanium,.065,.101],[optic,.058,.109],[gasket,.034,.115]]) {
    cyl(m,pivot.clone().addScaledVector(aim,d),aim,.014,r,r,28)
  }
  oval(ice,pivot.clone().addScaledVector(aim,.122).add(vec(.023,.019,-.01)),.007,.007,.007,10)
  oval(enamel,vec(0,.123,1.316),.141,.076,.31,24).rotation.x=.246
  oval(gasket,vec(0,.199,1.161),.083,.047,.139).rotation.x=.2
  oval(amber,vec(0,.227,1.157),.062,.031,.096).rotation.x=.2
  tube(white,.009,15,t=>hull((t-.5)*.044+.5,rail).add(vec(0,.016,0)),6)
  return {group,seat}
}
