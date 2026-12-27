// Forward wheelhouse of a nine-metre sjark. The centreline runs along -Z.
// Window reveals and glazing stay in the same opaque batch as the deck.
const gel = 0xe4e2d6, shade = 0xb1b6b0, shadow = 0x667173, trim = 0x7e3239
const steel = 0x98a4a5, bright = 0xcbd0cb, rubber = 0x212a30, graphite = 0x394343
const sides = [-1, 1]
const mix = (a, b, u) => a + (b - a) * u
const lerp = (a, b, u) => a.map((v, i) => mix(v, b[i], u))

function belt(b, low, high, color) {
  low.forEach((p, i) => {
    const j = (i + 1) % low.length
    b.quad(p, high[i], high[j], low[j], color)
  })
}

function cap(b, rim, color) {
  for (let j = 2; j < rim.length; j++) b.tri(rim[0], rim[j], rim[j - 1], color)
}

// At the front the glass leans out over the short foc'sle. Two extra
// stations at the aft corners soften the return onto the back bulkhead.
function outline(y, width, front, back, cheek = .245) {
  const side = front + cheek, cheekX = width * .35
  return [[-cheekX,y,front],[cheekX,y,front],[width,y,side],
    [width,y,back-.085],[width-.085,y,back],[-width+.085,y,back],
    [-width,y,back-.085],[-width,y,side]]
}

// Unit coordinates within the panel, plus a horizontal reveal depth
// measured in metres perpendicular to its lower edge.
function panel(a, b, c, d) {
  const dx = b[0] - a[0], dz = b[2] - a[2], width = Math.hypot(dx, dz)
  return (u, v, out = 0) => {
    const p = lerp(lerp(a,b,u), lerp(d,c,u), v)
    return [p[0] + out * dz / width, p[1], p[2] - out * dx / width]
  }
}

function windowPane(b, p, glass, sky) {
  // Bevel a rounded rubber gasket around the pressed aluminium inner lip.
  function rim(inset, depth) {
    const l = inset, r = 1-inset, k = .046
    return [[l,l+k],[l+k,l],[r-k,l],[r,l+k],[r,r-k],[r-k,r],[l+k,r],[l,r-k]]
      .map(([x,y]) => p(x,y,depth))
  }
  const rubberBase = rim(0, -.002), seal = rim(.009, .016)
  const frame = rim(.032,.02), glassEdge = rim(.043,.013)
  belt(b, rubberBase, seal, graphite)
  belt(b, seal, frame, rubber)
  belt(b, frame, glassEdge, bright)
  const [a,c,d,e,f,g,h,i] = glassEdge
  const l = p(.043,.61,.013), r = p(.957,.68,.013)
  b.tri(a,c,d,glass)
  b.tri(a,d,e,glass)
  b.quad(a,e,r,l,glass)
  b.quad(l,r,f,i,sky)
  b.tri(i,f,g,sky)
  b.tri(i,g,h,sky)
}

