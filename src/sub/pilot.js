import * as T from '../../vendor/three/three.module.js'

// Coordinates in millimetres relative to the seated hip joint. The operator
// looks down -Z. Both hand controls belong to the pilot's kneeboards.
const {sin,cos,PI,abs,min,max,sqrt,pow,exp} = Math
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const tau = PI*2
const spow = (x,k) => Math.sign(x)*pow(abs(x),k)
const tint = (c,k=1) => new T.Color(c).multiplyScalar(k)
const mix = (a,b,t) => tint(a).lerp(tint(b),min(1,max(0,t)))
const bell = x => exp(-x*x)
const sides = [-1,1]

// Contiguous rings keep the normals smooth through tapered limbs and bends.
// Open patches use the same winding, with vertical rows and horizontal columns.
class Surface {
  xyz = []
  rgb = []
  index = []

  vertex(p,c) {
    const color = c.isColor ? c : new T.Color(c)
    this.rgb.push(color.r,color.g,color.b)
    return this.xyz.push(p.x*.001,p.y*.001,p.z*.001)/3-1
  }

  grid(rows,cols,point,color,closed=false,reverse=false) {
    const start = this.xyz.length/3
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){
      const a = this.vertex(point(i,j),typeof color==='function'?color(i,j):color)
      if(!i || (!j && !closed)) continue
      const b = j===0?a+cols-1:a-1
      if(reverse) this.index.push(b-cols,a-cols,b,b,a-cols,a)
      else this.index.push(b-cols,b,a-cols,b,a,a-cols)
    }
    return start
  }

  // Duplicate the rim at a flat end, preserving the profile of the curved side.
  cap(start,n,reverse) {
    const mid=V(), color=tint(0)
    for(let j=0;j<n;j++){
      const k=3*(start+j)
      mid.add(V().fromArray(this.xyz,k))
      color.add(new T.Color().fromArray(this.rgb,k))
    }
    const c=this.vertex(mid.multiplyScalar(1000/n),color.multiplyScalar(1/n))
    for(let j=0;j<n;j++){
      const k=3*(start+j)
      const a=this.vertex(V().fromArray(this.xyz,k).multiplyScalar(1000),new T.Color().fromArray(this.rgb,k))
      const b=c+1+(j+1)%n
      if(reverse) this.index.push(c,b,a)
      else this.index.push(c,a,b)
    }
  }

  rings(rows,n,point,color){
    const k=this.grid(rows,n,point,color,true)
    this.cap(k,n,false)
    this.cap(k+(rows-1)*n,n,true)
  }

  // Profiles are [x,y,z,half-width,half-depth,colour]. Progress along +Y
  // for clothing, -Z for forearms and thighs or +X for the headset pads.
  loft(profile,n,axis='up',power=1,shape=null) {
    const point=(i,j)=>{
      const [x,y,z,w,d]=profile[i], a=tau*j/n
      const u=w*spow(sin(a),power), v=d*spow(cos(a),power)
      const p=axis==='up'?V(x+u,y,z-v):axis==='ahead'?V(x-u,y+v,z):V(x,y+u,z+v)
      return shape?shape(p,i,a):p
    }
    this.rings(profile.length,n,point,(i,j)=>{
      const c=profile[i][5]
      return typeof c==='function'?c(tau*j/n):c
    })
  }

  // Vary the cross section along a path, transporting a radial vector to
  // avoid twisting the seam when a finger curls around a control.
  cord(path,radius,c,n=6) {
    const pts=path.map(p=>V(...p))
    let side
    const frames=pts.map((p,i)=>{
      const dir=pts[min(i+1,pts.length-1)].clone().sub(pts[max(0,i-1)]).normalize()
      side=side|| (abs(dir.x)<.85?V(1):V(0,1))
      const out=dir.clone().cross(side).normalize()
      side=out.clone().cross(dir)
      return [side,out]
    })
    this.rings(path.length,n,(i,j)=>{
      const r=path[i][3]??radius,a=tau*j/n
      return pts[i].clone().addScaledVector(frames[i][0],r*sin(a)).addScaledVector(frames[i][1],r*cos(a))
    },c)
  }

  oval(x,y,z,rx,ry,rz,c,n=12,m=7) {
    this.rings(m,n,(i,j)=>{
      const a=tau*j/n, b=PI*((i+.15)/(m-.7)-.5)
      return V(x+rx*sin(a)*cos(b),y+ry*sin(b),z-rz*cos(a)*cos(b))
    },c)
  }

  box(x,y,z,w,h,d,c) {
    this.rings(2,4,(i,j)=>V(x+(j<2?w:-w)/2,y+(i-.5)*h,z+(j===0||j===3?-d:d)/2),c)
  }

  mesh(name,roughness,metalness=0) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}))
    mesh.name=name
    return mesh
  }
}

