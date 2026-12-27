import * as T from '../../../vendor/three/three.module.js'

// Trachurus trachurus. All dimensions are thousandths of total length.
// Stations give distance aft of the chin, crown, belly and half breadth.
const form=[
  [0,4,4,0],[5,8,-5,9],[14,19,-14,15],[42,35,-31,25],
  [80,52,-45,36],[123,66,-58,44],[184,81,-74,53],
  [242,89,-84,57],[315,93,-88,58],[398,91,-86,57],
  [478,84,-78,52],[566,71,-63,44],[657,51,-44,33],
  [738,31,-26,22],[793,19,-16,14],[830,16,-14,10],
  [862,19,-17,7],[895,1,1,0]
]
const {sin,cos,PI,sqrt,max,min,abs,exp}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const limit=x=>max(0,min(1,x))
const smooth=t=>limit(t)**2*(3-2*limit(t))
const mix=(a,b,t)=>a.map((c,i)=>lerp(c,b[i],t))
const tint=(a,t)=>a.map(x=>limit(x*t))
const palette=new Map()
function ink(hex) {
  if(!palette.has(hex)) palette.set(hex,new T.Color(hex).toArray())
  return palette.get(hex)
}

function section(u){
  let i=0
  while(i<form.length-2 && form[i+1][0]<u) i++
  const a=form[i], b=form[i+1], p=form[max(i-1,0)], q=form[min(form.length-1,i+2)]
  const w=b[0]-a[0], t=limit((u-a[0])/w), h=t*(1-t)*w
  function at(k){
    return lerp(a[k],b[k],smooth(t))+h*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(q[k]-a[k])/(q[0]-a[0]))
  }
  return [at(1),at(2),at(3)]
}
function breadth(u,y){
  const [top,base,w]=section(u)
  const v=(2*y-top-base)/(top-base)
  return w*sqrt(max(0,1-v*v))
}

// Light reflected from the overlapping scale edges changes from blue-green
// to pale violet across the belly. Keep the nape dark, with no mackerel bars.
const tones=[
  [-1,0xf5f2dc],[-.80,0xd4dfe2],[-.49,0xa7bbce],[-.25,0xd2e6e6],
  [.02,0xf1f0d8],[.23,0xc7d9cc],[.42,0x76aea9],[.62,0x357e7d],
  [.80,0x1d585e],[.94,0x103745],[1,0x0a2332]
]
function skin(u,v,y,detail){
  const h=v+.025*sin(u*.025+v*5)
  let i=1
  while(i<tones.length-1 && tones[i][0]<h) i++
  const [lo,a]=tones[i-1],[hi,b]=tones[i]
  const paint=mix(mix(ink(a),ink(b),limit((h-lo)/(hi-lo))),ink(0x7e9487),smooth((u-805)/89))
  const scale=smooth((u-206)/80)*smooth((840-u)/70)
  const lattice=cos(.70*u-.51*y)*cos(.63*y+.16*u)
  const grain=sin(17.24*u+9.65*y)*cos(22.5*y-.28*u)
  const glow=.035*sin(u*.042+y*.095)+.022*cos(.12*u-.15*y)
  return tint(paint,.97+glow+scale*(detail>=2?.084*grain+.06*lattice:.03*grain))
}

