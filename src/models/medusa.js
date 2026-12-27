import * as T from '../../vendor/three/three.module.js'

export const ids = ['blue-jelly', 'helmet-jelly']

const { sin, cos, PI, abs, exp, pow, min, max } = Math
const tau = PI*2
const spot = x => exp(-x*x)
const smooth = x => (x=min(1,max(0,x)), x*x*(3-2*x))
const mix = (a,b,t) => new T.Color(a).lerp(new T.Color(b),t)
const random = i => {
  const x=sin(47.13*i+267.81)*13342.51
  return x-Math.floor(x)
}
const polar = (a,r,y,s=0) => [r*cos(a)-s*sin(a), y, r*sin(a)+s*cos(a)]
const wart = k => [tau*random(k),.89*Math.sqrt(random(k+1481)),(.54+random(2*k+13)*1.86)/280]

// The polygonal edge of the pale central field is shared by the gastric
// tissue and the exumbrella. Displace the sides and corners independently.
const annulus = a => .202+.004*cos(16*a)+.007*sin(3*a+1)+.004*sin(7*a)

// Radial UVs follow the arc of the umbrella through the coronal groove and
// around the rim. The canals remain visible even in a distant, coarse bell.
const patterns = new Map()
function membrane(helmet) {
  if (patterns.has(helmet)) return patterns.get(helmet)
  const n=512, data=new Uint8Array(n*n*4)
  for(let i=0; i<n*n; i++) {
    const x=(i%n+.5-n/2)/(.48*n), y=(Math.floor(i/n)+.5-n/2)/(.48*n)
    const t=Math.sqrt(x*x+y*y), a=Math.atan2(y,x)
    const grain=random(i)
    // Distinct muscle panels between the radial folds.
    const ray=sin(8*a+.034*sin(6*a+12*t))
    const grooves=pow(.5+.5*sin(373*t+1.4*ray*ray+sin(4*a)),4)
    const panel=spot((t-.735)*6)*smooth(3*abs(ray))*grooves
    let pigment=.11*panel, opacity=.61+.076*grain
    if (helmet) {
      const seam=spot(11*cos(8*a+.025*sin(7*a+17*t)))*smooth(26*(t-.49))
      const cloud=.5+.5*sin(27*a+sin(5*a+31*t)+103*t)*sin(66*t-9*a)
      pigment+=.59*spot(87*(t-.5))+.68*seam+.21*spot(106*(t-.977))+.09*cloud+.11*grain
      opacity+=.235+pigment*.34
    } else {
      const d=t-annulus(a), off=.12*sin(6*a+21*t)+.043*sin(13*a-39*t)
      const cable=spot(10*sin(8*a+off))*smooth(80*d)
      const fork=spot(12*cos(8*a-off))*smooth(17*(d-.04))
      const fringe=spot(10*sin(24*a+.52*sin(9*a-16*t)))*smooth(5*(t-.68))
      pigment+=.91*spot(142*d)+(.74*cable+.31*fork)*spot(2.93*d)+.19*fringe
      opacity+=.44*pigment+.054*sin(16*a)*spot(8*(t-.36))
    }
    const strength=min(1,pigment)
    data.set([255-(helmet?96:193)*strength,255-(helmet?209:185)*strength,
      255-(helmet?174:101)*strength,255*min(1,opacity)],4*i)
  }
  // Fine pigment near the apex of the helmet, fixed to the membrane.
  if(helmet)for(let k=0;k<270;k++){
    const a=random(77+k)*tau,r=.48*n*random(523+k)**1.7
    const x=n/2+r*cos(a),y=n/2+r*sin(a),w=.54+random(914+k)**4*1.87
    for(let j=Math.floor(y-w);j<=y+w;j++)for(let i=Math.floor(x-w);i<=x+w;i++){
      const f=max(0,1-((i-x)**2+(j-y)**2)/(w*w)),index=4*(i+n*j)
      for(let c=0;c<3;c++)data[index+c]*=1-.8*f
      data[index+3]=min(255,data[index+3]+110*f)
    }
  }
  // Scattered pale nematocyst clusters on the upper surface of Cyanea.
  if (!helmet) for(let k=0;k<580;k++) {
    const [a,t,width]=wart(k), r=.48*n*t
    const x=n/2+r*cos(a), y=n/2+r*sin(a), w=width*.48*n
    for(let j=Math.floor(y-w);j<=y+w;j++) for(let i=Math.floor(x-w);i<=x+w;i++) {
      const f=max(0,1-((i-x)**2+(j-y)**2)/(w*w))
      const index=4*(i+n*j)
      data[index+3]=min(255,data[index+3]+110*f)
      data[index+1]*=1-.27*f
    }
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  patterns.set(helmet,map)
  return map
}

// Cross sections are indexed separately so neighbouring folds can share a
// smooth normal, with no split down the back of a tube or across the crown.
class Surface {
  constructor(radius) {
    this.radius=radius
    this.vertices=[]
    this.colors=[]
    this.uv=[]
    this.faces=[]
  }
  point([x,y,z],color,alpha,u=.5,v=.5) {
    this.vertices.push(x*this.radius,y*this.radius,z*this.radius)
    this.colors.push(color.r,color.g,color.b,alpha)
    this.uv.push(u,v)
    return this.vertices.length/3-1
  }
  strip(rows,cols,closed,sample,poles=false) {
    let prev
    for(let i=0;i<=rows;i++) {
      const row=[]
      const count=poles && (i===0 || i===rows) ? 1 : cols+(closed?0:1)
      for(let j=0;j<count;j++) row.push(sample(i/rows,j/cols,i))
      if(prev) for(let j=0;j<cols;j++) {
        const next=(j+1)%(closed?cols:cols+1)
        if(prev.length>1) this.faces.push(prev[j],prev[next],row[j]??row[0])
        if(row.length>1) this.faces.push(row[j],prev[next]??prev[0],row[next])
      }
      prev=row
    }
  }
  mesh(name,helmet,shell=false) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,4))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    const m=new T.MeshStandardMaterial({
      vertexColors:true, transparent:true, depthWrite:false, side:T.DoubleSide,
      roughness:shell?.29:.52, map:shell?membrane(helmet):null,
      emissive:helmet?0x5b1c10:0x223565, emissiveIntensity:shell?.67:.44
    })
    m.forceSinglePass=!shell
    if(helmet)m.userData.periphylla=shell?'bell':this.trail?'arms':'tissue'
    if(this.trail){
      g.setAttribute('splayed',new T.Float32BufferAttribute(this.splay,4))
      g.setAttribute('trailing',new T.Float32BufferAttribute(this.trail,4))
    }
    const mesh=new T.Mesh(g,m)
    mesh.name=name
    return mesh
  }
}