const skin=0xd99b78, cheek=0xca8466, lip=0xb26655, hair=0x39251f
const rubber=0x18212a, slate=0x41525e, seam=0x132632, navy=0x263d50, webbing=0x21303c
const flame=0xe96323, fold=0xb7431c, amber=0xff9e32, silver=0xcbd8d6, steel=0x91a5ae

function head({flesh,cloth,detail}) {
  // The lower jaw sweeps back toward the ears. Facial features are anchored
  // directly to the same surface as the cheeks, including their curvature.
  const rows=[
    // height from skull centre, half width, anterior and posterior reaches
    [-112,8,83,-67],[-110,19,87,-55],[-105,31,91,-32],[-99,40,91,-13],
    [-92,48,89,1],[-85,54,86,15],[-78,58,87,24],[-73,60,89,29],
    [-67,62,90,35],[-61,63,91,41],[-54,65,90,49],[-47,66,89,58],
    [-40,68,88,69],[-31,71,87,80],[-22,73,86,89],[-14,74,86,94],
    [-7,75,86,97],[0,75,86,99],[7,75,86,100],[13,74,87,100],
    [19,74,89,100],[25,74,90,99],[31,74,90,98],[42,75,89,96],
    [54,76,86,93],[66,75,82,88],[78,72,75,81],[89,66,66,73],
    [99,56,53,61],[108,44,39,47],[115,27,21,31],[118,8,3,14]
  ]
  function profile(y) {
    let i=1
    while(rows[i][0]<y&&i<rows.length-1)i++
    const a=rows[i-1], b=rows[i], t=(y-a[0])/(b[0]-a[0])
    return [y,...a.slice(1).map((v,j)=>v+(b[j+1]-v)*t)]
  }
  function front(x,[y,w,f,b]) {
    const d=abs(x), k=2+.47*bell((y+6)/87)
    const arch=pow(max(0,1-pow(d/w,k)),1/k)
    const socket=bell((d-31)/20)
    const relief=socket*(4.4*bell((y-21)/8)-4.8*bell((y-6)/10))
      + 4*bell((d-43)/18)*bell((y+16)/15)
      + 3.7*bell(d/21)*bell((y+62)/20)
      + 2*bell(d/11)*bell((y-13)/14)
      - 2.2*bell((d-34)/11)*bell((y+50)/19)
    return (f-b)/2+arch*((f+b)/2+relief)
  }
  const onFace=(x,y,offset=0)=>V(x,680+y,-94-front(x,profile(y))-offset)
  const xyz=(x,y,offset)=>onFace(x,y,offset).toArray()
  const n=52
  const surface=(i,j)=>{
    const [y,w,f,b]=rows[i], a=tau*j/n, x=w*sin(a)
    return V(x,680+y,-94+(cos(a)>0?-front(x,rows[i]):(b-f)/2-(b+f)/2*cos(a)))
  }
  flesh.rings(rows.length,n,surface,(i,j)=>{
    const {x,y:Y}=surface(i,j),y=Y-680, d=abs(x)
    const shade=(d-31)/21
    let c=mix(skin,cheek,.63*bell((d-44)/20)*bell((y+20)/20))
    c=mix(c,0x854939,bell(shade)*(.65*bell((y-9)/12)+.16*bell((y+5)/8)))
    const beard=(1-bell(d/40)*bell((y+61)/13))*min(1,max(0,(d*.63-y-61)/23))
    c=mix(c,0x704c42,.5*beard)
    return tint(c,1-.23*bell((y+110)/11)-.22*max(0,-cos(tau*j/n)))
  })

  // One continuous bridge, tip and septum, plus alar wings.
  const nose=[
    [-48,8,.2],[-46,12,4],[-43,15,9],[-39,16,17],[-35,16,22],
    [-31,16,22],[-27,15,20],[-20,14,17],[-12,13,14],[-4,13,10],
    [4,13,6],[12,14,3],[21,16,.15]
  ]
  flesh.grid(nose.length,15,(i,j)=>{
    const [y,w,h]=nose[i], u=(j-7)/7
    return onFace(u*w,y+5*bell((y+44)/7)*u*u,h*pow(max(0,cos(u*PI/2)),1.65)-.28)
  },(i,j)=>mix(skin,cheek,.9*bell((i-1)/3)+.11*abs(j-7)/7))
  for(const s of sides){
    flesh.oval(s*10.6,643,-185,6.4,5.8,6.9,0xcb8868,10,6)
    flesh.oval(s*8.3,639,-190,3.3,1.45,2.1,0x65342b,9,5)

    // Almond-shaped sclera, foreshortened eyelid margins and a clipped iris.
    function eye(x,v) {
      const u=(x-31)/15, open=max(0,1-u*u)
      return onFace(s*x,6.6+1.25*u+(v-.445)*10*open,1+open*(3.3+1.8*(1-(2*v-1)**2)))
    }
    flesh.grid(7,23,(i,j)=>eye(16.05+j*29.9/22,i/6),
      (i,j)=>mix(0xeadcd1,0x986f5d,.35*pow(abs(j-11)/11,3)+.35*pow(i/6,4)),false,s<0)
    const iris=(i,j)=>{
      const x=(j-10)*.56, h=sqrt(max(0,5.75**2-x*x))
      const span=10*(1-(x/15)**2)
      const lo=max(.01,.42-h/span), hi=min(.99,.42+h/span)
      const p=eye(31+x,lo+(hi-lo)*i/10)
      p.z-=.24
      return p
    }
    detail.grid(11,21,iris,(i,j)=>{
      const p=iris(i,j), d=Math.hypot(abs(p.x)-31,p.y-686.3)
      return d>5?0x29251e:d<2.85?0x100e10:tint(0x705139,.72+.28*sin(j*43))
    },false,s<0)
    const gleam=eye(29.3,.69)
    detail.oval(gleam.x,gleam.y,gleam.z-.31,.78,.74,.52,0xf1dfcf,6,4)
    for(const edge of [0,1]){
      const path=[]
      for(let j=0;j<=12;j++) {
        const p=eye(16+j*2.5,edge)
        path.push([...p.toArray(),(.38+sin(j*PI/12))*(edge?.91:.74)])
      }
      flesh.cord(path,1,edge?0x5f362b:0xbd8066)
      const lid=(i,j)=>{
        const p=eye(16+j*2.5,edge)
        return onFace(p.x,p.y-680+(edge?1:-1)*(1+5*sin(j*PI/12))*i/3,
          (.9+sin(j*PI/12)**2*3.9)*(1-i/3)+1.1*sin(i*PI/3)-.15)
      }
      flesh.grid(4,13,lid,(i)=>mix(edge?0xb16c55:0xc78a71,skin,i/3),false,(edge===1)!==(s>0))
    }
    const brow=[[11,20,.6],[15,21,2.2],[21,22,2.9],[31,24.5,3],
      [39,25.3,2.6],[46,24,1.9],[52,21,1.15],[56,18,.18]]
    cloth.cord(brow.map(([x,y,r])=>[...xyz(s*x,y,.65),r]),2,0x56382c,7)
  }

  function mouth(u){
    return -67+1.15*bell((abs(u)-.32)/.21)-1.6*u*u
  }
  for(const upper of [true,false]){
    flesh.grid(5,23,(i,j)=>{
      const u=(j-11)/11, v=i/4, k=1-u*u
      const width=upper?4.3+1.8*bell((abs(u)-.29)/.23):6.8
      return onFace(25*u,mouth(u)+(upper?1:-1)*width*(.08+.92*k)*v,
        (.35+(upper?3.9:3.4)*k)*(1-v)+2.4*k*sin(PI*v)-.12)
    },(i,j)=>mix(upper?0x994d40:lip,skin,pow(i/4,3)),false,!upper)
  }
  cloth.cord(Array.from({length:19},(_,i)=>{
    const u=i/9-1
    return [...xyz(25*u,mouth(u),.35+3.9*(1-u*u)),.48+.38*(1-u*u)]
  }),.8,0x552a25,5)

  // Swept short crop. The length of each strip terminates at the hairline
  // in front, follows the temples and ends at the nape in back.
  const crop=(t,a)=>{
    const u=Math.acos(cos(a))
    const line=61-7*bell(u/.35)-31*bell((u-.97)/.22)-9*sin(a)
      -59*min(1,max(0,(u-.74)/.62))-47*min(1,max(0,(u-1.6)/.65))
    const y=line+(117-line)*sin(t*PI*.485)
    const row=profile(y), [,w,f,b]=row
    const k=sin((t**.7)*PI), ripple=sin(a*24+3*t)*.75+sin(a*37+2*t)*.57
    const lift=(1+cos(a))*(1+.5*sin(a))*k
    const extra=(2.8+2.2*k+4*lift+ripple)*clamp01(t*30+.38)
    const x=w*sin(a)
    const z=cos(a)>0?-front(x,row):(b-f)/2-(b+f)/2*cos(a)
    return V(x+sin(a)*extra,680+y+t*7+4*lift,-94+z-cos(a)*extra)
  }
  cloth.rings(16,52,(i,j)=>crop(i/15,j*tau/52),(i,j)=>tint(hair,.95+.15*sin(j*7+i*.18)+.17*sin(j*3.5+i*.21)))
  for(let j=-8;j<=8;j++){
    const path=[]
    for(let i=0;i<8;i++){
      const a=j*.115+i*.027
      path.push([...crop(i*.085,a).toArray(),.25+1.4*sin(i*PI/7)])
    }
    cloth.cord(path,1,j%3?0x482e24:0x513329,4)
  }
  flesh.loft([[0,462,-42,66,64,cheek],[0,526,-58,55,58,0xae6d53],
    [0,566,-65,49,57,0xbe7b5e],[0,616,-73,55,62,skin],[0,658,-80,52,58,skin]],20)
}

