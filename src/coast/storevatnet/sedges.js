import * as T from '../../../vendor/three/three.module.js'
import {mesh} from '../green/mesh.js'
import {coastalShadowReceiver} from '../sky/shadows.js'

const {cos,sin,min,max,sqrt,PI}=Math
const tau=2*PI,golden=2.399963
const {rng}=mesh()
const offset=([x,y,z],angle,d,h,w=0)=>[
 x+d*cos(angle)-w*sin(angle),y+h,z+d*sin(angle)+w*cos(angle)
]

// Older outer leaves trail almost horizontally. The younger blades between
// them keep a narrow, upright silhouette even on submerged tussocks.
function tussock(g,rush,far){
 const r=rng(rush?8117:2268)
 const root=0x473921,leaf=rush?0x608444:0x829144,tip=rush?0xb6b85e:0xd4bd71
 for(let i=0;i<(rush?18:26);i++){
  const a=golden*i+.5*r(),age=sqrt(r()),length=.55+.26*r()+(rush?.22:0)
  const w=(rush?.006:.011)*(.69+.49*r()),twist=1.5*(r()-.5)
  const base=offset([0,0,0],a,.128*age,-.079)
  const reach=(rush?.15:.29)*age*age+.053
  const crown=offset(base,a,reach*.39,length*(.68-.11*age))
  const end=offset(base,a,reach,length*(1-(rush?.21:.68)*age**3),twist*.072)
  const mid=g.tint(g.mix(leaf,0xad813a,r()*age**5),.87+.25*r())
  const glint=g.mix(mid,tip,.52+.39*r())
  if(far){
   if(i%2===0)g.tri(offset(base,a,0,0,-3*w),offset(base,a,0,0,3*w),end,root,mid,glint)
   continue
  }
  const side=(p,k,t)=>offset(p,a+t*twist,0,0,k*w)
  const knee=offset(base,a,.085*reach,length*.36)
  for(const s of [-1,1]){
   const lit=g.tint(mid,s===1?1.12:.87)
   const b=side(base,s,0),k=side(knee,s,.38),c=side(crown,s*.59,.79)
   const vein=offset(knee,a,w*.48,0),ridge=offset(crown,a,w*.3,0)
   g.quad(b,k,vein,base,root,lit,mid,root)
   g.quad(k,c,ridge,vein,lit,mid,glint,mid)
   g.tri(c,end,ridge,mid,glint,glint)
  }
 }
 for(let i=0;i<(rush?5:3);i++){
  const a=golden*i+.48*r(),h=(rush?1.09:.79)*(.85+.23*r())
  const base=offset([0,0,0],a,.068,-.06)
  const end=offset(base,a,.051+.096*r(),h)
  if(far){
   g.tri(offset(base,a,0,0,-.013),offset(base,a,0,0,.013),end,root,leaf,tip)
   continue
  }
  g.stick(base,end,rush?.005:.003,.002,0x4e562a,3,tip)
  if(rush){
   // Little bronze sprays branching just below the point of the stem.
   const joint=base.map((b,k)=>b+.89*(end[k]-b))
   for(let j=0;j<6;j++){
    const fruit=offset(joint,a+golden*j,.013+.033*r(),.041*r()-.01)
    g.stick(joint,fruit,.0015,.001,0x997139,3)
    g.stick(fruit,offset(fruit,a+golden*j,.007,.016),.006,0,0x804423,4,0xd89d51)
   }
  }else{
   // Slender nodding ears, each spikelet finished in a pale awn.
   const point=offset(end,a,.035,.106)
   g.stick(end,point,.002,.001,0x9b7634,3,0xe1ca8d)
   for(let j=0;j<13;j++){
    const b=a+golden*j,p=end.map((v,k)=>v+j/14*(point[k]-v))
    const q=offset(p,b,.009,.016),bristle=offset(q,b,.006,.023)
    g.tri(p,offset(q,b,0,0,-.005),offset(q,b,0,0,.005),0x724328,0xb68747,0xd4a752)
    g.tri(offset(q,b,0,0,-.002),bristle,offset(q,b,0,0,.002),0xb27e3d,0xffdf95,0xd8ac5d)
   }
  }
 }
}