function house(b) {
  // Paint darkens at the deck seam. Pull the shadow in against the cabin
  // over three narrow bands, leaving the passageway deck visible.
  for (const [pad,h,c] of [[.077,.681,0x87948f],[.039,.682,0x798782],[.014,.683,0x5b6a68]]) {
    cap(b,outline(h,1.025+pad,-2.23-pad,.208+pad),c)
    cap(b,outline(h+.0004,.87+pad,-2.895-pad,-1.9,.14),c)
  }
  const foot = outline(.67,1.025,-2.23,.208)
  const base = outline(.77,1,-2.225,.20)
  const sill = outline(1.74,1,-2.225,.20)
  const brow = outline(2.715,1,-2.415,.20)
  belt(b, foot, base, shadow)
  belt(b, base, sill, gel)
  belt(b, sill, brow, gel)
  belt(b, brow, outline(2.76,1,-2.423,.20), shade)
  belt(b, outline(1.638,1.006,-2.23,.204),outline(1.667,1.006,-2.23,.204),trim)

  const louvre = (x,y,z) => {
    b.box([x,y,z],[.016,.213,.385],steel)
    b.box([x*1.008,y,z],[.015,.181,.342],graphite)
    for (let i=-2; i<=2; i++) b.box([x*1.018,y+i*.034,z],[.023,.016,.342],bright,[0,0,-.32*x])
  }
  for (const s of sides) {
    // Side glazing, including the inclined forward light.
    for (const [za,zb,zt] of [[-1.903,-1.042,-2.052],[-.97,.021,-.97]]) {
      const low = [[s,1.82,za],[s,1.82,zb]], high = [[s,2.657,zt],[s,2.657,zb]]
      if (s < 0) { low.reverse(); high.reverse() }
      windowPane(b, panel(low[0],low[1],high[1],high[0]), 0x21323b, 0x354c55)
    }
    const port = (x1,x2,r,c) => b.rod([s*x1,1.421,-1.66],[s*x2,1.421,-1.66],r,c,16)
    port(.992,1.013,.151,shadow)
    port(1.012,1.03,.139,bright)
    port(1.029,1.034,.112,rubber)
    port(1.033,1.036,.099,0x243d48)
    for (let i=0; i<8; i++) {
      const a = (i+.5)*Math.PI/4
      const y = 1.421 + .126*Math.sin(a), z = -1.66 + .126*Math.cos(a)
      b.rod([s*1.03,y,z],[s*1.034,y,z],.006,shadow,5)
    }
    louvre(s*1.006,1.369,-.37)
    // Narrow passageway handrails below the side windows.
    for (const z of [-1.774,-.98,-.207]) b.rod([s,1.712,z],[s*1.066,1.712,z],.014,steel,6)
    b.line([[s,1.712,-1.887],[s*1.062,1.712,-1.85],[s*1.066,1.712,-1.794],
      [s*1.066,1.712,-.173],[s*1.061,1.712,-.111],[s,1.712,-.073]],.017,bright,7)
  }
  // The three planes take different amounts of cool reflection.
  for (const i of [7,0,1]) {
    const j = (i+1)%8
    const wall = panel(sill[i],sill[j],brow[j],brow[i])
    const p = panel(wall(.045,.087),wall(.955,.087),wall(.955,.946),wall(.045,.946))
    windowPane(b, p, i === 0 ? 0x243b45 : 0x1e303a, i === 0 ? 0x425c69 : 0x3b525e)
    const pivot = p(.49,1.027,.052), hub = p(.696,.47,.054)
    b.rod(p(.49,1.027),pivot,.029,graphite,8)
    b.rod(pivot,p(.554,1.027,.052),.013,graphite,5)
    b.rod(pivot,hub,.01,rubber,5)
    b.rod(p(.554,1.027,.052),p(.76,.47,.054),.007,steel,5)
    b.rod(hub,p(.76,.47,.054),.016,rubber,5)
    b.rod(hub,p(.696,.47,.03),.012,graphite,5)
    b.rod(p(.696,.18,.028),p(.696,.76,.028),.011,rubber,5)
  }

  // Slightly raised forecabin with a flush smoked hatch.
  const fore = (y,w,z) => outline(y,w,z,-1.852,.14)
  belt(b,fore(.67,.87,-2.895),fore(1.551,.84,-2.869),gel)
  belt(b,fore(1.551,.84,-2.869),fore(1.604,.795,-2.822),0xcccfc5)
  cap(b,fore(1.604,.795,-2.822),gel)
  b.box([0,1.619,-2.517],[.595,.03,.432],shadow)
  b.box([0,1.64,-2.517],[.565,.027,.405],bright)
  b.box([0,1.656,-2.517],[.493,.01,.343],0x30434a)
  for (const x of [-.19,.19]) b.box([x,1.656,-2.712],[.085,.03,.045],steel)
}