const clamp01=x=>min(1,max(0,x))

function headset({cloth,detail,metal}) {
  // Elongated acoustic seals and two pivoting ear cups.
  for(const s of sides) {
    const stack=(surface,sections)=>surface.loft(sections.map(([x,h,w,c])=>[s*x,672,-85,h,w,c])
      .sort((a,b)=>a[0]-b[0]),20,'side',.88)
    stack(cloth,[[60,48,36,rubber],[73,55,41,webbing],[86,54,41,rubber],[90,47,37,seam]])
    stack(detail,[[86,50,39,slate],[89,52,41,slate],[94,52,41,navy],
      [96,51,40,0xed8424],[99,50,39,amber],[100,50,39,navy],
      [110,44,33,navy],[114,40,30,slate],[116,35,25,navy]])
    for(const d of [-1,1]){
      metal.cord([[s*100,732,-85],[s*104,722,-85+d*23],
        [s*107,700,-85+d*33],[s*108,674,-85+d*34]],3.5,steel,7)
      detail.cord([[s*107,674,-85+d*27],[s*107,674,-85+d*42,5]],8,rubber,9)
    }
    detail.box(s*118,672,-85,5,26,16,webbing)
    for(let j=-1;j<=1;j++)metal.box(s*121,672+6*j,-85,1.8,1.8,9,silver)
    detail.box(s*99,731,-85,15,26,34,seam)
    detail.box(s*106,736,-85,3,4,23,steel)
  }
  // Sweep the broad crown pad around the same ellipse as the spring steel band.
  const band=[[0,-18],[-4,-17],[-11,-14],[-11,14],[-4,17],[0,18],[4,16],[4,-16]]
  cloth.rings(27,band.length,(i,j)=>{
    const a=PI*(.86-.72*i/26),[r,z]=band[j]
    return V((108+r)*cos(a),675+(137+r)*sin(a),-85+z)
  },(i,j)=>j>4?navy:rubber)
  for(const s of sides)metal.cord(Array.from({length:19},(_,j)=>{
    const a=PI*(.14+.72*j/18)
    return [111*cos(a),675+140*sin(a),-85+s*16]
  }),1.7,steel,5)

  detail.cord([[109,651,-93],[124,651,-93]],10,rubber,12)
  metal.cord([[119,651,-93],[122,644,-119],[116,634,-155],
    [95,625,-187],[61,618,-207],[28,615,-215]],2.7,steel,8)
  detail.cord([[119,651,-93],[122,644,-119],[119,638,-141,3.3]],5,seam,8)
  cloth.oval(24,615,-215,16,9,8,rubber,12,6)
  cloth.cord([[-91,630,-78],[-103,587,-65],[-106,562,-49],
    [-99,532,-55],[-94,512,-82],[-80,495,-100]],2.7,rubber)
}

