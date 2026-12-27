import * as T from '../../../vendor/three/three.module.js'

// Displaying male, Callionymus lyra. Dimensions are thousandths of total
// length, measured aft from the lip. The fish has naked, pigmented skin.
const {sin,cos,PI,abs,min,max,sqrt,exp}=Math
const tau=2*PI
const blend=(a,b,t)=>a+(b-a)*t
const fade=(a,b,x)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1)
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>[blend(a[0],b[0],t),blend(a[1],b[1],t),blend(a[2],b[2],t)]
const shade=(a,t)=>[min(1,a[0]*t),min(1,a[1]*t),min(1,a[2]*t)]
const blue=[.045,.56,.82], ice=[.32,.85,.94], indigo=[.024,.043,.116]
const gold=[.85,.45,.081], ochre=[.43,.18,.051], peat=[.095,.044,.021]
const sand=[.72,.57,.31], cream=[.87,.79,.6], ink=[.005,.008,.013]

// Top and bottom are separate curves to keep the cheek and belly flat.
// Station, roof, floor, half breadth.
const section=[
  [0,-15,-25,7],[8,-10,-30,18],[24,-4,-34,26],[59,15,-38,41],
  [92,34,-40,57],[121,40,-41,68],[167,45,-43,81],[200,46,-43,83],
  [240,47,-44,79],[302,48,-44,69],[390,44,-40,56],[491,35,-32,44],
  [602,25,-23,32],[696,16,-16,20],[735,15,-14,14],[764,13,-13,7]
]
function frame(u){
  let i=1
  while(i<section.length-1 && u>section[i][0]) i++
  const a=section[max(i-2,0)],b=section[i-1],c=section[i],d=section[min(i+1,section.length-1)]
  const w=c[0]-b[0],t=(u-b[0])/w
  function cubic(j){
    const m=w*(c[j]-a[j])/(c[0]-a[0])
    const n=w*(d[j]-b[j])/(d[0]-b[0])
    return blend(b[j],c[j],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t)
  }
  const roof=cubic(1),floor=cubic(2)
  return [(roof+floor)/2,(roof-floor)/2,cubic(3)]
}
function skin(u,h,z,soft){
  const a=u*.077+1.8*z+1.3*sin(.033*u+4*h)
  const spots=sin(a)*cos(9*h+sin(.05*u)+3*z)+.31*sin(2.8*a+28*h)
  const grain=sin(31.78*u+123.7*z+78.5*h)*sin(42.141*u+39.4*h)
  const saddle=sin(.038*u+2.18+1.25*z)*(.31+.54*h)
  let c=mix(ochre,sand,fade(-1.2,1.35,spots+.33*grain-saddle))
  c=mix(c,peat,.65*fade(.26,1.13,saddle-.42*spots+.3*h))
  c=mix(c,gold,.42*fade(-.5,.12,h)*fade(.6,.03,h))
  c=mix(c,cream,.93*fade(-.15,-.78,h))
  // A broken lower row and a network of iridescent loops on the nape.
  const head=fade(320,170,u)
  const path=h-.15-.16*sin(.052*u+z)-.05*sin(.106*u)
  const lower=abs(path+.27)*4+max(0,cos(a)*1.1)
  const upper=abs(path-.32)*4+max(0,sin(a+.3)*.85)
  const loops=abs(sin(.062*u+z*1.8+sin(7*h))+.8*cos(8*h+.033*u)-.26)*2.8
  const d=min(upper,lower,loops+1.7*(1-head)+5*max(.06-h,0))
  const intensity=fade(6,64,u)*fade(768,582,u)*fade(-.55,-.16,h)
  c=mix(c,indigo,.92*fade(1.19+soft,.44,d)*intensity)
  c=mix(c,mix(blue,ice,.33+.29*sin(u*.072+h*4)),fade(.74+soft,.18,d)*intensity)
  return shade(c,.94+.23*grain+.10*spots)
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const pick=(...values)=>values[lod]
  const size=.247,unit=.001*size
  const p=[],c=[],indices=[]
  function point(u,y,z,color){
    p.push((500-u)*unit,y*unit,z*unit)
    c.push(...color)
    return p.length/3-1
  }
  function face(a,b,d,reverse){
    if(reverse) indices.push(a,d,b)
    else indices.push(a,b,d)
  }
  // Each row is either a ring or a strip across the web of a fin.
  function grid(m,n,sample,reverse=false,loop=false){
    const start=p.length/3,stride=loop?n:n+1
    for(let i=0;i<=m;i++) for(let j=0;j<stride;j++){
      sample(i/m,j/n)
      if(i===m||j===n) continue
      const a=start+i*stride+j,b=start+i*stride+(j+1)%stride
      face(a,a+stride,b,reverse)
      face(b,a+stride,b+stride,reverse)
    }
    return [start,start+m*stride]
  }
  function cap(start,n,pole,reverse){
    for(let j=0;j<n;j++)face(pole,start+j,start+(j+1)%n,reverse)
  }

  const rings=pick(12,32,68,185),sides=pick(8,16,32,88)
  const [lip,tail]=grid(rings,sides,(t,q)=>{
    const u=764*(.45*t+.55*t*t), [mid,r,w]=frame(u)
    const h=cos(q*tau),z=sin(q*tau)
    // Slightly square off the underside of the broad forebody.
    const brow=25*bell((u-106)/37)*bell((abs(w*z)-21)/20)*fade(.57,.93,h)
    const y=mid+r*h*(1+.21*(1-h*h)*fade(0,-.4,h)*fade(420,180,u))+brow
    point(u,y,w*z,skin(u,h,z,pick(.68,.31,.12,0)))
  },false,true)
  cap(lip,sides,point(0,-20,0,peat),false)
  cap(tail,sides,point(764,0,0,ochre),true)

  function eye(s){
    // Upper outer poles tilt away from the midline. The iris and pupil
    // share a convex surface so the gaze moves without a gap at the rim.
    const count=pick(6,10,20,48)
    const rows=pick([.5,1.25,2.14],[.39,.53,.67,.92,1.2,1.75,2.44],
      [.29,.46,.54,.59,.63,.79,.97,1.06,1.19,1.45,1.83,2.23,2.67],
      Array.from({length:35},(_,i)=>(i+1)*PI/36))
    function orbit(v,a,color){
      const x=24*sin(v)*cos(a),y=22*sin(v)*sin(a),z=22*cos(v)
      return point(102-x,40+.8660254*y+.5*z,s*(27-.5*y+.8660254*z),color)
    }
    const [front,back]=grid(rows.length-1,count,(t,q)=>{
      const v=rows[Math.round(t*(rows.length-1))],a=q*tau
      const fleck=.5+.27*cos(19*a+v*4)+.18*sin(31*a-v*9)
      let iris=mix(gold,blue,.2+.4*fleck+.28*cos(3*a))
      iris=mix(iris,cream,.67*bell((v-.65)/.065))
      iris=mix(iris,ink,fade(.68,.49,v))
      iris=mix(iris,peat,fade(1.04,1.19,v))
      const hood=mix(ochre,sand,.35+.19*sin(7*a+v*6)+.23*cos(a*5-v*6))
      iris=mix(iris,hood,.87*fade(1.22,1.48,v))
      iris=mix(iris,[.86,.97,1],bell((v-.41)/.12)*bell((a-.92)/.21))
      orbit(v,a,iris)
    },s<0,true)
    cap(front,count,orbit(0,0,ink),s<0)
    cap(back,count,orbit(PI,0,ochre),s>0)
  }
  for(const s of [-1,1])eye(s)

  // Flexible ray webs. The trailing margin draws inward between the tips.
  // Raised rays catch the light and a thin blue border follows the edge.
  function web(m,n,spaces,shape,color,flip){
    grid(m,n,(u,t)=>{
      const gap=sin(spaces*PI*u)**2
      const v=t-.026*gap*t*t*t
      const ray=1-gap
      const [x,y,z]=shape(u,v,ray)
      let paint=color(u,t)
      paint=shade(paint,.82+.25*ray+.06*sin(62*t+34*u))
      paint=mix(paint,sand,.37*(ray**6)*(.76+.22*cos(12*t)))
      paint=mix(paint,indigo,.44*fade(.85,.984,t))
      paint=mix(paint,blue,.51*fade(.945,1,t))
      point(x,y,z,paint)
    },flip)
  }
  function bands(phase){
    const d=abs(sin(phase*PI))
    const amber=mix(ochre,gold,.46+.36*cos(phase*3.4))
    return mix(mix(amber,indigo,fade(.88,.41,d)),blue,fade(.56,.12,d))
  }
  const sail=(u,v,r)=>{
    const i=min(2,Math.floor(u*3)),q=u*3-i
    const end=blend([315,352,378][i],[352,378,392][i],q)
    const h=blend([237,187,126][i],[187,126,76][i],q)
    const x=blend(212+115*u,end,v)-13*sin(v*PI)*(1-u)
    return [x,blend(41,h,v),v*(6*sin(4*u+v*2)+3*r)]
  }
  web(pick(3,12,24,63),pick(2,6,15,43),3,sail,(u,t)=>{
    const arc=3.56*t+.4*u+.14*sin(8*u+3*t)
    const violet=mix([.175,.092,.17],indigo,.37+.33*cos(21*u+9*t))
    const patch=bell((u-.45)/.19)*bell((t-.57)/.23)
    const field=mix(bands(arc),violet,.76*fade(.14,.78,u))
    const fleck=sin(31*u+2*sin(14*t))*cos(16*t+u*7)
    return mix(mix(field,ink,patch),ice,.81*fade(.46,.87,fleck)*fade(.12,.44,u))
  },true)

  // Narrow streamer beyond the web on the elongated first spine.
  const streamer=(t)=>{
    const [x,y,z]=sail(0,t,1)
    if(t<=1)return [x,y,z]
    const q=(t-1)*3
    return [315+64*q+31*q*q,237+71*q-28*q*q,6*sin(2)+3-4*q-5*q*q]
  }
  grid(pick(3,9,20,47),pick(1,2,3,6),(u,v)=>{
    const t=4*u/3,[x,y,z]=streamer(t)
    const thickness=(1-u)*4.7+.43
    point(x+thickness*(v-.5)*2,y-thickness*(v-.5),z+thickness*(.1+sin(PI*v)),
      mix(cream,gold,.44+.39*sin(27*u)))
  },false)

  // The nine rays of the second dorsal spread into a longer last ray.
  web(pick(4,16,32,80),pick(2,6,12,37),8,(u,v,r)=>{
    const x=349+322*u,[mid,h]=frame(x)
    const extra=32*u**10
    return [x+v*(47+18*u+extra)-7*sin(PI*v),
      mid+h-4+v*(62+10*sin(PI*u)-11*u+extra*.44),v*(4*sin(8*u+1)+2.6*r)]
  },(u,t)=>bands(3.28*t+.16*sin(6*u)-.25*u),true)

  web(pick(4,14,28,70),pick(1,4,7,25),7,(u,v,r)=>{
    const x=391+285*u,[mid,h]=frame(x)
    return [x+v*(55+37*u**5),mid-h+4-v*(33+10*u),v*(4*sin(7*u)-2*r)]
  },(u,t)=>mix(cream,bands(2*t+.29*u),.73),false)

  // A slightly lopsided, rounded tail. Draw gold and blue filaments out
  // along the fan, breaking them with bars toward the trailing edge.
  web(pick(4,12,30,90),pick(2,6,12,31),10,(u,v,r)=>{
    const q=2*u-1
    const x=739+v*(261-83*q*q-9*q)
    return [x,blend(13*q,71*q+8*sin(q*PI)-8*q*q,v),v*(12*sin(v*3.2)+2*r)]
  },(u,t)=>{
    const lines=bands(5.8*u+.22*sin(4*t+9*u)+.46*t)
    const amber=mix(peat,gold,.45+.4*sin(19*t+u*10))
    return mix(amber,lines,(.3+.68*fade(.06,.48,t))*fade(1,.72,u))
  },false)

  for(const s of [-1,1]){
    // Pectorals slope up from a short oblique attachment. Under them
    // the large, lower pelvic fans extend much farther out to each side.
    web(pick(4,12,24,72),pick(1,4,8,24),12,(u,v,r)=>{
      const a=u*1.7
      return [224+33*u+v*(96+101*sin(a)-32*u**6),
        18-39*u+v*(19-28*u)+14*sin(PI*u)*v+v*2.1*r,
        s*(63+v*(72*cos(a)+62)+16*sin(PI*v))]
    },(u,t)=>{
      const marks=sin(28*t+4*sin(6*u))*cos(15*u-5*t)
      const base=mix(sand,[.28,.23,.145],.45+.43*marks)
      return mix(base,blue,.48*fade(.43,.9,marks))
    },s<0)
    web(pick(4,10,20,60),pick(1,4,8,24),5,(u,v,r)=>{
      const a=1.97*u-.38
      return [167+88*u+v*(25+151*sin(a)-27*u**9),
        -24-6*u-v*(18+7*sin(u*PI))+v*(7*cos(a*2)+3*r)-4*sin(PI*v),
        s*(49+v*(133*cos(a)+32-29*(1-u)**9)+8*sin(PI*v))]
    },(u,t)=>{
      const amber=mix(peat,sand,.59+.21*sin(25*t+u*9)+.16*cos(13*t-28*u))
      return mix(amber,bands(3.4*t+.33*cos(6*u)),.22+.49*t)
    },s<0)
  }

  // Closed tapered rods for the cheek spines, the sail's leading edge
  // and the supporting rays. Coordinates are reflected when point() maps
  // an aft distance to X, hence the order of the end caps.
  function rod(m,n,path,radius,paint){
    const curve=Array.from({length:m+1},(_,j)=>new T.Vector3(...path(j/m)))
    const up=new T.Vector3(0,0,1)
    const [a,b]=grid(m,n,(t,q)=>{
      const j=Math.round(t*m)
      const d=curve[min(m,j+1)].clone().sub(curve[max(0,j-1)]).normalize()
      const x=d.clone().cross(up).normalize(),y=d.cross(x)
      const r=radius(t)
      const v=curve[j].clone().addScaledVector(x,r*cos(q*tau)).addScaledVector(y,r*sin(q*tau))
      point(v.x,v.y,v.z,paint(t,q))
    },false,true)
    cap(a,n,point(...path(0),paint(0,0)),false)
    cap(b,n,point(...path(1),paint(1,0)),true)
  }
  if(lod){
    for(const s of [-1,1]){
      function cheek(u,y){
        const [mid,h,w]=frame(u)
        let v=(y-mid)/h
        if(v<0){
          const target=v
          for(let j=0;j<4;j++)v=target/(1+.21*(1-v*v)*fade(0,-.4,v))
        }
        return s*w*sqrt(max(0,1-v*v))
      }
      // Fleshy upper and lower lips turn sharply around a small gape.
      grid(pick(0,7,13,34),pick(0,4,6,12),(t,v)=>{
        const u=59*t,q=2*v-1
        const y=-20-7*t+2.2*sin(PI*t)+q*(4.2-2.9*t)
        const ridge=(1.6+2.2*sin(PI*v)**2)*(1-.67*t)
        const lipTint=mix(cream,ochre,.34+.3*q+.21*t)
        point(u,y,cheek(u,y)+s*ridge,mix(lipTint,ink,fade(.4,.07,abs(q))))
      },s>0)
      // The gill opens high on the shoulder. An indigo slit sits between
      // a raised bronze rim and the skin directly behind the head.
      grid(pick(0,6,13,34),pick(0,4,6,12),(t,v)=>{
        const y=17+26*t
        const u=203-17*(2*t-1)**2+(v-.5)*(3+14*sin(PI*t))
        const edge=(.7+2.4*sin(PI*v))*sin(PI*t)+.8
        const bronze=mix(gold,peat,v)
        point(u,y,cheek(u,y)+s*edge,mix(bronze,ink,fade(.31,.095,abs(v-.56))))
      },s<0)
      // Three backward barbs and a smaller, forward-pointing hook.
      const spines=[[164,1,204,8],[170,3,199,18],[165,5,185,22],[167,2,150,11]]
      for(const [u0,y0,u1,y1] of spines){
        rod(pick(0,2,4,10),pick(0,3,5,9),
          t=>[blend(u0,u1,t),blend(y0,y1,t)-2*sin(PI*t),s*(77+16*t+2*sin(PI*t))],
          t=>blend(4.9,.33,t),t=>mix(ochre,cream,t))
      }
      if(lod>=2){
        // A raised nostril ahead of the eye and two short blue bars
        // trace the profile down to the cheek.
        for(const [x0,y0,dx,dy] of [[49,3,9,1],[76,9,39,-21],[114,13,33,-17]]){
          grid(pick(0,0,9,26),pick(0,0,4,9),(t,v)=>{
            const u=x0+dx*t,y=y0+dy*t+(v-.5)*(1+6*sin(PI*t))
            const base=dx<10?ink:blue
            const color=mix(peat,base,fade(.46,.14,abs(v-.5)))
            point(u,y,cheek(u,y)+s*(.85+1.3*sin(PI*v)*sin(PI*t)),color)
          },s>0)
        }
      }
    }
    grid(2,4,(t,v)=>{
      point(-.12,-20+3.7*(2*v-1),8*(2*t-1),mix(ink,sand,fade(.01,.24,abs(v-.5))))
    },true)
  }

  if(lod>=2){
    rod(pick(0,0,15,58),pick(0,0,5,12),t=>streamer(4*t/3),
      t=>blend(3.3,.38,t),t=>mix(gold,cream,.38+.22*sin(27*t)))
    for(let i=1;i<4;i++){
      rod(pick(0,0,9,30),pick(0,0,4,8),t=>sail(i/3,t,1),
        t=>blend(2.15,.73,t),t=>mix(gold,cream,.24+.29*t))
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Blue-striped male with raised dorsal sail'
  const root=new T.Group()
  root.name='Common dragonet · Callionymus lyra'
  root.userData.size=size
  root.add(mesh)
  return root
}