function profile(helmet,t,a,inside=false) {
  const major=pow(.5+.5*cos(8*a),9), minor=pow(.5+.5*cos(16*a),6)
  const waviness=.021*sin(3*a+1)+.016*sin(5*a)+.007*cos(11*a-.7)
  if(helmet) {
    const skirt=smooth((t-.5)*5.6), groove=spot((t-.50)*47)
    const seam=pow(.5-.5*cos(16*a+.04*sin(7*a+17*t)),7)
    const ribs=spot((t-.72)*5.9)*(.5+.5*cos(16*a))
    const cleft=pow(.5-.5*cos(16*a),2.1)*t**10
    const dome=Math.sqrt(1-max(0,1-t/.555)**1.64)*(.77+.23*smooth(3.16*t))
    const r=.842*dome-.055*groove+.109*skirt+.055*ribs-.04*seam*skirt+
      t*(waviness-.025*cleft-.044*t**7)-(inside?.098*sin(t*PI):0)
    const y=1.27-2.42*t+.071*cleft+waviness*t-.023*ribs+.038*t**5*sin(7*a-.92)-
      (inside?.188*(1-t)**2:0)
    return polar(a,r,y)
  }
  const cut=(.102*major+.031*minor)*t**8
  const flute=.014*t**3*cos(16*a+.12*sin(5*a+8*t))
  const r=sin(t*1.81)*(1+waviness*t*t-cut-flute)-(inside?.067*sin(PI*t):0)
  const y=.972*cos(t*1.81)-.28+1.46*cut+waviness*t*t+
    .036*t*t*sin(8*a+.7*sin(4*a))-(inside?.332*(1-t**3):0)
  return polar(a,r,y)
}

