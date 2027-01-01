// Cancer pagurus. Local dimensions are fractions of the 180 mm shell width.
// +X runs from the folded abdomen to the mouth, Y up, +Z to the right claw.
import * as T from '../../../vendor/three/three.module.js'

const {min,max,floor,abs,sin,cos,exp,PI}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1),across=V(0,0,1),forward=V(1)
const mix=(x,y,t)=>x+(y-x)*t
const sat=x=>max(0,min(1,x))
const bell=x=>exp(-x*x)
const ramp=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const curve=(p,t)=>{
  const i=min(p.length-2,max(0,floor(t))),u=t-i
  const a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(i+2,p.length-1)]
  return b.map((v,k)=>v+.5*u*(c[k]-a[k]+u*(2*a[k]-5*v+4*c[k]-d[k]+u*(3*(v-c[k])+d[k]-a[k]))))
}
function hash(k){
  k=Math.imul(k^(k>>>16),0x7feb352d)
  k=Math.imul(k^(k>>>15),0x846ca68b)
  return ((k^(k>>>16))>>>0)/4294967296
}
function grain(p,s){
  const x=p.x*s,z=p.z*s,y=p.y*s
  const i=floor(x),j=floor(z),k=floor(y),u=ramp(0,1,x-i),v=ramp(0,1,z-j)
  const n=i+387*j+174313*k
  const layer=q=>mix(mix(hash(q),hash(q+1),u),mix(hash(q+387),hash(q+388),u),v)
  return mix(layer(n),layer(n+174313),ramp(0,1,y-k))
}
const [oxblood,rust,umber,copper,sienna,peach,ochre,ivory,bone,hinge,bristle,tip,cut,ink,olive,glint]=[
  0x602b24,0x9f492e,0x44241c,0xce7142,0xaf6044,0xf9b273,0xb78457,0xf2d6a5,
  0xffebc8,0x5d3c24,0xc4965d,0x201d1d,0x4d3830,0x110e0d,0x62542d,0xa9c3bb
].map(x=>new T.Color(x))

