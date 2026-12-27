import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,atan2,floor,max,min,PI}=Math,tau=2*PI
const smooth=T.MathUtils.smoothstep,up=new T.Vector3(0,1,0)
const gravel=[0x625c4f,0x969281,0x524637,0x988362,0x787979,0xc0ad89,0x383732]
const brown=0x573c20,amber=0xb07b3f,ink=0x261e15,olive=0x655d31

function contact(){
 const disk=new T.CircleGeometry(1,10).rotateX(-PI/2)
 const rgba=[.008,.005,.003,.8]
 for(let i=1;i<disk.attributes.position.count;i++)rgba.push(.008,.005,.003,0)
 disk.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 return disk
}

// A square metre of sediment. Keep the distribution fixed to the lake,
// including case materials and the small chips around each feeding track.
function patch(lake,i,j){
 const rand=random(Math.imul(i,783517)^Math.imul(j,657193)^0x6a151d)
 const sites=[],normal=new T.Vector3(),spin=new T.Quaternion()
 const count=4+floor(6*rand())
 for(let n=0;n<count;n++){
  const x=i+rand(),z=j+rand(),d=lake.depth(x,z)
  if(d<.16||rand()<.72*smooth(d,7,24))continue
  const bed=lake.bed
  normal.set(bed(x-.04,z)-bed(x+.04,z),.08,bed(x,z-.04)-bed(x,z+.04)).normalize()
  if(normal.y<.8)continue
  const yaw=tau*rand()
  const r=rand()+.38*smooth(d,5,18)
  const kind=r<.34?'case':r<.64?'nymph':r<.79?'pupa':'worm'
  const q=new T.Quaternion().setFromUnitVectors(up,kind==='pupa'?up:normal)
  q.multiply(spin.setFromAxisAngle(up,yaw))
  const seed=tau*rand(),size=.74+.56*rand(),grit=[]
  const rise=kind==='pupa'?min(.33,d*.62)*(.52+.24*sin(seed)):0
  if(kind==='case'||kind==='nymph'){
   for(let k=0;k<10;k++){
    const a=tau*rand(),radius=29+rand()*23
    grit.push({x:radius*cos(a),z:radius*sin(a),s:.8+2.9*rand(),a:rand()*PI,
     color:gravel[floor(rand()*gravel.length)]})
   }
  }
  sites.push({x,z,y:lake.level-d+rise,q,kind,seed,size,grit})
 }
 return sites
}

