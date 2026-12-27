import * as T from '../../../vendor/three/three.module.js'

// A 31 cm blue whiting. Stations from the tip of the projecting chin give
// dorsal height, belly height and half width in thousandths of total length.
const hull=[
  [0,1,1,0],[4,5,-6,7],[9,6,-10,11],[14,13,-14,14],
  [28,19,-21,19],[55,29,-32,26],[86,41,-41,34],[114,49,-48,39],
  [167,57,-56,44],[224,62,-62,47],[282,65,-65,48],[352,64,-63,46],
  [445,60,-56,42],[547,53,-47,35],[653,42,-36,26],[741,31,-28,19],
  [814,20,-20,12],[851,17,-17,9],[874,20,-19,7],[889,0,0,0]
]
const {PI,sin,cos,sqrt,abs,max,min,exp}=Math, tau=2*PI
const lerp=(a,b,t)=>a+(b-a)*t
const tint=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const light=(a,k)=>a.map(x=>min(1,x*k))
const clamp=x=>max(0,min(1,x))
const bell=x=>exp(-x*x)
const slate=[.065,.12,.17], silver=[.62,.75,.81], pearl=[.89,.93,.9], ink=[.003,.006,.012]
function section(u){
  let n=1
  while(hull[n][0]<u)n++
  const a=hull[n-1], b=hull[n], l=hull[max(n-2,0)], r=hull[min(n+1,hull.length-1)]
  const span=b[0]-a[0], t=(u-a[0])/span
  function coord(i){
    const s=(b[i]-l[i])/(b[0]-l[0]), e=(r[i]-a[i])/(r[0]-a[0])
    return lerp(a[i],b[i],t*t*(3-2*t))+span*t*(1-t)*lerp(s,-e,t)
  }
  return [coord(1),coord(2),coord(3)]
}
function skin(u,y){
  const [hi,lo,r]=section(u)
  const h=(2*y-hi-lo)/(hi-lo)
  return r*sqrt(max(0,1-h*h))
}
const canal=u=>2+17*bell((u-287)/226)-3*bell((u-627)/135)

