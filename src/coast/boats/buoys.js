// Local line sockets are 55 cm below the float and 55 cm above the sinker.
// The bit of rope at each splice overlaps the moving line by a centimetre.
export const lines = {
  mooring: [0xb5a680, .011],
  dive: [0xe8bd48, .006],
  pot: [0x46887a, .006]
}
const zinc = 0x81837d, scale = 0x635448, navy = 0x233955, tar = 0x253134
const tau = 2 * Math.PI

// A surface of revolution. Adjacent colours share the same end profile.
function skin(b, colour, rows, n = 16) {
  const vertices = [], faces = []
  for (let j = 0; j < rows.length; j++) {
    const [y,r] = rows[j]
    for (let i = 0; i < n; i++) {
      const a = tau*i/n
      vertices.push(r*Math.sin(a),y,r*Math.cos(a))
      if (j) {
        const p = (j-1)*n+i, q = (j-1)*n+(i+1)%n
        faces.push(p,q,p+n, q,q+n,p+n)
      }
    }
  }
  b.mesh(vertices,faces,colour)
}

function link(b, y, rx, ry, r, col, across = false, n = 10) {
  const path = []
  for (let i = 0; i < n; i++) {
    const a = tau*i/n, dx = rx*Math.cos(a), h = y+ry*Math.sin(a)
    path.push(across ? [0,h,dx] : [dx,h,0])
  }
  b.line(path,r,col,5,true)
}

function splice(b, variant, y, dir, across) {
  const [c,r] = lines[variant]
  const point = (x,dy) => across ? [0,y+dy*dir*r,x*r] : [x*r,y+dy*dir*r,0]
  const neck = point(0,6)
  b.line([neck,point(-1.7,2.2),point(-1.4,.6),point(0,0),point(1.4,.6),
          point(1.7,2.2),point(.7,6),point(.6,8.5)],r,c,6)
  b.rod(neck, [0,.56*dir,0], r, c, 6)
  b.rod(point(.25,5.8),point(.25,7.4),1.6*r,tar,7)
}

function mooring(b) {
  // 50 cm PE float, slightly grimy below the mould seam.
  skin(b,0x945237,[[-.19,.02],[-.184,.128],[-.163,.192],[-.121,.229],[-.059,.247],[-.01,.25]],20)
  skin(b,0xae5730,[[-.01,.25],[.019,.25]],20)
  skin(b,0xe3562f,[[.019,.25],[.061,.25],[.065,.253],[.072,.253],[.076,.25],
        [.187,.249],[.23,.246],[.263,.237],[.299,.219],[.34,.186],[.37,.142],
        [.389,.094],[.4,.04],[.4,.012]],20)
  for (let i=0; i<20; i++) {
    const a=(i+.5)*tau/20, x=Math.sin(a), z=Math.cos(a)
    const y=.025+.012*Math.sin(i*7.8), w=.009+.007*Math.cos(i*9)
    const p=(dx,h)=>[x*.2475+z*dx,h,z*.2475-x*dx]
    b.tri(p(-w,y),p(w,y+.001),p(.3*w,y+.004),i%2?0xce5a32:0xb75836)
  }
  b.rod([0,.391,0],[0,.414,0],.048,0xbd492c,12,.038)
  b.rod([0,.412,0],[0,.452,0],.016,navy,8,.012)
  link(b,.507,.066,.066,.012,navy,false,18)
  b.rod([0,-.187,0],[0,-.209,0],.042,scale,10,.033)
  b.rod([0,-.208,0],[0,-.283,0],.011,zinc,7)
  b.rod([0,-.238,0],[0,-.274,0],.022,0x6e6961,8)
  link(b,-.306,.027,.035,.009,zinc)
  link(b,-.369,.02,.042,.008,scale,true)
  link(b,-.438,.019,.042,.008,0x746351)
  splice(b,'mooring',-.465,-1,true)
}

