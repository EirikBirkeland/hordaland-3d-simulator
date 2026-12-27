import * as T from '../../vendor/three/three.module.js'

export const ids = ['beadlet', 'dahlia-anemone', 'cup-coral']

const { PI, cos, sin, min, max, abs } = Math
const tau = PI * 2
const vec = (x,y,z) => new T.Vector3(x,y,z)
const up = vec(0,1,0)
const out = a => vec(cos(a),0,-sin(a))
const clamp = x => max(0,min(1,x))
const bell = x => Math.exp(-x*x)
const ease = x => clamp(x)**2*(3-2*clamp(x))
const tint = (c,f=1) => new T.Color(c).multiplyScalar(f)
const mix = (a,b,t) => tint(a).lerp(tint(b),clamp(t))
const grain = key => {
  const x = sin(key*132.49 + 14.98)*53249.428
  return x - Math.floor(x)
}

// Dimensions in mm. Each whorl is laid down separately, working outwards.
const species = [
  {
    R:21.4, H:20.5, size:.067, sides:[12,22,56,216], roughness:.31,
    whorls:[[12,18], [10,18,24], [12,18,24,36], [12,18,24,30,36,42]],
    // Radius, height, colour, minimum detail level
    wall:[
      [1.075,0,0x420f19,0],[1.09,.018,0x254082,0],[1.097,.031,0x458fd3,1],
      [1.102,.046,0x591131,2],[1.10,.083,0x7d0a11,1],[1.054,.17,0xa31117,0],
      [1.02,.26,0x970814,2],[1.01,.405,0x8e0810,2],[1.035,.55,0x900812,0],
      [1.049,.713,0x9e0914,2],[1.043,.822,0xa60917,1],[1.027,.915,0xa10b13,0],
      [1.005,.953,0xb1131b,2],[.97,.975,0xb11517,1],[.935,.968,0x870914,2],
      [.905,.944,0x530613,0]
    ],
    disk:[0x770710,0x8f0912,0xa2141f,0xb32727,0x681321],
    radii:[.35,.843], length:17.8, width:1.31
  },
  {
    R:43.8, H:26.5, size:.121, sides:[10,20,80,400], roughness:.37,
    whorls:[[10,20], [10,10,20], [10,10,20,30], [10,10,20,40]],
    wall:[
      [.904,0,0x422a1f,0],[.925,.045,0x6c3523,1],[.951,.114,0x884827,2],
      [.946,.21,0xa4552e,0],[.925,.35,0x913623,2],[.916,.55,0x753125,0],
      [.961,.74,0xa36446,1],[.99,.83,0xae6440,2],[1.016,.92,0xbb9278,0],
      [1.011,.969,0xe2c7a6,2],[1,1,0xb99379,0]
    ],
    disk:[0xb4ad9b,0xc6c9be,0xcdbaa0,0xb28c73,0x63251a],
    radii:[.532,.931], length:25.9, width:3.64
  },
  {
    R:11.4, H:11.6, size:.04, sides:[12,24,72,288], roughness:.39,
    whorls:[[6,12], [12,24], [12,12,24], [12,12,24]],
    wall:[
      [.83,0,0x574135,0],[.88,.041,0x94704f,1],[.83,.13,0xae8f74,2],
      [.785,.244,0xb7a082,0],[.797,.34,0xd4b596,2],[.875,.459,0xde9f71,0],
      [.928,.55,0xce7235,1],[.96,.634,0xffb577,2],[1.01,.768,0xe6a074,0],
      [1.02,.831,0xe9bb95,2],[1.026,.902,0xe9bea8,1],[1.015,.962,0xeec9af,2],
      [1,1,0xf5d1b3,0]
    ],
    disk:[0xe2b39a,0x9b3930,0xbe837f,0xf2d6cf,0xb17b6d],
    radii:[.605,.949], length:10.4, width:.98
  }
]

// Rings advance anticlockwise around the growth direction. The wall, oral
// disc and recessed mouth share vertices. Each appendage has a buried root.
class Surface {
  xyz = []
  rgb = []
  indices = []

