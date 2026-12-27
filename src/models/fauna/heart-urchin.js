import * as T from '../../../vendor/three/three.module.js'

const {PI, floor, abs, min, max, sin, cos, exp, hypot, acos}=Math
const tau=2*PI
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const clip=x=>max(0,min(1,x))
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
const shade=(a,k)=>a.map(v=>clip(v*k))
const fawn=[.55,.348,.148], honey=[.76,.52,.212], cream=[.97,.875,.617]
const plum=[.12,.042,.031], oxide=[.416,.096,.035]
const rays=[0,1.16,-1.16,2.47,-2.47]

// Measurements in mm. The anterior ambulacrum cuts through both the
// crown and the leading edge. The other four petals stop on the shoulders.
function shell(t,a){
  const h=cos(t),r=sin(t)*(1+.15*h*h),u=r*cos(a),w=r*sin(a)
  const furrow=bell(w/(.106+.075*max(0,u)))*clip(3.3*u)
  let petal=0
  for(let k=1;k<rays.length;k++){
    const ray=rays[k]
    const s=u*cos(ray)+w*sin(ray)
    const d=w*cos(ray)-u*sin(ray)
    petal+=bell(d/.102)*bell((s-.43)/.34)*clip(6*s)*clip(3*h)
  }
  const x=1.4+24.1*u-5.25*furrow*u*u
  const z=21.3*w*(1+.146*u-.07*u*u)
  const mouth=h<0?hypot((x-12)/1.67,z/4.1):99
  const y=14+(h>=0
    ? h*(16.5-3.5*u+1.5*bell((u+.51)/.32)-3.6*furrow-.95*petal)
    : h*(11.55+4.95*r*r)+1.08*bell(mouth))
  const vent=u<-.72?hypot((y-17.7)/4.2,z/4.55):99
  const collar=u<-.72?hypot((y-9.6)/2.7,z/5.1):99
  const band=max(bell((vent-1)/.15),bell((collar-1)/.17))
  return {p:vec(x,y,z),h,furrow,petal,vent,mouth,band}
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const pick=(...v)=>v[lod]
  const sides=pick(20,32,56,120),rows=pick(8,16,28,64)
  const pos=[],rgb=[],indices=[],rings=[]
  let seed=77093
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function point(p,c){
    pos.push(p.x,p.y,p.z)
    rgb.push(...c)
    return rgb.length/3-1
  }
  for(let i=0;i<=rows;i++){
    const ring=[]
    for(let j=0;j<(i===0||i===rows?1:sides);j++){
      const {p,h,furrow,petal,vent,mouth,band}=shell(PI*i/rows,tau*j/sides)
      const {x,y,z}=p
      const freckle=rand()-.5
      const clouds=sin(.49*x+.21*z)*sin(.66*y-.3*z)+.43*sin(.9*z-.2*x)
      const tint=.27+.104*clouds+.15*h+.18*freckle
      let c=mix(fawn,cream,clip(tint))
      c=mix(c,plum,.6*furrow+.57*petal)
      c=mix(c,oxide,max(band, .78*bell((mouth-1)/.45)))
      c=mix(c,plum,clip(max(2-4*vent,2-2*mouth)))
      ring.push(point(p,shade(c,(.88+.115*h)+.34*freckle)))
    }
    rings.push(ring)
  }
  function at(i,j){
    const ring=rings[i]
    return ring[(j+sides)%ring.length]
  }
  for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){
    const a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1)
    if(a!==b)indices.push(a,b,c)
    if(c!==d)indices.push(c,b,d)
  }

  // Anchor each spine directly in a face of the current tessellation.
  // That keeps the finer bristles attached even at the rim of the groove.
  const read=k=>vec().fromArray(pos,3*k)
  function anchor(t,a){
    const v=rows*t/PI,u=sides*((a/tau)%1+1)
    const i=floor(v),j=floor(u),s=v-i,f=u-j
    const p=read(at(i,j)),q=read(at(i,j+1)),b=read(at(i+1,j)),d=read(at(i+1,j+1))
    const base=f+s<=1?p.multiplyScalar(1-f-s).addScaledVector(q,f).addScaledVector(b,s)
      :d.multiplyScalar(f+s-1).addScaledVector(q,1-s).addScaledVector(b,1-f)
    const tangent=shell(t,a+.001).p.sub(shell(t,a-.001).p)
    const n=tangent.cross(shell(t+.001,a).p.sub(shell(t-.001,a).p)).normalize()
    return {base,n}
  }

  // Closed triangular shafts. Larger radioles have a bent second section,
  // and the digging spines broaden into flattened spatulas at their ends.
  function bristle(base,axis,length,radius,root,tip,bent,blade=false){
    const u=vec(0,0,1)
    if(abs(axis.z)>.89)u.set(0,1,0)
    u.cross(axis).normalize().applyAxisAngle(axis,tau*rand())
    const v=vec().crossVectors(axis,u)
    const ring=(center,r,c,flat)=>{
      const first=pos.length/3
      for(let i=0;i<3;i++){
        const a=i*tau/3
        point(center.clone().addScaledVector(u,r*cos(a))
          .addScaledVector(v,r*sin(a)*flat),shade(c,.89+.08*i))
      }
      return first
    }
    const start=base.clone().addScaledVector(axis,-radius*.62)
    let k=ring(start,radius,root,1)
    indices.push(k,k+2,k+1)
    if(bent){
      const mid=base.clone().addScaledVector(axis,length*(blade?.82:.56))
        .addScaledVector(v,.046*length)
      const m=ring(mid,radius*(blade?1.44:.67),mix(root,tip,.74),blade?.39:.86)
      for(let j=0;j<3;j++){
        const l=(j+1)%3
        indices.push(k+j,k+l,m+j,m+j,k+l,m+l)
      }
      k=m
    }
    const end=point(base.clone().addScaledVector(axis,length),tip)
    for(let j=0;j<3;j++)indices.push(k+j,k+(j+1)%3,end)
  }

  // Stagger successive rows with a golden-angle spiral. The coat flows
  // aft except for the upright apical tuft and the low burrowing paddles.
  const count=pick(30,438,1850,6770)
  for(let i=0;i<count;i++){
    const t=acos(1-2*(i+.5)/count)+(1.46*rand()-.73)/Math.sqrt(count)
    const a=2.39996322972865*i+(2.47*rand()-1.235)/Math.sqrt(count)
    const {p,h,furrow,petal,vent,mouth,band}=shell(t,a)
    if(vent<.46||mouth<1.15||band>.59)continue
    const {base,n}=anchor(t,a)
    const crest=bell((p.x+4)/5.6)*bell(p.z/3.4)*clip(h)
    const flank=p.x>4&&abs(p.z)>10&&h<.45&&h>-.65
    const large=(flank&&rand()<.23)||crest>.5
    const blade=h<-.51||vent<1
    const aft=vec(-1,0,0).addScaledVector(n,n.x)
    const axis=n.clone().multiplyScalar(.69+.37*rand())
      .addScaledVector(aft,(blade?.72:1.37)*(1-.95*crest))
      .add(vec(.28*rand()-.14,.38*rand()-.19,.37*rand()-.185)).normalize()
    const length=(2.7+2.7*rand()+2.9*crest+(large?2:0))*
      (1-.58*furrow-.39*petal-.55*band)
    const radius=pick(.91,.52,.302,.175)*(.79+.36*rand())*(large?1.3:1)
    const tone=rand()
    const shadow=1-.44*furrow-.33*petal
    const root=shade(mix(fawn,honey,tone),(.49+.28*rand())*shadow)
    const tip=shade(mix(honey,cream,.25+.75*tone),(.87+.16*rand())*shadow)
    bristle(base,axis,min(length,axis.y<0?base.y/(-axis.y):length),radius,root,tip,
      lod===3||(lod===2&&large),blade)
  }

  // Paired rows of short exposed podia set into the petal furrows.
  if(lod>=2)for(const ray of rays)for(const side of [-1,1]){
    const number=(ray===0?2:1)*pick(0,0,6,14)
    for(let i=0;i<number;i++){
      const f=(i+.5)/number,t=.122+f*(ray===0?1.45:.71)
      const a=ray+side*(.034+.045*sin(f*PI))/sin(t)
      const {base,n}=anchor(t,a)
      const axis=n.clone().add(vec(.14*rand(),.35*rand(),-.12*side)).normalize()
      bristle(base,axis,(ray===0?2.4:1.1)*(.66+.83*rand()),.245,
        plum,mix(oxide,cream,.37+.24*rand()),true,true)
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeBoundingBox()
  const {min:lo,max:hi}=geometry.boundingBox
  geometry.translate(-(lo.x+hi.x)/2,-lo.y,-(lo.z+hi.z)/2)
  geometry.scale(.001,.001,.001)
  geometry.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79})
  const body=new T.Mesh(geometry,mat)
  body.name='Heart-shaped test, petaloids and swept burrowing spines'
  const group=new T.Group()
  group.name='Sandsjømus · Echinocardium cordatum'
  group.userData.size=.055
  group.add(body)
  return group
}