export function benthos(lake){
 const group=new T.Group(),batches=[]
 group.name='Storevatnet · Caddis larvae, mayfly nymphs and midges'
 group.visible=false
 lake.root.add(group)
 const material=new T.MeshStandardMaterial({roughness:.58})
 const limit=48
 function batch(name,geometry,capacity,mat=material){
  const m=new T.InstancedMesh(geometry,mat,limit*capacity)
  m.name=name
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(mat===material){
   m.setColorAt(0,new T.Color())
   m.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  m.count=0
  m.frustumCulled=false
  group.add(m)
  batches.push(m)
  return m
 }
 const shell=batch('Segmented bodies',new T.SphereGeometry(1,8,6),28)
 const limb=batch('Legs, feelers and tail filaments',new T.CylinderGeometry(.42,1,1,5,1,true),18)
 const chips=batch('Grit and caddis cases',new T.IcosahedronGeometry(1),44)
 const shade=batch('Bed contact',contact(),1,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1
 }))
 const site=new T.Object3D(),animal=new T.Object3D(),part=new T.Object3D()
 const dir=new T.Vector3(),tint=new T.Color(),look=new T.Vector3()
 // Coordinates inside a site are millimetres, with the head towards +X.
 function put(mesh,color,parent){
  part.updateMatrix()
  part.matrix.premultiply(parent)
  mesh.setMatrixAt(mesh.count,part.matrix)
  if(mesh.instanceColor)mesh.setColorAt(mesh.count,tint.setHex(color))
  mesh.count++
 }
 function oval(color,x,y,z,rx,ry,rz,angle=0,mesh=shell,parent=animal.matrix){
  part.position.set(x,y,z)
  part.scale.set(rx,ry,rz)
  part.rotation.set(0,angle,0)
  put(mesh,color,parent)
 }
 function rod(color,x,y,z,u,v,w,r){
  dir.set(u-x,v-y,w-z)
  part.position.set((x+u)*.5,(y+v)*.5,(z+w)*.5)
  part.scale.set(r,dir.length(),r)
  part.quaternion.setFromUnitVectors(up,dir.normalize())
  put(limb,color,animal.matrix)
 }
 function pose(x,y,z,yaw){
  animal.position.set(x,y,z)
  animal.rotation.set(0,yaw,0)
  animal.updateMatrix()
  animal.matrix.premultiply(site.matrix)
 }

 function crawler(s,t,detail){
  const cased=s.kind==='case'
  // Brief foraging runs separated by a nearly stationary probing phase.
  // Advance the feet by distance travelled, slowing them on each pause.
  const cycle=t*(cased?.47:1.12)+s.seed
  const phase=cycle-.95*sin(cycle)
  const a=s.seed+phase*(cased?.23:.37)
  const x=13*sin(a),z=8*cos(a)
  const lift=cased?0:3.7*max(0,-cos(cycle))**4
  pose(x,lift,z,atan2(8*sin(a),13*cos(a)))
  oval(0,-4,.16-lift,0,cased?17:12,1,5,0,shade)
  if(cased){
   // The narrow rear of the tube trails the soft, protruding thorax.
   oval(0x4c4336,-7,2.62,0,10.5,2.38,2.38)
   oval(ink,1.4,2.62,0,.76,2.41,2.41)
   for(let k=0;k<32;k++){
    const f=k/31,b=k*2.4+s.seed,r=2.36-.71*f
    const h=.85+.24*sin(k*4+s.seed)
    const color=gravel[(k*5+floor(1+s.seed+sin(k)))%gravel.length]
    oval(color,1.1-17*f,2.62+r*cos(b),r*sin(b),2.22,h,1.35,b*.18,chips)
   }
   oval(amber,2.91,2.33,0,2.55,1.62,1.7)
   oval(brown,4,2.98,0,1.65,1.2,1.79)
  }else{
   for(let k=0;k<8;k++){
    const w=1.8-.14*k,u=-1.5-k*1.3
    oval(k%3===0?0x9f8545:olive,u,1.52,0,1.02,w*.73,w)
    if(detail&&k<6)for(let side=-1;side<=1;side+=2){
     const h=1.94+.31*sin(16*t-k*.9)
     oval(0xaba467,u-.47,h,side*w,1.13,.19,.49,-side*.55)
    }
   }
   for(let k=-1;k<=1;k++)rod(amber,-10.6,1.5,0,-20,2.5+.65*sin(t*5),k*3.7,.21)
   oval(olive,1.76,1.91,0,3.64,1.62,2.46)
   for(let side=-1;side<=1;side+=2)oval(brown,.43,3,side*1.12,2.82,.56,1.07,side*.18)
  }
  const probe=sin(t*5+s.seed),head=cased?6.15:5.65
  oval(cased?brown:olive,head,1.88,probe*.24,1.98,1.47,cased?1.57:2.24)
  for(let side=-1;side<=1;side+=2){
   oval(ink,head+.77,2.55,side*(cased?1.12:1.74)+probe*.24,.59,.57,.55)
   rod(amber,head+.9,2,side*.94,head+(cased?2.7:7),1.67+.66*probe,side*(2.7+.53*probe),.17)
   for(let j=-1;j<=1;j++){
    const p=a*23+(side+j*2)*PI/2
    const knee=2.83+j*2.74+.67*sin(p),span=side*(cased?3.41:4.83)
    rod(brown,2.7+j*1.34,1.7,side,knee,2.85,span,.47)
    rod(amber,knee,2.85,span,knee+j*2+sin(p),.1+max(0,cos(p)),span*1.46,.3)
   }
  }
 }

 function midge(s,t){
  const pupa=s.kind==='pupa'
  const cycle=t*(.32+.03*sin(s.seed))+s.seed
  const age=cycle-floor(cycle)
  const flick=smooth(age,0,.035)*(1-smooth(age,.035,.14))
  // Pupae hang head up and sink slowly between kicks. Red larvae flex
  // from the rear pair of prolegs, bringing the head back to the silt.
  const h=pupa?19*(smooth(age,0,.07)-smooth(age,.07,.96)):1.05
  pose(pupa?12*sin(t+s.seed):0,h,pupa?9*cos(.67*t):0,.28*sin(cycle*3))
  let x=0,y=0
  const bend=sin(t*2.1+s.seed)
  for(let k=0;k<11;k++){
   const b=pupa?-PI/2+.48+.22*bend-.11*k+flick*.94:
    .13+.11*bend+flick*(2.67-.23*k)
   const r=pupa?.62+.043*k:.86
   oval(pupa?(k%3?brown:amber):(k%3?0xa64029:0xc45a33),x,y,0,r,r,r)
   x+=cos(b)*1.21
   y+=sin(b)*1.21
  }
  if(pupa){
   oval(brown,0,.95,0,1.61,2.29,1.46)
   for(let side=-1;side<=1;side+=2){
    oval(ink,.63,1.51,side*1.04,.58,.64,.55)
    rod(amber,0,2,side*.74,.52,4.13,side*1.42,.33)
   }
  }else oval(ink,x,y,0,1.18,.91,.91)
 }

 const cache=new Map(),nearby=[],visible=[]
 let ix,iz
 function update({camera,clock,near,underwater}){
  group.visible=false
  const p=camera.position
  if(underwater===false||p.y>=lake.level)return
  const range=near==='low'?1.12:near==='medium'?1.46:1.84
  const d=lake.depth(p.x,p.z)
  if(!d||p.y-lake.level+d>range+.45)return
  // Rebase the instance translations as the camera crosses a cell.
  // At world X = 16 km the float spacing exceeds a larva's leg width.
  if(ix!==floor(p.x)||iz!==floor(p.z)){
   ix=floor(p.x);iz=floor(p.z)
   group.position.set(ix,lake.level,iz)
   nearby.length=0
   const used=new Set()
   for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
    const key=i+','+j
    used.add(key)
    if(!cache.has(key))cache.set(key,patch(lake,i,j))
    nearby.push(...cache.get(key))
   }
   for(const key of cache.keys())if(!used.has(key))cache.delete(key)
  }
  visible.length=0
  camera.getWorldDirection(look)
  for(const s of nearby){
   const x=s.x-p.x,y=s.y-p.y,z=s.z-p.z
   const dist=x*x+y*y+z*z
   if(dist>=range*range||x*look.x+y*look.y+z*look.z<-.12)continue
   s.dist=dist
   visible.push(s)
  }
  if(!visible.length)return
  visible.sort((a,b)=>a.dist-b.dist)
  for(const mesh of batches)mesh.count=0
  for(let k=0;k<min(limit,visible.length);k++){
   const s=visible[k],fade=1-smooth(s.dist,.54*range*range,range*range)
   site.position.set(s.x-ix,s.y-lake.level,s.z-iz)
   site.quaternion.copy(s.q)
   site.scale.setScalar(.001*s.size*fade)
   site.updateMatrix()
   for(const g of s.grit)oval(g.color,g.x,.25,g.z,g.s,g.s*.63,g.s*.74,g.a,chips,site.matrix)
   const t=clock*(1+.19*sin(s.seed*3))
   if(s.kind==='worm'||s.kind==='pupa')midge(s,t)
   else crawler(s,t,s.dist<.8)
  }
  group.visible=true
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   for(const attr of [m.instanceMatrix,m.instanceColor]){
    if(!attr)continue
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,m.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
 return {update}
}
