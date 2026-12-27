// Local deck coordinates, -Z forward. Even indices are estates, odd crossovers.
const ink = 0x192126, rubber = 0x26292b, steel = 0x939ca0, bright = 0xc6cdcf
const mix = (a,b,t) => a+(b-a)*t

// Join a rectangular net of stations, keeping continuous normals across each band.
function skin(b, rows, colour) {
  const vertices = [], indices = [], n = rows[0].length
  for (const row of rows) for (const p of row) {
    const i = vertices.length/3
    vertices.push(...p)
    if (i>=n && i%n) indices.push(i-n-1,i-n,i, i-n-1,i,i-1)
  }
  b.mesh(vertices, indices, colour)
}

function wheel(b, x, z, r, alternate) {
  const side = Math.sign(x)
  function polar(axial, radial, turn) {
    const angle = Math.PI*(2*turn-.5)
    return [x+side*axial, r+radial*Math.sin(angle), z+radial*Math.cos(angle)]
  }
  function band(colour, ...rings) {
    skin(b,rings.map(([a,d])=>Array.from({length : 19},(_,i)=>polar(a,d,i/18))),colour)
  }
  const rim = .645*r
  band(rubber,[-.214,r-.031],[-.188,r],[-.031,r],[0,r-.029],[.004,r-.052],[-.003,rim])
  band(steel,[-.003,rim],[0,rim-.013],[-.023,rim-.022])
  for(let i=0;i<18;i++) {
    const p = (a,d) => polar(a,d,i/18)
    const q = (a,d) => polar(a,d,(i+1)/18)
    b.tri(p(-.024,0),p(-.023,rim-.022),q(-.023,rim-.022),0x3e4448)
    b.tri(p(-.214,0),q(-.214,r-.031),p(-.214,r-.031),ink)
    b.tri(p(.002,0),p(.002,.047),q(.002,.047),steel)
  }
  const spokes = (r>.34) !== alternate ? 5 : 6
  for(let i=0;i<spokes;i++) {
    const p = (a,t,u) => polar(a,t,i/spokes+u)
    for(const s of [-1,1]) {
      b.quad(p(.001,.033,s*.008),p(.001,.037,s*.052),
        p(-.013,rim-.012,s*.033),p(-.008,rim-.012,s*.015),s<0 ? (alternate ? steel : bright) : (alternate ? 0x62696b : 0xa7afb3))
    }
  }
  b.rod(polar(.002,0,0),polar(.006,0,0),.024,0x545b5f,8)
}

export const finishes = [
  [0xabb4b9,0xc1c8cb,0x899297], // silver estate
  [0x2a5359,0x3d6569,0x204248], // teal crossover
  [0x913733,0xb2544d,0x702725], // red estate
  [0xe2e0d9,0xeae9e5,0xbbbcb8], // ivory crossover
  [0x243e61,0x39567b,0x1b304e], // midnight blue estate
  [0x97afba,0xb8ccd4,0x778d98], // nordic silver crossover
  [0x3c434c,0x505865,0x2c333c]  // graphite estate
]

