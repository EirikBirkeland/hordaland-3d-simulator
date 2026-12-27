import * as T from '../../vendor/three/three.module.js'

export const ids = ['harbour-crab', 'long-clawed-porcelain-crab']

const { PI, sin, cos, abs, floor, exp, sqrt } = Math
const V = (x,y,z) => new T.Vector3(x,y,z)
const lerp = (a,b,t) => a+(b-a)*t
const limit = v => Math.max(0, Math.min(1,v))
const smooth = t => t*t*(3-2*t)
const bell = t => exp(-t*t)
const gauss = (x,z,u,v,w,h=w) => bell((x-u)/w)*bell((z-v)/h)
function hash(i,j) {
  const f = 37893.41*sin(179.637*i+68.91*j)
  return f-floor(f)
}
function noise(x,z,s) {
  x*=s
  z*=s
  const i=floor(x), j=floor(z), a=smooth(x-i), b=smooth(z-j)
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)
}

// Coordinates in carapace widths. The shell and appendages share an indexed
// ring builder. A single vertex at each pole avoids pinched, zero-area faces.
export function build(id, detail='high') {
  const porcelain = id===ids[1], size = porcelain ? .0085 : .051
  const master = detail==='master', high=master || detail==='high', low=detail==='low'
  const lod = (l,m,h,s) => master ? s : high ? h : low ? l : m
  const pos=[], col=[], index=[]
  const rust = porcelain ? 0x8e301d : 0x743e36
  const tan = porcelain ? 0xda7840 : 0xb17552
  const pearl = porcelain ? 0xffedc5 : 0xe1ccb1
  const ventral = porcelain ? 0xf0b479 : 0xd99666
  const joint = porcelain ? 0x65211a : 0x4b302a
  const cream = 0xffe0a3
  const black = 0x190f12
  const shades = new Map()
  const color = v => {
    if (v.isColor) return v
    if (!shades.has(v)) shades.set(v,new T.Color(v))
    return shades.get(v)
  }
  const mix = (a,b,f) => color(a).clone().lerp(color(b),limit(f))
  function point(v,c,gain=1) {
    pos.push(v.x*size,v.y*size,v.z*size)
    const {r,g,b} = color(c)
    col.push(limit(gain*r),limit(gain*g),limit(gain*b))
    return pos.length/3-1
  }
  function bridge(a,b) {
    const n=Math.max(a.length,b.length)
    for (let i=0;i<n;i++) {
      const j=(i+1)%n
      if (a.length>1) index.push(a[i],a[j],b[i%b.length])
      if (b.length>1) index.push(a[j%a.length],b[j],b[i])
    }
    return b
  }
  const ring = (n,f) => Array.from({length:n},(_,i)=>f(2*PI*i/n,i))
  let seed=porcelain ? 19751 : 37607
  const rand = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296

  // Each section is [centre, upper radius, transverse radius, pigment].
  // Project the reference direction onto each local tangent plane.
  const Y=V(0,1,0), Z=V(0,0,1), X=V(1,0,0)
  function sweep(rows,n,up=Y,paint) {
    let last, normal=up
    for (let i=0;i<rows.length;i++) {
      const [o,h,w,c]=rows[i]
      const axis=rows[Math.min(rows.length-1,i+1)][0].clone()
        .sub(rows[Math.max(0,i-1)][0]).normalize()
      if (abs(normal.dot(axis))>.999) normal=abs(axis.dot(Z))<.9 ? Z : X
      const side=axis.clone().cross(normal).normalize()
      normal=side.clone().cross(axis).normalize()
      const next=h ? ring(n,(a,k)=>{
        const d=normal.clone().multiplyScalar(h*cos(a)).addScaledVector(side,w*sin(a))
        if (paint) return paint(o,d,a,i,k,c)
        return point(o.clone().add(d),c,1+.1*cos(a))
      }) : [point(o,c)]
      last=last ? bridge(last,next) : next
    }
  }
  function pebble(o,rx,ry,rz,c,n=lod(4,6,8,12),m=lod(2,3,5,7),paint) {
    const rows=[]
    for(let i=0;i<=m;i++) {
      const a=PI*i/m, f=i===m?0:sin(a)
      rows.push([o.clone().addScaledVector(X,-rx*cos(a)),ry*f,rz*f,c])
    }
    sweep(rows,n,Y,paint)
  }
  function spur(p,q,r,c0,c1=cream,n=4) {
    sweep([[p,r,r,c0],[q,0,0,c1]],n)
  }

  // Orbital notches, frontal lobes and five outward-directed marginal
  // teeth on the swimming crab. The porcelain crab has a rounded branchial rim.
  const outline = porcelain ? [
    [.482,0],[.468,.047],[.425,.092],[.447,.135],[.392,.167],[.372,.211],
    [.377,.26],[.332,.276],[.317,.323],[.253,.369],[.19,.436],[.08,.483],[-.043,.5],
    [-.18,.48],[-.319,.425],[-.411,.336],[-.456,.22],[-.469,.094],[-.475,0]
  ] : [
    [.407,0],[.373,.046],[.398,.092],[.382,.12],[.348,.146],[.313,.185],
    [.303,.232],[.348,.285],[.282,.31],[.271,.331],[.288,.366],[.214,.369],
    [.2,.39],[.21,.425],[.14,.416],[.117,.43],[.123,.461],[.055,.447],
    [.02,.47],[.014,.5],[-.053,.461],[-.138,.41],[-.253,.345],[-.338,.281],
    [-.375,.233],[-.39,.164],[-.394,0]
  ]
  const edge=[]
  for(let i=0;i<outline.length-1;i++) {
    const a=outline[Math.max(0,i-1)],b=outline[i],c=outline[i+1],d=outline[Math.min(i+2,outline.length-1)]
    const steps=high ? Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*(master?96:23)) : 1
    const tension=porcelain || i<6 || i>19 ? .48 : .12
    for(let j=0;j<steps;j++) {
      const t=j/steps
      edge.push(b.map((v,k)=>lerp(v,c[k],smooth(t))+tension*t*(1-t)*((1-t)*(c[k]-a[k])-t*(d[k]-v))))
    }
  }
  edge.push(outline.at(-1))
  const boundary=low ? edge.filter((_,i)=>i%3===0 || i===edge.length-1)
    : !high && !porcelain ? edge.filter((_,i)=>![2,4,6,9,12,15,18,22,24].includes(i)) : edge
  const contour=boundary.concat(boundary.slice(1,-1).reverse().map(([x,z])=>[x,-z]))
  const rimY=porcelain?.318:.337
  const topHeight=porcelain?.175:.106
  const halfLength=porcelain?.49:.395

  // Crescent grooves around the gastric and cardiac lobes. Fine relief is
  // sampled from the same coordinates as the cuticle colour and setal rows.
  const ripple=(x,z)=>x+.20*z*z+.004*sin(28*z+16*x)+.002*sin(62*z-11*x)
  // Two broken arcs of irregular blue-white spots, with the largest
  // mark toward the middle of each branchial region.
  const spots=[[.064,.123,.014],[.083,.153,.023],[.11,.203,.009],[.125,.245,.012],
    [.128,.281,.019],[.119,.317,.011],[.103,.346,.009],[.093,.368,.013]]
  function arcSpots(x,u,z,grain) {
    if(x<-.02 || x>.21) return 0
    let opacity=0
    for(const [a,b,w] of spots) {
      const shift=.005*sin(19*z+8*x)
      const rad=w*(master?.84:1.41)*(.83+.36*grain)
      opacity+=gauss(x,u,a+shift,b-shift,rad,1.13*rad)
    }
    return smooth(limit(opacity*1.54))
  }
  function dorsal(x,z,r) {
    const u=abs(z), v=x/halfLength
    const a=noise(x,u,10), b=noise(x,z,33), d=noise(x,z,122)
    const groove=bell((u-.115-.09*sin(v*4+.6)-.045*v)/.016)*bell((v-.23)/.64)
       +.76*gauss(v,u,-.28,.142,.05,.077)+gauss(v,u,.53,.225,.07,.055)
       +.68*gauss(v,u,.634,0,.219,.012)+.5*gauss(v,u,-.58,.092,.103,.014)
       +.72*bell((v+.115+1.21*u*u)/.051)*bell((u-.295)/.121)
    const lobes=gauss(v,u,.31,.102,.38,.104)+gauss(v,u,-.37,.005,.24,.109)
      +.74*gauss(v,u,-.14,.31,.41,.106)
    const line=porcelain
      ? bell((r-.77)/.21)*smooth(limit((u-.195)*6))*cos(2*PI*(x-.29*u+.007*b)/.026)
      : Math.pow(.5+.5*cos(2*PI*ripple(x,z)/.037),5) * (.8-.36*v)*(.16+.84*b)
    const relief=.014*lobes-.011*groove+(master?(porcelain?.00086:.0045)*line+.002*b+.002*d-.002:0)
    const y=rimY+topHeight*Math.pow(1-r*r,porcelain?.65:.56)+.043*x+relief*(1-r**10)
    let c
    if (porcelain) {
      const pigment=noise(x+.21,z-.12,16)
      const patch=.48*noise(x+.19+.087*z,u+.72-.22*z,6)+.21*a+.17*b+.16*d
        +.18*gauss(x,u,.24,.147,.1)+.077*gauss(x,u,-.218,.31,.084)
        +.137*gauss(x,z,-.067,.317,.103)
      c=mix(rust,tan,.17+.34*a+.22*b+.32*d-.09*groove)
      c=mix(c,0xa13924,.77*smooth(limit((pigment+.38*d-.83)*4)))
      c=mix(c,ventral,.18+.14*line+.55*gauss(x,u,.365,.075,.118))
      c=mix(c,pearl,.71*smooth(limit((patch-.688)*9)))
    } else {
      const mottling=.47*a+.29*b+.24*noise(x+.06,z+.1,19)
      const lip=gauss(v,u,.925,0,.28,.113)
      c=mix(0x4e3531,0xb57352,.04+.98*mottling+.23*d-.24*groove-.145*v)
      c=mix(c,0x685253,.65*bell((mottling-.424)/.12))
      c=mix(c,0xd1996b,.145*line+.235*limit((d-.66)*4)+lip*.67)
      c=mix(c,0xeca568,.64*gauss(v,u,.41,0,.06,.027))
      c=mix(c,0xc6d2df,(.68+.28*b)*arcSpots(x,u,z,d))
    }
    c=mix(c,ventral,.51*r**18)
    // The creases hold more red-brown pigment. The outer edge has a
    // thin pale seam where the dorsal and ventral plates meet.
    if(master) {
      c=mix(c,joint,.33*bell((r-.974)/.011))
      c=mix(c,pearl,.35*bell((r-.996)/.004))
    }
    return [V(x,y,z),c,master?.65+.53*d+.17*a-.23*groove:.91+.14*a-.13*groove]
  }
  let prev=[point(...dorsal(0,0,0))]
  const slices=lod(2,3,21,85)
  for(let j=1;j<=slices;j++) {
    const t=j/slices
    const r=master ? t*(.83+t*(1.34-1.17*t)) : sin(PI*.5*t)
    prev=bridge(prev,contour.map(([x,z])=>{
      // Keep the teeth close to the margin, without projecting ribs over the back.
      const smoothR=1/Math.hypot(x/halfLength,z/.49)
      const scale=r*lerp(smoothR,1,smoothR>1 ? r**3 : r**7)
      return point(...dorsal(x*scale,z*scale,r))
    }))
  }
  const underside = low ? [[.78,.175,ventral]] :
    [[.99,rimY-.021,rust],[.91,.245,joint],[.76,.169,ventral],[.48,.134,pearl]]
  for (const [r,y,c] of underside) {
    prev=bridge(prev,contour.map(([x,z])=>{
      const scale=lerp(r/Math.hypot(x/halfLength,z/.49),r,r**10)
      return point(V(x*scale,y+.043*x*r,z*scale),c,.74+.22*noise(x,z,28))
    }))
  }
  bridge(prev,[point(V(0,.132,0),ventral)])
  if(master && !porcelain) {
    // Short backward-leaning hairs trace broken transverse crests.
    for(let row=-8;row<=6;row++) {
      for(let i=-58;i<=58;i++) {
        const z=(i+rand()*.38)*.0073
        let x=row*.037
        for(let j=0;j<3;j++) x+=row*.037-ripple(x,z)
        const r=Math.hypot(x/halfLength,z/.49)
        if (r>.76 || rand()<.29+row*.041 || noise(x,z,22)<.37) continue
        const [p,c]=dorsal(x,z,r)
        p.y-=.005
        const len=(.009+rand()*.008)*(1-.035*row)
        spur(p,p.clone().add(V(-len,len*.79,.004*(rand()-.5))),.0019,c,0xae8052,3)
      }
    }
  }
  if(master) {
    // Sternal plates and the infolded abdomen on the underside.
    const armour=(o,v,a,i,k,c)=>{
      const p=o.clone().add(v)
      const stipple=noise(p.x,p.z,63), edge=smooth(limit((abs(sin(a))-.45)*2))
      const blotch=noise(p.x,p.z,14)
      return point(p,mix(c,tan,.23*blotch),.62+.22*stipple+.19*blotch-.22*edge)
    }
    for(let i=0;i<6;i++) {
      const x=halfLength*(-.814+.231*i)
      const y=.136+.052*bell((i+.2)/.92)
      for(const s of [-1,1]) {
        const sternum=V(x*.89,y+.013,s*.153)
        pebble(sternum,.064,.04,.148,ventral,18,13,armour)
        const width=(porcelain?.198:.129)*(1-.107*i)
        for(let j=0;j<9;j++) {
          const root=V(x+(j-4)*.007,y-.025,s*width*.87)
          spur(root,root.clone().add(V(.011,-.011,.024*s)),.0014,ventral,pearl)
        }
      }
      pebble(V(x,y-.027,0),halfLength*.161,.031,(porcelain?.198:.129)*(1-.107*i),
        i%2?0xf4d3a8:0xebc392,24,15,armour)
    }
  }

  // Armoured leg segments have a narrow basal tendon, rounded lateral
  // crests and a calcified distal lip with a dark articulated seam.
  function segment(a,b,h,w,end=1,bend=0,kind='leg',up=Y) {
    const palm=kind==='palm', arm=palm || kind==='wrist'
    const blade=kind==='paddle', ankle=kind==='propodus', toe=kind==='toe'
    const r=lod(2,3,arm||blade?9:5,arm?45:blade?37:18)
    const n=lod(3,4,arm||blade?10:7,arm?32:blade?28:16)
    const axis=b.clone().sub(a).normalize()
    const top=axis.clone().cross(up).cross(axis).normalize()
    const lateral=axis.clone().cross(top).normalize()
    const centre=t=>a.clone().lerp(b,t).addScaledVector(top,4*t*(1-t)*bend)
    const radius=t=>{
      if(toe) return (.87+.22*sin(PI*t))*Math.pow(1-t,.63)
      if(blade) return sqrt((1-t)*(.16+3.66*t))*(.94+.17*t)
      if(ankle) return .52+.42*sin(PI*t*.85)+.13*t
      if(palm) return (.54+.49*Math.pow(sin(PI*t),.68)+.24*t)*lerp(1,end,t)
      if(arm) return .6+.35*Math.pow(sin(PI*t),.65)+.18*t+.13*bell((t-.75)/.15)
      const body=.78+.16*sin(PI*t)+.14*bell((t-.865)/.108)
      const cuff=.131*bell((t-.083)/.092)+.072*bell((t-.954)/.04)
      return (body+cuff)*lerp(1,end,t)*(.88+.12*smooth(limit(9*t)))
    }
    const pad=Math.min(h,w)*.46
    const rows=[[a.clone().addScaledVector(axis,-pad),0,0,joint]]
    const ts=[]
    for(let i=0;i<r;i++) {
      const t=toe ? i/r : blade ? .5-.5*cos(PI*i/r) : i/(r-1)
      const f=radius(t)
      const depth=blade ? .94-.57*t : palm ? 1-.19*t : 1
      rows.push([centre(t),h*f*depth,w*f,tan])
      ts.push(t)
    }
    rows.push([toe || blade ? b : b.clone().addScaledVector(axis,pad*end),0,0,
      toe?0x7a4027:blade?0xe6b473:joint])
    const firstRing=pos.length/3+1
    sweep(rows,n,up,(o,v,theta,i,k)=>{
      const t=ts[i-1], u=cos(theta), q=sin(theta)
      const p=o.clone().add(v)
      const freckles=noise(p.x+.4*p.y,p.z+1.1*p.y,arm?33:55)
      const grain=master?noise(p.x-.88*p.y,p.z+.76*p.y,arm?67:122):.5
      // Sample the long claw along its own axis. Projection along the
      // body axis otherwise turns the patches into stripes on its sides.
      const vermilion=arm ? noise(12*t+1.67*q+a.x*5,3*u+.93*q+a.z*7,1)
        : noise(p.x-.6*p.y,p.z+.27*p.y,22)
      const ridge=bell((u-.56)/.117)+.78*bell((u+.52)/.117)
      const stripe=bell((t-.81)/.072)+.71*bell((t-.14)/.057)
      const upper=v.y/Math.max(.001,Math.max(w,h)*radius(t))
      const flecks=smooth(limit((.29*grain+.54*freckles+.36*vermilion-.786)*5.1))
      const seam=bell((t-.948)/.04)+bell((t-.061)/.035)
      let c=mix(rust,tan,.28+.38*freckles+.38*vermilion)
      if (porcelain) {
        c=mix(c,ventral,.19+.17*stripe+.24*limit(-upper))
        const red=arm ? smooth(limit((.43*freckles+.77*vermilion+.21*grain-.725)*4.1)) : flecks
        c=mix(c,0x922717,.91*red+.31*ridge*vermilion+.32*seam)
        c=mix(c,pearl,.51*smooth(limit((.29*stripe+.34*freckles+.53*vermilion-.814)*6.1)))
      } else {
        c=mix(c,0x77504a,.38*upper+.32*seam)
        c=mix(c,ventral,.23*stripe+.29*ridge+.46*flecks)
        if(arm) {
          c=mix(c,0xd1b5a1,.43*ridge+.25*t+.28*grain**4)
          c=mix(c,0x703b34,.63*smooth(limit((.56*vermilion+.44*grain-.65)*5)))
        }
        if(ankle) c=mix(c,0xd9ab87,.58*abs(u)**3)
      }
      c=mix(c,pearl,.21*limit((grain-.78)*5))
      c=mix(c,pearl,(porcelain?.52:.68)*limit(.08-1.26*upper))
      if (blade) {
        // An ivory cutting edge, amber border and dark distal violet lens.
        const border=Math.max(abs(q),t*2-1)
        const lens=gauss(t,q,.53,.01,.268,.73)
        c=mix(0xb46743,0x452e52,smooth(limit((t-.03)*3.3+.055*vermilion)))
        c=mix(c,0x989ccd,.87*lens+.13*grain)
        c=mix(c,0x381e32,.65*bell((border-.793)/.159)*limit(t*2))
        c=mix(c,0xda8d49,smooth(limit((border-.822)*7.8)))
        c=mix(c,0xf3c991,smooth(limit((border-.939)*16)))
      } else if(toe) {
        c=mix(c,cream,.45*t+.44*ridge)
        c=mix(c,porcelain?0xe3b682:0xc7572d,smooth(limit((t-.28)*2.8)))
        c=mix(c,0x7a4027,smooth(limit((t-.8)*5)))
      } else if(!low) c=mix(c,joint,(palm?.34:.72)*bell((t-1)/.042)+.47*bell(t/.034))
      const keel=blade ? .18*bell(q/.144)+.43*bell((abs(q)-.915)/.084)
        : arm ? (porcelain?.049:.135)*ridge+.07*abs(u)**8 : .09*ridge
      const bump=keel+.053*seam+.027*(freckles-.5)+.026*(grain-.5)
        +(arm?.045*(vermilion-.5)+.022*flecks:0)
      const occlusion=1-.32*bell(Math.hypot(p.x,p.z)/.48)
      return point(o.clone().addScaledVector(v,1+bump),c,
        occlusion*(.69+.19*freckles+.17*vermilion+.21*grain+.094*upper))
    })
    if (!master) return
    // Interpolate the swept surface itself. The changing inclination of
    // each joint otherwise leaves the tips of the crests free of the shell.
    function surface(t,azimuth) {
      const row=blade ? Math.acos(1-2*t)*r/PI : t*(toe?r:r-1)
      const u=Math.min(floor(row),r-2), k=(n+Math.round(n*azimuth/(2*PI)))%n
      const at=i=>V().fromArray(pos,3*(firstRing+n*i+k)).multiplyScalar(1/size)
      return at(u).lerp(at(u+1),limit(row-u))
    }
    // A broken crest of granules along each cheliped. Fine tapered setae
    // fringe the last joints, with a longer comb on the swimming blade.
    for (const s of [-1,1]) {
      if(arm && !porcelain) {
        for(let j=0;j<19;j++) {
          const t=.07+.047*j
          const p=surface(t,s*.984).lerp(centre(t),.02)
          const rad=.004+rand()*.0047
          pebble(p,rad,rad,rad,rand()>.5?pearl:ventral,5,3)
        }
      }
      const bristles=blade?64:toe?27:arm?7:porcelain?10:17
      for (let j=0;j<bristles;j++) {
        const t=.06+.88*(j+rand()*.6)/bristles
        if (rand()<.16) continue
        const p=surface(t,s*PI/2).lerp(centre(t),.056)
        const length=(.014+rand()*.022)*(blade?1.28:toe?.64:arm?.57:.84)
        const q=p.clone().addScaledVector(lateral,s*length*.74)
          .addScaledVector(top,length*(rand()-.3)*.62).addScaledVector(axis,length*.81)
        q.y=Math.max(.002,q.y)
        spur(p,q,.0015,tan,blade?0xecbd80:cream,3)
      }
    }
  }

  function legs(s) {
    const p=(x,y,z)=>V(x,y,s*z)
    const layout=porcelain ? [
      [[.106,.215,.323],[.141,.216,.485],[.208,.437,.84],[.38,.31,.984],[.489,.114,1.04],[.581,0,1.061]],
      [[-.078,.215,.331],[-.092,.223,.495],[-.13,.462,.854],[-.034,.348,1.063],[.106,.117,1.129],[.185,0,1.143]],
      [[-.23,.209,.262],[-.341,.214,.444],[-.539,.398,.742],[-.557,.316,.948],[-.481,.114,1.066],[-.412,0,1.095]]
    ] : [
      [[.079,.219,.292],[.082,.204,.447],[.092,.426,.831],[.237,.338,1.002],[.445,.149,1.084],[.647,0,1.112]],
      [[-.043,.215,.297],[-.09,.201,.442],[-.164,.422,.83],[-.111,.354,1.037],[-.004,.154,1.242],[.149,0,1.326]],
      [[-.157,.221,.273],[-.231,.204,.404],[-.483,.399,.75],[-.502,.337,.949],[-.485,.165,1.173],[-.427,0,1.384]]
    ]
    layout.forEach((path,i)=>{
      // Slightly stagger the stance on the two sides while retaining contact.
      const pts=path.map(([x,y,z],j)=>p(x+s*(i===1?.081:-.05)*(j/5)**2,y,z+s*.041*sin(i*2+j*.53)*j/5))
      const [a,b,c,d,e,f]=pts
      const bulk=porcelain?1.24:1
      if (!low) segment(a,b,.059*bulk,.047*bulk,.89)
      segment(low?a:b,c,.055*bulk,.034*bulk,1.04,.022)
      segment(c,d,.049*bulk,.037*bulk,.79,.017)
      segment(d,e,.039*bulk,.031*bulk,.71,.01)
      segment(e,f,.027*bulk,.021*bulk,0,.013,'toe')
      if(master) {
        for (let j=1;j<=4;j++) {
          const r=[0,.044,.04,.032,.021][j]*bulk
          pebble(pts[j],r*.89,r*.96,r*.89,j%2===0?rust:ventral)
        }
        for (let j=0;j<5;j++) {
          const tip=e.clone().lerp(f,.12+j*.12)
          spur(tip,tip.clone().add(p(-.009,-.027,-.012)),.005,rust,joint,5)
        }
      }
    })
    if(porcelain) {
      if(!master) return
      // The tiny fifth pair folds back into the branchial recesses.
      const path=[p(-.26,.177,.199),p(-.397,.183,.288),p(-.365,.219,.358),p(-.247,.273,.414)]
      sweep(path.map((v,i)=>[v,.021-i*.002,.017-i*.002,i%2?ventral:tan]),8)
      for(let j=-1;j<=1;j+=2) spur(path[3],p(-.19,.28+j*.009,.433),.009,tan,pearl,6)
      return
    }
    const a=p(-.229,.211,.19), b=p(-.343,.217,.32), c=p(-.501,.314,.457)
    const d=p(-.637,.25,.508),e=p(-.739,.16,.638+s*.052),f=p(-.896,.149,.901+s*.103)
    if (!low) segment(a,b,.062,.057,.87)
    segment(low?a:b,c,.065,.057,.9,.016)
    segment(c,d,.043,.062,.94,.013)
    segment(d,e,.038,.102,1.09,.012,'propodus')
    segment(e,f,.018,.087,0,.014,'paddle',V(-.17,1,.18*s))
    if(master) for (const v of [b,c,d,e]) pebble(v,.043,.034,.043,ventral)
  }

  function cheliped(s) {
    const p=(x,y,z)=>V(x,y,s*z)
    const a=p(porcelain?.24:.205,.224,.213)
    const b=porcelain?p(.316,.242,.439):p(.238,.223,.369)
    const c=porcelain?p(.329,.275,.724):p(.289,.28,.666)
    const d=porcelain?p(.808+s*.02,.267,.903-s*.056):p(.525+s*.037,.291,.718+s*.031)
    const e=porcelain?p(1.312+s*.082,.223,.656-s*.071):p(.636+s*.031,.227,.451+s*.015)
    const scale=porcelain ? 1+s*.158 : 1
    const h=(porcelain?.148:.106)*scale, w=(porcelain?.105:.077)*scale
    // On Pisidia, the flatter grip is turned inwards. On Polybius the
    // mobile finger closes mainly downwards.
    const up=porcelain?p(-.443,.43,-.924):p(-.343,1,-.163)
    const axis=e.clone().sub(d).normalize()
    const normal=axis.clone().cross(up).cross(axis).normalize()
    const cross=axis.clone().cross(normal).normalize()
    if (!low) segment(a,b,.085,.076,.87)
    segment(low?a:b,c,.071*scale,.075*scale,1.12,.013)
    segment(c,d,(porcelain?.112:.089)*scale,(porcelain?.114:.09)*scale,1.02,.014,'wrist')
    segment(d,e,h,w,1.02,porcelain?-.022:-.006,'palm',up)
    if (master) {
      for (const v of [b,c,d]) pebble(v,.061*scale,.068*scale,.061*scale,rust,14,9,
        (o,v,a,i,k,c)=>point(o.clone().add(v),mix(c,ventral,.28+.18*hash(i,k)-v.y)))
      // A single broad carpal lobe in Pisidia, a sharper projecting
      // inner corner on the swimming crab.
      const wristNormal=d.clone().sub(c).normalize().cross(Y).multiplyScalar(-s)
      const o=c.clone().lerp(d,porcelain?.46:.58).addScaledVector(wristNormal,.07*scale)
      const q=o.clone().addScaledVector(wristNormal,(porcelain?.079:.104)*scale)
        .add(p(porcelain?.035:.057,.017,0))
      sweep([[o,.062,.067,rust],[o.clone().lerp(q,.52),.038,.037,tan],
        [o.clone().lerp(q,.85),porcelain?.02:.012,porcelain?.022:.012,ventral],
        [q,0,0,pearl]],14)
      if(!porcelain) {
        const outer=d.clone().lerp(e,.18).addScaledVector(normal,.084)
        spur(outer,outer.clone().addScaledVector(normal,.061).addScaledVector(axis,.058),.03,tan,pearl,11)
      }
      pebble(e.clone().addScaledVector(normal,.036),.038,.044,.043,rust)
    }
    for(const mobile of [false,true]) {
      const direction=mobile?1:-1
      const aperture=porcelain ? (s===1?.019:.077) : (s===1?.061:.096)
      const length=(porcelain?.364:.294)*(mobile?.996:1.015)*scale
      const jaw=t=>{
        const wear=(mobile?.44:.48)*h*(1-t)**.77*(.76+.24*smooth(limit(6.4*t)))
        const arch=mobile ? .036*sin(PI*t*.94) : .007*sin(PI*t)
        const offset=direction*(wear+arch+aperture*t*(mobile?.76:.24))-.024*t
        return e.clone().addScaledVector(axis,t*length-(mobile?.043:.099)*(1-t))
          .addScaledVector(normal,offset).addScaledVector(cross,s*.013*sin(PI*t))
      }
      const radius=t=>h*(mobile?.446:.527)*(1-.73*t)*(1-.6*t**7)*(.67+.33*smooth(limit(t*6.4)))
      const rows=[[jaw(0).addScaledVector(axis,-.027),0,0,tan]]
      const n=lod(3,4,8,20), m=lod(2,3,7,30)
      for(let j=0;j<m;j++) {
        const t=j/m,r=radius(t)
        const c=mobile ? mix(porcelain?tan:0xad6644,porcelain?0x9e281a:0xbd4817,smooth(limit(t*1.84)))
          : mix(tan,pearl,smooth(limit((t-.04)*1.41)))
        rows.push([jaw(t),r,r*(1.01+.55*(1-t)**3),c])
      }
      rows.push([jaw(1),0,0,mobile?0xe4a356:cream])
      sweep(rows,n,normal,(o,v,a,i,k,c)=>{
        const t=(i-1)/m
        const f=noise(o.x+v.x+.5*o.y,o.z+v.z+v.y,49)
        const ridges=bell((abs(sin(a))-.843)/.087)
        const cut=limit(-direction*cos(a))**3
        const tooth=mix(c,rust,.64*bell((t-.21)/.24)*f+.33*bell((f-.8)/.136))
        const enamel=mix(tooth,pearl,.54*cut+.115*ridges+.32*t**7)
        return point(o.clone().addScaledVector(v,1+.08*ridges),enamel,.79+.29*f)
      })
      if(master) {
        const count=porcelain?13:10
        for(let j=0;j<count;j++) {
          const t=.225+.676*(j+(mobile?.44:0))/count
          const r=radius(t)
          const o=jaw(t).addScaledVector(normal,direction*-.83*r)
          const depth=(porcelain?.007:.011)*(.85+rand()*.52)*(1.48-t)
          const tip=o.clone().addScaledVector(normal,-direction*depth).addScaledVector(axis,.004)
          const tooth=(.012+.005*rand())*(1.39-t)
          sweep([[o,tooth,tooth*1.08,ventral],[o.clone().lerp(tip,.72),tooth*.64,tooth*.77,cream],[tip,0,0,pearl]],7,axis)
          const bristle=jaw(t).addScaledVector(cross,.83*r*s)
          spur(bristle,bristle.clone().addScaledVector(axis,.021).addScaledVector(cross,.022*s),.0016,tan,cream)
        }
        if(mobile) for(const j of [-1,1]) {
          const pin=jaw(.117).addScaledVector(cross,j*h*.49)
          pebble(pin,.021,.019,.022,tan,12,6)
          pebble(pin.clone().addScaledVector(cross,.012*j),.011,.009,.01,rust,9,6)
        }
      }
    }
  }

  function head(s) {
    const p=(x,y,z)=>V(x,y,z*s)
    const mouthPlate=(o,v,a,i,k,c)=>{
      const m=o.clone().add(v)
      const grain=noise(m.x-.42*m.y,m.z+.72*m.y,107)
      const ridge=bell((v.z*s-.014)/.007)+.85*bell((v.z*s+.019)/.005)
      const mottled=mix(c,rust,.71*grain**2)
      return point(o.clone().addScaledVector(v,1+.052*ridge+.034*(grain-.5)),
        mix(mottled,pearl,.21*ridge+.17*limit((v.y-.009)*22)),.65+.29*grain)
    }
    const x=porcelain?.421:.348
    const eye=p(x,porcelain?.38:.365,porcelain?.204:.211), r=porcelain?.041:.035
    const orbit=p(x-.073,.314,.159)
    const stalk=eye.clone().sub(orbit).normalize()
    if(low) {
      sweep([[orbit,.042,.039,rust],[eye,.026,.026,ventral]],3)
    } else {
      const base=eye.clone().addScaledVector(stalk,-r*.5)
      sweep([[orbit,.055,.057,joint],[orbit.clone().lerp(base,.64),r*1.17,r*1.06,rust],
        [base,r*1.07,r*1.12,ventral],[base.clone().lerp(eye,.29),r*1.04,r*1.06,pearl],
        [eye,0,0,joint]],lod(3,5,10,22),Y,(o,v,a,i,k,c)=>{
        const grain=noise(o.x+v.x+v.y,o.z+v.z,93)
        return point(o.clone().add(v),mix(c,tan,.44*grain),.57+.49*grain)
      })
    }
    // The amber facet field wraps over a dark core. Stagger adjacent
    // rows on the cornea so that the facets do not read as a square grid.
    const tangent=stalk.clone().cross(Y).normalize(), top=tangent.clone().cross(stalk)
    const m=lod(2,3,7,42), n=lod(4,5,12,76)
    let previous=[point(eye.clone().addScaledVector(stalk,-r),rust)]
    const shadow=p(.72,.4,.56).normalize()
    for(let i=1;i<m;i++) {
      const alpha=PI*i/m, z=-cos(alpha), circle=sin(alpha)
      previous=bridge(previous,ring(n,(a,k)=>{
        const phi=a+(master?(i%2)*PI/n:0)
        const unit=stalk.clone().multiplyScalar(z)
          .addScaledVector(tangent,circle*sin(phi)).addScaledVector(top,circle*cos(phi))
        const facet=master ? (i%2===0 && (k+(i>>1))%2===0?.21:-.043)*circle+.12*(hash(i,k)-.5) : 0
        const core=smooth(limit((unit.dot(shadow)-.786)*5.4))
        const glint=bell((unit.x-.483)/.085)*bell((unit.y-.792)/.067)*limit(unit.z*s*3)
        let c=mix(porcelain?0x723d24:0x402122,porcelain?0xd7a352:0x9e6945,
          .26+.49*bell((z-.56)/.243)-.16*unit.y+facet)
        c=mix(c,black,(porcelain?.85:.92)*core)
        c=mix(c,0xcad6d7,.52*glint+.07*limit(unit.y)**6)
        return point(eye.clone().addScaledVector(unit,r*(1+.036*facet)),c,1+facet)
      }))
    }
    bridge(previous,[point(eye.clone().addScaledVector(stalk,r),black)])
    if(!low || porcelain) {
      // The lateral antennal whips are long and conspicuous on Pisidia.
      const root=p(x-.137,.297,porcelain?.284:.113)
      const base=p(x+.04,porcelain?.369:.33,porcelain?.328:.096)
      const whip=t=>base.clone().add(p((porcelain?1.157+s*.065:.221)*t,
        (porcelain?.193:.046)*sin(PI*(.91+s*.04)*t)+(porcelain?.11:.047)*t,
        (porcelain?.721:.046)*t+(s*.124*t*t+.131*sin(PI*t))*(porcelain?1:.09)))
      const rows=[[root,.028,.024,rust],[root.clone().lerp(base,.68),.019,.02,ventral]]
      const n=lod(3,5,10,porcelain?114:34)
      for(let i=0;i<=n;i++) {
        const t=i/n,f=i===n?0:(.009-.0069*t)*(i%2?.81:1)
        rows.push([whip(t),f,f,i%5===0?rust:mix(ventral,pearl,t)])
      }
      sweep(rows,lod(3,3,4,7))
    }
    if (!high) return
    // Paired folded antennules and outer maxillipeds below the rostrum.
    const base=p(x-.027,.254,.042)
    const elbow=p(x+.071,.302,.05)
    const tip=p(x+.172,.375,.091)
    sweep([[base,.026,.021,joint],[elbow,.012,.014,tan],
      [elbow.clone().lerp(tip,.57),.017,.014,ventral],[tip,0,0,cream]],master?10:4)
    const jaw=p(x-.013,.244,.051)
    pebble(jaw,.066,.061,.049,ventral,master?22:6,master?14:4,mouthPlate)
    const flap=p(x+.026,.213,.095)
    if(porcelain) {
      // Each fan opens from a bent pair of articles. The distal setae
      // curve outward and carry much finer, oblique filtering branches.
      const shaft=p(.611,.326,.109)
      const elbow=p(.56,.228,.145)
      sweep([[flap,.018,.016,tan],[flap.clone().lerp(elbow,.59),.02,.017,ventral],
        [elbow,.013,.016,rust],[p(.58,.246,.134),.015,.013,tan],
        [p(.597,.277,.12),.012,.013,ventral],[shaft,.01,.011,cream],
        [p(.621,.349,.108),0,0,tan]],master?12:5,Y,mouthPlate)
      const count=master?25:11
      for(let j=0;j<count;j++) {
        const u=j/(count-1),angle=-.15+1.47*u+.016*sin(83*u)
        const start=shaft.clone().add(p(.009*u,.02*u,0))
        const length=.186+.063*sin(PI*u)+.008*sin(73*u)
        const mid=start.clone().add(p(length*.55*cos(angle),length*.56*sin(angle),.047*u))
        const tip=start.clone().add(p(length*cos(angle+.147),length*sin(angle+.147),.125*u))
        if(!master) {
          spur(start,tip,.005,ventral,pearl,3)
          continue
        }
        sweep([[start,.0026,.0026,tan],[mid,.002,.002,ventral],[tip,0,0,cream]],4)
        for(let k=0;k<7;k++) {
          const a=mid.clone().lerp(tip,k/8)
          spur(a,a.clone().add(p(.016*cos(angle+.84),.016*sin(angle+.84),.006)),.00086,ventral,pearl,3)
        }
      }
    }
    if(!master) return
    if(porcelain) {
      // Low serrations along the brow and either side of the median lobe.
      for(let j=0;j<9;j++) {
        const z=.012+j*.016
        const k=edge.findIndex(([,u])=>u>=z)
        const [x0,z0]=edge[k-1], [x1,z1]=edge[k]
        const x=lerp(x0,x1,(z-z0)/(z1-z0))
        const v=p(x-.008,rimY+.043*x,z)
        const tooth=v.clone().add(p(.015+rand()*.006,.009+rand()*.008,.003))
        spur(v,tooth,.0065,tan,ventral,7)
      }
    }
    const mandible=p(x-.029,.243,.025)
    pebble(mandible,.071,.074,.036,joint,17,11,mouthPlate)
    const cheek=p(x-.06,.263,.135)
    pebble(cheek,.066,.066,.074,tan,19,11,mouthPlate)
    for(let j=0;j<6;j++) {
      const root=cheek.clone().add(p(.05,.015-j*.006,.027))
      spur(root,root.clone().add(p(.032,.022,-.005*j)),.0025,tan,cream)
    }
    for(let j=0;j<11;j++) {
      const v=elbow.clone().lerp(tip,.22+j/15)
      spur(v,v.clone().add(p(.036+.008*rand(),.023,.019)),.0016,ventral,cream,4)
    }
    sweep([[p(x-.156,.183,.102),.041,.049,joint],[p(x-.061,.19,.123),.048,.05,tan],
      [flap,.028,.039,ventral],[p(x+.041,.253,.075),.025,.036,tan],
      [p(x+.041,.274,.056),.023,.026,cream],[p(x+.04,.287,.047),0,0,ventral]],16,Z,mouthPlate)
    for(let j=0;j<23;j++) {
      const v=jaw.clone().add(p(.059,(rand()-.5)*.084,-.019))
      spur(v,v.clone().add(p(.026*rand()+.027,.018,-.019)),.0025,tan,cream)
    }
  }
  for (const s of [-1,1]) {
    legs(s)
    cheliped(s)
    head(s)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:porcelain?.39:.57})
  const group=new T.Group()
  group.name=id
  group.userData.size=size
  group.add(new T.Mesh(g,mat))
  return group
}