  vertex(p,c) {
    this.rgb.push(clamp(c.r),clamp(c.g),clamp(c.b))
    return this.xyz.push(p.x*.001,p.y*.001,p.z*.001)/3-1
  }
  ring(n,prev,sample) {
    const row = Array.from({length:n}, (_,i) => sample(tau*i/n,i))
    if (prev) for(let i=0; i<n; i++) {
      const j=(i+1)%n
      this.indices.push(prev[i],prev[j],row[i],prev[j],row[j],row[i])
    }
    return row
  }
  close(row,tip,reverse=false) {
    row.forEach((a,i) => {
      const b=row[(i+1)%row.length]
      if(reverse) this.indices.push(b,a,tip)
      else this.indices.push(a,b,tip)
    })
  }
  // Resolve a position on the actual triangular strip. This keeps delicate
  // stems and bits of grit attached even when the disc is coarsely sampled.
  anchor(profile,loops,axis,value,angle) {
    const i=profile.findIndex((b,j)=>j>0 && (value-profile[j-1][axis])*(value-b[axis])<=0)
    const a=loops[i-1],b=loops[i]
    const n=a.length
    const x=n*(angle/tau-Math.floor(angle/tau))
    const j=Math.floor(x), k=(j+1)%n, u=x-j
    const v=(value-profile[i-1][axis])/(profile[i][axis]-profile[i-1][axis])
    const p=index=>vec().fromArray(this.xyz,3*index).multiplyScalar(1000)
    return u+v<1
      ? p(a[j]).multiplyScalar(1-u-v).addScaledVector(p(a[k]),u).addScaledVector(p(b[j]),v)
      : p(b[k]).multiplyScalar(u+v-1).addScaledVector(p(a[k]),1-v).addScaledVector(p(b[j]),1-u)
  }
  mesh(roughness) {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness}))
  }
}

// Interpolate the profile at a wall height or a disc radius, including
// secondary rings for growth lines and fine folds on the macro model.
function between(p,q,t) {
  return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,mix(p[2],q[2],t)]
}
function profile(rows,lod,subdivisions) {
  const out=[]
  for(const row of rows) {
    if(row[3]>lod) continue
    const last=out.at(-1)
    if(last && lod===3) for(let k=1;k<subdivisions;k++) out.push(between(last,row,k/subdivisions))
    out.push(row)
  }
  return out
}

// Position the tentacles before constructing the disc. In Urticina the lines
// on the disc divide around individual tentacle bases, so they need to track
// the same spacing and irregularities at every resolution.
function crown(spec,lod) {
  const rings=spec.whorls[lod]
  return rings.map((count,j)=>{
    const u=j/(rings.length-1)
    return Array.from({length:count},(_,k)=>{
      const seed=31+217*j+k
      const a=tau*(k+(j%2)*.5+.23*(grain(seed)-.5))/count+j*.032
      const [ri,ro]=spec.radii
      const r=ri+(ro-ri)*u+.036*(grain(seed+5)-.5)
      return {seed,a,r,u}
    })
  })
}

function dahliaRays(c,r,a,rows,lod) {
  if(r<.28) return
  let sienna=0,ivory=0
  for(const row of rows) {
    const k=Math.round(a*row.length/tau)
    for(let i=k-1;i<=k+1;i++) {
      const root=row[(i+row.length)%row.length]
      const dist=root.r-r
      const len=.261+.134*root.u+.045*grain(root.seed)
      if(dist>len || dist<-.063)continue
      const s=clamp(1-dist/len), visible=ease(s*5)*ease((dist+.063)*11)
      const d=r*sin(a-root.a)+.025*sin(11*dist)*sin(root.seed)
      const split=.094*ease((s-.43)*1.6)
      const w=(.012+.012*s)*(lod===3 ? 1 : 1.68)
      sienna=max(sienna,visible*bell((abs(d)-split)/w))
      ivory=max(ivory,visible*bell((abs(d)-split*.32)/(.016+s*.022))*ease(s*2.2-1))
    }
  }
  c.lerp(tint(0x712409),.99*ease(sienna*1.45))
  c.lerp(tint(0xffe7ba),.85*ivory)
}

// Lift the disc into the roots, following the nearest angular neighbours
// rather than flattening each tentacle against a common circular ridge.
function collar(rows,r,a,size) {
  let swell=0
  for(const row of rows) {
    if(abs(r-row[0].r)>size*2.3+.04)continue
    const k=Math.round(a*row.length/tau)
    for(let j=k-1;j<=k+1;j++) {
      const stem=row[(j+row.length)%row.length]
      const rr=r-stem.r, arc=sin(.5*(a-stem.a))
      const d2=(rr*rr+4*r*stem.r*arc*arc)/(size*size)
      if(d2<5)swell=max(swell,(1-d2/5)**3)
    }
  }
  return swell
}

