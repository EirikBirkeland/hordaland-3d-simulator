import * as T from '../../../vendor/three/three.module.js'

// Belone belone. All contours use thousandths of total length aft of
// the tip of the mandible. Colour and jaw reference https://fjordbaelt.dk/hornfisk/
// Ray counts https://repository.si.edu/bitstream/handle/10088/31673/ECA_BELONIDAE.pdf
const {PI,sin,cos,abs,min,max,sqrt}=Math
const tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>max(0,min(t,1))
function ramp(a,b,x){
  const t=sat((x-a)/(b-a))
  return t*t*(3-2*t)
}
const tint=hex=>new T.Color(hex)

// Roof, underside, and half breadth. The peduncle narrows before
// expanding again into the bases of the outermost caudal rays.
const trunk=[
  [145,5,-4,4],[162,9,-10,9],[181,15,-13,13.5],[210,21,-17.5,17.5],
  [237,22.5,-20,19],[268,23,-22.5,20],[330,24,-24,20.3],
  [464,25,-25.5,21],[589,24,-24.5,20],[688,22.5,-22,18.5],
  [762,19.5,-18,14.3],[833,13,-11,9],[875,8,-8.3,6.3],
  [897,10,-10,5.4],[915,6,-6,2]
]
function section(u){
  let i=0
  while(i<trunk.length-2 && trunk[i+1][0]<u)i++
  const p=trunk[max(0,i-1)], a=trunk[i], b=trunk[i+1], n=trunk[min(i+2,trunk.length-1)]
  const step=b[0]-a[0], t=sat((u-a[0])/step), t1=1-t
  function fit(k){
    const m0=(b[k]-p[k])/(b[0]-p[0]),m1=(n[k]-a[k])/(n[0]-a[0])
    return mix(a[k],b[k],t*t*(3-2*t))+step*t*t1*(t1*m0-t*m1)
  }
  const top=fit(1),low=fit(2)
  return {cy:(top+low)/2,h:(top-low)/2,w:fit(3)}
}
function width(u,y){
  const {cy,h,w}=section(u)
  return w*sqrt(max(0,1-((y-cy)/h)**2))
}
function silver(u,q){
  const glint=sin(.044*u+q*3)*sin(.019*u-q*2)
  const c=tint(0xf6faf5).lerp(tint(0xafcbd9),ramp(-.95,-.48,q))
  c.lerp(tint(0xe2eaf4),ramp(-.48,-.1,q))
  c.lerp(tint(0x958ead),.26*(1+glint)*ramp(-.45,.15,q))
  c.lerp(tint(0x8fd7cb),ramp(.04,.36,q))
  c.lerp(tint(0x126f74),ramp(.31,.58,q))
  c.lerp(tint(0x072e41),ramp(.52,.95,q))
  c.lerp(tint(0x24464c),.47*ramp(.74,1,q)*(.5+.5*sin(u*.032)))
  const chevron=cos(.27*u+3.7*abs(q-.08))
  return c.multiplyScalar(.94+.033*chevron+.045*glint)
}
const seam=u=>6-10*u/181+1.5*sin(PI*u/181)
function bill(u,sign){
  const t=sat(u/180)
  // Sink both roots into the cheeks before the hinge.
  const taper=(.38+.62*ramp(0,7,u-(sign>0?8:0)))*(1-.54*ramp(157,181,u))
  const h=taper*(2+1.5*t+2.35*t**5)
  const w=taper*(2.7+4*t+6.7*t**5)
  const gap=1.7*(1-ramp(87,171,u))
  return {cy:seam(u)+sign*(gap+h),w,h}
}