function torso({cloth,detail,metal}){
  // The suit bunches above the belt, with a reinforced yoke across the back.
  const jacket=[
    [0,90,2,154,107,fold],[0,116,2,161,115,fold],[0,138,-2,172,124,flame],
    [0,150,-4,172,127,flame],[0,162,-7,157,120,fold],[0,176,-8,164,124,flame],
    [0,193,-9,162,119,0xd7521d],[0,230,-13,159,116,flame],
    [0,259,-16,164,114,0xcd4d18],[0,276,-17,170,117,flame],
    [0,320,-22,177,117,flame],[0,365,-27,182,122,flame],[0,406,-32,187,118,flame],
    [0,434,-34,194,110,flame],[0,460,-35,203,96,flame],[0,482,-35,196,80,flame],
    [0,494,-36,172,70,flame],[0,507,-39,120,68,flame],[0,516,-41,75,62,fold]
  ]
  const yoke=jacket.map(([x,y,z,w,d,c])=>[x,y,z,w,d,a=>cos(a)<-.35&&y>232?navy:c])
  cloth.loft(yoke,32,'up',.8,(p,i,a)=>{
    const k=bell((p.y-191)/80)
    p.y+=k*(6*sin(a*3+i*.45)+3*sin(a*6))
    p.x+=2.2*sin(a*7)*k
    return p
  })
  cloth.loft([[0,458,-44,96,81,navy],[0,492,-50,97,90,webbing],
    [0,515,-53,87,82,navy],[0,526,-55,84,78,slate],
    [0,531,-57,81,74,navy],[0,535,-57,76,71,seam]],24,'up',.9,(p,i,a)=>{
    p.y-=(10+4*i)*cos(a)
    return p
  })
  const zipper=jacket.slice(1,-4).map(([x,y,z,w,d])=>[0,y,z-d-1])
  zipper.push([0,478,-137],[0,494,-137])
  cloth.cord(zipper,7,fold,8)
  metal.cord(zipper.map(([x,y,z])=>[x,y,z-6]),2.6,steel,5)
  metal.box(0,473,-144,10,21,8,steel)
  detail.box(0,458,-147,9,20,5,rubber)

  // A broad lap belt and paired shoulder restraints. The front webbing lies
  // on the actual jacket profile, running back over the shoulders.
  cloth.loft([[0,-89,1,132,91,seam],[0,-72,0,170,126,navy],[0,-35,0,182,143,navy],
    [0,18,0,183,141,navy],[0,64,0,170,124,navy],[0,108,1,155,109,navy]],24,'up',.78)
  cloth.loft([[0,59,0,172,128,seam],[0,63,0,176,132,webbing],
    [0,102,0,169,123,webbing],[0,107,0,165,121,seam]],24,'up',.75)
  for(const s of sides){
    const strap=[
      [27,92,-133],[45,142,-139],[66,190,-132],[85,267,-132],[102,337,-137],
      [111,381,-142],[114,410,-139],[117,449,-124],[119,475,-111],[119,492,-96],
      [118,505,-79],[116,513,-56],[114,514,-28],[112,509,1],[109,495,25],
      [108,470,50],[105,409,80],[97,350,92],[79,250,101],[72,177,117],[70,148,124],[66,100,119]
    ]
    const section=[[-25,0],[-23,-4],[23,-4],[25,0],[23,4],[-23,4]]
    cloth.rings(strap.length,6,(i,j)=>{
      const [x,y,z]=strap[i], [u,v]=section[j]
      const prev=strap[max(0,i-1)], next=strap[min(strap.length-1,i+1)]
      const a=Math.atan2(next[2]-prev[2],next[1]-prev[1])
      return V(s*x+u,y-v*sin(a),z+v*cos(a)+s*u*.20*cos(a))
    },(i,j)=>j===1||j===2?navy:rubber)
    for(const d of sides)cloth.cord(strap.slice(0,11).map(([x,y,z])=>[s*(x+d*20),y+2,z-4+d*4]),1.25,slate,4)
    // Double-bar strap adjusters and a small high visibility tab.
    detail.box(s*107,355,-145,54,55,11,rubber)
    for(const d of sides){
      metal.box(s*107,355+24*d,-152,59,7,8,steel)
      metal.box(s*107+26*d,355,-152,6,50,8,steel)
    }
    cloth.box(s*107,355,-154,43,29,4,webbing)
    cloth.box(s*107,355,-157,35,5,2,silver)
    cloth.box(s*81,254,-138,39,24,7,amber)
    cloth.box(s*81,254,-143,38,12,3,silver)
    detail.box(s*42,86,-140,38,36,17,slate)
  }
  metal.loft([[0,87,-128,42,42,steel],[0,87,-148,43,43,steel],
    [0,87,-152,39,39,slate],[0,87,-156,35,35,rubber]],20,'ahead')
  detail.loft([[0,87,-154,28,28,seam],[0,87,-158,27,27,0xa7331c],
    [0,87,-163,23,23,0xf45824]],16,'ahead')
  metal.box(0,87,-164,24,4,3,silver)
}