function aft(b) {
  // Watertight door with compression seal, hinge pins, offset pull and sill.
  b.box([.37,1.767,.211],[.774,1.905,.042],shadow)
  b.box([.37,1.757,.239],[.737,1.866,.028],rubber)
  b.box([.37,1.757,.259],[.69,1.824,.033],0xd1d3c8)
  b.box([.37,1.227,.28],[.606,.648,.015],shade)
  b.box([.37,1.221,.291],[.568,.616,.009],0xe0dfd3)
  b.box([.37,.828,.282],[.782,.052,.175],steel)
  b.box([.37,.855,.317],[.666,.007,.075],graphite)
  const pane = panel([.646,1.832,.275],[.094,1.832,.275],[.094,2.526,.275],[.646,2.526,.275])
  windowPane(b,pane,0x27343a,0x394950)
  b.box([.127,1.679,.293],[.071,.154,.028],rubber)
  b.rod([.127,1.701,.307],[.127,1.701,.358],.023,bright,7)
  b.rod([.127,1.701,.353],[.263,1.701,.353],.017,steel,7)
  for (const y of [1.047,1.76,2.468]) {
    b.box([.69,y,.287],[.127,.053,.023],steel)
    b.rod([.728,y-.055,.308],[.728,y+.055,.308],.018,bright,7)
  }
  b.line([[.838,1.42,.20],[.838,1.46,.274],[.838,2.077,.274],[.838,2.113,.2]],.018,bright,7)
  b.box([-.49,2.497,.219],[.55,.175,.043],graphite)
  b.box([-.49,2.497,.244],[.514,.144,.02],0xe2d9b9)
  for (const x of [-.675,-.55,-.43,-.305]) b.box([x,2.497,.255],[.008,.148,.011],steel)
  // Reflective stripes wrap the torus rather than being flat decals.
  const radial = (u,r,z) => [-.488+Math.cos(u)*r,1.74+Math.sin(u)*r,z]
  const ring = u => Array.from({length:8},(_,k) => {
    const t = k * Math.PI/4
    return radial(u,.307+.077*Math.cos(t),.316+.074*Math.sin(t))
  })
  const rope = []
  let prev = ring(0)
  for (let i=1; i<=40; i++) {
    const u = i*Math.PI/20, next = ring(u), stripe = i%10 === 5 || i%10 === 6
    belt(b,prev,next,stripe ? 0xe7e5d5 : 0xd85121)
    rope.push(radial(u, .413-.034*Math.sin(2*u)**2, .32))
    prev = next
  }
  b.line(rope,.008,0xc2b296,5,true)
  for (const x of [-.676,-.3]) b.box([x,1.74,.238],[.263,.093,.076],graphite)
}

function roof(b) {
  // Rounded corners and a moulded drip edge over the cabin glazing.
  const rim = (y, w, f, a) => outline(y,w,f,a,.31)
  const low = rim(2.738,1.09,-2.551,.394)
  const edge = rim(2.754,1.141,-2.596,.429)
  const lip = rim(2.833,1.141,-2.596,.429)
  const crown = rim(2.864,1.104,-2.551,.395)
  const top = rim(2.876,.995,-2.466,.322)
  cap(b,low,shade)
  belt(b,low,edge,0x56292e)
  belt(b,edge,lip,trim)
  belt(b,lip,crown,0x994846)
  belt(b,crown,top,shade)
  cap(b,top,0xd3d4c9)
  for (const s of sides) {
    // Navigation lamps are off at berth, with dark cut-off plates aft.
    const x = s*.976
    b.box([x,2.886,-1.733],[.234,.054,.297],graphite)
    b.box([x,2.99,-1.618],[.221,.176,.031],rubber)
    b.box([x-s*.098,2.99,-1.733],[.029,.176,.252],rubber)
    b.rod([x,2.911,-1.747],[x,3.044,-1.747],.077,s>0 ? 0x267251 : 0x962d27,10)
    b.rod([x,3.044,-1.747],[x,3.064,-1.747],.083,graphite,10)
    // Grab rails.
    for (const z of [-1.219,-.658,-.063]) b.rod([s*.926,2.869,z],[s*.926,2.98,z],.014,steel,6)
    b.line([[s*.926,2.87,-1.365],[s*.926,2.96,-1.336],[s*.926,2.98,-1.285],
      [s*.926,2.98,.024],[s*.926,2.955,.075],[s*.926,2.87,.094]],.017,bright,6)
  }
}

