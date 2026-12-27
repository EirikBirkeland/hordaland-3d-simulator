import * as T from '../../../vendor/three/three.module.js'

const {PI,cos,sin,abs,min,max}=Math
const tau=2*PI
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const shade=(c,k)=>c.map(v=>min(v*k,1))
const noise=n=>T.MathUtils.euclideanModulo(43758.5453*sin(17.191*n+7.31),1)
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const radial=(a,b)=>vec(cos(a)*cos(b),sin(b),-sin(a)*cos(b))
const up=vec(0,1,0)
const plum=[.089,.031,.036],umber=[.166,.088,.064],rose=[.56,.212,.17]
const coral=[.80,.439,.308],horn=[.755,.658,.485],ivory=[.915,.838,.632]
const shale=[.335,.305,.252],sage=[.237,.267,.188]

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const pick=(...a)=>a[lod]
  const positions=[],colours=[],indices=[]
  // Work in mm. The underside of the test sits above the tips of the oral spines.
  const radius=23.5,height=16,centre=22.5
  function vertex(p,c){
    positions.push(p.x,p.y,p.z)
    colours.push(...c)
    return colours.length/3-1
  }
  function join(a,b){
    const n=max(a.length,b.length)
    for(let i=0;i<n;i++){
      const j=(i+1)%n,p=a[i%a.length],q=a[j%a.length],s=b[i%b.length],t=b[j%b.length]
      if(p!==q)indices.push(p,q,s)
      if(s!==t)indices.push(q,t,s)
    }
  }
  // Sweep closed profiles along a local axis. Single-vertex ends avoid degenerate caps.
  function profile(origin,axis,n,sections,flute){
    const u=vec(0,0,1)
    if(abs(axis.z)>.92)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=axis.clone().cross(u)
    let last
    for(const [z,r,c] of sections){
      const ring=[],o=origin.clone().addScaledVector(axis,z)
      if(r===0)ring.push(vertex(o,c))
      else for(let i=0;i<n;i++){
        const a=tau*i/n
        const [w,tint]=flute?flute(a,z,r,c):[r,c]
        const p=o.clone().addScaledVector(u,w*cos(a)).addScaledVector(v,w*sin(a))
        ring.push(vertex(p,tint))
      }
      if(last)join(last,ring)
      last=ring
    }
  }

  // Five slightly meandering ambulacra run pole to pole between paired columns of plates.
  const wave=b=>.043*sin(5*b)
  function shell(a,b){
    const f=5*(a-wave(b)),r=cos(b)*(radius-.45*cos(f)-.28*cos(2*f))
    return vec(r*cos(a),centre+height*sin(b),-r*sin(a))
  }
  const around=pick(10,20,40,100),bands=pick(5,11,21,43)
  let prev=[vertex(vec(0,centre-height,0),plum)]
  for(let j=1;j<bands;j++){
    const b=PI*(j/bands-.5),ring=[]
    for(let k=0;k<around;k++){
      const a=tau*k/around+wave(b)
      const pore=cos(5*(a-wave(b))),grain=noise(370*j+k)
      const line=cos(12*b+.7*sin(5*a))
      const body=mix(plum,rose,.44-.19*pore+.31*grain-.16*line)
      const c=mix(body,coral,max(0,-cos(10*(a-wave(b))))*.53)
      const p=shell(a,b).addScaledVector(radial(a,b),(.35*grain-.13)*cos(b))
      ring.push(vertex(p,shade(c,.86+.14*sin(b)+.15*grain)))
    }
    join(prev,ring)
    prev=ring
  }
  join(prev,[vertex(vec(0,centre+height,0),plum)])

  // A low hemispherical joint, striated muscle collar, narrow neck and long calcite shaft.
  function pencil(o,d,h,r,seed){
    const stone=mix(shale,[.52,.368,.237],noise(seed+11))
    const weather=noise(seed+27)
    const tip=mix(horn,sage,.26+.62*weather)
    const collar=mix(rose,coral,noise(seed+5))
    const sections=[[-1.8*r,0,plum]]
    function add(z,w,c){sections.push([z,w*r,c])}
    const neck=min(4.9*r,h*.39)
    if(!lod){
      add(-.28*r,1.97,collar)
    }else{
      add(-.52*r,1.61,umber)
      if(lod>=2)add(.14*neck,1.81,collar)
      if(lod===3){
        add(.29*neck,1.77,rose)
        add(.38*neck,1.52,plum)
        add(.44*neck,1.46,coral)
      }
      add(.53*neck,1.13,ivory)
      if(lod===3)add(.63*neck,1.16,horn)
      if(lod>=2){
        add(.73*neck,1.42,collar)
        add(.84*neck,1.34,umber)
      }
      add(neck,1.17,shade(stone,.82))
      const count=pick(0,1,2,12)
      for(let j=1;j<=count;j++){
        const t=.95*j/(count+1)
        const w=1.16-.35*t+.15*sin(PI*t)
        add(neck+(h-neck)*t,w,mix(stone,tip,.55*t*t))
      }
      if(lod===3)add(h-.90*r,.83,tip)
      add(h-.34*r,.73,tip)
      if(lod>=2)add(h-.09*r,.55,mix(horn,tip,.56))
    }
    add(h,0,horn)
    profile(o,d,pick(3,4,6,16),sections,(a,z,w,c)=>{
      const rib=cos(8*a+.23*sin(z*.19+seed))
      const fleck=noise(a*12+z*6+seed)
      const patches=cos(.28*z+seed+1.3*sin(2*a))+sin(z*.66+1.8*cos(a+seed))
      const crust=z>neck?max(0,patches-1.07)*weather:0
      const tint=mix(c,weather>.67?umber:sage,.88*crust)
      const gain=.94+.13*rib+.19*(fleck-.4)+.04*patches
      return [w*(1+.056*rib+.19*crust+.04*fleck),shade(tint,gain)]
    })

    // Small overlapping secondary spines lean inwards over the joint.
    const guards=pick(0,0,5,14)
    if(!guards)return
    const u=d.clone().cross(up).normalize(),v=d.clone().cross(u)
    for(let j=0;j<guards;j++){
      const a=tau*j/guards+seed
      const side=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
      const base=o.clone().addScaledVector(side,r*2.02).addScaledVector(d,-.85*r)
      const direction=d.clone().addScaledVector(side,-.175).normalize()
      const length=neck*(.73+noise(seed+j*7)*.43)
      const tint=mix(horn,coral,.27*noise(seed+4*j))
      const guard=[[-.6*r,0,plum],[.35*r,.54*r,rose]]
      if(lod===3)guard.push([length*.52,.49*r,collar])
      guard.push([length*.87,.34*r,tint],[length,0,ivory])
      profile(base,direction,pick(0,0,3,5),guard)
    }
  }

  // Stagger adjacent rows and tilt the shorter lower pencils to meet the seabed.
  for(let arm=0;arm<5;arm++)for(const side of [-1,1])for(let j=0;j<5;j++){
    const seed=arm*197+j*19+side*53
    const b=[-1.06,-.55,-.025,.476,.98][j]+side*.093+.052*(noise(seed)-.5)
    const a=(arm+.5)*tau/5+side*(.24+.032*cos(2*b))+wave(b)+.052*(noise(seed+1)-.5)
    const o=shell(a,b)
    const width=[.91,1.29,1.57,1.53,1.20][j]*(.91+.21*noise(seed+2))
    const length=[15,49,76,68,57][j]*(.75+.32*noise(seed+3))
    const az=a+.31*(noise(seed+7)-.5)+.072*side
    let elevation=[-.8,-.31,.087,.52,1.046][j]+.28*(noise(seed+6)-.5)+side*.12
    elevation=max(elevation,Math.asin(-min(.98,(o.y-width*.78)/length)))
    pencil(o,radial(az,elevation),length,width,seed)
  }

  if(lod>=2){
    // Paired files of tube feet with pale flared discs on slender amber stalks.
    const feet=pick(0,0,6,21)
    for(let arm=0;arm<5;arm++)for(const side of [-1,1])for(let j=0;j<feet;j++){
      const seed=503*arm+37*j+side*13,b=2.49*((j+.5+side*.12)/feet-.5)
      const a=tau*arm/5+wave(b)+side*.057
      const o=shell(a,b),d=radial(a+.48*(noise(seed)-.5),b+.15*sin(3*b))
      const h=min(3+6*noise(seed+1),o.y-.7)
      const foot=[[-1.3,0,plum],[-.21,.67,rose]]
      if(lod===3)foot.push([.31*h,.32,coral],[.79*h,.24,horn],[h-.58,.28,horn])
      foot.push([h-.2,.50,ivory],[h,0,umber])
      profile(o,d,lod===3?6:3,foot)
    }
    // Beaded seams mark the edges of the ambulacral and interambulacral plates.
    if(lod===3)for(let arm=0;arm<5;arm++)for(let row=0;row<5;row++){
      for(let j=0;j<22;j++){
        const seed=arm*380+row*53+j,b=2.31*((j+.5)/22-.5)
        const a=tau*arm/5+[.13,.39,.628,.865,1.126][row]+wave(b)+.027*sin(28*b+row)
        const h=(1.4+2.13*noise(seed))*cos(b*.58)
        profile(shell(a,b),radial(a+.3*(noise(seed+1)-.5),b+.23),4,[
          [-1.06,0,plum],[.11,.74,rose],[h*.75,.53,mix(coral,horn,noise(seed+2))],[h,0,horn]
        ])
      }
    }
    // Apical ring and recessed opening above, five scraping teeth below.
    profile(vec(0,centre+height,0),up,lod===3?40:15,[
      [-1.8,0,plum],[-.54,5.6,umber],[.36,4.4,rose],[.85,2.55,coral],[.56,1.93,umber],[.1,0,plum]
    ],(a,z,w,c)=>[w*(1+.13*cos(5*a)),shade(c,.86+.23*cos(10*a))])
    for(let j=0;j<25;j++){
      const a=tau*j/25,base=shell(a,1.348+.039*sin(5*a))
      const h=1.17+1.4*noise(31*j)
      profile(base,radial(a,1.23),lod===3?6:3,[
        [-1,0,plum],[.08,.79,rose],[.74*h,.53,coral],[h,0,horn]
      ])
    }
    for(let k=0;k<5;k++){
      const a=tau*k/5
      const base=radial(a,0).multiplyScalar(3.6)
      base.y=centre-height
      profile(base,radial(a+PI,-1.08),lod===3?8:4,[
        [-1.5,0,plum],[-.3,1.63,rose],[1.77,1.08,coral],[3.7,.61,horn],[5.8,0,ivory]
      ])
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  geometry.translate(0,-geometry.boundingBox.min.y,0)
  geometry.scale(.001,.001,.001)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Ribbed slate pencils, protective rosettes and paired tube feet'
  const root=new T.Group()
  root.name='Pencil urchin (Cidaris cidaris)'
  root.userData.size=.19
  root.add(mesh)
  return root
}
