import * as T from '../../../vendor/three/three.module.js'

// Lipophrys pholis. A non-breeding adult from a rocky shore.
// DORIS profile and frontal photo descriptions, Vincent Maran and Florence Gully.
// https://doris.ffessm.fr/Especes/Lipophrys-pholis-Mordocet-2695
// The dark red eye ring and peppered fins follow the Irish Wildlife Trust portrait.
// https://iwt.ie/wp-content/uploads/2018/02/Shanny.pdf
const {sin,cos,PI,abs,min,max,sqrt,floor,exp}=Math
const tau=2*PI
const clamp=x=>max(0,min(x,1))
const mix=(a,b,t)=>a+(b-a)*t
const fade=x=>clamp(x)**2*(3-2*clamp(x))
const bell=x=>exp(-x*x)
const blend=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t))
function hash(i,j){
  const n=sin(78.289*i+21.75*j)*47592.133
  return n-floor(n)
}
function noise(x,y){
  const i=floor(x),j=floor(y),s=fade(x-i),t=fade(y-j)
  return mix(mix(hash(i,j),hash(i+1,j),s),mix(hash(i,j+1),hash(i+1,j+1),s),t)
}

// Distance aft, crown, underside and half-width in thousandths of total length.
const profile=[
  [2,-9,-27,18],[6,5,-38,32],[15,28,-49,47],[30,51,-59,56],
  [56,76,-68,64],[87,86,-75,71],[135,91,-80,78],[186,92,-85,81],
  [237,89,-88,77],[314,84,-87,66],[420,78,-76,54],[532,69,-66,42],
  [640,59,-54,30],[737,45,-43,20],[813,36,-35,13],[849,34,-33,11],
  [866,29,-27,6]
]
function section(u) {
  let i=1
  while(i<profile.length-1 && profile[i][0]<u)i++
  const a=profile[i-1],b=profile[i],p=profile[max(i-2,0)],q=profile[min(i+1,profile.length-1)]
  const d=b[0]-a[0],v=clamp((u-a[0])/d)
  function at(j){
    const m0=d*(b[j]-p[j])/(b[0]-p[0]),m1=d*(q[j]-a[j])/(q[0]-a[0])
    return mix(a[j],b[j],fade(v))+v*(1-v)*mix(m0,-m1,v)
  }
  return [at(1),at(2),at(3)]
}
function cheek(u,y){
  const [hi,lo,w]=section(u)
  return w*sqrt(max(0,1-((2*y-hi-lo)/(hi-lo))**2))
}

function skin(u,y,z,h) {
  const x=u+9*sin(y*.083+u*.016)+3*sin(z*.25)
  const a=y+.33*z
  const patch=noise(x/29,a/25)
  const fleck=noise(u/8+z*.049,y/8-z*.082)
  const saddles=fade(.46+.81*cos(.061*x+.58*sin(.027*x)+.32*sin(.099*y)))
  const field=fade(.42+1.46*(patch-.5)+.72*(fleck-.5)+.16*h)
  const c=blend(0x7a6f45,0xb6ad71,field)
  c.lerp(new T.Color(0x392a22),clamp(.65*saddles+.77*(.5-patch)+.18))
  c.lerp(new T.Color(0x24211a),fade((.32-fleck)*5)*.97)
  c.lerp(new T.Color(0xd4c16f),fade((fleck-.69)*5)*.77)
  c.lerp(new T.Color(0xd5c69d),fade((-.35-h+.28*(patch-.5))/.61)*.9)
  // Short dark bars radiate down from the orbit.
  if(u<193){
    const stripe=bell((u-96+.32*(y-62))/10)+bell((u-87-.33*(y-62))/9)
    c.lerp(new T.Color(0x493024),.74*clamp(stripe)*bell((y-28)/48))
  }
  return c.multiplyScalar(.85+.24*noise(u*.5,z*.43+y*.28))
}