// Short pennant on fishing gear and the white/blue swallowtail on the dive float.
function flag(b, foot, top, width, height, dive, fabric) {
  b.rod([0,foot,0],[0,top+.01,0],.009,tar,7,.006)
  const start=b.xyz.length
  const point = (u,v) => [
    .006 + width*u,
    top - v*height - width*(dive ? .035 : .17)*u*u,
    width*u*(.066*Math.sin(u*9+v*1.4)-.09)
  ]
  for (let i=0; i<8; i++) {
    const u=i/8, v=(i+1)/8
    const colour = dive ? (i<4 ? 0xe9e9da : 0x164885) : fabric
    if (dive && i >= 6) {
      const edge = (t,side) => point(t,.5 + (side-.5)*(t-.75)*4)
      for (const side of [0,1]) {
        if (v === 1) b.tri(edge(u,side),point(u,side),point(v,side),colour)
        else b.quad(edge(u,side),point(u,side),point(v,side),edge(v,side),colour)
      }
    } else if (dive) {
      for (const side of [0,.5]) {
        b.quad(point(u,side),point(v,side),point(v,side+.5),point(u,side+.5),colour)
      }
    } else {
      const a=.4*u, c=.4*v
      b.quad(point(u,a),point(v,c),point(v,1-c),point(u,1-a),colour)
    }
  }
  b.cloth(start,0)
  for (const y of [top,top-height]) b.rod([0,y-.005,0],[0,y+.005,0],.011,0xcebfa3,7)
}

function pot(b,model) {
  skin(b,model ? 0x94503e : 0x978241,[[-.086,.013],[-.079,.072],[-.052,.104],[-.018,.118],[.012,.119]])
  skin(b,model ? 0xdc563e : 0xebb943,[[.012,.119],[.035,.12],[.039,.122],[.044,.122],[.046,.12],
        [.12,.12],[.139,.116],[.172,.086],[.183,.051],[.186,.012]])
  // Sun-bleached ownership strip with two rows of marker strokes.
  const label = (u,y) => [.12*Math.sin(u),y,.122-.024*Math.abs(Math.sin(u))]
  for (let i=-1; i<=0; i++) {
    const u=i*.39, v=u+.39
    b.quad(label(u,.058),label(v,.058),label(v,.114),label(u,.114),0xd9ceb3)
  }
  for (const y of [.074,.095]) {
    for (let i=-3; i<=3; i++) {
      const u=.1*i, v=u+.019+.007*Math.sin(i*7+y*67), h=y+.002*Math.cos(i*11+y*90)
      const p=(x,k) => [.12*Math.sin(x),k,.123-.024*Math.abs(Math.sin(x))]
      b.quad(p(u,h-.006),p(v,h-.006),p(v+.015,h+.006),p(u+.012,h+.006),0x534f42)
      const k=h+.005*Math.sign(Math.cos(i*7+y*67))
      b.quad(p(u+.004,k),p(v+.047,k),p(v+.043,k+.002),p(u,k+.002),0x534f42)
      if(i%2) b.quad(p(v+.02,h-.004),p(v+.04,h-.004),p(v+.04,h-.002),p(v+.02,h-.002),0x534f42)
    }
  }
  b.rod([0,.181,0],[0,.206,0],.023,tar,8,.014)
  if (model) flag(b,.201,.564,.22,.16,false,0xf7be36)
  else flag(b,.201,.51,.24,.14,false,0xe44820)
  b.rod([0,-.08,0],[0,-.166,0],.012,zinc,7)
  b.rod([0,-.09,0],[0,-.144,0],.038,0x515551,10,.032)
  link(b,-.18,.015,.019,.005,zinc)
  splice(b,'pot',-.193,-1,true)
}