function electronics(b) {
  const disc = (x,z,y,h,r,c,n=12,rEnd=r) => b.rod([x,y,z],[x,y+h,z],r,c,n,rEnd)
  const patch = (x,z,r) => {
    disc(x,z,2.876,.0012,r+.041,0xbfc2b8)
    disc(x,z,2.877,.0013,r+.017,0x999e96)
  }
  // Enclosed radar on a braced shelf in front of the mast.
  const rz = -1.425
  patch(0,rz,.164)
  disc(0,rz,2.872,.056,.164,shadow)
  disc(0,rz,2.926,.361,.089,steel)
  disc(0,rz,3.286,.033,.202,graphite)
  disc(0,rz,3.316,.066,.202,shade,20,.289)
  disc(0,rz,3.38,.071,.289,gel,20,.299)
  disc(0,rz,3.449,.032,.299,0x374756,20)
  disc(0,rz,3.48,.075,.299,0xebe8dd,20,.276)
  disc(0,rz,3.555,.03,.276,gel,20,.21)
  disc(0,rz,3.584,.01,.21,gel,20,.119)
  // Forward spotlight at the roof shoulder.
  patch(.484,-2.069,.124)
  disc(.484,-2.069,2.869,.033,.124,graphite)
  disc(.484,-2.069,2.902,.106,.065,steel)
  b.box([.484,3.029,-2.069],[.239,.048,.134],shade)
  for (const x of [.376,.592]) b.box([x,3.094,-2.069],[.022,.165,.116],steel)
  b.rod([.484,3.147,-1.954],[.484,3.147,-2.173],.065,bright,14,.11)
  b.rod([.484,3.147,-2.172],[.484,3.147,-2.202],.112,graphite,14)
  b.rod([.484,3.147,-2.202],[.484,3.147,-2.207],.096,0xe4e1c9,14)
  // Trumpet horn on a short rubber-mounted bracket.
  b.box([-.57,2.889,-1.818],[.143,.03,.262],graphite)
  b.box([-.57,2.933,-1.818],[.086,.067,.159],steel)
  const horn = (z1,z2,r1,r2,c) => b.rod([-.57,2.996,z1],[-.57,2.996,z2],r1,c,12,r2)
  horn(-1.674,-1.81,.054,.054,steel)
  horn(-1.81,-1.986,.018,.024,bright)
  horn(-1.986,-2.081,.024,.053,steel)
  horn(-2.081,-2.123,.053,.082,bright)
  horn(-2.123,-2.126,.072,.072,graphite)
  horn(-2.126,-2.128,.052,.052,rubber)
  // Galvanized supports for the mast, aerials and deck floodlights.
  b.box([0,3.715,-.488],[1.424,.056,.082],steel)
  for (const s of sides) {
    for (const z of [-.816,.042]) {
      patch(s*.446,z,.067)
      disc(s*.446,z,2.867,.042,.067,shadow,8)
      b.rod([s*.446,2.91,z],[s*.089,3.715,-.488],.026,steel,7)
    }
    b.rod([s*.229,3.399,-.28],[s*.595,3.715,-.488],.018,steel,6)
    const x = s*.491
    b.rod([x,3.724,-.488],[x,3.777,-.388],.02,graphite,6)
    b.at([x,3.802,-.362],[.47,0,0],()=>{
      b.box([0,0,0],[.219,.139,.076],graphite)
      b.box([0,0,.041],[.187,.107,.012],0xe2ddc9)
      for (let i=-2; i<=2; i++) b.box([i*.036,0,-.041],[.013,.111,.013],rubber)
    })
    disc(s*.684,-.488,3.74,.086,.036,graphite,8)
    const endY = s < 0 ? 5.383 : 5.694
    b.rod([s*.684,3.825,-.488],[s*.695,endY,-.393],.012,bright,6,.005)
    // Short cable runs between waterproof glands and the folded mast.
    b.line([[s*.684,3.718,-.456],[s*.62,3.661,-.446],[s*.51,3.646,-.465],
      [s*.306,3.673,-.46],[s*.103,3.682,-.46],[s*.054,3.73,-.463]],.008,rubber,5)
  }
  b.line([[.441,2.89,-.764],[.319,3.158,-.654],[.218,3.39,-.558],[.086,3.673,-.449],
    [.041,3.73,-.459],[.028,4.08,-.459]],.013,graphite,6)
  b.line([[.059,3.307,rz],[.105,3.249,rz+.027],[.121,3.176,rz+.037],
    [.112,3.046,rz+.06],[.12,2.993,rz+.081],[.185,2.927,rz+.14],
    [.234,2.922,rz+.182],[.265,2.881,rz+.197]],.012,graphite,6)
  disc(.265,rz+.197,2.875,.025,.032,steel,8)
  disc(0,-.488,3.644,.94,.048,steel,10,.03)
  disc(0,-.488,4.582,.056,.09,graphite)
  disc(0,-.488,4.638,.142,.075,0xe5debf)
  disc(0,-.488,4.78,.034,.08,graphite)
  b.box([0,4.102,-.488],[.656,.037,.05],steel)
  disc(.271,-.488,4.117,.129,.023,bright,8)
  disc(.271,-.488,4.241,.037,.036,gel,10,.072)
  disc(.271,-.488,4.278,.032,.072,gel,10,.055)
  disc(-.259,-.488,4.119,.024,.062,graphite)
  disc(-.259,-.488,4.142,.117,.059,0x86352e)
  disc(-.259,-.488,4.258,.023,.062,graphite)
}