export function build(id,level='high'){
  const size=.69, scale=size/1000
  const lod={low:0,medium:1,high:2,master:3}[level]
  const pick=(...n)=>n[lod]
  const P=[],C=[],I=[],canines=[]
  function put(u,y,z,c){
    const i=P.length/3
    P.push((500-u)*scale,y*scale,z*scale)
    C.push(min(c.r,1),min(c.g,1),min(c.b,1))
    return i
  }
  function tri(a,b,c,s=1){
    if(s>0)I.push(a,b,c)
    else I.push(b,a,c)
  }
  function quad(a,b,c,d,s){
    tri(a,b,c,s)
    tri(b,d,c,s)
  }
  // Ring order starts dorsally and turns towards +Z.
  function loft(stations,sides,profile,paint){
    const first=P.length/3
    for(const u of stations){
      const {cy,h,w}=profile(u)
      for(let j=0;j<sides;j++){
        const a=j*tau/sides,q=cos(a)
        const i=put(u,cy+h*q,w*sin(a),paint(u,q,j))
        if(u!==stations[0]){
          const next=i+1-(j===sides-1?sides:0)
          quad(i-sides,i,next-sides,next,1)
        }
      }
    }
    for(const front of [true,false]){
      const u=front?stations[0]:stations.at(-1)
      const offset=first+(front?0:(stations.length-1)*sides)
      const hub=put(u,profile(u).cy,0,paint(u,0,0))
      for(let j=0;j<sides;j++)tri(hub,offset+j,offset+(j+1)%sides,front?1:-1)
    }
  }
  const stations=[]
  for(let i=1;i<trunk.length;i++){
    const a=trunk[i-1][0],b=trunk[i][0]
    const steps=pick(1,Math.ceil((b-a)/25),Math.ceil((b-a)/11),Math.ceil((b-a)/4))
    for(let j=0;j<steps;j++)stations.push(mix(a,b,j/steps))
  }
  stations.push(915)
  loft(stations,pick(6,16,32,80),section,(u,q,j)=>{
    const scaleEdge=cos(u*1.27+PI*j+.17*sin(u*.07))
    const sparkle=sin(u*5.3+j*47)*cos(u*2.56+j*19)
    const tone=lod>1?.065*scaleEdge+.105*sparkle:.027*sparkle
    return silver(u,q).multiplyScalar(1+tone*ramp(245,282,u))
  })

  for(const sign of [-1,1]){
    const tip=sign>0?8:0
    const rows=[tip,tip+5]
    const segments=pick(3,10,20,54)
    for(let i=1;i<=segments;i++)rows.push(mix(tip+5,181,i/segments))
    loft(rows,pick(6,8,16,36),u=>bill(u,sign),(u,q,j)=>{
      const c=sign>0?tint(0x1d5960):tint(0xd5e3df)
      if(sign>0)c.lerp(tint(0x85bcae),ramp(.58,-.35,q))
      c.lerp(tint(0xbfa483),.73*ramp(-.11,-.62,sign*q))
      c.lerp(tint(0x452936),ramp(-.55,-.87,sign*q))
      return c.multiplyScalar(.93+.07*sin(u*.24+4*j))
    })
    // Offset the upper and lower ranks so the points interlock.
    if(lod>=2){
      const first=P.length/3
      const teeth=pick(0,0,34,60),sides=lod===3?6:3
      for(const side of [-1,1])for(let j=0;j<teeth;j++){
        const u=15+131*(j+(sign>0?.5:0))/teeth
        const {cy,w,h}=bill(u,sign)
        const y=cy-sign*h*.62, z=side*w*.67
        const length=(2.45+.49*sin(j*3.4)+.47*sin(j*5.1))*(1-.44*ramp(105,147,u))
        const base=P.length/3,rows=lod===3?3:1
        for(let k=0;k<rows;k++){
          const t=k/rows,r=.61*(1-t)**1.36
          for(let a=0;a<sides;a++){
            const angle=tau*a/sides
            const i=put(u+.76*t*t+r*cos(angle),y-sign*length*t,z+r*sin(angle),
              tint(0xcda88b).lerp(tint(0xfff7de),t))
            if(k){
              const next=i+1-(a===sides-1?sides:0)
              quad(i-sides,i,next-sides,next,sign)
            }
          }
        }
        const point=put(u+.76,y-sign*length,z,tint(0xfef9e7))
        const last=base+(rows-1)*sides
        for(let a=0;a<sides;a++)tri(last+a,point,last+(a+1)%sides,sign)
      }
      canines.push({first,end:P.length/3,lower:sign<0})
    }
  }

  function grid(cols,rows,sign,sample){
    const stride=rows+1
    for(let j=0;j<=cols;j++)for(let k=0;k<=rows;k++){
      const i=sample(j/cols,k/rows)
      if(j&&k)quad(i-stride-1,i-1,i-stride,i,sign)
    }
  }
  for(const side of [-1,1]){
    // A concentric dome follows the local cheek curvature. Radial
    // striae are confined to the pale yellow-silver part of the iris.
    function dome(u,y,w,h,layers,n){
      const [_,depth,base]=layers[0]
      const center=put(u,y,side*(width(u,y)+depth),tint(base))
      for(let k=1;k<layers.length;k++){
        const [r,lift,hex]=layers[k]
        for(let j=0;j<n;j++){
          const a=tau*j/n
          const x=u-w*r*cos(a), v=y+h*r*sin(a)
          const c=tint(hex)
          if(r>.6&&r<.95)c.multiplyScalar(.86+.1*cos(17*a+1)+.09*sin(29*a)+.11*sin(a))
          const i=put(x,v,side*(width(x,v)+lift),c)
          const next=i+1-(j===n-1?n:0)
          if(k===1)tri(center,i,next,side)
          else quad(i-n,i,next-n,next,side)
        }
      }
    }
    const iris=[
      [0,5.7,0x08101a],[.36,5.45,0x0a151b],[.56,4.8,0x061117],
      [.59,4.6,0x573f23],[.64,4.4,0xe5c46a],[.72,4,0xfaf6d6],
      [.84,3.2,0xcbd5b8],[.9,2.6,0x64786c],[.94,2.1,0x132831],
      [1,1.75,0x33444c],[1.05,1.9,0x95a891],[1.14,-.3,0x637c78]
    ]
    const rings=pick([0,2,6],[0,2,4,6,8,11],[0,1,2,3,4,5,6,8,9,11],iris.map((_,i)=>i))
    dome(210,5,12,11.6,rings.map(i=>iris[i]),pick(6,14,24,64))
    if(!lod)continue
    dome(206.7,8.7,1.45,1,[[0,6,0xffffff],[1,5.5,0xd7faff]],pick(0,5,10,24))
    dome(185,7.2,3,1.9,[[0,1,0x101f24],[.66,1.3,0x1a3435],[1,.2,0x96bdae]],pick(0,6,12,32))

    // Domed operculum sweeps forward above and below the gill slit.
    grid(pick(0,8,16,44),pick(0,4,8,20),side,(t,f)=>{
      const v=2*t-1, y=19*v
      const u=268-24*v*v-(1-f)*(15+24*(1-v*v))
      const {cy,h}=section(u)
      const c=silver(u,(y-cy)/h)
      c.lerp(tint(0xeed888),.15*(1+sin(t*36+f*4))*sin(PI*f))
      c.lerp(tint(0xf6fff4),.79*ramp(.56,.87,f))
      c.lerp(tint(0x183741),.98*ramp(.88,.98,f))
      const relief=(.47+1.45*sin(PI*f)+1.36*ramp(.55,.9,f)-1.34*ramp(.9,1,f))*(1-.56*v*v)-.6*ramp(.15,0,f)
      return put(u,y,side*(width(u,y)+relief),c)
    })
    // Unlike many silvery schooling fishes, the sensory canal runs
    // low along the belly and climbs towards the caudal peduncle.
    if(lod>=2)grid(pick(0,0,68,246),pick(0,0,2,4),-side,(t,f)=>{
      const u=270+t*610,{cy,h}=section(u)
      const q=-.72+.55*ramp(.79,1,t)+.048*sin(PI*t)
      const y=cy+h*q+(f-.5)*1.46
      const c=tint(0xf4fff8).lerp(tint(0x497e87),(.61+.17*sin(417*t))*sin(f*PI))
      return put(u,y,side*(width(u,y)+.27+.22*sin(f*PI)),c)
    })
  }

  // Each radial web runs from the buried attachment to the free edge.
  // Fine ripples and a scalloped edge follow the same rays as the pigment.
  function fin(rays,coarse,orientation,outline,light=false){
    const n=pick(coarse,Math.ceil(rays*.58),rays*2,rays*6)
    grid(n,pick(1,3,5,14),orientation,(t,f)=>{
      const phase=t*rays*tau
      const ray=(.5+.5*cos(phase))**3
      const v=f*(1-.023*(1-ray)*f**3)
      const [u,y,z]=outline(t,v)
      const edge=ramp(.77,1,f)
      const c=tint(light?0x699490:0x274d53).lerp(tint(light?0xc8dad2:0x9dc6b9),.24+.63*sin(PI*f))
      c.lerp(tint(0x183942),.53*edge+.31*ray+.14*ramp(.12,0,t))
      const ripple=sin(PI*f)*(.35*ray+.81*sin(4*t+3*f))
      return put(u,y,z+orientation*ripple,c)
    })
  }
  fin(18,6,1,(t,f)=>{
    const v=2*t-1,d=abs(v)
    const end=953+(45-2*v)*d**1.58
    return [mix(892,end,f),mix(8*v,(58-3*v)*v,f)+2.6*v*sin(PI*f),0]
  })
  // The anal fin begins ahead of the dorsal. Both have long first rays,
  // then fall away to a shallow trailing fringe.
  for(const sign of [1,-1]){
    fin(sign>0?18:21,5,-sign,(t,f)=>{
      const u=mix(sign>0?730:702,sign>0?844:840,t)
      const {cy,h}=section(u)
      const rise=9+29*(1-t)**3+3*sin(2*PI*t)
      return [u+(45-19*t)*f,cy+sign*(h-.95+rise*f+1.6*sin(PI*f)),.95*sin(PI*t)*f]
    },sign<0)
  }
  for(const side of [-1,1]){
    fin(13,3,-1,(t,f)=>{
      const y=12-12*t,u=276+5*t,z=width(u,y)-2
      return [mix(u,351-39*t,f),mix(y,18-25*t,f)+2.3*sin(PI*f),
        side*(z+f*(24-11*t)+4*sin(PI*f))]
    },true)
    fin(6,2,1,(t,f)=>[
      mix(551+19*t,606+5*t,f),mix(-21,-40+12*t,f),
      side*(6+f*(18-9*t)+2*sin(PI*f))],true)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(P,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(C,3))
  geometry.setIndex(I)
  geometry.userData.canines=canines
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  const root=new T.Group()
  root.name='Garfish · Belone belone'
  root.userData.size=size
  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.32,metalness:.21
  })
  const fish=new T.Mesh(geometry,material)
  fish.name=id+' · '+level
  root.add(fish)
  return root
}