export function build(id,level='high'){
  const lod=['low','medium','high','master'].indexOf(level)
  const pick=(...args)=>args[lod]
  const size=.31, unit=size/1000
  const xyz=[],rgb=[],faces=[]
  function point(u,y,z,c){
    xyz.push((500-u)*unit,y*unit,z*unit)
    rgb.push(...c)
    return xyz.length/3-1
  }
  function tri(a,b,c,flip){
    if(flip)faces.push(a,c,b)
    else faces.push(a,b,c)
  }
  function quad(a,b,c,d,flip){
    tri(a,b,c,flip)
    tri(a,c,d,flip)
  }
  function close(p,ring,flip){
    ring.forEach((a,i)=>tri(p,a,ring[(i+1)%ring.length],flip))
  }
  function join(a,b,flip){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      quad(a[i],b[i],b[j],a[j],flip)
    }
  }
  function grid(n,m,flip,emit){
    const start=xyz.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const p=emit(i/n,j/m)
      if(i&&j)quad(p-m-2,p-1,p,p-m-1,flip)
    }
    return start
  }

  // Rounded blue-grey crown and a narrow turquoise reflection above the
  // silver flank. Scale rims break the highlights on the adult's fine skin.
  const stations=lod===0?[7,26,55,87,114,162,223,301,429,562,702,812,853,876]:
    hull.slice(1).flatMap(([end],i)=>{
      const u=hull[i][0],n=Math.ceil((end-u)/pick(1,36,13,3.9))
      return Array.from({length:n},(_,j)=>lerp(u,end,j/n))
    }).slice(1)
  const around=pick(8,16,28,88)
  let row
  const chin=point(0,1,0,silver)
  for(const u of stations){
    const ring=[], [hi,lo,w]=section(u)
    const scales=clamp((u-220)/52)*clamp((870-u)/48)
    for(let j=0;j<around;j++){
      const a=tau*j/around, h=cos(a), f=sin(a), y=lerp(lo,hi,.5+.5*h)
      const band=min(j,around-j)*44/around
      const k=Math.round(band), offset=band-k
      const phase=tau*(u/9.6+.5*k+1.1*offset**2+.04*sin(k+u/40))
      const rim=scales*(1-4*offset**2)*(.5+.5*cos(phase))**3
      const sparkle=sin(7.91*j+u*1.47)*cos(u*.63-j*2.45)
      const wave=sin(u*.026+3*h)+.5*cos(u*.047+9*h)
      const height=h+.022*wave
      let c=tint(pearl,silver,clamp((height+.73)*1.35))
      c=tint(c,[.27,.51,.55],clamp((height-.03)*2.25))
      c=tint(c,[.081,.16,.265],clamp((height-.35)*2.5))
      c=tint(c,[.026,.058,.114],clamp((height-.76)*4.1))
      c=tint(c,[.27,.3,.42],.33*bell((y-canal(u))/7)*scales)
      if(u<246){
        c=tint(c,slate,.83*bell((u-182)/44)*bell((y-24)/23))
        c=tint(c,[.82,.8,.73],.8*bell((u-177)/40)*bell((y+23)/21))
      }
      const relief=lod===3?.24*rim:0
      const glow=.96+.046*wave+(lod>=2?.09*sparkle+.18*rim:0)
      ring.push(point(u,y+h*relief,f*(w+relief),light(c,glow)))
    }
    if(row)join(row,ring,false)
    else close(chin,ring,false)
    row=ring
  }
  close(point(889,0,0,slate),row,true)

  // Concentric cornea, limbus, metallic iris and pupil draped over the
  // head so the glass sits on the cheek even beside the sloping forehead.
  function disc(side,n,radii,emit){
    const pole=emit(0,0)
    let previous
    for(const r of radii){
      const ring=Array.from({length:n},(_,i)=>emit(r,tau*i/n))
      if(previous)join(previous,ring,side<0)
      else close(pole,ring,side<0)
      previous=ring
    }
  }
  const lens=(u,y)=>skin(u,y)+1.1+11*(1-(((u-105)/27)**2+((y-12)/26)**2)/1.12**2)
  for(const side of [-1,1]){
    const rings=pick([.58,.94],[.54,.61,.69,.91,1.08],
      [.3,.54,.6,.65,.73,.9,.98,1.08],
      [.14,.29,.43,.54,.58,.61,.64,.68,.74,.83,.93,.98,1.02,1.12])
    disc(side,pick(7,14,28,64),rings,(r,a)=>{
      const u=105-27*r*cos(a), y=12+26*r*sin(a)
      let c=ink
      if(r>1)c=slate
      else if(r>.61){
        const fleck=.5+.25*sin(3*a+.3)+.12*cos(2*a)+.12*cos(27*a+r*4)
        c=tint([.23,.28,.32],[.92,.9,.66],fleck)
        if(r<.7)c=light([.62,.44,.19],.8+.2*cos(18*a))
      }else if(r<.58)c=tint(ink,[.022,.048,.084],clamp(.28+.66*sin(a)))
      return point(u,y,side*lens(u,y),c)
    })
    if(lod){
      disc(side,pick(0,6,10,22),[1],(r,a)=>{
        const u=99-r*3*cos(a),y=19+r*1.93*sin(a)
        return point(u,y,side*(lens(u,y)+.64),pearl)
      })
      for(const u0 of [53,62])disc(side,pick(0,5,9,16),[.6,1],(r,a)=>{
        const u=u0-r*3.2*cos(a),y=17+.19*(u0-53)+r*2.2*sin(a)
        return point(u,y,side*(skin(u,y)+1.1+.5*r),r===1?slate:ink)
      })
    }
    // A coal-black mouth inside a pale projecting mandible.
    const lips=pick([ink,ink],[pearl,ink,ink,slate],
      [silver,pearl,slate,ink,ink,slate,silver],[silver,pearl,pearl,slate,ink,ink,ink,slate,silver])
    grid(pick(4,8,18,48),lips.length-1,side>0,(q,v)=>{
      const t=lod?q:q**1.45,u=7+112*t
      const width=(lod?6:2)*(.23+.77*sin(PI*(t*.82+.1)))
      const y=4-28*t-3.5*sin(PI*t)+width*(2*v-1)
      return point(u,y,side*(skin(u,y)+(lod?1.22:2.3)+1.4*sin(tau*v)**2),lips[Math.round(v*(lips.length-1))])
    })
    const flap=pick([slate,ink],[silver,pearl,ink,slate],
      [slate,silver,pearl,silver,ink,ink,slate],[slate,silver,pearl,pearl,silver,slate,ink,ink,slate])
    grid(pick(5,9,21,48),flap.length-1,side<0,(t,v)=>{
      const y=-53+100*t, f=sin(PI*t)
      const u=226-54*(2*t-1)**2+(v-.76)*(lod?17:5)*(.21+.79*f)
      const z=skin(u,y)+(lod?1.13:2.6)+f*(1+2.72*sin(PI*v))
      return point(u,y,side*z,flap[Math.round(v*(flap.length-1))])
    })
    if(lod){
      grid(pick(0,14,42,155),pick(0,1,2,3),side>0,(t,v)=>{
        const u=221+637*t,y=canal(u)+(v-.5)*(3.4-1.65*t)
        const c=tint([.23,.39,.47],pearl,v)
        return point(u,y,side*(skin(u,y)+.63+.51*sin(PI*v)),light(c,.91+.09*cos(77*PI*t)))
      })
    }
  }

  // Each web follows its own fan of soft rays. Form two skins with a
  // shared perimeter wall, retaining just the centre sheet at a distance.
  function fin(rays,low,flip,outline,lowSpan=1){
    const n=pick(low,Math.max(4,Math.round(.51*rays)),rays,4*rays)
    const m=pick(lowSpan,2,5,10)
    function face(side){
      return grid(n,m,side<0?!flip:flip,(q,v)=>{
        const rib=lod===3?(.5+.5*cos(tau*q*rays))**2:
          lod===2?.47+.35*cos(PI*q*rays):.46
        const [u,y,z]=outline(q,v)
        const thickness=(.34+1.24*(1-v)+.54*rib)*(.73+.27*sin(PI*q))
        const edge=max((2*q-1)**8,v**6)
        let c=tint([.12,.2,.25],[.5,.6,.57],.27+.64*rib)
        c=tint(c,slate,.4*edge+.27*v)
        c=tint(c,silver,.28*(1-v)**4)
        return point(u,y,z+side*thickness,c)
      })
    }
    const a=face(lod?1:0)
    if(!lod)return
    const b=face(-1),d=m+1
    function seam(i,j){quad(a+i,a+j,b+j,b+i,flip)}
    for(let i=0;i<n;i++){
      seam((i+1)*d,i*d)
      seam(i*d+m,(i+1)*d+m)
    }
    for(let j=0;j<m;j++){
      seam(j,j+1)
      seam(n*d+j+1,n*d+j)
    }
  }
  // Three widely separated dorsal fins. The long forward anal begins
  // just ahead of the first dorsal and ends beneath the third.
  for(const [dir,start,end,rays,height,sweep] of [
    [1,306,370,11,56,37],[1,451,516,11,51,36],[1,655,812,23,39,34],
    [-1,293,659,37,29,37],[-1,679,819,22,33,32]
  ]){
    fin(rays,rays>24?6:4,dir>0,(q,v)=>{
      const u=lerp(start,end,q)+v*(sweep-13*q+3*sin(PI*v))
      const level=section(u)[dir>0?0:1]
      const arch=rays<15?.82-.74*q+.41*sin(PI*q):
        .75-.57*q+.24*sin(PI*q)+.055*sin(3*PI*q)
      return [u,level+dir*(v*height*arch-2.1*(1-v)),0]
    })
  }
  // The nearly straight central rays end well forward of the outer lobes.
  fin(28,8,false,(q,v)=>{
    const k=2*q-1, f=abs(k)
    const u=lerp(875-17*f,946+54*f**1.41,v)
    return [u,k*lerp(15,93+2*k,v),1.5*sin(PI*v)*k]
  })
  for(const s of [-1,1]){
    fin(18,3,false,(q,v)=>{
      const u=lerp(255-12*q,328+73*q,v)
      const y=lerp(-18+25*q,-15+34*q-9*sin(PI*q),v)+4*sin(PI*v)
      return [u,y,s*(44+28*v+11*sin(PI*v))]
    },2)
    fin(6,3,false,(q,v)=>{
      const u=lerp(193+22*q,305-16*q,v)
      const y=lerp(-54+8*q,-89+24*q,v)-3*sin(PI*v)
      return [u,y,s*(15+33*v+5*sin(PI*v))]
    })
  }

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.39}))
  mesh.name='Silver flanks and three spaced dorsal fins'
  const root=new T.Group()
  root.name='Blue whiting · Micromesistius poutassou'
  root.userData.size=size
  root.add(mesh)
  return root
}