function umbrella(layer,helmet,lod) {
  const sectors=(helmet?[32,64,144,256]:[32,48,96,256])[lod]
  const samples=(helmet?[4,12,32,64]:[3,5,9,24])[lod]
  // Keep a sample at the coronal furrow, even at low LOD.
  layer.strip(samples*2,sectors,true,(v,u,i)=>{
    const inside=v>.5, a=u*tau
    let t=1-abs(v*2-1)
    if(helmet && samples%2 && min(i,2*samples-i)===Math.floor(samples/2)) t=.5
    if(helmet && lod>1 && t<.24)t*=.35+.65*t/.24
    const rib=(.5+.5*cos(16*a))**2*spot(6*(t-.72))
    const grain=.043*sin(5*a+t*19)*t+.06*random(i*31+u)
    let c,alpha
    if(helmet){
      const seam=(.5-.5*cos(16*a))**6*smooth((t-.5)*14)
      const rim=smooth((t-.77)*4.6), belt=spot(42*(t-.5))
      c=mix(0x624856,0x841124,smooth(2.05*t))
      c.lerp(new T.Color(0xc83d1b),.35*spot(7*(t-.72))+.25*rib)
      c.lerp(new T.Color(0x390a16),max(rim*.94,seam*.79))
      c.lerp(new T.Color(0x5b0513),belt)
      alpha=.79+.04*t-.29*rib+.27*seam+.20*rim+.46*belt
    }else{
      const edge=t-annulus(a), iris=spot(39*edge)
      c=mix(0x9fdcec,0x6a489b,smooth((edge+.12)*8.8))
      c.lerp(new T.Color(0x163b9d),smooth(edge*3.45))
      c.lerp(new T.Color(0x78dbef),smooth((t-.51)*3.3))
      c.lerp(new T.Color(0x30285c),iris)
      alpha=.25+.62*spot(4.6*(t-.42))+.29*iris+.1*spot(11*(t-.73))
    }
    c.multiplyScalar(.945+grain)
    alpha=min(1,alpha)
    return layer.point(profile(helmet,t,a,inside),c,inside?alpha*.55:alpha,
      .5+.48*t*cos(a),.5+.48*t*sin(a))
  },true)
}

// Resolve the larger clusters as low blisters. Tilt each one onto the
// tangent plane so its base remains buried even along the steep flanks.
function stingingCells(layer) {
  for(let k=0;k<580;k++) {
    const [a,t,w]=wart(k)
    if(w<.0072) continue
    const [x,y,z]=profile(false,t,a), [dx,dy,dz]=profile(false,t+.001,a)
    const slope=Math.atan2(y-dy,Math.hypot(dx-x,dz-z))
    layer.strip(4,8,true,(v,u)=>{
      const r=.78*w*sin(PI*v), h=.35*w*cos(PI*v), b=tau*u
      const d=r*cos(b)*cos(slope)+h*sin(slope)
      const e=h*cos(slope)-r*cos(b)*sin(slope)
      const p=polar(a,d,e,r*sin(b))
      return layer.point([x+p[0],y+p[1],z+p[2]],mix(0xf1f7ff,0x7d7bff,v),.47-.28*v)
    },true)
  }
}

// Lens-shaped sensory organs shelter in the clefts between the lobes.
function rhopalia(layer,helmet,lod) {
  if(!lod) return
  const n=helmet?4:8
  for(let k=0;k<n;k++) {
    const a=tau*k/n, [x,y,z]=profile(helmet,1,a)
    const w=helmet?.032:.017
    layer.strip([0,3,5,12][lod],[0,4,6,16][lod],true,(v,u)=>{
      const b=tau*u, r=w*sin(PI*v)
      const p=polar(a,r*cos(b),w*(1.43*cos(PI*v)-.83),r*sin(b))
      return layer.point([x+p[0],y+p[1],z+p[2]],mix(helmet?0x550b19:0x47349d,helmet?0xa64423:0xffe5b2,v**4),.86)
    },true)
  }
}