function orchid(g){
 const base=[0,-.038,0],top=[.032,.505,-.029]
 g.stick(base,top,.006,.0025,0x445d2b,5,0x9e5588)
 for(let i=0;i<6;i++){
  const a=i*golden,b=base.map((v,k)=>v+(.09+.063*i)*(top[k]-v))
  const tip=offset(b,a,.17-.026*i,.13+.011*i)
  const mid=offset(b,a,.052-.007*i,.102)
  for(const s of [-1,1]){
   const rim=offset(mid,a,.003,-.013,s*(.023-.002*i))
   g.tri(b,rim,mid,0x415126,0x547a38,0x97ae5d)
   g.tri(mid,rim,tip,0x97ae5d,0x547a38,0x78984a)
  }
 }
 for(let j=0;j<24;j++){
  const a=j*golden,t=j/24,w=.019*(1-.73*t**3)
  const p=base.map((v,k)=>v+(.73+.27*t)*(top[k]-v))
  const lip=offset(p,a,w*1.18,.003),throat=offset(lip,a,w*.4,-w*.55)
  for(const s of [-1,1]){
   const hood=offset(lip,a,-w*.24,w*.63,w*.57*s)
   const edge=offset(lip,a,w*.4,-w*.52,w*.67*s)
   g.tri(p,hood,lip,0x692968,0xd780bf,0xffc5e8)
   g.tri(p,lip,offset(lip,a,-w*.25,w*.15,w*.98*s),0x712969,0xe081c4,0xa73c99)
   g.tri(lip,throat,edge,0xffdaea,0xc34cab,0x9c338f)
   g.tri(throat,edge,offset(throat,a,w*.15,-w*.42,w*.32*s),0xb2388c,0xd065b1,0xe990d1)
  }
 }
}

// Distances along the ring carry through corners, including the long
// straight portions of the surveyed mainland shore.
function stations(lake){
 const r=rng(30772),sites=[]
 for(const ring of [lake.points,...lake.holes]){
  const island=ring!==lake.points,spacing=island?4.8:7.3
  let d=spacing*r()
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],length=Math.hypot(u-x,v-z)
   if(!length)continue
   const dx=(u-x)/length,dz=(v-z)/length
   for(;d<length;d+=spacing*(.46+1.03*r())){
    sites.push({x:x+dx*d,z:z+dz*d,dx,dz,island,mainIsland:ring===lake.holes[2],seed:r()*4294967296})
   }
   d-=length
  }
 }
 return sites
}

function populate(lake,{x,z,dx,dz,island,mainIsland,seed}){
 const {height,level,entry}=lake,r=rng(seed),plants=[]
 const sample=t=>height(x+t*dz,z-t*dx)-level
 const sign=sample(4)>sample(-4)?1:-1
 let lo=-5,hi=5
 if(sample(sign*lo)>.1||sample(sign*hi)<-.18)return plants
 for(let i=0;i<7;i++){
  const m=(lo+hi)*.5
  if(sample(m*sign)>0)hi=m
  else lo=m
 }
 x+=hi*sign*dz
 z-=hi*sign*dx
 // Follow the same exposed rocky spurs as the large shoreline gneiss.
 const rock=sin(.098*x+.071*z)+cos(.044*z-.021*x)
 const rise=sample(2*sign),entryDistance=Math.hypot(x-entry.x,z-entry.z)
 const sheltered=entryDistance<24||island
 if(mainIsland){
  // Share the exposure pattern of the island's gneiss shelves.
  const u=x-lake.island.x,v=z-lake.island.z
  const exposure=.56*sin(.19*u+.077*v)+.45*cos(.11*v-.04*u)
  if(exposure>.08||z> -3510)return plants
 }else if(rock>(sheltered?1.14:.24)&&rise>.51)return plants
 if(rise>(sheltered?1.48:1.05))return plants
 if(!sheltered&&r()>.76-.21*rock)return plants
 const width=1.2+2.9*r(),length=2+3.8*r(),warmth=r()-.5
 const orchidPatch=r()<.18
 for(let i=0;i<11;i++){
  const along=length*(2*r()-1),across=sign*(width*r()**2-1.07+.54*sin(along))
  const cx=x+along*dx+across*dz,cz=z+along*dz-across*dx
  const size=.75+.42*r(),flower=orchidPatch&&r()<.29
  const count=4+Math.floor(9*r())
  for(let j=0;j<count;j++){
   const a=golden*j+.34*r(),radius=.32*sqrt(j)*size
   const u=cx+cos(a)*radius,v=cz+sin(a)*radius
   if((u-entry.x)**2+(v-entry.z)**2<3.7**2)continue
   const terrain=height(u,v),y=terrain<level?lake.bed(u,v):terrain
   const h=y-level
   if(h<-.43||h>1.08||!Number.isFinite(h))continue
   const bloom=flower&&j<3&&h>.025&&h<.47
   const rush=!bloom&&h<.19&&h<.12-.27*r()
   const scale=size*(.75+.45*r())
   const tall=rush?max(scale,.88):scale*(.88-.42*min(1,h))*(r()<.064?1.42:1)
   const tint=warmth+.43*h+.38*(r()-.5)
   const color=bloom?new T.Color(1,.91,1):new T.Color(1+.52*tint,1,.96-.27*tint)
   plants.push({x:u,y,z:v,kind:bloom?2:rush?1:0,yaw:tau*r(),scale,
    tall:bloom?.88+.37*r():tall,color:color.multiplyScalar(.78+.38*r())})
  }
 }
 return plants
}