function diver(b) {
  // Longitudinal weld, harness bands and bridle of a torpedo float.
  b.at([0,.055,0],[Math.PI/2,0,0],()=>{
    for (const s of [-1,1]) {
      const end = [[.497,.115],[.58,.113],[.7,.096],[.799,.06],[.838,.032],[.85,.002]]
      skin(b,0xf45b26,s<0 ? end.map(([u,r])=>[-u,r]).reverse() : end)
      b.rod([0,s*.846,0],[0,s*.85,0],.006,0xde4f23,6,.002)
      const z=s*.471
      skin(b,tar,[[z-.026,.115],[z-.024,.118],[z+.024,.118],[z+.026,.115]])
      skin(b,0xdee0ce,[[z-.009,.119],[z+.009,.119]])
    }
    skin(b,0xec5023,[[-.445,.115],[.445,.115]])
  })
  for (const s of [-1,1]) {
    b.rod([s*.114,.055,-.58],[s*.114,.055,.58],.003,0xb34225,5)
    b.line([[s*.107,.079,-.47],[s*.153,.105,-.38],[s*.151,.117,-.28],
      [s*.15,.111,-.19],[s*.108,.078,-.12]],.009,tar,6)
    b.rod([s*.093,.076,-.12],[s*.114,.081,-.12],.023,0xae3d27,8)
    linkAtStrap(b,s*.47)
  }
  b.rod([0,.16,0],[0,.184,0],.041,tar,10,.028)
  flag(b,.18,.49,.30,.2,true)
  b.rod([0,.157,.32],[0,.182,.32],.017,0x993c29,8,.012)
  b.rod([0,.18,.32],[0,.191,.32],.015,tar,8)
  link(b,-.332,.019,.024,.005,zinc)
  splice(b,'dive',-.351,-1,true)
}

function linkAtStrap(b,z) {
  b.at([0,0,z],[0,0,0],()=>link(b,-.067,.022,.019,.006,tar))
  b.line([[0,-.097,.949*z],[0,-.084,1.008*z],[0,-.073,z],[0,-.076,.971*z],
    [0,-.101,.937*z],[0,-.217,.49*z],[0,-.312,0]],.005,lines.dive[0])
  b.rod([0,-.104,.932*z],[0,-.111,.906*z],.007,tar,5)
}

export function buoys(b, variant, model=0) {
  if (variant === 'mooring') mooring(b)
  else if (variant === 'pot') pot(b,model)
  else diver(b)
}

export function weight(b,variant) {
  const heavy = variant === 'mooring'
  const r = heavy ? .395 : .15, h = heavy ? .233 : .129
  const at = (i,y,s) => {
    const a = tau*i/12
    return [Math.cos(a)*r*s,y,Math.sin(a)*r*s]
  }
  for (let i=0;i<12;i++) {
    const j=i+1, a=at(i,h-.024,.84), c=at(j,h-.024,.84)
    b.quad(at(i,-.099,1),a,c,at(j,-.099,1),[0x65604e,0x696455,0x5c5a4d,0x666354,0x686353][i%5])
    b.quad(a,at(i,h,.78),at(j,h,.78),c,0x81806d)
    b.tri(at(j,h,.78),at(i,h,.78),[0,h,0],0x777766)
    b.tri(at(i,-.099,1),at(j,-.099,1),[0,-.099,0],0x484539)
    const p=at(i,h,.67-.17*Math.sin(i*12.3)), size=r*(.03+.024*Math.cos(i*7))
    b.ball(p,[size,.63*size,size],i%2?0x898876:0x5b6148,5,3)
  }
  if (heavy) {
    link(b,h+.039,.068,.068,.014,scale,false,14)
    link(b,h+.128,.018,.042,.008,0x65503b,true)
    link(b,h+.196,.02,.042,.008,0x6d5742)
    splice(b,variant,.456,1,true)
  } else {
    link(b,h+.013,.03,.03,.008,scale,false,12)
    link(b,h+.066,.015,.036,.006,zinc,true)
    splice(b,variant,h+.093,1,false)
  }
}
