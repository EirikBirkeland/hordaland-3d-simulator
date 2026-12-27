// 6.7 m family cruiser. Local bow is -Z. Sections are measured from the static waterline.
// z, half-beam, sheer, chine radius, chine height, keel height
const stations = [
  [-3.35, .018, 1.015, .008, .991, .979],
  [-3.31, .117, 1.007, .009, .833, .786],
  [-3.23, .224, .995, .022, .671, .562],
  [-3.09, .345, .979, .062, .491, .281],
  [-2.93, .471, .963, .136, .333, .071],
  [-2.72, .604, .941, .239, .215, -.112],
  [-2.40, .763, .911, .427, .106, -.249],
  [-2.05, .908, .883, .594, .035, -.325],
  [-1.65, 1.025, .854, .748, -.011, -.374],
  [-1.25, 1.102, .831, .864, -.041, -.401],
  [-.8, 1.158, .808, .962, -.067, -.419],
  [-.3, 1.190, .786, 1.021, -.087, -.429],
  [.32, 1.200, .764, 1.063, -.107, -.434],
  [1.04, 1.194, .747, 1.084, -.120, -.431],
  [1.69, 1.181, .737, 1.088, -.130, -.421],
  [2.36, 1.160, .731, 1.081, -.134, -.406],
  [2.92, 1.136, .730, 1.068, -.136, -.393],
  [3.23, 1.115, .731, 1.054, -.138, -.381],
  [3.32, 1.080, .732, 1.031, -.139, -.378],
  [3.35, 1.008, .732, .965, -.139, -.377],
]
const snow = 0xe4e5dd, pearl = 0xd2d6d0, shade = 0xb3bfbd, navy = 0x233f55
const alloy = 0xa1afb2, chrome = 0xc2cdcd, trim = 0x273336, edge = 0x505f64
const glass = 0x28414c, glint = 0x3d5862, rubber = 0x182126, keel = 0x393f41
const mix = (a, b, t) => a.map((v,i) => v + (b[i]-v)*t)

// Loft one band at a time to keep the longitudinal curves smooth and the spray chines hard.
function band(b, a, c, color, bottom) {
  const pos = [], faces = []
  a.forEach((p,i) => {
    pos.push(...p,...c[i])
    const k = i*2
    if (i) faces.push(k-2,k-1,k+1, k-2,k+1,k)
  })
  if (!bottom) return b.mesh(pos,faces,color,true)

  // Paint the immersed hull to a constant height, even where the keel turns up.
  // Keep shared edge crossings indexed, preserving a smooth forefoot.
  const seam = .036, wet=[], dry=[], crossing=new Map()
  for (let n=1;n<pos.length;n+=3) if(Math.abs(pos[n]-seam)<1e-7) pos[n]=seam
  function cut(i,j) {
    const lo=Math.min(i,j), hi=Math.max(i,j), key=lo*a.length*2+hi
    if(crossing.has(key)) return crossing.get(key)
    const p=pos.slice(3*i,3*i+3), q=pos.slice(3*j,3*j+3)
    const id=pos.length/3
    pos.push(...mix(p,q,(seam-p[1])/(q[1]-p[1])))
    crossing.set(key,id)
    return id
  }
  for (let k=0;k<faces.length;k+=3) {
    const above=[], below=[]
    let i=faces[k+2]
    for (let l=k;l<k+3;l++) {
      const j=faces[l], y0=pos[3*i+1], y1=pos[3*j+1]
      if((y0-seam)*(y1-seam)<0) {
        const id=cut(i,j)
        above.push(id)
        below.push(id)
      }
      if(y1<=seam) below.push(j)
      if(y1>=seam) above.push(j)
      i=j
    }
    for(let m=2;m<above.length;m++) dry.push(above[0],above[m-1],above[m])
    for(let m=2;m<below.length;m++) wet.push(below[0],below[m-1],below[m])
  }
  for (const [ids,paint] of [[wet,color],[dry,pearl]]) {
    if (!ids.length) continue
    const vertices=[], remap=new Map()
    const indices=ids.map(i=>{
      if(!remap.has(i)) {
        remap.set(i,vertices.length/3)
        vertices.push(pos[3*i],pos[3*i+1],pos[3*i+2])
      }
      return remap.get(i)
    })
    b.mesh(vertices,indices,paint,true)
  }
}

function skin(b, rows, colors, paintedBands=0) {
  const lines = rows[0].map((_,k)=> rows.map(row => row[k]))
  colors.forEach((color,k)=> band(b,lines[k],lines[k+1],color,k<paintedBands))
}