// The shoulder and upper sleeve run upward from the elbow. A sloping
// reflective band sits above the folds on the inside of the elbow.
function sleeve({cloth,detail},s){
  const upper=[
    [240,88,-88,30,31,seam],[240,96,-88,48,53,navy],[240,120,-88,59,64,navy],
    [238,156,-82,60,64,navy],[236,171,-78,56,57,fold],[235,184,-78,58,65,flame],
    [234,202,-75,53,56,fold],[232,214,-72,59,64,flame],[227,243,-69,57,61,flame],
    [225,262,-65,58,62,fold],[222,279,-62,58,63,flame],[221,287,-61,60,65,fold],
    [220,290,-60,61,65,slate],[217,310,-57,62,67,silver],[217,313,-57,62,67,fold],
    [214,329,-54,62,68,flame],[207,374,-48,66,74,flame],[203,404,-45,69,78,flame],
    [198,435,-42,68,76,flame],[194,453,-41,60,71,flame],
    [188,470,-40,49,58,flame],[181,483,-39,32,44,flame],[174,491,-39,15,27,fold]
  ]
  const mirror=profile=>profile.map(([x,...p])=>[s*x,...p])
  cloth.loft(mirror(upper),20,'up',.94,(p,i,a)=>{
    p.y+=6*s*sin(a)+4*cos(a)
    if(i>3 && i<10)p.y+=sin(a*2+i*.58)*8
    return p
  })
  const lower=[
    [240,148,-43,29,39,navy],[240,149,-76,54,53,navy],[240,148,-104,60,59,navy],
    [240,148,-119,61,60,navy],[239,150,-135,60,58,fold],[238,152,-149,59,54,flame],
    [237,153,-162,55,53,fold],[236,155,-180,61,57,flame],[235,158,-203,60,56,flame],
    [233,162,-225,55,52,flame],[232,164,-243,52,49,flame],[231,165,-253,48,44,fold],
    [231,168,-272,50,47,flame],[230,169,-282,49,45,0xcb5023],[229,170,-287,48,44,silver],
    [228,172,-298,46,43,silver],[228,173,-301,46,43,fold],[227,175,-318,44,40,flame],
    [227,175,-330,40,37,fold],[227,176,-338,36,34,navy]
  ]
  cloth.loft(mirror(lower),18,'ahead',.93,(p,i,a)=>{
    if(i>2&&i<18)p.z+=6*sin(a+.6)+3*sin(2*a+i*.5)
    return p
  })
  detail.loft(mirror([[228,175,-320,42,40,rubber],[228,175,-325,45,43,navy],
    [226,177,-347,43,40,navy],[226,178,-351,40,38,rubber]]),16,'ahead',.85)
  detail.box(s*226,218,-336,43,6,23,slate)
  detail.box(s*226,222,-336,25,3,14,rubber)

  // A stitched flag patch, curved around the port sleeve.
  if(s<0) {
    const patch=(y0,y1,z0,z1,r,c)=>cloth.grid(4,7,(i,j)=>{
      const y=y0+(y1-y0)*i/3, z=z0+(z1-z0)*j/6
      const angle=Math.asin(z/76)
      return V(-210+y*.105-r*cos(angle),379+y,-48+y*.12+z)
    },c,false,true)
    patch(-26,26,-36,36,68,seam)
    patch(-24,24,-33,33,69,0xc42f34)
    patch(-6,6,-33,33,70,silver)
    patch(-24,24,-15,-3,70.3,silver)
    patch(-3,3,-33,33,71,0x214475)
    patch(-24,24,-12,-6,71.3,0x214475)
  }
}