export function build(id,level='high'){
  const d=['low','medium','high','master'].indexOf(level)
  const lod=(a,b,c,e)=>[a,b,c,e][d]
  const length=.327, mm=length/1000
  const pos=[], rgb=[], ix=[]
  const group=new T.Group()
  group.name='Atlantic horse mackerel · Trachurus trachurus'
  group.userData.size=length
  function put(u,y,z,color){
    pos.push((500-u)*mm,y*mm,z*mm)
    rgb.push(...color)
    return pos.length/3-1
  }
  function tri(a,b,c,side){
    const area=(pos[b*3]-pos[a*3])*(pos[c*3+1]-pos[a*3+1])
      -(pos[b*3+1]-pos[a*3+1])*(pos[c*3]-pos[a*3])
    if(area*side<0) ix.push(a,c,b)
    else ix.push(a,b,c)
  }
  // Surface rows run along the base of a fin or marking. Columns travel
  // out onto its free margin, with a slightly bowed ray in each row.
  function web(n,m,side,paint){
    let prev
    for(let i=0;i<=n;i++){
      const row=[]
      for(let j=0;j<=m;j++){
        row.push(paint(i/n,j/m,i,j))
        if(i && j){
          tri(prev[j-1],prev[j],row[j],side)
          tri(prev[j-1],row[j],row[j-1],side)
        }
      }
      prev=row
    }
  }

  const intervals=lod(1,2,4,13), round=lod(8,16,32,88)
  const nose=put(0,4,0,ink(0xd6c7ac))
  let last
  for(let i=1;i<(form.length-1)*intervals;i++){
    const a=Math.floor(i/intervals)
    const u=lerp(form[a][0],form[a+1][0],i/intervals-a)
    const [top,bottom,w]=section(u)
    const row=[]
    for(let j=0;j<round;j++){
      const theta=2*PI*j/round, v=sin(theta), y=lerp(bottom,top,(v+1)/2)
      const z=w*cos(theta)
      row.push(put(u,y,z,skin(u,v,y,d)))
    }
    for(let j=0;j<round;j++){
      const k=(j+1)%round
      if(!last) ix.push(nose,row[k],row[j])
      else ix.push(last[j],last[k],row[k],last[j],row[k],row[j])
    }
    last=row
  }
  const end=put(895,1,0,ink(0x5c797d))
  for(let j=0;j<round;j++) ix.push(last[j],last[(j+1)%round],end)

  // Eyes, gill spots and nares sit on the curved head. A separate rim
  // models the fold of the transparent fatty eyelid around the iris.
  for(const s of [-1,1]){
    const onSkin=(u,y,h,c)=>put(u,y,s*(breadth(u,y)+h),c)
    function disc(u,y,rx,ry,n,bands,paint){
      const dot=(r,theta)=>{
        const [h,c]=paint(r,theta)
        return onSkin(u+rx*r*cos(theta),y+ry*r*sin(theta),h,c)
      }
      const center=dot(0,0)
      let prev
      for(const r of bands){
        const row=Array.from({length:n},(_,i)=>dot(r,2*PI*i/n))
        for(let j=0;j<n;j++){
          const k=(j+1)%n
          if(!prev) tri(center,row[j],row[k],s)
          else {
            tri(prev[j],row[j],row[k],s)
            tri(prev[j],row[k],prev[k],s)
          }
        }
        prev=row
      }
    }
    const iris=lod([.51,1],[.5,.57,.8,.95,1.07],
      [.28,.48,.54,.58,.69,.83,.91,.98,1.07],
      [.14,.31,.46,.51,.525,.56,.61,.68,.72,.78,.83,.86,.91,.95,1,1.05,1.1])
    disc(104,16,31,31,lod(7,14,24,48),iris,(r,th)=>{
      let c=ink(0x060f19)
      if(r>.53 && (r<.91 || !d)){
        c=mix(ink(0x888564),ink(0xeef1d9),.56-.37*sin(th))
        if(r<.61 && d) c=ink(0xd7b876)
        c=tint(c,.91+.1*cos(24*th)+.12*sin(19*th+2*r))
      }else if(r>=.91){
        c=r<.98?ink(0x263e46):ink(0x769297)
      }else if(r>.32){
        c=mix(c,ink(0x286070),max(0,sin(th))**4*.52)
      }
      return [1.6+12*max(0,1-r*r*.91)+2.4*exp(-(((r-.99)/.065)**2)),c]
    })
    if(d){
      disc(97,24,3.8,2.4,lod(0,6,9,14),[1],r=>[14.2-.32*r,ink(0xf4ffff)])
      for(const [u,y] of [[53,21],[63,19]]){
        disc(u,y,3.1,2,lod(0,6,8,14),d===3?[.55,.82,1.25]:[1],
          r=>[1.7+r*.38,ink(r>1?0xabc7c1:0x122a31)])
      }
      // Lower jaw projects beyond the upper lip.
      web(lod(0,8,15,32),lod(0,2,4,8),s,(t,v)=>{
        const u=5+75*t, y=7-30*t-3*sin(PI*t)
        const band=(2*v-1)*(.47+.62*sin(PI*t)**.6)
        const c=abs(band)<.30?0x291e23:band<0?0xe2cdb2:0x9e967c
        return onSkin(u,y+4.2*band,1.4+1.2*sin(PI*v)**2+.9*abs(band),ink(c))
      })
      // Three surfaces of the opercular margin catch different amounts
      // of light, with a dark narrow slit behind the raised edge.
      web(lod(0,10,18,43),lod(0,2,5,12),s,(t,v)=>{
        const y=-63+122*t, u=231-56*(2*t-1)**2
        const lift=sin(PI*t)**.6
        const h=1+lift*(v<.8 ? 3*v : 7*(1-v))
        const c=v<.8?mix(ink(0x879da3),ink(0xf1edd8),v):ink(0x1b3944)
        return onSkin(u-13+17*v,y,h,tint(c,1-.49*t**3))
      })
      if(d>=2){
        web(lod(0,0,18,39),lod(0,0,2,6),s,(t,v)=>{
          const u=98+67*t+14*sin(PI*t)
          const y=-50+94*t*t+4*v
          return onSkin(u,y,1.25+sin(PI*v),mix(ink(0xf4efd8),ink(0x657f85),v))
        })
      }
    }
    disc(209,24,13.5,11.5,lod(6,12,18,32),lod([1],[.8,1],[.7,.92,1.11],[.6,.78,.9,.96,1,1.08]),(r,th)=>{
      const fade=r>1?.56:.015+.047*(1+sin(th*5+r*3))
      return [4.7-r*.4,mix(ink(0x060d15),ink(0x678c87),fade)]
    })

    // 37 tall plates follow the curve behind the operculum, then 34
    // on the straight section turn into a sharp keel on the peduncle.
    const line=u=>36+10*sin(PI*limit((u-219)/280))-35*smooth((u-412)/126)
    if(d===1){
      web(43,2,s,(t,v)=>{
        const u=222+627*t
        return onSkin(u,line(u)+8*v-4,1.9+sin(PI*v),ink(v===0?0x59777f:0xe1e5cf))
      })
    }
    if(d>=2){
      for(let k=0;k<71;k++){
        const start=k<37?222+316*k/37:538+315*(k-37)/34
        const step=k<37?316/37:315/34
        const rear=smooth((start-524)/210)
        const size=(21+4*sin(PI*k/71))*(.54+.46*smooth(k/11))*(1-.6*smooth((start-680)/172))
        web(d===2?2:6,d===2?4:10,s,(t,v)=>{
          const q=2*v-1, spine=(1-abs(q))**3
          const u=start+step*(t+.15*(1-q*q)+rear*.26*spine*t)
          const y=line(u)+size*q
          const [top,bottom]=section(u)
          const base=skin(u,(2*y-top-bottom)/(top-bottom),y,1)
          const chip=.93+.09*sin(5*k)+.08*cos(12*v+1.7*k)
          const c=mix(base,ink(0xb8dccf),.15+.32*(1-q*q))
          const sheen=mix(c,ink(0xf6eac8),.47*spine)
          const value=lerp(t<.97?chip*(.92+.12*sin(PI*t)):.66,1,q*q)
          const ridge=(1-q*q)*(1.2*sin(PI*t)+spine*(1+rear*3.2)*t)
          return onSkin(u,y,1.1+ridge,tint(sheen,value))
        })
      }
      // Accessory sensory line, ending well back under the soft dorsal.
      web(d===2?44:95,d===2?1:3,s,(t,v)=>{
        const u=181+543*t
        const [top]=section(u)
        return onSkin(u,top*.834+2.8*(v-.5),.95,ink(v<.5?0x113a48:0x61968f))
      })
    }

    // A long, swept sickle reaching just past the first dorsal. The
    // pectorals arc away from the body as the rays converge at the tip.
    web(lod(4,8,30,60),lod(1,3,6,18),s,(t,v,i)=>{
      const u=239+12*t+v*(237-131*t)-14*sin(PI*v)*t
      const y=6-34*t+v*(31-24*t)-sin(PI*v)*(9+11*t)
      const z=47+v*42+24*sin(PI*v)*(1-.3*t)
      const c=mix(ink(0x334f54),ink(0xacc3bb),.35+.56*t)
      return put(u,y,s*z,tint(c,ray(i,v)*(t<.04?.64:1)))
    })
    web(lod(2,5,12,24),lod(1,2,4,12),s,(t,v,i)=>{
      const u=252+33*t+v*(95-49*t)
      const y=-73-3*t-v*(37-21*t)
      const z=19+v*(21-12*t)+4*sin(PI*v)
      return put(u,y,s*z,tint(ink(0xc0c8b8),ray(i,v)*(.82+.16*t)))
    })
  }

  // Both soft fins taper towards the caudal peduncle. Alternating relief
  // separates the rays, with very shallow scallops on the distal margin.
  function ray(i,v){
    const stripe=d<2?0:d===2?i%2:sin(PI*i/4)**2
    return (.96-.34*stripe+.05*cos(i*.63))*(1-.25*smooth(6*v-5))
  }
  function median(start,stop,n,m,side,spiny=false){
    web(n,m,1,(t,v,i)=>{
      const root=lerp(start,stop,t)
      const b=section(root)[side>0?0:1]
      const peak=spiny ? 8+53*(1-t)**.84+16*sin(PI*t)**.6 : 12+31*exp(-9*t)+5*(1-t)**2+4*t**12
      const rake=spiny ? 44-19*t+9*sin(PI*t) : 22+21*exp(-7*t)-9*t
      const u=root+v*rake-4*sin(PI*v)
      const y=b+side*(-3+v*peak*(1-.025*(i%2)))
      const z=sin(PI*v)*(.45+(d>=2?1.1*(i%2):0))
      const c=side<0 ? mix(ink(0x889f9c),ink(0xe1e2c9),v) :
        mix(ink(0x314d53),ink(0xa6b39c),.1+.8*v)
      return put(u,y,z,tint(c,ray(i,v)*(i===0?.65:1)))
    })
  }
  median(260,378,lod(4,7,14,28),lod(1,3,5,15),1,true)
  median(412,778,lod(6,17,64,128),lod(1,3,5,12),1)
  median(465,775,lod(5,14,54,108),lod(1,3,5,12),-1)
  if(d){
    for(const u of [413,439]){
      const base=section(u)[1]
      web(1,d===3?6:2,1,(t,v)=>put(u+v*13+4*t*(1-.84*v),base+2-v*16,0,
        ink(t?0x7c8b86:0xc9c9ae)))
    }
  }

  // The upper fork is just longer than the lower. Curved rays fan out
  // from the tail base into two tapered blades with a deep central notch.
  web(lod(10,18,36,72),lod(1,3,6,19),1,(t,v,i)=>{
    const q=2*t-1, h=abs(q)
    const u0=871-33*h, u1=911+(q<0?84:89)*h**1.52
    const u=lerp(u0,u1,v)-4*h*sin(PI*v)
    const y=1+q*lerp(14,q<0?104:111,v)+8*q*sin(PI*v)
    const z=sin(PI*v)*(.65+(i%2)*.9)
    const c=mix(ink(0x899d8f),ink(0xbeb580),.69*v+.15*h)
    return put(u,y,z,tint(c,ray(i,v)*(1-.53*h**9)))
  })

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.12})
  const fish=new T.Mesh(geo,mat)
  fish.name='Hestmakrell'
  group.add(fish)
  return group
}