function hull(b,stripe) {
  for (const sign of [-1,1]) {
    const sections = stations.map(([z,w,y,c,h,k]) => {
      const p = (x,v) => [sign*x,v,z]
      const v = t => k+(h-k)*t
      const side = t => p(c+(w-c)*t,h+(y-h)*t)
      // Boot stripe rises out of the water at the stem.
      const boot = Math.max(.05,(.036-h)/(y-h))
      const thin = Math.min(.04, (y-h)*.17)
      const deck = z<=-1.65 ? y-thin : z<1.04 ? .56 : .226
      return [
        p(0,k), p(c*.035,v(.014)), p(c*.34,v(.34)),
        p(c*.40,v(.34)), p(c*.425,v(.425)), p(c*.71,v(.71)),
        p(c*.77,v(.71)), p(c*.79,v(.79)), p(c*.94,h), p(c,v(.959)), p(c,h),
        side(boot), side(boot+.026), side(.61), side(.635), side(.661),
        side(.819), side(.897), p(w,y), p(w*.847,y), p(w*.833,y-thin),
        p(w*.807,deck-.008), p(0,deck+.009),
      ]
    })
    skin(b,sections,[
      keel,0x404444,0x343a3e,0x515858,keel,0x343a3e,0x515858,keel,0x343a3e,
      0x515858,0x424c4e,0x758381,pearl,stripe,pearl,stripe,snow,pearl,snow,shade,shade,pearl
    ],11)
    const stem = sections[0]
    const aft = sections.at(-1)
    for (let j=0;j<18;j++) b.tri(stem[22],stem[j],stem[j+1],pearl)
    // Close the transom around an open, recessed outboard well.
    const notch = .385*sign
    const inside = j=>[notch,aft[j][1],3.35]
    for (let j=0;j<11;j++) b.tri(aft[j],aft[j+1],[0,.036,3.35],keel)
    b.quad([0,.036,3.35],inside(11),[notch,.224,3.35],[0,.224,3.35],pearl)
    for (let j=11;j<18;j++) {
      b.quad(aft[j],aft[j+1],inside(j+1),inside(j),j===15 || j===13 ? navy : pearl)
    }
    b.box([sign*.648,.476,3.248],[.526,.512,.199],pearl)
    b.box([sign*.648,.742,3.23],[.536,.027,.224],snow)
    const rim = sections.map(r=>mix(r[17],r[18],.46))
    rim.push([sign*.898,.694,3.35],[sign*.385,.694,3.35])
    b.line(rim,.033,rubber,8)
    b.line(rim.map(([x,y,z])=>[x*1.015,y+.022,z+.01]),.010,alloy,5)
  }
  b.box([0,.19,3.271],[.76,.105,.185],shade)
  b.box([0,.479,2.78],[1.89,.518,.122],pearl)
  b.box([0,.734,2.78],[1.92,.042,.138],snow)
  b.box([0,.239,3.066],[1.42,.027,.448],0x829092)
}

// A bevel-edged rectangular cross section in a horizontal plane.
function ring(y, w, fore, aft, corner, x=0) {
  const r = Math.min(corner,w*.95,(aft-fore)*.45)
  return [[x-w+r,y,fore],[x+w-r,y,fore],[x+w,y,fore+r],[x+w,y,aft-r],
          [x+w-r,y,aft],[x-w+r,y,aft],[x-w,y,aft-r],[x-w,y,fore+r]]
}

function loft(b, rows, colors, top, bottom) {
  for(let k=1;k<rows.length;k++) {
    for(let i=0;i<8;i++) {
      const j=(i+1)%8, a=rows[k-1], c=rows[k]
      b.quad(a[i],a[j],c[j],c[i],Array.isArray(colors)?colors[k-1]:colors)
    }
  }
  for(const [r,color] of [[rows.at(-1),top],[rows[0],bottom]]) {
    if(color!==undefined) for(let i=2;i<8;i++) b.tri(r[0],r[i-1],r[i],color)
  }
}