function polyp(s,kind,lod) {
  const spec=species[kind], {R,H,disk}=spec
  const cup=kind===2, dahlia=kind===1, bead=kind===0
  const n=spec.sides[lod]
  const wall=profile(spec.wall,lod,cup?4:3)
  const rows=crown(spec,lod)
  const oral=profile([
    spec.wall.at(-1),[.863,cup?1.077:1.016,disk[0],2],[.733,cup?1.1:1.024,disk[0],1],
    [.596,cup ? 1.063 : 1.003,disk[0],2],[.476,cup ? .977 : .971,disk[1],0],[.38,cup ? .939 : .958,disk[1],1],
    [.325,cup ? .974 : .975,disk[2],2],[.28,cup ? 1.028 : 1.014,disk[2],0],[.217,cup ? 1.053 : 1.036,disk[2],2],
    [.184,cup ? 1.077 : 1.018,disk[3],1],[.157,1.006,disk[4],0],[.119,.943,cup ? 0x844744 : dahlia ? 0x754129 : 0x501b22,2]
  ],lod,4)
  // A broad tissue lobe between alternating taller and shorter septa.
  const ribs=cup ? [6,12,24,48][lod] : dahlia ? [5,10,20,40][lod] : 24
  const crest=(a,r) => (.5+.5*cos(ribs*a + .52*sin(4*a+r)))**2
  const lobe=(a,r)=>.5+.5*cos(12*a+.35*cos(3*a)+sin(r*6)*.35)
  function point(a,r,h,top=false) {
    const wave=.038*sin(3*a+.7*h)+.022*cos(5*a-3*h)+.012*sin(9*a)
    const ridge=crest(a,r)
    const lip=top ? ease((.415-r)/.261) : 0
    let extent=1+wave*(1.32-.5*h)
    let lift=h+h*h*(top?r:1)*(.064*sin(3*a)+.024*cos(5*a+1.1)+.047*cos(a))
    if(cup) {
      const swell=lobe(a,r), soft=top ? 1 : ease((h-.34)*3.4)
      const septum=(.032+.032*cos(12*a))*ridge
      extent+=.04*ridge*(1-soft)+soft*(swell*.075-.024)
      lift+=soft*(top?ease((r-.32)*3):h**3)*(.092*swell+septum)
      if(!top) extent+=.009*sin(49*h+2.1*sin(7*a))*h+.012*cos(a*31+8*h)
    } else if(dahlia) {
      extent+=.012*ridge+.016*sin(13*a+6*h)+.009*cos(18*a+4*h)
      if(top) lift+=.03*ridge*r+.048*sin(6*a+9*r)*r*(1-r)
      else extent+=.022*sin(24*a+7*h)*cos(23*h+a)+.016*cos(34*a+11*h)
    } else if(!top) {
      const crease=.675+.105*sin(a*3+.91)+.06*cos(a*5)
      extent+=.006*ridge+.006*sin(13*a+6*h)-.021*bell((h-crease)*14)
      extent+=.005*cos(21*h+1.8*cos(4*a))+.008*sin(24*a+.61*sin(12*h))*h
    }
    // Fine creases converge towards the mouth. In the Hitra dahlia its
    // three uneven corners pull the surrounding tissue into a shallow Y.
    if(top) {
      lift+=lip*(cup ? .36 : 1)*(.013*cos(18*a+sin(20*r))+.02*sin(a)**2+.019*sin(a*3))
      if(lod>=2) lift+=collar(rows,r,a,spec.width/R)*(bead ? .022 : cup ? .053 : .079)
    }
    const shape=dahlia ? .365+(.734+.291*cos(a))*(.5+.5*cos(3*a+.61+.32*sin(2*a)))**1.48 : cup ? 1.13 : .96
    const p=out(a).multiplyScalar(R*r*(extent*(1-lip)+lip*shape))
    const squeeze=top?ease((.32-r)/.179):0
    p.z*=1-squeeze*(cup ? .896 : dahlia ? .356 : .83)
    if(cup && top) p.z*=1-.29*ease((.478-r)/.178)
    p.z+=R*lip*(.009*cos(2*a)+.013*cos(3*a+1))
    p.x+=R*(h*(1-lip)+lip)*.062
    p.y=H*lift
    return p
  }

  const sides=[],face=[]
  let last
  for(const [r,h,c] of wall) {
    last=s.ring(n,last,(a,i)=>{
      const ridge=crest(a,r)
      let col=tint(c)
      const fleck=grain(i*77+h*39)
      if(dahlia) {
        const blotch=sin(7*a+cos(9*h))+cos(11*a-7*h)+.5*sin(23*a+9*h)
        col.lerp(tint(0x61603c),.83*clamp(.46+.4*blotch+.3*(fleck-.5)))
        col.lerp(tint(0x342522),.4*grain(i*103+h*36)**4)
      } else if(cup) {
        const l=lobe(a,r)
        col.lerp(tint(0xfff1de),clamp((.21*ridge+.64*l)*ease((h-.21)*4)))
        col.lerp(tint(0x9f4823),.74*(1-l)**3*bell((h-.65)*5))
        col.multiplyScalar(.72+.29*fleck+.13*ridge)
      } else if(h>.12) {
        if(lod===3)col.lerp(tint(0xd7ad9a),.11*fleck**148)
        col.multiplyScalar(.88+.075*cos(24*a+.3*cos(7*h)))
      }
      const shade=.83+.12*sin(4*a+2*h)+.11*fleck+.065*ridge
      return s.vertex(point(a,r,h),col.multiplyScalar(shade))
    })
    sides.push(last)
    if(h===0) s.close(last,s.vertex(vec(0,0,0),tint(c)),true)
  }
  face.push(last)
  for(const [r,h,c] of oral.slice(1)) {
    last=s.ring(n,last,(a,i)=>{
      const ridge=crest(a,r)
      const col=tint(c)
      if(dahlia) dahliaRays(col,r,a,rows,lod)
      if(cup) {
        // Rose-coloured oral cone, feathered ruby star, white strips between
        // the rays. The peaks follow the bulges in the overlying tissue.
        const l=lobe(a,r)
        const star=ease((r-.298)*25)*ease((.697-.194*l+.036*cos(5*a)+.047*ridge-r)*14)
        col.lerp(tint(0x9b1c15),star)
        col.lerp(tint(0xffeddf),(.89*l**2+.08*ridge)*ease((r-.409)*6))
        col.lerp(tint(0xffebda),.76*bell((r-.18)*43))
      }
      if(!bead && r<.33) col.multiplyScalar(.94+.125*sin(a*36+r*28))
      col.multiplyScalar((bead ? .75 : .84)+.2*grain(11*i+r*31)+.109*ridge)
      return s.vertex(point(a,r,h,true),col)
    })
    face.push(last)
  }
  s.close(last,s.vertex(vec(R*.062,H*.885,-R*.005),tint(0x300f1b)))

  if(bead && lod) {
    // The blue acrorhagi sit just inside the rolled margin. Bury part of
    // each pad to vary how much shows between adjacent tentacles.
    const count=[0,15,24,28][lod]
    for(let i=0;i<count;i++) {
      const a=tau*(i+.26*grain(i))/count
      const origin=s.anchor(oral,face,0,.894,a)
      const w=1.29+.68*grain(i+73)
      origin.y+=.19-.44*grain(i+14)
      const col=mix(0x536ad1,0x7cc2fd,grain(i+8))
      bump(s,origin,out(a).multiplyScalar(.12).add(up).normalize(),w,col,lod,i,false)
    }
  }
  if(dahlia && lod) {
    // Interspersed verrucae, angular shell fragments and smaller grains
    // accumulated in clumps. Scatter follows the actual deformed column.
    const count=[0,27,71,198][lod]
    for(let i=0;i<count;i++) {
      const a=2.39996323*i+.149*grain(i)
      const chip=grain(i+1)>.58
      const w=.97+grain(i+4)**1.6*2.63
      const h=max(.174,2.04*w/H)+.554*grain(i+897)
      const col=chip?mix(0x69503c,0xe7cfb1,grain(i*32)**1.5):mix(0x493b28,0x9c855c,grain(i*45))
      const axis=out(a)
      axis.y=.42*(grain(i+2)-.5)
      bump(s,s.anchor(wall,sides,1,h,a),axis.normalize(),w,col,lod,i,chip)
      if(lod===3) for(let j=0;j<4;j++) {
        const seed=790+4*i+j
        const angle=a+.14*(grain(seed)-.5)
        const p=s.anchor(wall,sides,1,h+.2*(grain(seed+23)-.5),angle)
        const c=mix(0x352c21,0xbfa282,grain(seed+63))
        bump(s,p,out(angle),.46+grain(seed+11),c,2,seed,j===0)
      }
    }
  }

  for(const row of rows) for(const {a,r,u,seed} of row)
    tentacle(s,s.anchor(oral,face,0,r,a),a,u,seed,kind,lod)
}