export function build(id,level='high'){
  const size=.134,group=new T.Group()
  group.name='Shanny • Lipophrys pholis'
  group.userData.size=size
  const n=({low:0,medium:1,high:2,master:3})[level]??2
  const lod=(...v)=>v[n]
  const xyz=[],rgb=[],indices=[]
  function vertex(u,y,z,color){
    const c=color.isColor?color:new T.Color(color)
    xyz.push((500-u)*size*.001,y*size*.001,z*size*.001)
    rgb.push(c.r,c.g,c.b)
    return rgb.length/3-1
  }
  function face(a,b,c,flip=false){
    if(flip)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function grid(w,h,point,flip=false,wrap=false){
    const start=xyz.length/3,stride=wrap?h:h+1
    for(let i=0;i<=w;i++)for(let j=0;j<stride;j++)point(i/w,j/h)
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const a=start+i*stride+j,b=start+i*stride+(j+1)%stride
      face(a,a+stride,b,flip)
      face(b,a+stride,b+stride,flip)
    }
    return start
  }

  const length=lod(14,36,85,212),around=lod(8,16,32,88)
  const hull=grid(length,around,(f,t)=>{
    const u=2+864*f**1.42
    const [hi,lo,w]=section(u)
    const h=cos(tau*t),y=mix(lo,hi,.5+.5*h),z=w*sin(tau*t)
    const brow=5.7*bell((u-118)/62)*bell(z/13)*max(h,0)
    vertex(u,y+brow,z,skin(u,y,z,h))
  },false,true)
  const nose=vertex(0,-18,0,0x402d20),end=vertex(870,1,0,0x635840)
  for(let j=0;j<around;j++){
    const a=hull+j,b=hull+(j+1)%around
    face(nose,a,b)
    face(end,b+length*around,a+length*around)
  }

  function finColor(u,y,r,ray){
    const band=.5+.5*cos(17*r+.035*u+sin(y*.114))
    const c=blend(0x54462f,0xafa779,.4*band+.34*noise(u/12,y/16)+.22*r)
    c.lerp(new T.Color(0xc1b57d),.46*ray)
    c.lerp(new T.Color(0x3a3023),fade(.9-2.1*noise(u/8,y/9))*.86)
    return c.lerp(new T.Color(0xc6bc91),.64*fade((r-.88)/.12))
  }
  // Dorsal spines and soft rays share a low web through the conspicuous notch.
  function median(dorsal){
    const rays=dorsal?30:18,sign=dorsal?1:-1
    grid(lod(dorsal?12:6,rays,rays*2,rays*6),lod(1,4,7,18),(v,r)=>{
      const f=v*rays,ray=(.5+.5*cos(tau*f))**2
      const u0=dorsal?209+609*v:443+376*v
      const edge=section(u0)[dorsal?0:1]*sign
      let height=dorsal?52+7*sin(v*PI)-41*bell((f-11.6)/1.04):39+6*sin(v*PI)
      height-=dorsal?9*bell(f/1.3):11*bell(f/1.3)
      height-=23*bell((1-v)*11)
      const u=u0+(14+30*v)*r+5*sin(PI*r)
      const y=sign*(edge-5+r*(height+3.6*ray))
      const z=(ray-.43)*1.3*r+1.8*sin(8*v)*r
      const c=finColor(u,y,r,ray)
      if(dorsal)c.lerp(new T.Color(0x381b19),clamp(2.5*bell((f-.55)/.54)*bell((r-.61)/.29)))
      vertex(u,y,z,c)
    },dorsal)
  }
  median(true)
  median(false)
  // The caudal edge is rounded and the last few rays are slightly shorter.
  grid(lod(6,12,24,72),lod(1,4,7,15),(v,r)=>{
    const q=2*v-1,ray=(.5+.5*cos(12*tau*v))**2
    const u=837+r*(163-43*q*q-3*(1-ray))
    const y=q*(29+r*(63-19*q*q))+1
    vertex(u,y,(ray-.5)*1.8*r,finColor(u,y,r,ray))
  })

  // The fleshy lips join across the flat face of the snout.
  function lip(v,r){
    const u=2+88*v*v,y0=-18-26*v*v-4*sin(PI*v*v)
    const y=y0+(r-.5)*(17-9*v*v)
    const bump=bell((r-.75)/.16)*4.6+bell((r-.25)/.16)*3.3
    const z=cheek(u,y)+.85+bump*(1-v*v)
    const c=blend(0x9c7854,0xe2cf9e,.21+.76*r)
    c.lerp(new T.Color(0x291810),bell((r-.5)/.113))
    return {u,y,z,c,bump}
  }
  if(n)grid(lod(0,5,10,20),lod(0,4,8,18),(t,r)=>{
    const {y,z,c,bump}=lip(0,r),k=2*t-1
    vertex(2-(2.2+.44*bump)*(1-k*k),y,z*k,c)
  },true)

  for(const s of [-1,1]){
    // The pectoral base is broad, the lower rays splayed to brace on stone.
    grid(lod(6,14,28,84),lod(1,5,9,22),(v,r)=>{
      const ray=(.5+.5*cos(14*tau*v))**2
      const y0=13-72*v
      const u0=237+16*sin(v*PI)-8*v
      const u=mix(u0,344+95*sin(PI*v)-51*v+4*ray,r)
      const y=mix(y0,22-139*v-23*sin(v*PI),r)
      const z=cheek(u0,y0)-4+sin(r*PI)*19+r*(24+56*v+ray*2)
      vertex(u,y,z*s,finColor(u,y,r,ray))
    },s===1)

    // Eye dome, copper iris and a raised, mottled skin fold around the socket.
    const pupil=vertex(94,62,s*83,0x090e13)
    const rings=[
      [.38,82,0x070e13],[.49,81,0x10141a],[.52,80,0xe1b16b],
      [.7,77,0x914834],[.83,73,0x652f2b],[.9,69,0x311f1c],
      [.99,66,0x9c8451],[1.10,59,0x938050],[1.10,46,0x625332],
      [.94,32,0x786239],[.62,20,0x736640],[.28,12,0x736640]
    ]
    const layers=lod([1,6,10],[0,1,3,5,7,9,11],[0,1,2,3,4,5,6,7,8,9,10,11],[0,1,2,3,4,5,6,7,8,9,10,11])
    const steps=lod(7,13,22,52)
    const eye=grid(layers.length-1,steps,(v,t)=>{
      const i=layers[Math.round(v*(layers.length-1))]
      const [r,z,c]=rings[i]
      const u=94-28*r*cos(t*tau),y=62+28*r*sin(t*tau)
      const col=new T.Color(c)
      if(i>=2&&i<=4)col.lerp(new T.Color(0xe2ad6b),.61*hash(floor(t*steps),i))
      if(i>=6)col.lerp(skin(u,y,z*s,.79),.75)
      if(i===0)col.lerp(new T.Color(0xb6dbe0),.95*bell((t-.147)/.054))
      vertex(u,y,z*s,col)
    },s===-1,true)
    for(let k=0;k<steps;k++)face(pupil,eye+k,eye+(k+1)%steps,s===-1)

    if(n){
      // A pale thick upper lip rolls under into the dark mouth seam.
      grid(lod(0,9,19,48),lod(0,4,8,18),(v,r)=>{
        const {u,y,z,c}=lip(v,r)
        vertex(u,y,z*s,c)
      },s===1)

      // Dark gill slit under a raised crescent on the rear of the cheek.
      grid(lod(0,10,21,48),lod(0,3,5,12),(v,r)=>{
        const y=-65+117*v,u=233-57*(2*v-1)**2+(r-.61)*19
        const z=cheek(u,y)+.57+4.4*bell((r-.4)/.29)*sin(v*PI)
        const c=skin(u,y,z*s,y/90)
        c.lerp(new T.Color(0xd5ba77),.71*bell((r-.4)/.22))
        c.lerp(new T.Color(0x2f1e17),.92*bell((r-.75)/.17))
        vertex(u,y,z*s,c)
      },s===-1)

      // Paired pelvic fins just behind the chin. Each bears two long rays.
      for(let i=0;i<2;i++){
        grid(lod(0,4,7,18),lod(0,4,6,12),(r,t)=>{
          const a=tau*t,radius=(4.6-3.8*r)*(1+.14*cos(8*r))
          const u=156+9*i+(87+17*i)*r
          const y=-69-51*r-11*sin(PI*r)+radius*cos(a)
          const z=19+6*i+(39+16*i)*r+radius*sin(a)
          vertex(u,y,s*z,blend(0x877149,0xd2bc85,r+.15*sin(17*r)))
        },s===-1,true)
      }
    }

    // Only the anterior nostril bears a tuft. The brow remains smooth.
    if(n>=2){
      for(let i=0;i<lod(0,0,5,9);i++){
        const a=i*tau/lod(0,0,5,9)
        grid(lod(0,0,3,8),lod(0,0,4,7),(r,t)=>{
          const u=27+cos(a)*(1+4*r)-r*(6+2*sin(4*a))
          const y=22+sin(a)*(1+4*r)+r*(9+1.9*cos(3*a))
          const z=38+15*r+1.8*sin(PI*r)
          const d=1.58-1.28*r
          vertex(u-d*cos(tau*t),y+d*sin(tau*t),s*z,blend(0x4c4027,0xb19962,r))
        },s===1,true)
      }
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const skinMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.46})
  const fish=new T.Mesh(geometry,skinMaterial)
  fish.name='Shanny • mottled olive adult'
  group.add(fish)
  return group
}