function grip({cloth,detail,metal},s){
  // The mount sits on the padded knee, beneath a folded rubber gaiter.
  const x=190*s, z=-432
  detail.loft([[x,44,z,43,58,seam],[x,65,z,47,63,slate],
    [x,74,z,46,61,navy],[x,79,z,42,58,rubber]],16,'up',.57)
  metal.loft([[x,78,z,39,39,steel],[x,84,z,39,39,slate],[x,86,z,36,36,rubber]],16)
  const lever=[
    [84,35,rubber],[91,32,slate],[94,26,seam],[98,31,slate],[101,23,seam],
    [106,26,slate],[110,18,rubber],[116,14,rubber],[118,12,steel],[133,12,steel],
    [134,22,navy],[140,24,slate],[145,17,rubber],[217,17,webbing],
    [223,20,rubber],[235,20,slate],[240,17,navy]
  ]
  detail.loft(lever.map(([y,r,c])=>[x,y,z,r,r,c]),12)
  detail.loft([[x,239,z,11,11,seam],[x,244,z,10,10,0xe15529],
    [x,246,z,8,8,amber]],10)

  // Palm, reinforced knuckles, articulated fingers and the opposing thumb.
  const palm=[
    [226,178,-337,35,32,rubber],[225,179,-355,33,32,rubber],
    [222,181,-375,32,38,webbing],[219,183,-397,28,43,webbing],
    [220,184,-416,22,44,webbing],[221,185,-433,18,42,rubber],
    [218,186,-443,14,38,rubber],[216,187,-448,8,33,rubber]
  ]
  cloth.loft(palm.map(([px,...p])=>[s*px,...p]),14,'ahead',.77)
  detail.loft([[s*224,181,-357,29,28,slate],[s*233,183,-376,24,34,slate],
    [s*236,184,-399,17,34,navy],[s*234,185,-418,11,32,slate]],10,'ahead',.79)
  for(let i=0;i<4;i++){
    const y=216-20*i, r=10.7-i*.45
    const finger=[
      [225,y,-421,r],[223,y,-437,r+1],[217,y,-448,r],
      [203,y-1,-456,r-.8],[190,y-2,-459,r],[177,y-3,-456,r-.7],
      [168+i*1.3,y-5,-448,r-.9],[164+i*1.4,y-7,-437-i*3,r-1.4],[164+i,y-7,-432-i*4,4]
    ]
    cloth.cord(finger.map(([px,...p])=>[s*px,...p]),r,webbing,8)
    detail.oval(s*232,y,-429,7,r-1.5,11,slate,8,4)
    detail.cord([[s*215,y+1,-448],[s*208,y,-452]],r+.5,rubber,8)
  }
  cloth.cord([[s*211,196,-377,15],[s*195,208,-386,16],[s*182,217,-395,15],
    [s*174,225,-406,13],[s*173,232,-419,12],[s*175,236,-426,9],[s*177,238,-430,4]],14,webbing,9)
  detail.cord([[s*188,222,-389],[s*180,229,-399]],6,slate,6)
}