function bump(s,origin,d,w,color,lod,seed,chip) {
  const x=vec().crossVectors(d,up).normalize().applyAxisAngle(d,seed*2.4)
  const y=vec().crossVectors(d,x)
  const depth=chip ? .42 : .78
  const sides=[0,4,5,chip?18:10][lod], steps=[0,1,2,chip?5:6][lod]
  let row
  for(let i=1;i<=steps;i++) {
    const phi=PI*i/(steps+1)
    const mid=origin.clone().addScaledVector(d,-w*depth*cos(phi))
    row=s.ring(sides,row,(a,k)=>{
      const f=chip ? .77+.44*grain(77*k+13*seed) : 1
      const radius=w*f*sin(phi)
      const p=mid.clone().addScaledVector(x,radius*cos(a)*(chip?1.69:1))
        .addScaledVector(y,radius*sin(a)*.77)
      const rib=chip?cos(8*radius*sin(a)/w+seed):0
      p.addScaledVector(d,w*(chip ? .26*cos(a)**2+.073*rib : 0))
      const c=tint(color,.81+.3*grain(k+seed)+.15*sin(a)+.15*rib)
      if(chip && i>steps/2) c.lerp(tint(0xfff0d4),.17+.24*grain(k+seed))
      return s.vertex(p,c)
    })
    if(i===1) s.close(row,s.vertex(origin.clone().addScaledVector(d,-depth*w),tint(color,.51)),true)
  }
  s.close(row,s.vertex(origin.clone().addScaledVector(d,depth*w),tint(color,1.15)))
}