function house(b) {
  // Raked front windscreen, sliding rear door and opening side lights.
  const sill = ring(1.168,.884,-1.451,1.098,.137)
  const head = ring(2.147,.805,-.879,1.027,.109)
  loft(b,[
    ring(.215,.901,-1.791,1.029,.12),
    ring(.862,.914,-1.812,1.067,.14),
    ring(.986,.89,-1.72,1.08,.15),sill,head,
  ],[pearl,snow,snow,pearl])
  // Map glazing and fittings into each sloped wall. Positive offset follows its exterior.
  function windowPlane(i) {
    const j=(i+1)%8
    const dx=sill[j][0]-sill[i][0], dz=sill[j][2]-sill[i][2]
    const len=Math.hypot(dx,dz)
    return (u,v,d=0) => {
      const [x,y,z]=mix(mix(sill[i],sill[j],u),mix(head[i],head[j],u),v)
      return [x+d*dz/len,y,z-d*dx/len]
    }
  }
  function pane(at,l,r,low,high) {
    function plate(u0,u1,v0,v1,offset,color) {
      b.quad(at(u0,v0,offset),at(u1,v0,offset),at(u1,v1,offset),at(u0,v1,offset),color)
    }
    plate(l,r,low,high,.011,rubber)
    plate(l+.018,r-.018,low+.037,high-.037,.018,glass)
    plate(l+.018,r-.018,low+.49,high-.087,.024,glint)
    plate(l+.018,r-.018,low+.424,low+.49,.024,0x344f58)
    b.line([at(l,low,.013),at(r,low,.013),at(r,high,.013),at(l,high,.013)],.009,edge,5,true)
  }
  const front = windowPlane(0), back = windowPlane(4)
  for(const u of [.258,.742]) {
    pane(front,u-.233,u+.233,.031,.971)
    b.rod(front(u-.155,.07,.043),front(u+.034,.48,.046),.014,trim,6)
    b.rod(front(u-.08,.313,.061),front(u+.176,.748,.061),.016,rubber,5)
    b.rod(front(u-.155,.07,.026),front(u-.155,.07,.059),.033,edge,8)
  }
  for(const side of [2,6]) {
    const wall=windowPlane(side)
    pane(wall,.018,.503,.062,.935)
    pane(wall,.504,.982,.062,.935)
    b.line([wall(.464,.12,.04),wall(.464,.39,.04)],.015,alloy,6)
    b.line([wall(.019,.022,.017),wall(.981,.022,.017)],.012,chrome,6)
    const x=side===2 ? 1 : -1
    b.box([x*.895,1.002,-.556],[.032,.12,.801],trim)
    b.box([x*.904,1.009,-.556],[.026,.09,.745],glass)
    b.box([x*.91,1.012,-.556],[.024,.107,.026],alloy)
  }
  pane(back,.012,.246,.077,.91)
  pane(back,.754,.988,.077,.91)
  b.box([0,1.18,1.098],[.789,1.846,.065],trim)
  b.box([0,1.18,1.138],[.736,1.768,.029],alloy)
  b.box([0,1.558,1.155],[.676,.925,.014],glass)
  b.box([0,1.745,1.164],[.665,.431,.009],glint)
  b.box([0,.699,1.155],[.676,.703,.014],pearl)
  b.line([[.302,.97,1.161],[.302,.97,1.213],[.302,1.244,1.213],[.302,1.244,1.161]],.016,edge,7)
  for(let i=0;i<6;i++) b.box([0,.464+i*.032,1.166],[.38,.019,.014],edge)
  b.box([0,.259,1.147],[.87,.067,.251],alloy)
  b.box([0,.298,1.177],[.782,.014,.151],trim)
  loft(b,[
    ring(2.125,.907,-1.061,1.32,.137),
    ring(2.161,.920,-1.082,1.343,.146),
    ring(2.222,.914,-1.076,1.341,.156),
    ring(2.259,.861,-1.021,1.263,.185),
    ring(2.284,.65,-.946,1.196,.182),
  ],[trim,pearl,snow,snow],snow,shade)
  // Skylight, grab rails, VHF aerial, navigation lights and GPS puck.
  b.box([0,2.296,-.372],[.693,.028,.717],edge)
  b.box([0,2.315,-.372],[.642,.02,.657],glass)
  for(const x of [-1,1]){
    const r=x*.725
    b.line([[r,2.232,-.676],[r,2.32,-.655],[r,2.34,-.605],[r,2.34,.967],[r,2.32,1.023],[r,2.241,1.045]],.0175,chrome,7)
    b.rod([r,2.245,.189],[r,2.339,.189],.016,alloy,6)
    b.ball([x*.838,2.264,-.662],[.07,.051,.143],trim)
    b.ball([x*.882,2.266,-.685],[.046,.031,.087],x>0 ? 0x1c694d : 0x9b3a31)
  }
  b.rod([-.491,2.28,.733],[-.491,2.308,.733],.058,edge,9)
  b.rod([-.491,2.308,.733],[-.491,2.487,.812],.026,alloy,8)
  b.rod([-.491,2.486,.812],[-.491,3.381,1.197],.012,snow,6,.006)
  b.rod([.412,2.26,.687],[.412,2.352,.687],.043,pearl,8)
  b.ball([.412,2.364,.687],[.101,.042,.101],snow)
  b.rod([0,2.269,1.016],[0,2.674,1.036],.019,alloy,7)
  b.rod([0,2.662,1.036],[0,2.75,1.036],.048,snow,10)
  b.rod([0,2.749,1.036],[0,2.768,1.036],.05,trim,10)
}