function leg({cloth,detail,metal},s){
  const mirror=profile=>profile.map(([x,...p])=>[s*x,...p])
  const thigh=[
    [82,-19,84,65,64,navy],[86,-12,33,95,86,navy],[97,-5,-48,96,93,navy],
    [106,-5,-103,99,96,navy],[115,-8,-132,95,95,navy],[119,-11,-148,91,87,webbing],
    [123,-9,-164,97,95,navy],[127,-8,-192,98,92,0x2d465a],[132,-7,-223,93,85,navy],
    [136,-6,-270,89,81,navy],[141,-7,-299,86,78,navy],[144,-6,-321,81,73,webbing],
    [147,-6,-333,86,79,navy],[150,-3,-354,80,74,navy],[154,0,-378,76,69,webbing],
    [157,1,-399,76,71,navy],[160,2,-427,74,69,navy],[161,2,-454,70,65,navy],
    [161,-3,-479,60,58,navy],[162,-8,-498,38,38,seam]
  ]
  cloth.loft(mirror(thigh),20,'ahead',.87,(p,i,a)=>{
    if(i>2&&i<13) p.z+=sin(2*a+i*.5)*9
    return p
  })
  // Gusseted cargo pockets on the outside of each thigh.
  cloth.loft(mirror([[205,-46,-245,20,61,seam],[209,-35,-245,26,76,navy],
    [211,25,-245,26,78,0x345166],[205,42,-245,23,72,seam]]),16,'up',.43)
  cloth.loft(mirror([[225,15,-245,16,74,webbing],[225,20,-245,18,77,slate],
    [218,44,-245,20,76,navy],[210,49,-245,17,72,navy]]),14,'up',.4)
  detail.box(s*241,11,-245,6,29,33,rubber)
  metal.box(s*245,14,-245,2,5,23,steel)
  // Tension strap for the control plate.
  cloth.loft(mirror([[155,0,-377,79,73,seam],[158,0,-381,80,74,slate],
    [161,1,-407,80,75,slate],[161,1,-411,79,74,seam]]),20,'ahead',.8)
  cloth.loft(mirror([
    [167,-317,-493,48,51,seam],[167,-287,-489,48,51,navy],
    [167,-270,-487,49,52,navy],[167,-254,-486,54,53,webbing],
    [167,-246,-485,58,60,slate],[167,-235,-483,59,60,silver],
    [167,-226,-481,56,58,webbing],[167,-210,-477,60,63,navy],
    [167,-184,-471,64,68,navy],[166,-143,-454,69,77,navy],
    [165,-112,-441,69,76,navy],[164,-89,-438,65,71,webbing],
    [163,-70,-439,70,74,navy],[163,-48,-440,69,74,navy],
    [162,-20,-439,72,72,navy],[161,12,-437,68,66,navy],
    [160,32,-433,59,54,navy],[160,48,-431,42,39,navy]
  ]),20,'up',.91,(p,i,a)=>{
    if(i>1&&i<12)p.y+=6*sin(2*a+i*.7)+3*cos(a)
    return p
  })
  detail.loft(mirror([[163,-104,-489,43,18,seam],[163,-95,-493,54,21,slate],
    [163,-63,-495,62,25,webbing],[163,-27,-492,64,31,webbing],
    [163,8,-488,62,31,slate],[163,30,-481,55,28,slate],[163,48,-466,39,23,navy]]),16,'up',.78)
  for(let i=0;i<3;i++)detail.cord([[s*118,-34-20*i,-516+2*i],
    [s*156,-38-20*i,-523+2*i],[s*189,-37-20*i,-522+2*i],[s*210,-32-20*i,-515+2*i]],3,slate,6)
}