// Follow a bending centreline with a parallel-transported section. Neighbours
// share a current but turn independently, especially at their distal ends.
function tentacle(s,root,a,u,seed,kind,lod) {
  const {width,length}=species[kind]
  const dahlia=kind===1, cup=kind===2, bead=kind===0
  const sides=cup?[3,3,7,24][lod]:dahlia?[3,4,7,16][lod]:[3,3,6,14][lod]
  const count=cup?[2,3,9,34][lod]:dahlia?[2,4,9,29][lod]:[2,4,8,24][lod]
  const w=width*(.866+.253*grain(seed+91))*[1.48,1.31,1.09,1][lod]
  const len=length*(.839+.297*grain(seed+83)+.061*cos(3*a)-.095*u)
  const bright=grain(seed+25), bend=grain(seed+17)
  const tilt=(cup ? .5 : dahlia ? .105 : -.056)+(cup ? .98 : dahlia ? 1.34 : 1.28)*u
    +(bead ? .77 : .48)*(grain(seed+144)-.5)+.21*sin(5*a+.714*u)+.13*sin(9*a)
  const pitch=(bead?-.19:.12)+1.02*bend+.24*u
  const curl=.31*sin(4*a+1.1)+.88*(grain(seed+871)-.5)
  const kink=.64*(grain(seed+571)-.5)
  const hook=(dahlia ? 2.96 : 1.44)*(grain(seed+117)-.58)
  const radial=out(a), lateral=out(a+PI/2)
  const base=cup?mix(0xd39570,0xe8c2a8,grain(seed+68)):
    dahlia?mix(0xa6a294,0xcdbbaa,grain(seed+32)):mix(0x63040e,0x980911,grain(seed+33))
  const tip=cup?tint(0xe8e6f2):dahlia?mix(0xc1b9bb,0xdcd7ce,grain(seed+23)):
    mix(0xa81416,0xc62523,grain(seed+46))
  const start=root.clone().addScaledVector(up,-w*(cup ? .69 : .53)).addScaledVector(radial,-u*w*.42)
  let row,x=lateral.clone(),d
  const mid=start.clone()
  let prev=0
  function heading(t) {
    const rise=.41+.59*ease(t/.21)
    const angle=rise*(tilt+pitch*(t**1.51-.28)+kink*sin(tau*t))+hook*ease((t-.74)/.26)
    const v=radial.clone().multiplyScalar(sin(angle)).addScaledVector(up,cos(angle))
    v.addScaledVector(lateral,curl*(t*1.82-.37)+.197*sin(tau*t+seed)+kink*ease((t-.72)*4))
    v.x+=t*t*(bead ? .56 : .31)
    v.z-=t*(cup ? .17 : .26)
    return v.normalize()
  }
  function section(c,r,col,t,knob=false) {
    x.addScaledVector(d,-x.dot(d)).normalize()
    const y=vec().crossVectors(d,x)
    row=s.ring(sides,row,(theta,i)=>{
      const f=.989+.015*sin(theta*3+seed+t*4)+.009*cos(theta*2+t*11)
      const p=c.clone().addScaledVector(x,cos(theta)*r*f).addScaledVector(y,sin(theta)*r*f)
      const pigment=tint(col,.911+.087*cos(theta+seed)+.093*grain(17*i+117*t+seed))
      if(cup && !knob) {
        // Rust-coloured flecks occupy the sides of the otherwise
        // transparent tissue. A narrow milky streak rises from the septum.
        const dust=grain(i*47+seed+t*53)
        const stripe=(.5+.5*cos(theta*2+seed+.71*t))**9
        pigment.lerp(tint(0xffebda),.62*stripe*(1-t))
        pigment.lerp(tint(0xa45621),.83*ease((dust-.58)*4.9))
        pigment.lerp(tint(0xf9deb8),.42*ease((.29-dust)*5.6))
      } else if(dahlia) {
        const thread=(.5+.5*cos(theta*3+seed*.63+.54*cos(8*t)))**9
        pigment.lerp(tint(0xffe6d2),.21*thread*bell((t-.37)*3))
      } else if(bead) {
        pigment.multiplyScalar(.94+.048*cos(theta*4+.43*sin(12*t)))
      }
      return s.vertex(p,pigment)
    })
  }
  let lastColor, lastRadius
  for(let j=0;j<count;j++) {
    // A finite terminal diameter leaves a small, rounded end on anemones.
    const t=j/(count-1)
    mid.addScaledVector(heading((t+prev)/2),len*(t-prev))
    prev=t
    d=heading(t)
    const taper=cup ? .119+.917*(1-t)**1.38 : dahlia ?
      .211+.805*(1-t)**1.72+.161*bell((t-.166)*7.1) :
      .288+.704*(1-t**1.4)+.097*bell((t-.29)*8.1)
    const r=w*taper*(1+.046*sin(PI*4*t+seed))
    const c=mix(base,tip,t**.92).multiplyScalar(.55+.45*ease(3.55*t))
    if(dahlia) {
      const shift=t-.061*(bright-.5)
      c.lerp(tint(0xdbd3ce),.69*bell((shift-.242)*15))
      c.lerp(mix(0xca689e,0xc065c7,bright),(.73+.24*bright)*bell((shift-.506)*4.67))
      c.lerp(tint(0xe7d9db),.54*bell((t-.75)*7))
    } else if(cup) {
      c.lerp(tint(0xa08874),.91*ease((t-.1)*2.93))
    }
    section(mid,r,c,t)
    if(j===0) s.close(row,s.vertex(start.clone().addScaledVector(d,-.38*w),tint(base,.48)),true)
    lastColor=c
    lastRadius=r
  }
  if(cup) {
    const bulb=w*(.328+.131*bright)
    const steps=[2,3,5,10][lod]
    for(let j=1;j<=steps;j++) {
      const phi=PI*j/(steps+1)
      const c=mid.clone().addScaledVector(d,bulb*(1.05-cos(phi)))
      section(c,bulb*sin(phi),mix(0xa7a0b1,tip,min(1,j*1.86/steps)),1,true)
    }
    mid.addScaledVector(d,bulb*2.05)
    lastColor=tip
  } else {
    const steps=[0,0,1,4][lod]
    for(let j=1;j<=steps;j++) {
      const phi=PI*.5*j/(steps+1)
      section(mid.clone().addScaledVector(d,lastRadius*sin(phi)),lastRadius*cos(phi),lastColor,1)
    }
    mid.addScaledVector(d,lastRadius)
  }
  s.close(row,s.vertex(mid,lastColor))
}

export function build(id,detail='high') {
  const kind=ids.indexOf(id)
  if(kind<0) throw new RangeError('Unknown polyp '+id)
  const lod=({low:0,medium:1,high:2,master:3})[detail]??2
  const skin=new Surface(), group=new T.Group()
  polyp(skin,kind,lod)
  group.name=id
  group.userData.size=species[kind].size
  group.add(skin.mesh(species[kind].roughness))
  return group
}