export function sedges(lake){
 const {island,level}=lake,sites=stations(lake)
 const time={value:0},wind={value:0},range={value:0}
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'Storevatnet shore grasses'
 mat.onBeforeCompile=shader=>{
  coastalShadowReceiver(shader)
  shader.uniforms.shoreClock=time
  shader.uniforms.shoreWind=wind
  shader.uniforms.shoreRange=range
  shader.vertexShader='uniform float shoreClock, shoreWind, shoreRange;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 base=instanceMatrix[3].xz;
    float phase=dot(base,vec2(.43,-.28));
    float wave=sin(1.52*shoreClock-phase)+.41*sin(3.32*shoreClock-.82*phase+2.7*position.x);
    float h=max(0.,position.y);
    vec2 bend=vec2(.93,-.38)*h*h*(.107+shoreWind*wave);
    transformed.xz+=vec2(dot(instanceMatrix[0].xz,bend),dot(instanceMatrix[2].xz,bend));
    float distanceToEye=length((modelViewMatrix*instanceMatrix[3]).xyz);
    transformed*=1.-smoothstep(.72,1.,distanceToEye/shoreRange);
   `)
   .replace('#include <normal_vertex>',`
    #include <normal_vertex>
    #ifndef FLAT_SHADED
     vNormal=normalize(vNormal+.24*viewMatrix[1].xyz);
    #endif
   `)
 }
 function batch(kind,far,limit){
  const g=mesh()
  if(kind===2)orchid(g)
  else tussock(g,kind===1,far)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(g.positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(g.colors,3))
  geometry.computeVertexNormals()
  const m=new T.InstancedMesh(geometry,mat,limit)
  m.position.set(island.x,level,island.z)
  m.name='Storevatnet · '+['sedge meadow','rushes','marsh orchids'][kind]+(far?' · distant':'')
  m.setColorAt(0,new T.Color())
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.receiveShadow=true
  m.count=0
  m.visible=false
  lake.root.add(m)
  return m
 }
 const batches=[batch(0,false,184),batch(1,false,104),batch(2,false,48),
                batch(0,true,2200),batch(1,true,1400)]
 const last=new T.Vector3(Infinity,0,0),object=new T.Object3D()
 function update({camera,near,clock,weather,underwater}){
  time.value=clock
  wind.value=.048+.123*(weather?.roughness??.23)
  const p=camera.position,q=near==='low'?.56:near==='medium'?.78:1
  const distance=(underwater?29:101)*q
  if(range.value===distance&&last.distanceToSquared(p)<1.44)return
  range.value=distance
  last.copy(p)
  const visible=[]
  for(const s of sites){
   const d2=(s.x-p.x)**2+(s.z-p.z)**2+(level-p.y)**2
   if(d2>(distance+14)**2)continue
   s.plants??=populate(lake,s)
   for(const plant of s.plants){
    const d=(plant.x-p.x)**2+(plant.z-p.z)**2+(plant.y-p.y)**2
    if(d>(distance+1.2)**2||plant.kind===2&&d>(24*q)**2)continue
    plant.d=d
    visible.push(plant)
   }
  }
  visible.sort((a,b)=>a.d-b.d)
  for(const m of batches)m.count=0
  for(const {x,y,z,kind,scale,tall,yaw,color,d} of visible){
   let m=batches[kind]
   if(kind!==2&&(d>(11*q)**2||m.count===m.instanceMatrix.count))m=batches[kind+3]
   if(m.count===m.instanceMatrix.count)continue
   const fade=kind===2?1-T.MathUtils.smoothstep(d,(18*q)**2,(24*q)**2):1
   object.position.set(x-island.x,y-level,z-island.z)
   object.scale.set(scale*fade,tall*fade,scale*fade)
   object.rotation.y=yaw
   object.updateMatrix()
   m.setMatrixAt(m.count,object.matrix)
   m.setColorAt(m.count++,color)
  }
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   m.computeBoundingSphere()
   m.boundingSphere.radius+=.5
   for(const attr of [m.instanceMatrix,m.instanceColor]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,m.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
 return {update}
}
