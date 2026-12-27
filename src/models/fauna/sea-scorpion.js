import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,floor,abs,max,min,sqrt}=Math
const tau=2*PI
const lerp=(a,b,f)=>a+(b-a)*f
const blend=(a,b,f)=>a.map((v,i)=>lerp(v,b[i],f))
const shade=(a,k)=>a.map(x=>min(1,x*k))
function smooth(a,b,x){
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
function grain(u,v){
  const k=sin(u*127.1+v*311.7)*43758.545
  return k-floor(k)
}
function stain(u,v){
  const x=floor(u), y=floor(v), f=smooth(x,x+1,u), g=smooth(y,y+1,v)
  return lerp(lerp(grain(x,y),grain(x+1,y),f),lerp(grain(x,y+1),grain(x+1,y+1),f),g)
}
// Trilinear sampling keeps the camouflage continuous over the back and
// prevents stretched marks where the flank turns into the belly.
function blot(u,y,z,scale){
  const w=z/scale,k=floor(w)
  const field=i=>stain(u/scale+17*i,y/scale-13*i)
  return lerp(field(k),field(k+1),smooth(k,k+1,w))
}

// Station aft of snout, crown, keel and half beam, in thousandths of length.
const stations=[
  [0,-21,-21,0],[4,-11,-36,36],[13,-2,-52,59],[32,16,-71,79],
  [65,39,-86,101],[98,66,-93,117],[133,84,-99,132],[179,91,-103,143],
  [234,94,-105,148],[290,103,-109,136],[335,111,-110,117],
  [420,107,-104,98],[490,93,-93,79],[555,79,-75,63],[636,62,-53,46],
  [718,44,-31,31],[783,35,-21,21],[828,35,-21,15],[848,25,-11,9],
  [856,7,7,0]
]
function section(u){
  let i=0
  while(i+2<stations.length&&u>stations[i+1][0])i++
  const p=stations[max(0,i-1)],a=stations[i],b=stations[i+1],q=stations[min(stations.length-1,i+2)]
  const span=b[0]-a[0],f=(u-a[0])/span
  return [1,2,3].map(k=>{
    const m=(b[k]-p[k])*span/(b[0]-p[0]), n=(q[k]-a[k])*span/(q[0]-a[0])
    return lerp(a[k],b[k],f*f*(3-2*f))+f*(1-f)*lerp(m,-n,f)
  })
}
function cheek(u,y){
  if(u===0)return 0
  const [top,base,w]=section(u)
  const h=(2*y-top-base)/(top-base)
  return w*sqrt(max(0,1-h*h))*(1-.115*h*smooth(480,210,u))
}
const peat=[.037,.022,.014],moss=[.149,.128,.055],flax=[.479,.352,.155]
const milk=[.79,.695,.465],rust=[.339,.126,.051],ink=[.007,.005,.004]
function mottling(u,y,z,h) {
  const n=blot(u,y,z,17),speckle=blot(u,y,z,4.5)
  const patch=blot(u+23*n,y+17*n,z,39)
  const bar=cos(.039*u+2.3*patch+2*n+.009*y)
  const saddle=smooth(-.55,.45,bar)*smooth(-.63,.4,h)
  const spots=blot(u+4*n,y,z,9.5)
  let c=blend(moss,rust,.72*smooth(.45,.85,patch))
  c=blend(c,peat,smooth(.42,.79,.59*n+.33*saddle+.27*patch))
  c=blend(c,flax,smooth(.41,.21,patch*.53+n*.29+spots*.18))
  c=blend(c,[.57,.317,.126],smooth(-.52,-.88,h+.34*(n-.5)))
  c=blend(c,milk,smooth(.69,.87,spots)*smooth(.8,.2,h))
  if(u<300){
    const stain=cos(5*Math.atan2(80-y,u-131)+1.8*n)
    c=shade(c,1-.46*smooth(.23,.9,stain)*smooth(67,18,y))
  }
  return shade(c,.61+speckle*.79)
}

export function build(id,level='high'){
  const lod={low:0,medium:1,high:2,master:3}[level]??2
  const pick=(...choices)=>choices[lod],size=.32
  const pos=[],colour=[],idx=[]
  function vertex(u,y,z,c){
    pos.push((500-u)*size/1000,y*size/1000,z*size/1000)
    colour.push(...c)
    return colour.length/3-1
  }
  // The same strip stitch closes the skull, orbital domes and hollow spines.
  function strip(a,b,closed=true,reverse=false){
    const n=max(a.length,b.length)
    for(let j=0;j<n-(closed?0:1);j++){
      const k=(j+1)%n, p=a[j%a.length],q=b[j%b.length],r=b[k%b.length],s=a[k%a.length]
      if(q!==r)idx.push(p,reverse?r:q,reverse?q:r)
      if(p!==s)idx.push(p,reverse?s:r,reverse?r:s)
    }
  }
  const cross=pick(8,16,32,88),sub=pick(1,2,4,10)
  const keys=lod?stations.map(v=>v[0]):[0,13,65,133,234,335,420,555,636,718,783,828,856]
  let row=[vertex(0,-21,0,rust)]
  for(let i=0;i<keys.length-1;i++){
    const seg=lod?max(1,Math.round(sub*(keys[i+1]-keys[i])/46)):1
    for(let k=1;k<=seg;k++){
      const u=lerp(keys[i],keys[i+1],k/seg)
      const [top,base,width]=section(u),next=[]
      if(u===856)next.push(vertex(u,7,0,peat))
      else for(let j=0;j<cross;j++){
        const a=tau*j/cross,h=cos(a)
        // A flatter chin and a broad shelf beneath each orbit.
        const z=width*sin(a)*(1-.115*h*smooth(480,210,u))
        const y=lerp(base,top,(1+h)*.5)
        const hill=lod>=2?2.4*(stain(.052*u,.053*y+.015*z)-.45)*smooth(510,200,u)*smooth(4,32,u):0
        next.push(vertex(u,y+h*hill,z+sin(a)*hill,mottling(u,y,z,h)))
      }
      strip(row,next)
      row=next
    }
  }

  // The upper preopercular thorn stops short of the rear of the gill cover.
  function thorn(side,start,end,radius,small=false) {
    const point=([u,y,z])=>new T.Vector3(-u,y,side*z)
    const a=point(start),b=point(end),d=b.clone().sub(a).normalize()
    const e=new T.Vector3(0,0,1).cross(d).normalize(),f=d.clone().cross(e)
    const n=small?pick(3,4,5,8):pick(4,6,8,15),m=small?pick(1,1,2,3):pick(1,2,4,7)
    let prev
    for(let i=0;i<=m;i++){
      const v=i/m,c=a.clone().lerp(b,v),next=[]
      const r=radius*(1-v)*(.95+.29*sin(PI*v))
      if(i===m)next.push(vertex(-b.x,b.y,b.z,milk))
      else for(let j=0;j<n;j++){
        const t=j*tau/n
        const p=c.clone().addScaledVector(e,r*cos(t)).addScaledVector(f,r*sin(t))
        const horn=blend(peat,flax,.08+.43*v+.12*(1+cos(t)))
        const base=mottling(-p.x,p.y,p.z,p.y*.01)
        next.push(vertex(-p.x,p.y,p.z,blend(base,horn,smooth(.02,.74,v))))
      }
      if(prev)strip(prev,next,true,true)
      prev=next
    }
  }

  function sheet(n,m,reverse,sample){
    let prev
    for(let i=0;i<=n;i++){
      const next=[]
      for(let j=0;j<=m;j++)next.push(sample(i/n,j/m))
      if(prev)strip(prev,next,false,reverse)
      prev=next
    }
  }

  // Raised, upward-looking eyes with a narrow gilt iris around the pupil.
  const rings=[
    [0,26,ink],[9,24,ink],[14,22,ink],[15,21,milk],[19,19,flax],
    [22,16,rust],[24,14,peat],[26,13,ink],[28,15,moss],[33,14,flax],
    [37,9,moss],[40,3,peat],[43,-9,moss],[45,-24,moss],[48,-44,peat],[43,-65,peat]
  ]
  const chosen=pick([0,4,14],[0,2,4,7,9,14],[0,1,2,3,4,6,7,8,9,11,13,14],rings.map((_,i)=>i))
  for(const side of [-1,1]){
    let prev
    const around=pick(6,12,21,46)
    for(const k of chosen){
      const [r,depth,tint]=rings[k],next=[]
      for(let j=0;j<(k?around:1);j++){
        const a=tau*j/around,up=r*.94*sin(a)
        const y=70+.917*up+.4*depth-27*smooth(4,-50,depth),z=88-.4*up+.917*depth
        const u=131-r*cos(a)
        const c=k>9?mottling(u,y,z,.81):k>2?shade(tint,.68+.6*grain(j,k<6?1:k)):tint
        next.push(vertex(u,y,side*z,c))
      }
      if(prev)strip(prev,next,true,side<0)
      prev=next
    }
    if(lod>=2){
      const glint=[vertex(125,85,side*110,[.96,.99,1])],edge=[]
      for(let j=0;j<9;j++){
        const a=tau*j/9
        edge.push(vertex(125-2.8*cos(a),85+2*sin(a),side*(106-1.5*sin(a)),[.5,.63,.57]))
      }
      strip(glint,edge,true,side<0)
    }
    thorn(side,[203,12,132],[289,41,179],19)
    thorn(side,[212,-24,134],[260,-35,171],14)
    if(!lod)continue
    thorn(side,[161,87,57],[205,117,73],16)
    thorn(side,[197,76,43],[249,108,55],14)
    thorn(side,[70,27,46],[69,53,55],8,true)
    // Two rolled lip edges flanking a dark seam that continues to the hinge.
    const count=pick(0,13,26,64)
    const lips=[[-1,-1,rust],[-.62,4,flax],[-.28,5,rust],[0,3,ink],[.18,4,peat],[.57,6,flax],[1,-1,moss]]
    const lipProfile=lod===1?[lips[0],lips[1],lips[3],lips[5],lips[6]]:lips
    sheet(count,lipProfile.length-1,side>0,(t,v)=>{
      const [dy,bump,tint]=lipProfile[Math.round(v*(lipProfile.length-1))]
      const u=172*t*t
      const f=u/172,d=1-.69*f**4
      const y=-21-32*f+4*sin(PI*f)+dy*12*d*smooth(-3,6,u)
      return vertex(u,y,side*(cheek(u,y)+bump*d*smooth(0,3,u)),shade(tint,.71+.29*cos(.16*u)))
    })
    const rim=[[-34,-3,moss],[-19,4,peat],[-10,8,moss],[-6,8,flax],[-2,6,peat],[1,4,ink],[6,-2,peat]]
    const margin=lod===1?[rim[0],rim[2],rim[5],rim[6]]:rim
    sheet(count,margin.length-1,side<0,(t,v)=>{
      const [du,bump,c]=margin[Math.round(v*(margin.length-1))]
      const h=2*t-1,u=311-76*h*h+du,y=-89+169*t
      const pigment=mottling(u,y,side*cheek(u,y),h)
      return vertex(u,y,side*(cheek(u,y)+bump),blend(c,pigment,.28+.58*smooth(-3,-17,du)))
    })
    if(lod>=2){
      // Irregular low tubercles trace the lateral line on the narrowing trunk.
      const n=pick(0,0,16,27)
      for(let i=0;i<n;i++){
        const t=i/n,u=321+t*474,y=13+23*(1-t)**2+1.7*sin(i*3)
        const z=cheek(u,y),r=(1-.57*t)*(5+grain(i,side))
        thorn(side,[u,y,z-2],[u+2*r,y+1.2,z+1.14*r],r,true)
      }
      for(let i=0;i<5;i++){
        const u=112+19*i,y=19-6*i,z=cheek(u,y)
        thorn(side,[u,y,z-4],[u+14,y+4,z+8],7,true)
      }
    }
  }

  // Corrugated fins. Bands run across the rays and break into dashes on
  // the trailing half of each fan. The leading dorsal has exposed tips.
  function fan(rays,few,flip,spines,shape){
    const cuts=pick(few,rays,rays*2,rays*5)
    sheet(cuts,pick(1,4,8,24),flip,(s,v)=>{
      const phase=tau*s*rays
      const groove=lod<2?0:.5-.5*cos(phase)
      const split=1-(spines?.19:.038)*groove*v**5
      const [u,y,z]=shape(s,v*split,groove)
      const wave=cos(6.5*PI*v+1.24*sin(5*s)+.44*sin(phase*.37)+1.26*stain(.053*u,.057*y))
      const band=smooth(-.21,.57,wave)
      const web=blend([.301,.182,.081],peat,.95*band)
      const rib=blend([.62,.47,.24],rust,.83*band)
      const c=blend(web,rib,(1-groove)**2*(lod<2?.19:.47))
      const rim=smooth(.92,1,v)*(.47+.22*cos(phase))
      return vertex(u,y,z,shade(blend(c,milk,rim),.72+.33*grain(u,y)))
    })
  }
  fan(8,8,true,true,(s,v,g)=>{
    const u=283+199*s
    const y=section(u)[0]-8
    const height=34+74*sin(PI*(.16+.89*s))-19*s
    return [u+v*(19+12*s),y+height*v,2.7*sin(s*PI)*v+g*2.6]
  })
  fan(15,7,true,false,(s,v,g)=>{
    const u=488+267*s
    return [u+v*(32+22*s),section(u)[0]-6+v*(37+42*sin(PI*(s+.036))),v*3*sin(6*s)+g*1.9]
  })
  fan(13,6,false,false,(s,v,g)=>{
    const u=515+229*s
    return [u+v*(26+28*s),section(u)[1]+6-v*(24+27*sin(PI*s)),v*2*sin(4*s)+g*1.5]
  })
  fan(12,6,true,false,(s,v,g)=>{
    const h=1-2*s
    return [lerp(815+9*h*h,1000-50*h*h,v),7+h*(24+61*v),v*4*sin(PI*v)+1.8*g]
  })
  for(const side of [-1,1]){
    fan(16,8,side>0,false,(s,v,g)=>{
      const a=2.92*s-.85
      const u=lerp(318-21*s,415+126*cos(a),v)
      const y=lerp(8-79*s,-37-96*sin(a),v)
      const z=lerp(110-28*s,164+89*sin(PI*s)**.83+13*s,v)
      return [u,y,side*(z+23*sin(PI*v)+3*g)]
    })
    fan(3,3,side>0,false,(s,v,g)=>{
      const u=lerp(274+31*s,368+68*s,v)
      const y=lerp(-85-8*s,-132-9*s+3*g,v)
      return [u,y,side*lerp(65-24*s,132-74*s,v)]
    })
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.56})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Mottled sculpin with banded pectoral fans'
  const root=new T.Group()
  root.name='Short-spined sea scorpion (Myoxocephalus scorpius)'
  root.userData.size=size
  root.add(mesh)
  return root
}