function foreRails(b) {
  // Gunwale stations from the hull. The rail falls away from the eye line
  // at the bow and ends at the shared stanchions beside the working deck.
  const stations = [
    [0,1.78,-4.54,2.064],[.33,1.74,-4.34,2.046],[.70,1.66,-4,1.995],
    [1.02,1.55,-3.5,1.934],[1.22,1.45,-3,1.872],[1.36,1.37,-2.5,1.803],
    [1.46,1.29,-2,1.746],[1.52,1.23,-1.5,1.704],[1.57,1.16,-1,1.675],
    [1.59,1.12,-.5,1.658],[1.6,1.09,0,1.65]
  ]
  const run = stations.slice(1).reverse().map(([x,y,z,t])=>[-x,y,z,t]).concat(stations)
  const rail = 0xb3bebc
  b.line(run.map(([x,,z,t])=>[x,t,z]),.018,rail,7)
  for (const s of sides) {
    // A gap in the lower rail leaves the bow bitts accessible.
    b.line(stations.slice(5).map(([x,y,z,t])=>[s*x,z===0?1.36:mix(y,t,.482),z]),.0115,rail,7)
    for (const i of [0,2,3,5,7,9,10]) {
      if (s<0 && i===0) continue
      const [x,y,z,top] = stations[i]
      b.rod([s*x,y-.012,z],[s*x,top,z],.016,rail,7)
      b.rod([s*x,y-.014,z],[s*x,y+.028,z],.049,shadow,7,.03)
    }
  }
}

export function sjarkhouse(b) {
  house(b)
  aft(b)
  roof(b)
  electronics(b)
  foreRails(b)
}