export function ferrycars(b, index=0, distantOnly=false) {
  const variant=index%2, alternate=!!(index&2)
  const tall = variant===1
  const W=tall ? .945 : .92, L=tall ? 2.27 : 2.41, radius=tall ? .359 : .326
  const axles = tall ? [-1.39,1.315] : [-1.457,1.36]
  const [paint,edge,shade] = finishes[index]
  const wheels=[], lamps=[]
  function brakeLamp(build) {
    const start=b.rgb.length
    build()
    lamps.push({start,end:b.rgb.length})
  }
  const roof = tall ? 1.578 : 1.421
  const roofHeight = z => roof-.036*((z-.65)/1.05)**2
  const w = z => W-.024*(z/L)**2-.13*(z/L)**14
  const belt = z => (tall ? 1.018 : .898)+.092*z/L-.09*Math.max(0,-z/L)**4
  const sills = tall ? .225 : .175
  const arch = radius+.038
  const front = -.495*L, back = (tall ? .887 : .923)*L
  const sides = [-1,1]
  const lower = [front,front+.081,.084,.203,1.123,1.192,back-(tall ? .36 : .29),back]
  // The window surround, roof and windshield share their corner samples.
  const upper = [-.14*L,-.14*L+.046,.118,.22,1.085,1.159,(tall ? .53 : .618)*L,(tall ? .648 : .713)*L]
  const height = [0,.056,.12,.606,.847,.924,1]
  const cap = (s,i,h) => {
    const z=mix(lower[i],upper[i],h)
    return [s*(mix(w(z)-.062,W-.207,h)+.018*Math.sin(h*Math.PI)),
      mix(belt(z),roofHeight(z),h)+.017*Math.sin(h*Math.PI),z]
  }
  const smoke=[ink,0x293439,0x37484f,0x4b5f69,0x40545d,ink]
  const crown = t => .056*(1-t**4)
  const roofPoint=(z,t)=>[t*(W-.207),roofHeight(z)+crown(t),z]
  // Deck ambient occlusion, inset just inside the tires.
  function patch(x,z,y,c) {
    const a=x*.87, d=z-.23
    const ring=[[-a,-z],[a,-z],[x,-d],[x,d],[a,z],[-a,z],[-x,d],[-x,-d]]
    ring.forEach(([u,v],i)=>{
      const [q,r]=ring[(i+1)%ring.length]
      b.tri([0,y,0],[u,y,v],[q,y,r],c)
    })
  }
  if(distantOnly)return distanceModel()

  // Recess the wheel wells into the flanks. All the side bands follow the same
  // stations to avoid a slit of sky between adjoining curves at grazing angles.
  const stations = [[-L,sills+.053],[-L+.05,sills+.02],[-L+.16,sills]]
  for(const z of axles) {
    stations.push([z-arch-.029,sills])
    for(let j=0;j<=12;j++) {
      const angle = Math.PI*j/12
      stations.push([z-arch*Math.cos(angle),radius+arch*Math.sin(angle)])
    }
    stations.push([z+arch+.029,sills])
    if(z<0) stations.push([-.8,sills],[.055,sills],[.8,sills])
  }
  stations.push([L-.16,sills],[L-.05,sills+.02],[L,sills+.046])
  for (const z of lower) {
    const i=stations.findIndex(([p])=>p>z)
    const [l,a]=stations[i-1], [r,c]=stations[i]
    stations.splice(i,0,[z,mix(a,c,(z-l)/(r-l))])
  }
  const body = (s,z,y) => {
    const h=belt(z)
    return [[-.231,y-.012],[-.009,y],[0,y+.026],[0,mix(y+.026,h-.112,.56)],
      [0,h-.112],[-.009,h-.095],[-.028,h-.043],[-.062,h]]
      .map(([dx,dy])=>[s*(w(z)+dx),dy,z])
  }
  patch(W-.035,L-.105,.002,0x4b545a)
  patch(W-.135,L-.18,.004,0x333a3e)
  b.box([0,sills+.069,0],[1.353,.142,L*2-.13],ink)
  for (const s of sides) {
    const panels = stations.map(([z,y])=>body(s,z,y))
    for(const [i,j,c] of [[0,2,ink],[1,3,tall ? rubber : shade],[2,5,paint],[4,6,edge],[5,8,paint]])
      skin(b,panels.map(row=>row.slice(i,j)),c)
    for(const z of axles) {
      // The dark contact patch stays flat on the deck as the tyre revolves.
      const x=s*(W-.037)
      b.quad([x,.006,z-.105],[x,.006,z+.105],[x-s*.224,.006,z+.105],[x-s*.224,.006,z-.105],0x252a2d)
      const fender=stations.filter(([t])=>Math.abs(t-z)<=arch+.031)
      for(let j=1;j<fender.length;j++)
        b.tri([s*(W-.252),sills,z],...[fender[j-1],fender[j]].map(([a,y])=>body(s,a,y)[0]),ink)
    }
    // Door shut lines and recessed pulls.
    const gap = (base,top) => {
      const points=body(s,top,sills).slice(2).map(([x,y],i)=>{
        const z=mix(base,top,[0,.5,1,1,1,1][i])
        return [s*(w(z)-w(top)+Math.abs(x)+.003),y,z]
      })
      skin(b,points.map(([x,y,z])=>[[x,y,z-.005],[x,y,z+.005]]),0x333e42)
    }
    gap(-.885,-.93)
    gap(.197,.177)
    const end = tall ? 1.17 : 1.201
    gap(tall ? .809 : .858,end)
    for (const z of [.024,end-.207]) {
      b.box([s*W,belt(z)-.154,z],[.012,.042,.181],shade)
      b.box([s*(W+.014),belt(z)-.143,z],[.028,.026,.147],tall ? steel : bright)
    }
    b.box([s*(W-.01),sills+.036,-.03],[.028,.05,1.778],tall ? rubber : shade)
    // Swept lower character line between the two arches.
    const crease = [[-.947,.071],[-.739,.115],[.651,.152],[.848,.188]]
    for(const [i,j,x,c] of [[0,.038,.004,shade],[.038,.055,.008,edge]])
      skin(b,crease.map(([z,h])=>[i,j].map(t=>[s*(w(z)+x),sills+h+t,z])),c)
  }

  // Draw the driver on the two outer glass surfaces, like the seat backs.
  // Keep the cheeks greyed by the same blue tint as the reflections.
  function driver(point) {
    const strip=(rows,c,d)=>skin(b,rows.map(([h,l,r])=>[point(l,h,d),point(r,h,d)]),c)
    strip([[.124,-.26,.26],[.31,-.254,.253],[.38,-.21,.214],[.44,-.081,.099],
      [.508,-.063,.08]],0x23333a,.011)
    strip([[.448,-.043,.059],[.509,-.102,.11],[.636,-.125,.12],[.708,-.086,.088]],
      0x565a59,.014)
    strip([[.595,.081,.124],[.681,-.119,.121],[.744,-.095,.094],[.768,-.04,.036]],
      0x273338,.017)
  }
  for (const s of sides) {
    for(let i=0;i<lower.length-1;i++) {
      for(let j=0;j<height.length-1;j++) {
        const finish = i===0||i===6||j===5 ? paint : (i===2||i===4) ? ink : j===0 ? steel : smoke[j]
        skin(b,[height[j],height[j+1]].map(h=>[cap(s,i,h),cap(s,i+1,h)]),finish)
      }
    }
    // Mirror, pedestal and pale glass on aft face.
    const mount=cap(s,1,.19)
    const z=mount[2]+.108, y=mount[1]
    b.rod(mount,[s*(W+.048),y+.037,z],.036,ink,5)
    b.ball([s*(W+.032),y+.061,z],[.105,.061,.085],paint,8,4)
    b.ball([s*(W+.032),y+.058,z+.059],[.103,.054,.028],ink,7,3)
    b.ball([s*(W+.032),y+.058,z+.069],[.093,.045,.022],0x869ba6,7,3)
  }
  driver((t,h,d)=>{
    const a=cap(-1,1,h), c=cap(-1,2,h), u=.67+t
    return [mix(a[0],c[0],u)-d,mix(a[1],c[1],u),mix(a[2],c[2],u)]
  })
  const breadth=[-1,-.924,-.83,-.38,0,.38,.83,.924,1]
  skin(b,upper.map(z=>breadth.map(t=>roofPoint(z,t))),paint)
  for(const s of sides) {
    for(const z of [upper[0]+.214,.681,upper[7]-.113])
      b.box([s*.609,roofHeight(z)+.047,z],[.043,.068,.123],rubber)
    b.line([[upper[0]+.077,.028],[upper[0]+.222,.078],[.681,.078],[upper[7]-.131,.078],
      [upper[7]-.027,.023]].map(([z,h])=>[s*.609,roofHeight(z)+h,z]),.022,tall!==alternate ? bright : ink,6)
  }

  if(tall!==alternate) {
    const roofGlass=[[-.11,0x202b31],[.028,0x37464d],[.41,0x485c64],[.521,0x35474b],[.71,0x202b31],[.767,0x34454d],[1.113,0x202b31],[1.184,0]]
    for(let i=0;i<roofGlass.length-1;i++) {
      skin(b,[roofGlass[i][0],roofGlass[i+1][0]].map(z=>[-.697,-.38,0,.38,.697].map(t=>
         [t*(W-.207),roofHeight(z)+crown(t)+.004,z])),roofGlass[i][1])
    }
  }
  for (const sign of sides) {
    const rear=sign>0, k=rear ? 7 : 0
    const glass=(t,h,d=0)=>{
      const [x,y,z]=cap(1,k,h)
      return [x*t,y+mix(.032,.056,h)*(1-t**4)+d,z+sign*(.019*Math.sin(h*Math.PI)*(1-t*t)+d)]
    }
    for(let j=0;j<height.length-1;j++) {
      const hh=[height[j],height[j+1]]
      skin(b,hh.map(h=>breadth.slice(1,-1).map(t=>glass(t,h))),smoke[j])
      for(const s of sides)
        skin(b,hh.map(h=>[glass(s,h),glass(s*.924,h)]),ink)
    }
    // Muted seatbacks behind the tint. Keep glazing opaque for the shared
    // hull material so the windows and rails never need transparency sorting.
    for(const s of sides) {
      const t=s*.457
      skin(b,[[.122,.218],[.281,.203],[.33,.139],[.344,.113],[.492,.119],[.526,.081]]
        .map(([h,d])=>[glass(t-d,h,.006),glass(t+d,h,.006)]),0x304047)
    }
    if(rear) {
      b.rod(glass(.03,.126,.013),glass(-.501,.172,.013),.012,ink,5)
      b.rod(glass(-.811,.198,.016),glass(-.218,.154,.016),.01,rubber,5)
      b.box([0,roofHeight(upper[7])+.019,upper[7]],[1.224,.047,.143],paint)
      brakeLamp(()=>b.box([0,roofHeight(upper[7])+.006,upper[7]+.072],[.399,.022,.005],0x8c2423))
    } else {
      driver((t,h,d)=>glass(t-.457,h,d))
      for(const s of [-.847,-.025]) {
        b.rod(glass(s,.058,.013),glass(s+.376,.119,.013),.011,rubber,5)
        b.rod(glass(s+.174,.121,.018),glass(s+.72,.109,.018),.009,ink,5)
      }
      skin(b,[[.761,.094],[.826,.098]].map(([h,d])=>[glass(-d,h,.012),glass(d,h,.012)]),ink)
    }
    const bonnet=stations.filter(([z])=>sign*(z-lower[k])>=0).map(([z])=>z)
    skin(b,bonnet.map(z=>breadth.map(t=>[t*(w(z)-.062),belt(z)+.032*(1-t**4),z])),paint)
    // Wrap grille, lamps and rubbing strip around the bumper returns.
    const Z=sign*L, top=belt(Z)
    const lips=body(1,Z,rear ? sills+.046 : sills+.053)
    const nose=lips.map(([x,y],i)=>breadth.map(t=>[t*x,y+(i===7 ? .032*(1-t**4) : 0),Z]))
    skin(b,nose.slice(0,3),rubber)
    skin(b,nose.slice(2),paint)
    const rect=(x1,x2,y1,y2,d,c)=>{
      const p=(a,h)=>[a,h,sign*(L+d)]
      b.quad(p(x1,y1),p(x2,y1),p(x2,y2),p(x1,y2),c)
    }
    const lip=sills+.118
    if(!rear) {
      rect(-.599,.599,lip,lip+.117,.005,ink)
      for(const s of sides)
        rect(s*.467,s*.579,lip+.035,lip+.057,.008,steel)
      const y=top-(tall ? .242 : .179)
      const width=tall ? .412 : .375
      for(const [dz,pad,c] of [[.004,.014,tall ? rubber : steel],[.007,0,ink]]) {
        b.quad([-width-pad,y-pad,-L-dz],[width+pad,y-pad,-L-dz],
          [.396+pad,top-.012+pad,-L-dz],[-.396-pad,top-.012+pad,-L-dz],c)
      }
      if (!tall) {
        for(let j=0;j<4;j++)
          rect(-.373,.373,top-.048-.036*j,top-.038-.036*j,.011,j===0 ? steel : 0x39454b)
      } else {
        for(let j=-7;j<=7;j++)
          rect(j*.05-.006,j*.05+.006,y+.012,top-.024,.011,0x4a5155)
      }
      for (const s of sides) {
        b.quad([s*.49,lip,-L-.006],[s*.691,lip,-L-.006],
          [s*.717,top-.205,-L-.006],[s*.609,top-.214,-L-.006],rubber)
        rect(s*.606,s*.685,lip+.044,lip+.069,.012,bright)
      }
    } else {
      rect(-.739,.739,lip-.024,lip+.063,.004,rubber)
      rect(-.534,.534,lip-.011,lip+.035,.006,0x727f84)
      rect(-.763,.763,lip+.209,lip+.221,.006,shade)
      rect(-.501,.501,lip+.232,lip+.241,.005,ink)
      rect(-.646,.646,top-.035,top-.022,.006,tall ? ink : steel)
      for (const s of sides) {
        b.quad([s*.491,lip+.232,L+.007],[s*.506,lip+.232,L+.007],
          [s*.556,top-.005,L+.007],[s*.544,top-.005,L+.007],ink)
      }
      rect(-.295,.295,top-.225,top-.043,.006,shade)
      rect(-.125,.125,top-.079,top-.06,.009,ink)
      for(const s of sides)
        rect(s*.485,s*.692,lip+.119,lip+.153,.008,0x882328)
    }
    // Schematic plates with a blue country strip and broken glyphs.
    const y=rear ? top-.153 : lip+.157
    rect(-.277,.277,y-.063,y+.063,.013,ink)
    rect(-.26,.26,y-.055,y+.055,.015,0xd5dbd8)
    rect(.26*sign,.216*sign,y-.055,y+.055,.016,0x2c5487)
    for(let j=0;j<7;j++) {
      const x=sign*(.163-j*.055-(j>1 ? .024 : 0))
      rect(x-.014,x+.016,y-.034,y+.034,.017,0x31383a)
      const mask=0xd5dbd8, glyph=[.008,.013,.005,.006,.016,.005,.014][(j+index)%7]
      rect(x-.006,x+glyph,y+.004,y+.024,.018,mask)
      rect(x-(j%3 ? .006 : .014),x+.005,y-.023,y-.006,.018,mask)
    }
    for(const s of sides) {
      const corners=[
        [.393,0,-.137,-.036],[.622,0,-.177,-.028],[w(Z),0,-.126,-.018],
        [w(Z-sign*.05),.05,-.121,-.023],[w(Z-sign*.16),.16,-.103,-.026],
        [w(Z-sign*.266),.266,-.063,-.044]
      ]
      function lens(a,c,d,colour) {
        skin(b,corners.map(([x,dz,low,high],i)=>[a,c].map(f=>{
          const z=Z-sign*dz
          return [s*(x+(i>=2 ? .008+d : 0)),belt(z)+mix(low,high,f),i<3 ? Z+sign*(.009+d) : z]
        })),colour)
      }
      lens(0,1,0,rear ? 0x81212a : ink)
      if(rear) {
        brakeLamp(()=>lens(.139,.838,.005,0x9d2827))
        brakeLamp(()=>lens(.666,.812,.01,0xcb4036))
      } else {
        lens(.139,.838,.005,0x799097)
        lens(.666,.812,.01,0xdce8e5)
      }
      lens(.223,.368,.012,rear ? 0xb98d82 : 0xa4bbc4)
      if(!rear) {
        for(const t of [.467,.58]) {
          const x=t*s, y=top-.099
          b.rod([x,y,-L-.014],[x,y,-L-.027],.043,steel,9)
          b.rod([x,y,-L-.027],[x,y,-L-.03],.029,0xdbe2df,8)
        }
      }
    }
  }

  // Keep all moving vertices contiguous, with the pivot midway across the tread.
  for(const z of axles) for(const s of sides) {
    const start=b.xyz.length, face=s*(W-.037)
    wheel(b,face,z,radius,alternate)
    wheels.push({start,end:b.xyz.length,x:face-s*.107,z})
  }
  const detail=b.indices.length

  distanceModel()
  return {wheels,lamps,radius,detail}

  // Match the ends of the bonnet and glass to the close model so the
  // silhouette holds steady when switching index ranges.
  function distanceModel() {
    patch(W-.035,L-.105,.002,0x454e53)
    const cuts=[-L,-L+.17,...lower,L-.17,L]
    const bodyTop=(s,z)=>[s*(w(z)-.062),belt(z),z]
    for(const s of sides) {
      skin(b,cuts.map(z=>[[s*(w(z)-.041),sills,z],bodyTop(s,z)]),paint)
      for(let i=0;i<7;i++)
        b.quad(cap(s,i,0),cap(s,i+1,0),cap(s,i+1,1),cap(s,i,1),
          i===0||i===6 ? paint : i===2||i===4 ? ink : smoke[2])
      const z=s*L, k=s===1?7:0, y=belt(z)
      b.quad(bodyTop(-1,z),bodyTop(1,z),[w(z)-.041,sills,z],[-w(z)+.041,sills,z],paint)
      skin(b,[z,z-s*.17,lower[k]].map(t=>[bodyTop(-1,t),bodyTop(1,t)]),paint)
      skin(b,[0,1].map(h=>[-1,0,1].map(t=>h?roofPoint(upper[k],t):cap(t,k,0))),smoke[2])
      const face=(x1,x2,lo,hi)=>{
        const d=z+s*.019
        return [[x1,y+lo,d],[x2,y+lo,d],[x2,y+hi,d],[x1,y+hi,d]]
      }
      b.quad(...face(-.25,.25,-.285,-.182),bright)
      for(const side of sides) {
        const lens=face(side*.378,side*.74,-.16,-.039)
        if(s===1)brakeLamp(()=>b.quad(...lens,0x9d2827))
        else b.quad(...lens,bright)
      }
      for(const z of axles) {
        b.rod([s*(W-.251),radius,z],[s*(W-.017),radius,z],radius,rubber,8)
        const ring=[]
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4
          ring.push(s*(W-.007),radius+radius*.58*Math.sin(a),z+radius*.58*Math.cos(a))
        }
        b.mesh(ring,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7],steel)
      }
    }
    skin(b,upper.map(z=>[-1,0,1].map(t=>roofPoint(z,t))),paint)
  }
}