export function buildCrab(detail='high'){
  const master=detail==='master',high=detail==='high',low=detail==='low'
  const pick=(a,b,c,d)=>master?a:high?b:low?d:c
  const size=.18,xyz=[],colors=[],tri=[]
  let seed=4823
  const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  function emit(p,c,light=1){
    xyz.push(size*p.x,abs(p.y)<1e-12?0:size*p.y,size*p.z)
    colors.push(sat(c.r*light),sat(c.g*light),sat(c.b*light))
    return xyz.length/3-1
  }
  // Connect rings with different counts so the middle of the broad shield
  // has the same density of granules as the outer third. A count of 1 caps it.
  function bridge(a,n,b,m){
    if(n===1){for(let j=0;j<m;j++)tri.push(a,b+(j+1)%m,b+j);return}
    if(m===1){for(let i=0;i<n;i++)tri.push(b,a+i,a+(i+1)%n);return}
    for(let i=0,j=0;i<n||j<m;){
      const x=a+i%n,y=b+j%m
      if((i+1)*m<=(j+1)*n)tri.push(x,a+(++i)%n,y)
      else tri.push(x,b+(++j)%m,y)
    }
  }
  function sweep(n,rows,sample){
    let prev,count=0
    for(let j=0;j<=rows;j++){
      const t=j/rows,ring=xyz.length/3,N=j&&j!==rows?n:1
      const point=sample(t)
      for(let i=0;i<N;i++){
        const a=i*2*PI/N
        point(N===1?0:cos(a),N===1?0:sin(a),a)
      }
      if(count)bridge(prev,count,ring,N)
      count=N;prev=ring
    }
  }
  // Along a curved centre line, with a separate section height and breadth.
  // A profile row is [x,y,z,height,breadth]. Only the two poles use zero radii.
  function tube(path,n,steps,paint,axis=up){
    let u=axis
    const last=path.length-1
    sweep(n,steps,t=>{
      const k=t*last,[x,y,z,h,w]=curve(path,k)
      const next=curve(path,min(last,k+.01)),prev=curve(path,max(0,k-.01))
      const dir=V(...next).sub(V(...prev)).normalize()
      if(abs(u.dot(dir))>.994)u=abs(dir.x)<.9?forward:across
      const v=dir.clone().cross(u).normalize()
      u=v.clone().cross(dir)
      return (c,s,a)=>{
        const p=V(x,y,z).addScaledVector(u,h*c).addScaledVector(v,(w??h)*s)
        emit(p,paint(p,t,c,s,a))
      }
    })
  }
  function oval(center,radii,paint,n=pick(20,9,6,4),rows=pick(13,6,4,3)){
    sweep(n,rows,t=>{
      const a=PI*(t-.5),r=cos(a),x=sin(a)
      return (c,s)=>{
        const p=center.clone().add(V(radii.x*x,radii.y*r*c,radii.z*r*s))
        emit(p,paint(p,x,r*c,r*s))
      }
    })
  }
  function hair(p,q,width,col){
    const dir=q.clone().sub(p).normalize()
    const u=dir.clone().cross(abs(dir.y)>.9?forward:up).normalize(),v=dir.clone().cross(u)
    const start=emit(p,col,.48)
    for(let i=0;i<3;i++){
      const a=2*PI*i/3
      emit(p.clone().lerp(q,.14).addScaledVector(u,width*cos(a)).addScaledVector(v,width*sin(a)),col,.73)
    }
    const end=emit(q,col,1.18)
    bridge(start,1,start+1,3);bridge(start+1,3,end,1)
  }
  // Stipple on the calcified cuticle. Split selected faces and interpolate
  // their edge colours. This keeps the dots tiny even on the nearest zoom,
  // and keeps all the pigment on the surface in dives and in exported GLBs.
  function stipple(start,rate,intensity){
    if(!master)return
    const end=tri.length
    const a=V(),b=V(),c=V(),center=V(),edge=V(),normal=V()
    const average=new T.Color(),edgeColor=new T.Color(),target=new T.Color()
    for(let k=start;k<end;k+=3){
      if(rand()>rate)continue
      const A=tri[k],B=tri[k+1],C=tri[k+2]
      if(colors[3*A]<.047||colors[3*A]>.74)continue
      a.fromArray(xyz,3*A);b.fromArray(xyz,3*B);c.fromArray(xyz,3*C)
      center.copy(a).add(b).add(c).multiplyScalar(1/(3*size))
      normal.copy(b).sub(a).cross(edge.copy(c).sub(a))
      const area=normal.length()
      if(area<2e-8||normal.y<-.46*area)continue
      const radius=min(size*.00225,area*.69/max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a)))*(.74+.31*rand())
      const ids=[A,B,C]
      average.setRGB(0,0,0)
      for(const i of ids)average.add(edgeColor.fromArray(colors,3*i))
      average.multiplyScalar(1/3)
      const base=xyz.length/3
      // Six rays, alternating between corners and opposite edge
      // midpoints. Neighbouring faces retain their original shared edges.
      for(let j=0;j<3;j++){
        const i=ids[j],l=ids[(j+1)%3]
        for(let half=0;half<2;half++){
          edge.fromArray(xyz,3*i)
          edgeColor.fromArray(colors,3*i)
          if(half){
            edge.lerp(a.fromArray(xyz,3*l),.5)
            edgeColor.lerp(target.fromArray(colors,3*l),.5)
          }
          edge.multiplyScalar(1/size)
          const f=min(.91,radius/(size*edge.distanceTo(center)))
          emit(edge.lerp(center,1-f),edgeColor.lerp(average,1-f))
        }
      }
      // Keep the pigment flush with the cuticle. The relief map supplies
      // rounded grains, while these flecks vary with the local shell colour.
      const tint=intensity*(rand()-.42+.75*(grain(center,49)-.5))
      average.lerp(tint>0?peach:umber,abs(tint)*(tint>0?.21:.84))
      const dot=emit(center,average,1+.44*tint)
      for(let j=0;j<3;j++){
        const next=(j+1)%3,A=ids[j],B=ids[next],a=base+2*j,b=base+2*next
        tri.push(A,B,a+1,A,a+1,a,B,b,a+1,a+1,b,dot)
        if(j)tri.push(a,a+1,dot)
      }
      tri[k]=base;tri[k+1]=base+1;tri[k+2]=dot
    }
  }
  // Half-outline at the overhanging eave. Two shallow arcs meet at the
  // recessed orbit. Stations 2–11 delimit the nine broad lateral lobes.
  const outline=[
    [.305,.246,0],[.305,.248,.064],[.310,.238,.112],
    [.315,.226,.177],[.305,.221,.240],[.283,.218,.299],
    [.249,.218,.354],[.205,.220,.403],[.152,.222,.444],
    [.094,.226,.476],[.030,.229,.495],[-.036,.226,.499],
    [-.100,.218,.478],[-.156,.209,.440],[-.207,.199,.383],
    [-.245,.192,.318],[-.277,.187,.246],[-.302,.185,.173],
    [-.314,.186,.111],[-.316,.188,.056],[-.316,.188,0]
  ]
  function shield(){
    const crown=V(0,.337,0),rings=pick(123,28,10,4)
    let prev=emit(crown,rust),count=1
    // Sample all the way across the crown, around the red lip and back
    // down the pale branchial wall. The posterior is more rounded.
    const wall=[[1,0],[.997,-.004],[.981,-.009],[.956,-.017],[.926,-.031],
      [.89,-.049],[.846,-.065],[.79,-.078],[.725,-.089],[.655,-.100],
      [.57,-.107],[.455,-.113],[.33,-.116],[.21,-.119],[.10,-.121]]
    const down=pick(28,10,5,2)
    for(let j=1;j<=rings+down;j++){
      const depth=max(0,(j-rings)/down),top=j<=rings
      const [r,dy]=top?[j/rings,0]:curve(wall,depth*(wall.length-1))
      const resolution=pick(280,80,40,14)
      const n=2*max(6,Math.round(resolution*min(1,(top?r:.25+.75*r)*1.12)))
      const base=xyz.length/3
      for(let i=0;i<n;i++){
        const sign=i<=n/2?1:-1
        const jitter=master&&i!==0&&i!==n/2?.18*(hash(i+712*j)-.5):0
        const f=40*(min(i,n-i)+jitter)/n
        const [X,Y,Z]=curve(outline,f)
        const edge=ramp(.81,.996,r)
        const orbital=bell((Z-.088)/.016)*ramp(2.8,1.5,f)
        const snout=bell((Z-.029)/.011)*ramp(1.4,.7,f)
        const lobed=f>1.81&&f<11.24
        const u=f-floor(f),d=min(u,1-u)
        const notch=lobed ? bell(d/.085):0
        const fold=lobed ? 1-sin(PI*u)**.67:0
        const scallop=(.012*fold+.009*notch)*edge**2
        const rim=bell((r-.973)/.029)*ramp(14,10,f)
        const worn=bell((r-.932)/.065)*notch
        const x=X*r*(1-scallop)*mix(1,.951,ramp(-.07,-.32,X))+edge*(-.023*orbital+.006*snout-.004*bell(Z/.012))*ramp(3,1.9,f)
        const z=Z*r*(1-scallop)*sign
        const az=abs(z)
        const patch=V(x,.1*r,z)
        const relief=grain(patch,15)-.5,fine=grain(patch,115)-.5
        const ridge=bell((az-.099+.03*cos(16*x)-.15*x)/.029)*bell((x+.10)/.154)
        const pit=bell((x+.139-.44*az)/.018)*bell((az-.051)/.028)
        const fossa=bell((az-.105-.20*x)/.021)*bell((x-.162)/.113)
        const heart=bell((x+.05+.11*az)/.029)*bell(az/.075)
        const mid=bell(z/.015)*ramp(.118,.23,x)
        const grooves=.70*ridge+.91*pit+.54*fossa+.44*heart+.38*mid
        const branch=bell((az-.274)/.121)*bell((x-.018)/.188)
        const roll=.004*rim-.004*notch*edge-.004*fold*edge+.013*orbital*edge-.004*snout*edge
        const baseY=top ? mix(crown.y,Y,r**2.22)+.009*branch-.011*grooves :
          mix(Y,.221,ramp(.12,.84,depth))+dy+.003*bell((r-.824)/.029)
        const y=baseY+roll+(.0034*relief+.00125*fine)*ramp(0,.085,r)
        const p=V(x,y,z)
        const mottling=grain(p,8)*.66+grain(p,32)*.27+grain(p,164)*.18
        const rusty=.56*ramp(-.18,.25,x)+.42*edge
        const color=oxblood.clone().lerp(rust,sat(.73*mottling+.54*rusty))
        color.lerp(copper,.61*ramp(.48,.93,mottling)*(.32+rusty))
        color.lerp(umber,.66*ramp(.437,.269,mottling))
        color.lerp(hinge,sat(.47*worn+.36*grooves+.28*notch*edge))
        color.lerp(rust,.62*rim)
        const belly=ramp(.065,.231,depth)
        color.lerp(ivory,belly).lerp(ochre,belly*(.19+.71*ramp(.53,.77,mottling)))
        const band=bell((r-.882-.018*sin(f*1.58))/.018)*belly
        color.lerp(hinge,.45*band+.33*belly*ramp(.8,.94,grain(p,89)))
        const shadow=1-.24*grooves-.27*edge*notch-.36*bell((r-.954)/.046)*belly-.18*belly
        emit(p,color,shadow*(.93+.18*relief+.32*fine+.16*(rand()-.5)+.1*rim))
      }
      bridge(prev,count,base,n)
      count=n;prev=base
      if(j===rings)stipple(0,.272,.34)
    }
    bridge(prev,count,emit(V(0,.099,0),ivory,.51),1)
    // Preserve the measured span even on distant meshes that sample
    // the lip sparsely and miss the maximum of the lateral curve.
    let lo=0,hi=0
    for(let i=2;i<xyz.length;i+=3){lo=min(lo,xyz[i]);hi=max(hi,xyz[i])}
    const scale=size/(hi-lo)
    for(let i=2;i<xyz.length;i+=3)xyz[i]*=scale
  }

  // Dense russet pigment on the exposed side fades into a much paler
  // inner face. The dactyl and propodus meet along an irregular seam.
  function cuticle(p,cream,red=0){
    const a=grain(p,19),b=grain(p,60),c=grain(p,174)
    const light=.38*a+.25*b+.31*c+.046
    const mottled=oxblood.clone().lerp(sienna,ramp(.14,.66,light+.07*red))
    mottled.lerp(copper,.32*ramp(.49,.80,light+.06*red))
    mottled.lerp(ochre,.45*cream).lerp(bone,cream**1.6)
    mottled.lerp(oxblood,ramp(.702,.854,.24*a+.53*b+.23*c)*(.43+.29*cream))
    return mottled.multiplyScalar(.77+.39*c+.10*(rand()-.5))
  }
  function cheliped(s){
    const crusher=s>0
    const h=crusher?1.045:.98
    const point=(x,y,z)=>V(x,y,s*z)
    const row=(x,y,z,a,b)=>[x,y,s*z,a*h,b*h]
    const merus=[
      row(.099,.129,.166,0,0),row(.127,.123,.224,.047,.067),
      row(.134,.129,.267,.059,.068),row(.151,.131,.286,.049,.061),
      row(.16,.131,.296,.052,.057),row(.185,.127,.366,.068,.055),
      row(.197,.133,.431,.078,.065),row(.213,.144,.495,.080,.072),
      row(.218,.148,.523,.072,.06),row(.238,.154,.549,.056,.049),
      row(.25,.161,.566,0,0)
    ]
    tube(merus,pick(37,13,7,4),pick(66,16,8,5),(p,t,c)=>{
      const seam=bell((t-.34)/.025)+bell((t-.843)/.028)
      const freckles=grain(p,100)
      const col=cuticle(p,.845-.37*ramp(.65,.91,t)-.14*c)
      col.lerp(rust,.50*ramp(.56,.85,freckles)*ramp(.15,.76,c))
      col.lerp(hinge,min(.97,.67*seam+.34*ramp(.87,.95,t)))
      return col.multiplyScalar(.54+.39*ramp(.21,.72,t))
    })
    const wrist=[
      row(.191,.157,.503,0,0),row(.21,.177,.536,.048,.054),
      row(.233,.182,.547,.067,.073),row(.259,.188,.551,.084,.086),
      row(.307,.189,.551,.089,.089),row(.351,.181,.534,.086,.084),
      row(.382,.168,.505,.076,.073),row(.402,.167,.485,.067,.059),
      row(.410,.161,.477,.057,.054),row(.427,.159,.469,0,0)
    ]
    const start=tri.length
    tube(wrist,pick(61,19,8,5),pick(79,19,9,5),(p,t,c,d,a)=>{
      const outside=d*s
      const edge=bell((t-.742-.055*c)/.023)+bell((t-.197+.03*outside)/.027)
      const white=ramp(.12,-.65,c+.52*outside-.62*ramp(.23,.06,t)-.89*ramp(.65,.81,t))
      p.y+=.004*c*max(0,cos(3*a))**3+.0011*(grain(p,101)-.5)
      p.z+=s*.013*outside*bell((t-.558)/.168)
      const col=cuticle(p,white).lerp(hinge,.89*edge)
      return col.multiplyScalar(.72+.28*ramp(.05,.27,t)-.29*edge-.25*ramp(.72,.9,t))
    })
    if(!low){
      oval(point(.41,.157,.469),V(.062,.062,.057),(_,x,y)=>ochre.clone().lerp(ivory,ramp(-.5,.45,y)).multiplyScalar(.62))
      // Small spine on the inner edge of the carpus.
      tube([row(.294,.184,.494,0,0),row(.312,.2,.48,.024,.028),row(.349,.209,.441,.021,.019),
        row(.379,.213,.415,0,0)],pick(24,9,5,4),pick(17,6,3,3),(p,t)=>cuticle(p,.24+.7*t))
    }
    const length=crusher?1:.954
    const gape=crusher?-.002:.023
    // Both fingers use the same plan curve, turning inwards steeply at
    // the tips. Height, thickness and opening are independent in profile.
    const at=(t,y,d=0)=>point(
      .407+length*((crusher?.351:.409)*t-.143*t*t)+(.72+.24*t)*d,
      .158+y*h,
      .482-length*(.341*t+.112*t*t)+(.695-.435*t)*d
    )
    const fixed=[
      [-.067,.003,0,0],[-.031,.006,.052,.047],[.014,.004,.064,.057],
      [.046,.006,.074,.068],[.094,.007,.083,.075],[.190,.007,.093,.081],
      [.285,.006,.098,.082],[.368,.004,.097,.081],[.408,-.001,.091,.078],
      [.443,-.012,.079,.074],[.481,-.029,.060,.065],[.517,-.042,.047,.056],
      [.568,-.050,.037,.047],[.628,-.055,.031,.041],[.698,-.057,.027,.035],
      [.807,-.057,.022,.028],[.9,-.054,.017,.021],[.968,-.046,.012,.014],
      [1,-.040,.008,.008],[1.015,-.035,0,0]
    ]
    const moving=[
      [.344,.026,0,0],[.378,.034,.045,.047],[.403,.040,.052,.053],
      [.426,.043,.053,.056],[.444,.045,.053,.058],[.475,.045,.053,.059],
      [.539,.044,.048,.056],[.609,.041,.043,.049],[.693,.033,.038,.044],
      [.777,.023,.032,.036],[.876,.009,.025,.028],
      [.954,-.004,.019,.021],[.992,-.012,.014,.015],[1.009,-.016,.009,.010],
      [1.022,-.019,0,0]
    ]
    for(const mobile of [false,true]){
      const profile=mobile?moving:fixed
      sweep(pick(76,24,10,6),pick(132,35,16,9),f=>{
        const [t,y,ry,rd]=curve(profile,f*(profile.length-1))
        const centerY=y+(mobile?gape*ramp(.42,1.07,t):0)
        return (c,d,a)=>{
          const side=d*s
          const jaw=mobile?-c:c
          const distal=ramp(.5,.72,t)
          const ridge=bell((c-.03)/.14)*distal
          const cheek=.011*bell((t-.30)/.18)*bell((c-.36)/.43)
          const y=centerY+ry*c
          const socket=mobile?.435+.021*sin(3*a+.4*s)-.018*side:
            .407+.064*(1-c)+.025*sin(4*a+.5*s)
          const seam=bell((t-socket)/.014)*(mobile?1:ramp(-.64,.38,c))
          const width=rd*(1+.047*ridge-.065*seam+.069*bell((t-.25)/.24))
          const p=at(t,y+ry*.004*(rand()-.5),width*side+(mobile?0:cheek))
          const fleck=grain(p,111)
          const darkEdge=(mobile?.664:.599)+.043*cos(a*2+.45*s)+.017*sin(5*a)+.029*(fleck-.5)
          const black=ramp(darkEdge-.029,darkEdge+.012,t)
          const wash=mobile?.12:.43
          const white=ramp(.46,-.44,c+.14*side+.22*(grain(p,28)-.5)-wash*ramp(.34,.55,t))
          const color=cuticle(p,white,.19)
          if(!mobile&&crusher){
            const scar=bell((c-.78-.16*sin(t*11.5))/.032)*bell((t-.221)/.131)*ramp(.2,.45,side)
            color.lerp(umber,.88*scar)
          }
          color.lerp(tip.clone().lerp(cut,.31*(fleck+ridge)),black)
          color.lerp(hinge,.94*seam)
          if(mobile)color.lerp(ochre,.74*bell((t-socket+.021)/.011))
          const shade=.68+.32*ramp(.01,.15,t)-.29*seam-.24*distal*ramp(.55,1,jaw)
          emit(p,color,shade)
        }
      })
    }
    stipple(start,.187,.26)
    if(low)return
    for(const mobile of [false,true]){
      const edge=mobile?-1:1,profile=mobile?moving:fixed
      const n=crusher?6:7
      for(let i=0;i<n;i++){
        const t=.584+.389*(i+(mobile?.81:.34))/n
        let j=1
        while(profile[j][0]<t)j++
        const a=profile[j-1],b=profile[j]
        const u=(t-a[0])/(b[0]-a[0])
        const y=mix(a[1],b[1],u)+(mobile?gape*ramp(.42,1.07,t):0)
        const r=mix(a[2],b[2],u)
        const molar=(crusher?.0168:.0134)*(.78+.40*rand())*(1.21-.83*i/n)
        const anchor=at(t,y+edge*r*.73,.0025*sin(i*3.1))
        const along=V(.38,0,-s).normalize()
        const side=up.clone().cross(along)
        sweep(pick(17,8,4,3),pick(12,5,3,2),f=>{
          const rise=mobile?1-f:f
          const w=molar*max(0,sin(PI*rise))**.44*(1.37-.72*rise)
          return (c,d)=>{
            const p=anchor.clone().addScaledVector(along,w*c+.003*rise*edge).addScaledVector(side,1.17*w*d)
            p.y+=edge*molar*(1.51*rise-.38)
            emit(p,tip.clone().lerp(cut,.66*rise+.18*rand()).lerp(ochre,.11*rise**4))
          }
        })
      }
    }
  }

  function face(s){
    const at=(x,y,z)=>V(x,y,s*z)
    const row=(x,y,z,h,w=h)=>[x,y,z*s,h,w]
    const base=at(.295,.236,.089)
    const eye=at(.311,.235,.090)
    if(!low){
      // The lower orbital margin cradles a short, pale stalk. The lens
      // occupies just the outward-facing part of the end of the stalk.
      oval(base,V(.016,.021,.021),(p,x,y,z)=>hinge.clone().lerp(ink,.36+.34*x))
      const arch=[]
      for(let j=0;j<=10;j++){
        const a=PI*(.65+1.7*j/10)
        const h=j===0||j===10?0:.0064+.0013*cos(3*a)
        arch.push(row(.299+.005*cos(a),.236+.020*cos(a),.089+.019*sin(a),h,.89*h))
      }
      tube(arch,pick(15,7,4,3),pick(43,16,8,4),(p,t)=>cuticle(p,.74*ramp(.247,.214,p.y),.5),forward)
      tube([row(.285,.222,.077,0),row(.295,.225,.082,.010,.009),
        row(.305,.23,.089,.014,.013),row(.309,.233,.09,.011),
        row(.312,.236,.091,.008),row(.314,.237,.091,0)],
        pick(23,9,5,4),pick(20,7,4,3),(p,t)=>ivory.clone().lerp(ochre,.68+.28*cos(t*19)).multiplyScalar(.54+.26*grain(p,167)))
    }
    oval(eye,V(.010,.011,.010),(p,x,y,z)=>{
      const view=x+.27*y+.23*s*z
      const eye=ink.clone().lerp(olive,.14+.57*bell((view-.42)/.27)+.2*rand())
      eye.lerp(cut,.65*ramp(-.18,-.57,view))
      const flash=bell((x-.795)/.14)*bell((y-.549)/.19)*bell((z+.184)/.16)
      return eye.lerp(glint,sat(1.25*flash+.10*bell((view-.81)/.12)*ramp(-.3,.64,y)))
    },pick(35,14,7,5),pick(24,8,5,4))
    if(low)return
    // Recessed antennular fossae, raised three-lobed front, and a second
    // segmented antenna that turns down in front of the mouth.
    oval(at(.304,.23,.033),V(.011,.015,.027),(p,x,y)=>hinge.clone().lerp(ink,.23+.23*x))
    oval(at(.304,.219,.063),V(.017,.013,.025),p=>cuticle(p,.43+.38*grain(p,139)))
    tube([row(.29,.24,.051,0),row(.298,.244,.037,.008,.013),
      row(.311,.244,.029,.007,.012),row(.319,.241,.022,0)],
      pick(18,7,4,4),pick(17,6,3,3),(p,t)=>cuticle(p,ramp(.245,.235,p.y)))
    tube([row(.293,.216,.029,0),row(.311,.22,.038,.006),
      row(.318,.227,.046,.005),row(.322,.235,.05,.004),
      row(.327,.239,.048,.0025),row(.36,.231,.035,0)],
      pick(13,6,4,3),pick(25,7,4,3),(p,t)=>ochre.clone().lerp(ivory,.36+.32*cos(t*26)))
    tube([row(.301,.223,.02,0),row(.316,.225,.024,.006),
      row(.32,.23,.026,.006),row(.329,.228,.025,.004),
      row(.346,.224,.021,.0025),row(.371,.214,.016,.002),
      row(.397,.197+.004*s,.017,.00135),row(.423,.176+.013*s,.025+.01*s,.0008),
      row(.435,.164+.018*s,.028+.015*s,0)],
      pick(12,6,4,3),pick(125,19,7,4),(p,t)=>{
        const ring=bell(sin(28*PI*t)/.46)
        return umber.clone().lerp(ochre,.15+.39*ring).lerp(ivory,.32*ramp(.79,1,t))
      },across)
    const plate=[row(.209,.119,.053,0,0),row(.239,.117,.046,.038,.017),
      row(.273,.123,.043,.042,.021),row(.295,.133,.043,.041,.021),
      row(.308,.145,.041,.040,.021),row(.313,.157,.038,.037,.018),
      row(.317,.165,.036,.035,.016),row(.318,.174,.035,.034,.018),
      row(.318,.188,.032,.031,.014),row(.313,.196,.031,.027,.01),
      row(.303,.2,.03,0,0)]
    tube(plate,pick(38,13,7,4),pick(39,12,6,3),(p,t,c,d)=>{
      const seam=bell((t-.607-.047*d)/.024)
      const dirty=.22*grain(p,83)+.42*grain(p,158)+.28*grain(p,277)+.26*seam
      return ivory.clone().lerp(hinge,ramp(.21,.69,dirty))
        .multiplyScalar((.95-.4*seam)*(.54+.46*ramp(.002,.021,abs(p.z))))
    },across)
    tube([row(.212,.113,.079,0),row(.247,.118,.093,.018),
      row(.276,.131,.09,.014),row(.304,.144,.082,.013),
      row(.32,.161,.073,.009),row(.329,.179,.068,.006),row(.325,.19,.045,0)],
      pick(20,9,5,3),pick(34,11,6,4),(p,t)=>cuticle(p,.89).multiplyScalar(.67+.17*cos(t*19)))
    tube([row(.273,.186,.119,0),row(.301,.198,.065,.010),
      row(.313,.202,.023,.007),row(.32,.207,.006,.006),row(.316,.212,-.004,0)],
      pick(17,7,5,4),pick(26,8,4,3),(p,t)=>cuticle(p,.86).multiplyScalar(.74))
    // A short brush on each inner margin, and fine ochre setae over
    // the lower jaw. Keep the centre line clear between the two plates.
    for(let i=0;i<pick(235,20,0,0);i++){
      const t=.26+.58*rand(),[x,y,z,h,w]=curve(plate,t*(plate.length-1))
      const inner=i%3===0,a=inner?PI*.81:rand()*PI
      const p=V(x+.84*w*sin(a),y,z+s*.91*h*cos(a))
      const q=p.clone().add(V(.007+.011*rand(),-.009+.018*rand(),s*(inner?-.008:.012*rand()-.005)))
      hair(p,q,.00042+.00041*rand(),inner?hinge:bristle)
    }
  }
  function sternum(){
    if(low)return
    oval(V(.237,.153,0),V(.076,.058,.118),(p,x,y,z)=>
      hinge.clone().lerp(ivory,.09+.45*ramp(.45,.79,abs(z))+.16*grain(p,89)).multiplyScalar(.54+.46*grain(p,149)))
    oval(V(.298,.213,0),V(.017,.013,.066),(p,x,y,z)=>cuticle(p,.78))
    oval(V(.303,.239,0),V(.013,.009,.011),(p,x,y)=>cuticle(p,.17+.5*ramp(0,-1,y)))
    // Paired sternites with radiating seams and a narrow, folded male
    // apron. The segments wrap around the posterior and taper to the telson.
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const x=.158-i*.077
      const h=.093+.019*(x/.19)**2
      const len=.295-.12*(x/.22)**2
      tube([[x,h,s*.025,0,0],[x,h,s*.063,.018,.037],
        [x*1.13,h+.007,s*len*.6,.023,.044],[x*1.24,h+.022,s*len*.88,.03,.046],
        [x*1.29,h+.042,s*len,.028,.043],[x*1.29,h+.046,s*(len+.023),0,0]],
        pick(22,9,6,3),pick(25,7,4,3),(p,t,c,d)=>{
          const stain=grain(p,74)*.31+grain(p,193)*.27
          return bone.clone().lerp(ochre,stain+.39*ramp(.65,1,abs(d)))
            .multiplyScalar(.81-.27*bell((abs(d)-.86)/.19))
        })
    }
    const apron=[[-.28,.172,.073],[-.256,.127,.092],[-.216,.101,.093],
      [-.151,.084,.089],[-.078,.078,.080],[.007,.073,.064],[.084,.08,.055],[.146,.095,.01]]
    for(let j=0;j<apron.length-1;j++){
      const [x,y,w]=apron[j],[X,Y,W]=apron[j+1]
      sweep(pick(36,12,5,4),pick(18,5,3,2),t=>(c,d)=>{
        const amount=ramp(0,.13,t)*ramp(1,.84,t)
        const z=d*mix(w,W,t)*(.87+.13*amount)
        const p=V(mix(x-.006,X+.006,t)-.006*d*d,mix(y,Y,t)+c*.016-.004*amount+.013*d*d,z)
        const patina=.22*grain(p,105)+.13*grain(p,154)+.49*(1-amount)+.1*bell(z/.04)
        emit(p,bone.clone().lerp(ochre,patina),.66+.27*amount)
      })
    }
  }

  // Proximal coxa and basis, a long compressed merus, bent carpus,
  // furred propodus and a hooked, dark-ended walking dactyl. Toes sit
  // on y=0. The legs are tucked in beside and behind the shell.
  const fan=[
    [[.085,.123,.217],[.095,.084,.358],[.244,.066,.546],[.262,.112,.677],[.277,.087,.719],[.339,0,.697]],
    [[.006,.119,.248],[-.016,.123,.391],[-.019,.213,.581],[.008,.187,.699],[.062,.107,.751],[.131,0,.747]],
    [[-.077,.118,.224],[-.125,.119,.369],[-.187,.221,.543],[-.226,.184,.665],[-.214,.089,.745],[-.137,0,.755]],
    [[-.145,.128,.186],[-.220,.136,.296],[-.374,.193,.404],[-.458,.163,.494],[-.492,.097,.594],[-.434,0,.662]]
  ]
  // Small rust-red tubercles on the warm margins, much finer speckles
  // on the cream underside. Anchor to the actual triangles of the leg
  // so the marks keep a round footprint across the long shell facets.
  const rustDot=new T.Color(0xa33214),darkDot=new T.Color(0x751d12)
  function legDots(first,cols,rings,shape,length,radius,seed){
    const noise=()=>hash(++seed)
    const rowT=Array.from({length:rings+1},(_,j)=>shape(j/rings)[0])
    const vertex=(j,k)=>V().fromArray(xyz,3*(first+1+(j-1)*cols+k%cols)).multiplyScalar(1/size)
    function dot(t,angle,r,belly){
      const j=rowT.findIndex(x=>x>=t)-1
      const row=(t-rowT[j])/(rowT[j+1]-rowT[j])
      const u=(angle/(2*PI)+1)*cols,k=floor(u),col=u-k
      // The sweep splits each quad from its upper left to lower right.
      const flip=row+col>1
      const origin=flip?vertex(j+1,k+1):vertex(j,k)
      const tangent=vertex(j,k+1).sub(origin),along=vertex(j+1,k).sub(origin)
      const p=origin.addScaledVector(tangent,flip?1-row:col).addScaledVector(along,flip?1-col:row)
      const n=tangent.clone().cross(along).normalize()
      if(flip)n.negate()
      const x=tangent.normalize(),z=n.clone().cross(x)
      const pigment=belly?hinge.clone().lerp(umber,noise()):rustDot.clone().lerp(darkDot,noise()*.83)
      const rim=pigment.clone().lerp(belly?ochre:copper,belly?.46:.17+.25*noise())
      const peak=emit(p.clone().addScaledVector(n,r*(belly?.39:.54)),pigment,.72)
      const sides=master?7:6
      for(let q=0;q<sides;q++){
        const a=q*2*PI/sides,reach=r*(.81+.32*noise())
        emit(p.clone().addScaledVector(x,reach*cos(a)).addScaledVector(z,reach*sin(a)).addScaledVector(n,-.16*r),rim)
      }
      bridge(peak+1,sides,peak,1)
    }
    const scale=radius/.049
    const lines=master?[0,-1.35,1.35,-.43,.43,-1.84,1.84,2.65,-2.65,PI]:[0,-1.35,1.35]
    for(const angle of lines){
      const belly=abs(angle)>1.65
      const fine=belly||abs(angle)===.43
      const count=max(2,Math.round(.78*length/((belly?.023:.016)*scale)))
      for(let j=0;j<count;j++){
        const t=.11+.78*(j+.2+.60*noise())/count
        if(noise()<(fine?.32:.09))continue
        const r=(belly?.0031:fine?.0038:.0064)*scale*(.62+.68*noise())
        dot(t,angle+(noise()-.5)*(belly?.54:.235),r,belly)
      }
    }
  }
  function walking(s,k){
    const path=fan[k].map(([x,y,z],j)=>{
      const sway=ramp(1,5,j)
      const change=s*[.011,-.018,.015,-.026][k]
      return V(x+sway*change,y+(j===5?0:.012*s*sin(2.53*k+.73)*sway),s*(z+.016*sway*cos(k+s)))
    })
    for(let i=0;i<5;i++){
      const toe=i===4,root=i===0
      const a=path[i],b=path[i+1],axis=b.clone().sub(a).normalize()
      const across=axis.clone().cross(up).normalize(),vertical=across.clone().cross(axis)
      const radius=[.049,.057,.049,.039,.027][i]*(1-.051*k)*(k===0?.823:1)
      const profile=toe?
        [[-.065,0],[.018,.59],[.071,.73],[.12,.80],[.32,.66],[.53,.55],[.685,.42],[.742,.38],[.85,.245],[.945,.137],[1,0]]:
        [[-.12,0],[-.056,.62],[.012,.76],[.041,.76],[.105,.92],[.38,1],
          [.62,.96],[.79,.90],[.902,.94],[.951,.88],[.977,.73],[1,.68],[1.12,0]]
      const shape=f=>curve(profile,(profile.length-1)*f)
      function sample(t,w,angle){
        const arch=sin(PI*t)
        const c=cos(angle),d=sin(angle)
        const lobe=.057*max(0,cos(4*angle))**6
        const height=toe?.88:root?.81:.99
        const width=toe?.64:root?1.04:.722
        return a.clone().lerp(b,t)
          .addScaledVector(vertical,radius*((toe?.58:.137)*arch+w*c*(height+lobe)))
          .addScaledVector(across,radius*((toe?.25:.1)*arch*s+w*d*(width+lobe)))
      }
      const rings=pick(37,10,6,3),cols=pick(30,9,5,3),first=xyz.length/3
      sweep(cols,rings,f=>{
        const [t,w]=shape(f)
        return (c,d,angle)=>{
          const p=sample(t,w,angle)
          const ridge=max(0,cos(angle*4))**7
          const a=grain(p,62),b=grain(p,203)
          const seam=bell((t-.043-.035*c)/.024)+(toe?0:bell((t-.947-.027*d)/.016))
          const pale=root?.87-.44*ramp(.54,1,t):.39*ramp(-.17,-.9,c)+.11*ridge
          const fur=oxblood.clone().lerp(sienna,ramp(.31,.76,.34*a+.66*b))
          fur.lerp(ochre,.57*ramp(.46,.74,a)*ridge)
          fur.lerp(ivory,sat(pale+.28*ramp(.69,.89,b)+.21*ramp(.84,.92,t)))
          if(!root&&!toe){
            const belly=ramp(.06,-.55,c)
            const rim=bell((abs(c)-.18)/.25)+bell((1-c)/.13)
            fur.lerp(copper,.21+.21*a)
            fur.lerp(peach,rim*(.23+.24*b))
            fur.lerp(ivory,.80*belly+.08*ridge)
          }
          fur.lerp(hinge,min(.8,seam))
          if(toe)fur.lerp(umber,.96*ramp(.48,.81,t)).lerp(tip,.72*ramp(.67,.95,t))
          const shade=(.64+.38*b+.13*ridge)*(1-.37*seam)*(.53+.47*ramp(.28,.60,abs(p.z)))
          emit(p,fur,shade)
        }
      })
      if(!root&&!toe&&(master||high)){
        legDots(first,cols,rings,shape,a.distanceTo(b),radius,31001*(s+2)+2027*k+419*i)
      }
      if(!toe&&!low){
        const r=radius*.62
        oval(b,V(.96*r,r,.95*r),(p,x,y,z)=>oxblood.clone().lerp(ochre,.15+.48*grain(p,125)).multiplyScalar(.58+.26*y),
          pick(13,6,4,3),pick(8,4,3,2))
      }
      if(root)continue
      // Dense tufts issue from ranks along the ridges. Vary the spread
      // within a single tuft so the outlines break in short, coarse clumps.
      const count=pick(toe?53:85,toe?3:7,0,0)
      for(let j=0;j<count;j++){
        const bank=j%5
        const angle=(bank-2)*1.051+(rand()-.5)*.68
        const f=.181+rand()*(toe?.482:.575)
        const [t,w]=shape(f)
        const p=sample(t,w*.91,angle)
        const tuft=rand()
        const col=hinge.clone().lerp(bristle,.16+.74*rand())
        const n=master?3+floor(3*rand()):1
        for(let m=0;m<n;m++){
          const dist=(.16+.35*tuft+.179*rand())*radius
          const dir=angle+.25*(rand()-.5)
          const q=p.clone().addScaledVector(axis,dist*(.29+rand()))
            .addScaledVector(vertical,dist*(cos(dir)+.33*(rand()-.45)))
            .addScaledVector(across,dist*(sin(dir)+.41*(rand()-.5)))
          q.y=max(.002,q.y)
          hair(p,q,(master?.00042:.00092)*(.89+rand()),col)
        }
      }
    }
  }
  shield()
  sternum()
  for(const s of [-1,1]){
    cheliped(s)
    face(s)
    for(let k=0;k<4;k++)walking(s,k)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  const root=new T.Group()
  root.name='edible-crab'
  root.userData.size=size
  root.userData.clearance=0
  root.add(new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.53,side:T.DoubleSide
  })))
  return root
}