// Dark enamel cowling with a pale belt and a pair of small 90 hp badges.
function outboard(b) {
  const graphite=0x283035, paint=0x323d46
  // Transom clamp, pivot, steering ram and flexible motor loom.
  for(const s of [-1,1]) {
    b.box([s*.133,.112,3.353],[.077,.367,.128],edge)
    b.box([s*.133,.258,3.318],[.077,.087,.229],graphite)
    b.rod([s*.132,-.046,3.397],[s*.132,.163,3.57],.037,alloy,8)
    b.rod([s*.13,.236,3.214],[s*.13,.236,3.418],.022,alloy,8)
  }
  b.rod([-.218,.206,3.446],[.218,.206,3.446],.058,paint,10)
  b.rod([-.287,.297,3.239],[.287,.297,3.239],.022,alloy,8)
  b.line([[.305,.392,2.806],[.368,.334,2.932],[.358,.319,3.087],[.278,.356,3.222],[.145,.411,3.385]],.028,rubber,8)
  loft(b,[
    ring(.086,.128,3.415,3.782,.092),
    ring(.26,.161,3.379,3.839,.083),
    ring(.443,.207,3.323,3.905,.093),
    ring(.473,.214,3.297,3.913,.098),
    ring(.506,.226,3.288,3.916,.097),
    ring(.537,.238,3.278,3.915,.104),
    ring(.578,.244,3.279,3.914,.113),
    ring(.753,.244,3.289,3.895,.119),
    ring(.844,.229,3.312,3.839,.119),
    ring(.887,.18,3.359,3.753,.104),
    ring(.901,.125,3.405,3.651,.083),
  ],[paint,graphite,rubber,navy,alloy,navy,paint,paint,graphite,graphite],paint,trim)
  b.box([0,.738,3.893],[.209,.065,.018],rubber,[-.232,0,0])
  b.box([0,.774,3.892],[.223,.015,.025],paint)
  for(const s of [-1,1]) {
    const numeral=(shift,segments)=>{
      const path=[[0,1],[1,1],[1,.5],[1,0],[0,0],[0,.5],[0,1],[0,.5],[1,.5]]
      for(const j of segments) {
        const a=path[j], c=path[j+1]
        b.box([s*.246,.611+.052*(a[1]+c[1]),3.601+s*(shift-.026*(a[0]+c[0]))],
          [.005,.012+.104*Math.abs(c[1]-a[1]),.012+.052*Math.abs(c[0]-a[0])],snow)
      }
    }
    numeral(.055,[0,1,2,3,5,7])
    numeral(-.025,[0,1,2,3,4,5])
    for(let i=0;i<3;i++) b.box([s*.241,.61+i*.029,3.743],[.01,.014,.064],rubber)
  }
  // Leg, anti-ventilation plate and water intakes.
  loft(b,[
    ring(-.617,.045,3.536,3.846,.043),
    ring(-.423,.066,3.513,3.868,.063),
    ring(-.322,.079,3.498,3.819,.071),
    ring(-.108,.085,3.478,3.831,.067),
    ring(.139,.121,3.422,3.812,.084),
    ring(.24,.124,3.417,3.812,.089),
  ],[paint,graphite,paint,paint,graphite],graphite,graphite)
  for (const s of [-1,1]) {
    for(let i=0;i<5;i++) b.box([s*(.055+i*.002),-.521+i*.021,3.609],[.009,.012,.086],rubber)
  }
  loft(b,[ring(-.397,.152,3.473,3.991,.091),ring(-.378,.152,3.473,3.991,.091)],edge,paint,graphite)
  b.ball([0,-.621,3.651],[.079,.086,.218],paint,12,8)
  b.rod([0,-.621,3.677],[0,-.621,3.845],.078,graphite,12,.064)
  b.rod([0,-.621,3.839],[0,-.621,3.979],.059,alloy,12,.049)
  b.rod([0,-.621,3.975],[0,-.621,3.986],.038,rubber,10)
  b.rod([0,-.621,3.982],[0,-.621,3.996],.018,alloy,6)
  loft(b,[ring(-.921,.008,3.741,3.807,.006),ring(-.658,.021,3.564,3.819,.019)],graphite,paint,graphite)
}