// The central milky tissue sits well below the clear outer dome. The
// undulating perimeter and dark spokes are visible through the jelly.
function blueDisc(layer,lod) {
  const n=[16,24,48,160][lod]
  layer.strip([4,7,12,38][lod],n,true,(v,u)=>{
    const a=tau*u, t=sin(PI*v)
    const ridge=cos(4*a+.34*sin(PI*v))
    const ripple=.021*sin(11*a+8*v)+.012*sin(23*a-14*v)
    const r=.699*t*(1+.041*ridge+ripple)
    const y=.10+.243*cos(PI*v)-.292*t*t+(.034*ridge+ripple)*t**3
    const edge=r-1.74*annulus(a)
    const c=mix(0xfff6e1,0xc3a2b3,.29*(1-ridge)*t+.23*v)
    c.lerp(new T.Color(0x362d71),smooth((edge+.034)*17))
    c.lerp(new T.Color(0x366cb4),smooth(edge*5))
    return layer.point(polar(a,r,y),c,.92-.63*smooth(edge*2.88)-.31*v**5)
  },true)
  if(lod<2)return
  // A ring of violet septa under the membrane. Each tapers into a
  // small fork as the surrounding field grades out into the skirt.
  for(let k=0;k<16;k++){
    const a0=k*PI/8
    const reach=.24+.19*random(23+k)
    layer.strip(lod===3?32:8,lod===3?8:2,false,(v,u)=>{
      const axis=a0+.013*sin(8*v+k)+.027*v*sin(k*9)
      const delta=(2*u-1)*(.055+.023*v)
      const t=annulus(axis)+.021+v*reach
      const [x,y,z]=profile(false,t,axis+delta)
      const branch=spot(68*(abs(delta)-.055*smooth(3*(v-.45))))
      const c=mix(0x7468b0,0x392d69,branch)
      return layer.point([.915*x,y-.163+.017*branch,.915*z],c,(.29+.49*branch)*(1-v))
    })
  }
}

// Compact, frilled oral tissue with a folded gonad tucked behind each
// lip. The terminal edge gathers into small waves around a slower curl.
function blueArms(layer,lod) {
  for(let k=0;k<(lod?8:4);k++) {
    const short=k>=4
    const rows=(short?[0,5,15,42]:[5,11,36,88])[lod]
    const cols=(short?[0,2,6,18]:[2,4,12,32])[lod]
    const length=(short?.74:1.184)*(.86+.24*random(k+222))
    layer.strip(rows,cols,false,(t,v)=>{
      const a=PI*k/2+(short?PI/4:0)+.26*t+.18*sin(4*t+k)
      const u=2*v-1, edge=abs(u), h=t*length
      const w=(short?.231:.312)*(.57+.52*sin(t*PI)**.6)*(1-.62*t**6)
      const b=t*min(rows,short?21:34)+2.21*k+u*3.48
      const lace=lod<3?.044*sin(1.52*b+3*u):.084*sin(2.23*b+7*u)+.046*cos(3.39*b+12*u)
      const curl=.35*sin(b)+.11*sin(1.61*b+.6*u)+lace*edge
      const roll=a+.39*sin(6*t+3*k)+.57*h
      const r=(short?.29:.102)+.161*sin(3.28*t)+.056*t*sin(8*t+3*k)
      const fold=w*edge*(.32+edge*curl)
      const p=polar(roll,fold,.181-h+w*edge*(.19*cos(b)+.18*t*t+lace),u*w*(1-.25*edge**5))
      p[0]+=r*cos(a)-.083*h*h+.031*h*sin(b*.31)
      p[2]+=r*sin(a)+.039*h*cos(b*.27)
      const c=mix(short?0x9d7eab:0xebb5a1,short?0xd8c8dd:0xffedcd,.21+.68*edge)
      c.lerp(new T.Color(0xe0f6ff),.79*edge**4+.16*t)
      c.multiplyScalar(.90+.21*curl)
      return layer.point(p,c,(short?.67:.86)-.24*edge-.1*t)
    })
  }
}