function boot({cloth,detail,metal},s){
  // The boot turns out slightly from the ankle. Shorten the outer toe
  // and narrow the heel while retaining the flat sole on the footrest.
  const form=p=>{
    const u=(p.x-167*s)/65, t=(p.z+555)/126
    p.x+=s*(.09*(-p.z-488))-u*max(0,t)*13
    p.z+=max(0,u*s)*max(0,-t)*19
    return p
  }
  const layers=(surface,profile,n=20)=>surface.loft(profile.map(row=>[s*167,...row]),n,'up',.65,form)
  layers(detail,[
    [-418,-551,61,129,seam],[-414,-551,65,132,rubber],
    [-403,-551,65,133,rubber],[-399,-551,66,134,slate],
    [-395,-551,65,132,slate],[-391,-551,65,132,rubber],
    [-370,-551,63,129,webbing],[-357,-551,59,125,slate],
    [-349,-548,55,114,webbing],[-345,-534,54,97,navy],
    [-328,-510,55,75,webbing],[-311,-497,53,66,navy],
    [-286,-491,54,60,webbing],[-269,-490,57,62,rubber],
    [-263,-490,56,61,slate],[-258,-490,51,57,webbing]
  ],24)
  for(let j=0;j<9;j++){
    const z=-447-26*j, x=s*(167+.09*(-z-488))
    detail.box(x,-419,z,(j===0||j===8)?78:j<4?94:108,7,16,seam)
  }
  // Lace crossings lie on a padded tongue, with metal eyelets.
  const laces=[[ -361,-615],[-350,-607],[-336,-593],[-322,-579],[-308,-565],[-293,-557],[-279,-551]]
  cloth.loft(laces.map(([y,z])=>[s*172,y,z+10,37,17,webbing]),12,'up',.62)
  for(let i=0;i<6;i++){
    const [y,z]=laces[i], [yy,zz]=laces[i+1]
    for(const d of sides) {
      const x=s*172
      metal.cord([[x+d*27,y,z+3],[x+d*27,y,z-7]],4.8,steel,7)
      cloth.cord([[x+d*27,y,z-7],[x,(y+yy)/2,(z+zz)/2-9+d*2],[x-d*27,yy,zz-7]],2.5,slate,6)
    }
  }
  cloth.cord([[s*167,-275,-445],[s*167,-246,-439],[s*167,-240,-434],
    [s*167,-241,-427],[s*167,-248,-424],[s*167,-275,-432]],3.7,amber,6)
}

export function pilot(){
  const group=new T.Group()
  group.name='Pilot'
  const materials={flesh:new Surface(),cloth:new Surface(),metal:new Surface(),detail:new Surface()}
  head(materials)
  headset(materials)
  torso(materials)
  for(const side of sides){
    sleeve(materials,side)
    grip(materials,side)
    leg(materials,side)
    boot(materials,side)
  }
  group.add(materials.flesh.mesh('Face and neck',.67),
    materials.cloth.mesh('Coverall and webbing',.88),
    materials.detail.mesh('Controls and trim',.46),
    materials.metal.mesh('Fittings',.34,.56))
  return group
}