function propeller(b) {
  // Three handed, cupped blades. Sweep and pitch change with distance from the shaft.
  for(let i=0;i<3;i++) b.at([0,-.621,3.903],[0,0,Math.PI*2*i/3],()=>{
    const rows = [
      [.038,.0,.024,.037],[.076,-.003,.048,.047],[.125,.01,.056,.041],
      [.157,.022,.043,.032],[.174,.029,.02,.016],[.177,.032,.009,.008],
    ].map(([r,x,w,d])=>[[x-w,r,-d],[x,r,-.009],[x+w,r,d],[x,r,-.001],[x-w,r,-d]])
    skin(b,rows,[alloy,chrome,edge,alloy])
  })
}

function cockpit(b) {
  // Grated sole over a bilge hatch and two-tone upholstered bench.
  b.box([0,.242,1.769],[1.741,.027,1.269],0x53463c)
  for(let i=-9;i<=9;i++) b.box([i*.091,.263,1.768],[.085,.017,1.245],
    [0xb49c7a,0xab9374,0xb7a17e,0xab9373][Math.abs(i)%4])
  b.line([[-.454,.273,1.426],[.454,.273,1.426],[.454,.273,2.064],[-.454,.273,2.064]],.0065,edge,5,true)
  b.rod([0,.268,2.003],[0,.279,2.003],.047,alloy,10)
  b.box([0,.282,2.003],[.057,.006,.012],trim)
  b.box([0,.409,2.48],[1.741,.323,.466],pearl)
  b.box([0,.562,2.448],[1.765,.038,.526],edge)
  for(const s of [-1,1]) {
    b.box([s*.428,.41,2.247],[.79,.247,.017],shade)
    b.box([s*.428,.41,2.236],[.755,.217,.016],pearl)
    b.rod([s*.428,.473,2.222],[s*.428,.473,2.233],.026,edge,8)
    const x=.438*s
    loft(b,[
      ring(.569,.423,2.205,2.689,.056,x),
      ring(.592,.434,2.185,2.695,.054,x),
      ring(.644,.434,2.185,2.695,.054,x),
      ring(.672,.418,2.211,2.675,.06,x),
      ring(.68,.409,2.221,2.673,.06,x)
    ],[navy,0x778689,0xa0a9a5,0xbac0b8],0xbac0b8)
    loft(b,[
      ring(.666,.424,2.578,2.694,.042,x),
      ring(.857,.424,2.642,2.757,.042,x),
      ring(.879,.412,2.671,2.739,.031,x)
    ],[0xa1aeab,0x7f8f90],navy)
    for(const dx of [-.199,.199]) b.line([[x+dx,.681,2.246],[x+dx,.681,2.581]],.004,0x8d9c9b,5)
    b.box([s*.804,.701,2.708],[.041,.273,.042],alloy)
    b.rod([s*.691,.718,2.805],[s*.691,.718,2.946],.018,alloy)
    b.line([[s*.691,.718,2.946],[s*.691,.737,2.987],[s*.691,.742,3.006],[s*.691,.742,3.188]],.018,alloy)
    // Short transom platforms with slatted treads.
    b.box([s*.711,.207,3.536],[.46,.078,.429],pearl)
    b.box([s*.711,.251,3.554],[.415,.016,.34],edge)
    for (let j=0;j<6;j++) b.box([s*.711,.262,3.417+j*.055],[.406,.009,.048],0xa68f70)
    b.rod([s*.71,.008,3.318],[s*.71,.182,3.654],.024,alloy,8)
    b.rod([s*.902,.468,3.331],[s*.902,.468,3.371],.035,edge,8)
  }
  // Reboarding ladder on the port platform.
  for (const x of [-.856,-.571]) {
    b.rod([x,.22,3.645],[x,.22,3.819],.021,chrome,7)
    b.rod([x,.23,3.809],[x,-.506,3.813],.021,chrome,7,.016)
  }
  for(let i=0;i<3;i++){
    b.box([-.713,.034-i*.254,3.812],[.31,.031,.071],alloy)
    b.box([-.713,.052-i*.254,3.812],[.236,.009,.065],trim)
  }
}