function blueThreads(layer,lod) {
  const count=[2,4,10,40][lod], steps=[5,10,21,64][lod]
  for(let g=0;g<8;g++) for(let j=0;j<count;j++) {
    const k=51*g+j, phase=tau*random(k+8)
    const a=(g+.5)*PI/4+.42*((j%10+.5)/min(count,10)-.5)+.036*sin(phase)
    const loose=j%3===0
    const t0=(loose?.331:.46)+(loose?.037:.055)*Math.floor(j/10)+.071*random(k+3)
    const [x,y,z]=profile(false,t0,a,true)
    const length=loose?1.13+1.16*random(k+24):1.89+5.52*random(k+135)
    const width=[.017,.012,.007,.0037][lod]*(loose?2.28:.64)*(.69+.63*random(k))
    const base=mix(0x71b6d0,0xd6f6ff,random(k+131))
    const loops=1.5+1.27*random(k+44)
    const radius=.108+.126*random(k+17)
    // A few of the short, heavier strands turn back toward the bell.
    // Use a round section here so the underside of each loop stays visible.
    const hook=j%12===0
    const round=lod===3 && hook
    const drop=.87+.43*random(k+37), bend=.103+.083*random(k+8)
    layer.strip(loose&&lod===2?36:steps,round?5:1,round,(t,u)=>{
      if(hook){
        const b=PI*smooth((t-.57)*4.25), p=tau*u
        const lead=min(1,t/.57), tail=max(0,t-.805)*1.78
        const w=width*(1-.68*t), radial=round?w*cos(p):w*(2*u-1)
        const r=bend*(1-cos(b))-.143*lead+radial*cos(b)+.029*sin(8*t+phase)*t
        const h=drop*lead+bend*sin(b)-tail-radial*sin(b)
        const s=(round?w*sin(p):0)+t*(.24*sin(phase)+.11*cos(6*t+phase))
        const d=polar(a,r,-h,s)
        return layer.point([x+d[0]-.12*h,y+d[1],z+d[2]],base,.62-.31*t)
      }
      const h=length*t, spread=min(h,1), roll=phase+tau*loops*t+.6*sin(4*t+g)
      const slack=loose?radius*smooth(3*(t-.28)):0
      const sway=spread*(.069*sin(3.24*h+phase)+.115*sin(.93*h+g))+slack*cos(roll)
      const drift=h*(-.131-.021*h+.067*sin(1.46*h+g*.31))
      const shift=h*(.11*cos(.78*h+g)+.074*cos(phase))+.018*sin(14*h+k)*spread
      const turn=a+phase+.49*sin(1.86*h+k)
      const w=(2*u-1)*width*(1-.64*t)
      const c=base.clone().lerp(new T.Color(0xbde5ec),t*.65)
      return layer.point([x+drift+sway*cos(a)+w*cos(turn),y-h+slack*sin(roll),
        z+shift+sway*sin(a)+w*sin(turn)],c,(loose?.59:.34)*(1-.53*t))
    })
  }
}

// The red pigment is chiefly in the digestive system. Model it separately
// from the clear helmet, with four ridges continuing down into the mouth.
function stomach(layer,lod) {
  const rows=[4,8,24,48][lod], sectors=[16,24,64,128][lod]
  layer.strip(rows,sectors,true,(t,u)=>{
    const a=tau*u, ridge=pow(.5-.5*cos(4*a),3)
    const r=.57*pow(sin(PI*t),.64)*(1-.49*smooth((t-.58)*3.15))*
      (1+.079*ridge+.024*sin(12*a+2*t)+.014*sin(34*t+3*a))
    const c=mix(0x4f0210,0xb00e21,.18+.39*ridge+.24*spot(4*(t-.51)))
    c.multiplyScalar(.91+.16*random(43*t+u)+.09*sin(43*t+5*a))
    return layer.point(polar(a,r,1.083-1.691*t),c,.94)
  },true)
  if(!lod) return
  for(let k=0;k<4;k++) {
    const axis=tau*(k+.5)/4
    layer.strip([0,4,10,28][lod],[0,3,5,16][lod],false,(t,v)=>{
      const a=axis+(v-.5)*1.52
      const pleat=sin(4*a+1.4*t)+.29*cos(12*a+4*t)
      const r=.174+.097*t+.061*pleat*t+.022*sin(t*7)
      const y=-.34-.52*t+.12*t*(2*v-1)**2+.04*pleat*t
      const c=mix(0x801b28,0xf69a60,.21+.54*t**3+.14*pleat)
      return layer.point(polar(a,r,y),c,.75)
    })
  }
}

// Eight gonads form four long U-shaped pairs straddling the gastric septa.
// At close range, resolve both the horizontal pleats and the brush of
// gastric filaments extending out of either side of each septum.
function gastricFolds(layer,lod) {
  if(!lod) return
  for(let k=0;k<4;k++) {
    const axis=tau*k/4
    const rows=[0,6,18,80][lod], sides=[0,3,4,10][lod]
    layer.strip(rows,sides,true,(v,u)=>{
      const b=PI*(v-.5), p=-tau*u
      const fold=sin(min(rows*.37,27)*cos(b)*2.4+k)
      const w=(.029+.029*sin(PI*v)**.5)*(1+.18*fold)*min(1,17*v,17*(1-v))
      const r=.396+.269*cos(b)+w*cos(p)
      const y=.358-.962*cos(b)-.53*w*cos(b)*sin(p)
      const s=.226*sin(b)+w*sin(b)*sin(p)
      const c=mix(0x98201a,0xff9d5c,.4+.22*cos(p)+.2*fold)
      return layer.point(polar(axis,r,y,s),c,.64)
    },true)
    if(lod<2) continue
    const count=lod===3?140:4
    for(const side of [-1,1]) for(let j=0;j<count;j++) {
      const q=(j+.5)/count, key=k*281+side*(j+1)
      const a=axis+side*(.11+.043*random(key))
      const y=.463-.726*q
      const radius=.418+.133*sin(PI*q)-.027*q
      const length=.068+.134*random(key+311)
      const offset=tau*random(key+113)
      layer.strip(lod===3?8:4,1,false,(t,v)=>{
        const reach=length*sin(t*1.65)
        const r=radius+reach*.52
        const h=y-.062*t+.028*sin(5*t+offset)*t
        const s=side*(reach+.022*sin(7*t+offset)*t)
        const w=(v-.5)*(lod===3?.008:.021)*(1-.75*t)
        return layer.point(polar(a,r,h+w,s),mix(0xb24025,0xffb462,t),.56)
      })
    }
  }
}

// A warm, fan-shaped root inside each pedalium. Leave translucent
// channels between adjacent panels and the sensory ones less pigmented.
function pedalia(layer,lod) {
  if(!lod)return
  for(let k=0;k<16;k++){
    const axis=k*tau/16, sensory=k%4===0
    layer.strip([0,4,9,28][lod],[0,2,5,15][lod],false,(v,u)=>{
      const edge=2*u-1
      const a=axis+edge*(.166+.021*sin(v*PI))
      const t=.515+v*(.445-.058*edge**2)
      const [x,y,z]=profile(true,t,a)
      const fold=(1-edge**2)*sin(PI*v)
      const r=Math.hypot(x,z)-.055-.03*fold+.008*cos(28*u+4*v)*fold
      const glow=spot(5*(v-.53))*spot(1.63*edge)
      const c=mix(0x5c071a,sensory?0xaa4444:0xffab42,glow)
      c.lerp(new T.Color(0xffdb84),glow**3*(sensory?.08:.74))
      c.multiplyScalar(.95+.12*sin(39*u+5*v)*fold+.12*random(a-v))
      return layer.point(polar(a,r,y),c,(.24+.63*fold)*(sensory?.46:1))
    })
  }
}

// Sample three paths at the same fraction of arc length. The intermediate
// path swings out past the margin so the arm never folds through the bell.
// Keep the cross sections aligned as the direction of each bend changes.
function tube(points,a) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const normal=new T.Vector3(),side=new T.Vector3()
  const center=new T.Vector3(),tangent=new T.Vector3(),point=new T.Vector3()
  return {
    length:curve.getLength(),
    section(t){
      curve.getPointAt(t,center)
      curve.getTangentAt(t,tangent)
      normal.set(-tangent.y,tangent.x,0).normalize()
      side.crossVectors(tangent,normal)
      return Math.atan2(tangent.y,tangent.x)
    },
    at(w,p){
      point.copy(center).addScaledVector(normal,w*cos(p)).addScaledVector(side,w*sin(p))
      return polar(a,point.x,point.y,point.z)
    }
  }
}