function fittings(b,underway) {
  for (const s of [-1,1]) {
    const fore = [
      [.19,1.01,-3.128],[.19,1.486,-3.128],[.214,1.526,-3.125],
      [.267,1.535,-3.088],[.441,1.512,-2.909],[.599,1.479,-2.69],
      [.801,1.435,-2.319],[.964,1.408,-1.866],[1.056,1.357,-1.447],
      [1.142,1.252,-.75],[1.151,1.145,-.201],[1.148,.996,.189],
      [1.113,.766,.431]
    ].map(([x,y,z])=>[x*s,y,z])
    b.line(fore,.018,chrome,8)
    const foot = ([x,y,z],top)=>{
      b.rod([x,y-.024,z],[x,y+.013,z],.039,edge,8)
      b.rod([x,y+.012,z],[x,y+.026,z],.032,alloy,8)
      b.rod([x,y,z],top,.017,alloy,7)
    }
    foot([s*.885,.869,-1.866],fore[7])
    foot([s*1.068,.805,-.75],fore[9])
    foot([s*1.099,.782,-.201],fore[10])
    b.rod([s*.19,.982,-3.128],[s*.19,1.023,-3.128],.039,alloy,8)
    const rear=[[1.076,.73,1.601],[1.076,.926,1.601],[1.076,.97,1.649],
      [1.051,.97,2.392],[1.051,.933,2.44],[1.051,.718,2.44]]
      .map(([x,y,z])=>[s*x,y,z])
    b.line(rear,.018,chrome,8)
    for(const i of [0,5]) b.rod(rear[i],mix(rear[i],rear[i===0?1:4],.149),.033,edge,8)
    // Recessed bases and closed, two-post fairleads. The line is tied at the midpoint.
    for(const [x,y,z,turn] of [[.64,.95,-2.4,-.429],[1.025,.77,2.92,.04]]) {
      b.at([s*x,y,z],[0,s*turn,0],()=>{
        b.box([0,-.041,0],[.076,.027,.194],alloy)
        for(const dz of [-.069,.069]) {
          b.rod([0,-.034,dz],[0,.019,dz],.017,edge,7)
          b.rod([0,.012,dz],[0,.029,dz],.021,chrome,7)
        }
        b.rod([0,.017,-.072],[0,.017,.072],.015,chrome,8)
      })
    }
    // Recessed opening port in the forward berth.
    b.at([s*.845,.414,-1.753],[0,s*.348,s*-.306],()=>{
      b.ball([0,0,0],[.048,.091,.212],alloy,12,6)
      b.ball([s*.012,0,0],[.041,.075,.195],trim,12,6)
      b.ball([s*.022,0,0],[.035,.061,.184],glass,12,6)
    })
  }
  // Forepeak hatch on the rising forward deck.
  b.at([0,.893,-2.345],[.077,0,0],()=>{
    loft(b,[ring(-.038,.332,-.344,.344,.058),ring(.006,.317,-.336,.336,.046)],shade,pearl)
    b.line(ring(.009,.303,-.327,.327,.05),.008,edge,5,true)
    b.rod([0,.01,.237],[0,.021,.237],.036,alloy,8)
    for(const s of [-1,1]) b.box([s*.196,.014,-.311],[.099,.017,.047],alloy)
  })
  if(underway)return
  // Two soft vinyl fenders on the pontoon side.
  for (const [x,y,z,attachment] of [
    [1.254,.402,-.736,[1.142,1.252,-.75]],
    [1.261,.335,1.917,[1.064,.97,1.942]],
  ]) {
    const lower=[x,y-.178,z], upper=[x,y+.178,z]
    b.rod(lower,upper,.083,pearl,12)
    for (const p of [lower,upper]) {
      b.ball(p,[.083,.085,.083],pearl,12,6)
      b.rod(p,[p[0],p[1]+(p===upper ? .081 : -.081),p[2]],.071,navy,10,.039)
    }
    b.line([[x,y+.245,z],[x-.007,.723,z],attachment],.009,0x967a53,6)
    b.ball(attachment,[.027,.022,.031],0x967a53,8,5)
  }
}

export function motorboat(b,wheel) {
  hull(b,wheel?0x924933:navy)
  house(b)
  outboard(b)
  propeller(wheel??b)
  const outline=b.indices.length
  cockpit(b)
  fittings(b,!!wheel)
  return outline
}