function helmetTentacles(layer,lod) {
  const rows=[10,28,68,128][lod], sides=[1,4,9,14][lod]
  layer.trail=[]
  layer.splay=[]
  for(let k=0;k<16;k++) {
    if(k%4===0) continue
    const a=k*tau/16, origin=profile(true,.77,a)
    const start=Math.hypot(origin[0],origin[2]), bottom=origin[1]
    const height=.94+.68*random(k+72), reach=1.57+.475*random(k+89)
    const drift=.31*sin(k*17), drop=1.03+1.03*random(k+45)
    const bend=.235+.125*random(k+146)
    const phase=tau*random(k+3)
    const root=[start-.07,bottom,0]
    const arch=tube([
      root,
      [start+.095,bottom+.089,0],
      [start+.204,bottom+.33,drift*.15],
      [.53*(reach-.71*bend)+.47*(start+.21),.28*height,.65*drift],
      [reach-bend*.71,height-.23,drift],
      [reach,height,1.23*drift],
      [reach+bend,height-.16,1.52*drift+.047*sin(phase)],
      [reach+1.39*bend,height-.57*drop,1.6*drift+.056*cos(phase)],
      [reach+1.60*bend+.091*sin(phase),height-drop,1.73*drift+.12*sin(7*k)]
    ],a)
    const length=arch.length,slip=.34+.41*random(k+170)
    const fan=tube([root,[start+.24,bottom+.04,0],
      [start+.32*length,bottom+.14+drift,.77*drift],
      [start+.55*length,bottom-.22,drift],
      [start+.73*length,bottom-.73,1.4*drift],
      [start+.78*length,bottom-.42*length,1.9*drift+.27*sin(phase)]],a)
    const train=tube([root,[start+.06,bottom-.22,0],
      [start+.07,bottom-.24*length,.21*drift],
      [start-.25*slip,bottom-.43*length,drift],
      [start-.38*slip+.13*cos(phase),bottom-.61*length,.84*drift],
      [start-.49*slip,bottom-.79*length,.22*drift],
      [start-.57*slip-.29*sin(phase),bottom-.98*length,drift+.31*cos(phase)]],a)
    const w0=(.043+.013*random(k))*[1.58,1.24,1.02,1][lod]
    let swing,release
    layer.strip(rows,sides,lod!==0,(t,u)=>{
      if(u===0){
        const initial=arch.section(t)
        swing=fan.section(t)-initial
        release=train.section(t)-initial
      }
      const p=lod?u*tau:PI*u+.28*PI
      const fleck=random(t*70+u+phase)
      const ridge=.5+.5*cos(3*p+3.1*t+sin(11*t))
      const taper=1-.57*t-.35*smooth((t-.22)*1.32)
      const w=w0*taper*(1+.43*spot(26*t)+.053*ridge+.036*fleck)
      layer.splay.push(...fan.at(w,p),t)
      layer.trail.push(...train.at(w,p),a)
      const c=mix(0x5a0912,0xd35932,.12+.39*t+.13*ridge+.048*sin(21*t+phase))
      c.multiplyScalar(.84+.22*fleck)
      c.lerp(new T.Color(0xffbf88),smooth((t-.91)*11))
      return layer.point(arch.at(w,p),c,.96-.16*t,swing,release)
    })
  }
}

export function build(id,detail='high') {
  if(!ids.includes(id)) throw new Error('Unknown medusa: '+id)
  const lod=({low:0,medium:1,high:2,master:3})[detail]??2
  const helmet=id==='helmet-jelly'
  const radius=helmet?.105:.09
  const group=new T.Group()
  group.name=id
  group.userData.size=2*radius
  const dome=new Surface(radius), tissue=new Surface(radius)
  umbrella(dome,helmet,lod)
  if(helmet) {
    stomach(tissue,lod)
    gastricFolds(tissue,lod)
    pedalia(tissue,lod)
    const arms=new Surface(radius)
    helmetTentacles(arms,lod)
    group.add(arms.mesh('Twelve fishing tentacles',true))
  } else {
    blueArms(tissue,lod)
    blueThreads(tissue,lod)
    blueDisc(tissue,lod)
    if(lod===3) stingingCells(tissue)
  }
  rhopalia(tissue,helmet,lod)
  group.add(tissue.mesh(helmet?'Stomach, gonads and pedalia':'Oral arms, gonads and tentacles',helmet),
    dome.mesh('Bell',helmet,true))
  return group
}
