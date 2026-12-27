import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,atan2,hypot,PI}=Math,tau=2*PI
const smooth=T.MathUtils.smoothstep

// Millimetres, nose along +X. A darner has a pinched waist, paired
// compound eyes and a long abdomen with interrupted blue markings.
function body(darner){
 const p=[],colors=[],index=[],c=new T.Color()
 function point(x,y,z,col){
  c.setHex(col)
  p.push(x,y,z)
  colors.push(c.r,c.g,c.b)
  return p.length/3-1
 }
 function shell(sections,n,y=0,z=0){
  for(let k=0;k<sections.length;k++){
   const [x,r,col]=sections[k]
   for(let i=0;i<n;i++){
    const a=i*tau/n
    const j=point(x,y+r*cos(a),z+r*sin(a),col)
    if(!k)continue
    const b=i===n-1?j-i:j+1
    index.push(j-n,b-n,j,b-n,b,j)
   }
  }
 }
 const ink=darner?0x16232b:0x382e22
 if(darner){
  const tail=[[-56,.1,ink]]
  for(let j=0;j<9;j++){
   const x=-55+j*5.5,r=1.64+.33*sin(j*.65)
   tail.push([x,r*.85,ink],[x+1,r,ink],[x+1.5,r,0x51b5d4],[x+4.5,r,0x398fae],[x+5,r,ink])
  }
  shell(tail,8)
  shell([[-6,1.8,ink],[-4,4,0x2f594a],[-2,4.6,0x7fae68],[0,4.7,ink],[2,4.7,0x87bd79],[5,4,ink],[7,1.6,ink]],10)
  for(const s of [-1,1])shell([[5,.9,ink],[7,2.9,0x214644],[9,3.1,0x419d92],[11,2.6,0x387883],[12,.4,ink]],9,.8,s*2.25)
 }else{
  shell([[-4.8,.04,ink],[-4,.27,ink],[-1,.35,0x9a7545],[0,.72,ink],[.7,.55,0x706043],[1.3,.4,ink],[1.6,.07,ink]],6)
 }
 // Six swept legs with the feet gathered beneath the thorax.
 const size=darner?1:.23
 for(const s of [-1,1])for(let j=-1;j<=1;j++){
  const start=point(j*3*size,-size,s*size,ink)
  for(const [x,y,z] of [[j*5-1,-5,5],[j*3+3,-8,3]]){
   point((x-.28)*size,y*size,s*z*size,ink)
   point((x+.28)*size,y*size,s*z*size,ink)
  }
  index.push(start,start+1,start+2,start+1,start+3,start+2,start+3,start+4,start+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}

// A narrow dark costa and a pigmented cell near the tip catch against
// bright water. The rest of each blade is a translucent, cambered film.
function wing(){
 const p=[],colors=[],index=[],c=new T.Color()
 const stations=[[0,.8,-.8],[6,3,-4],[15,4.2,-7],[24,4.4,-6.7],
  [33,4,-5.2],[39,3.8,-3.8],[43,2.7,-2.2],[46,.8,.6]]
 stations.forEach(([z,front,back],i)=>{
  const tip=i===4||i===5
  const row=[[front,0,0x564529,.9],[front-(tip?1.15:.26),.1,0x81603c,.8],
   [front-(tip?1.25:.36),.15,0xe5ede2,.37],[(front+back)/2,.7,0xb8d8d8,.22],[back,0,0xb9d2c7,.48]]
  for(let k=0;k<row.length;k++){
   const [x,y,col,a]=row[k],j=p.length/3
   p.push(x,y,z)
   c.setHex(col)
   colors.push(c.r,c.g,c.b,a)
   if(i&&k)index.push(j-6,j-5,j,j-6,j,j-1)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}

function patches(lake){
 const sites=[],rand=random(32537)
 function add(x,z,dx,dz,patrol){
  if(lake.depth(x,z)<.1||sites.some(s=>(s.x-x)**2+(s.z-z)**2<7**2))return false
  sites.push({x,z,dx,dz,patrol,seed:rand()*tau,height:.25+.69*rand(),
   span:1.23+rand()*1.2,period:12+rand()*15,count:11+Math.floor(rand()*13)})
  return true
 }
 // The entry may be on the dry side of the bank. Find the nearest
 // patch of clear water, then sample both sides of each shore segment.
 const {entry}=lake
 for(let r=1.35;r<13&&!sites.length;r+=1.5){
  for(let k=0;k<12;k++){
   const a=k*tau/12
   if(add(entry.x+r*cos(a),entry.z+r*sin(a),-sin(a),cos(a),true))break
  }
 }
 for(const ring of [...lake.holes,lake.points]){
  let gap=3
  for(let i=0;i<ring.length;i++){
   const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length]
   const len=hypot(c-a,d-b)
   if(!len)continue
   const dx=(c-a)/len,dz=(d-b)/len
   for(;gap<len;){
    const x=a+gap*dx,z=b+gap*dz
    const island=hypot(x-lake.island.x,z-lake.island.z)<32
    const patrol=island||rand()<.44
    const off=1.8+rand()*1.8
    for(const h of [off,-off,off*2,-off*2]){
     if(add(x-h*dz,z+h*dx,dx,dz,patrol))break
    }
    gap+=island?9+rand()*4:21+rand()*42
   }
   gap-=len
  }
 }
 return sites
}

export function insects(lake){
 const sites=patches(lake)
 lake.prey=sites.map(({x,z})=>({x,z}))
 // Keep the instance translations local. World X is roughly 16 km,
 // enough to lose a midge's features in a float32 world matrix.
 const group=new T.Group(),origin=group.position
 origin.set(lake.entry.x,lake.level,lake.entry.z)
 group.name='Storevatnet · Dragonflies and midge hatches'
 group.visible=false
 lake.root.add(group)
 const batches=[]
 function batch(name,geometry,material,count){
  const m=new T.InstancedMesh(geometry,material,count)
  m.name=name
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false
  m.count=0
  group.add(m)
  batches.push(m)
  return m
 }
 const shell=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:44})
 const film=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
  depthWrite:false,specular:0xa9b9b0,shininess:31})
 film.forceSinglePass=true
 // The 7 m spacing bounds the number of nearby sites even across an
 // inlet. Each darner has two independent pairs of wings, a midge one.
 const dragons=batch('Darners',body(true),shell,40)
 const flies=batch('Midges',body(false),shell,160)
 const blades=batch('Wings',wing(),film,480)
 const pose=new T.Object3D(),hinge=new T.Object3D(),view=new T.Vector3()
 let previousTime

 function pair(x,angle,sweep,span,width){
  for(let side=-1;side<=1;side+=2){
   hinge.position.set(x,.36*span,0)
   hinge.rotation.set((side<0?PI:0)-side*angle,sweep,.12,'XYZ')
   hinge.scale.set(width,span,span)
   hinge.updateMatrix()
   hinge.matrix.premultiply(pose.matrix)
   blades.setMatrixAt(blades.count++,hinge.matrix)
  }
 }

 function patrol(s,t){
  // Linger at the ends of the patrol and accelerate through the middle.
  const q=t*(1.08+.17*sin(s.seed))+s.seed
  const a=q+.39*sin(q*2),v=1+.78*cos(q*2)
  const u=s.span*sin(a),w=.82*cos(a)
  const du=s.span*cos(a),dw=-.82*sin(a)
  const yaw=atan2(-s.dz*du-s.dx*dw,s.dx*du-s.dz*dw)
  const rise=.58+.24*sin(1.92*q)+.14*cos(3.31*q)
  pose.position.set(s.x-origin.x+u*s.dx-w*s.dz,rise,s.z-origin.z+u*s.dz+w*s.dx)
  pose.rotation.set(-.3*v,yaw,.11*cos(1.92*q)-.095*cos(3.31*q),'YZX')
  pose.scale.setScalar(.00104+.00011*cos(s.seed))
  pose.updateMatrix()
  dragons.setMatrixAt(dragons.count++,pose.matrix)
  const beat=(32.6+1.8*sin(s.seed))*tau*t+.48*sin(q*5)
  pair(3,.13+.49*sin(beat),.09,1,.85)
  pair(-2.4,.11+.54*sin(beat+2.24),-.22,.95,1.14)
 }

 function swarm(s,t,elapsed){
  const age=(t+s.seed*2)%s.period
  // One pupa ascends, pierces the surface and unfolds its wings before
  // joining the swarm. Emit only on the crossing, never on camera entry.
  if(age<elapsed)lake.ripple(s.x,s.z,.14)
  const breeze=.095*sin(.83*t+s.seed)
  for(let i=0;i<s.count;i++){
   const seed=s.seed+i*2.39996
   const a=t*(2.7+sin(seed))+seed,b=t*(4.2+cos(2*seed))+3*seed
   const x=breeze+.24*sin(a)+.066*sin(b),z=.17*cos(a)+.09*cos(b)
   const y=s.height+.105*sin(b)+.08*cos(2.56*a)+.04*sin(seed)
   let lift=1,spread=1,h=y,size=1
   if(i===0){
    const phase=age>s.period-2?age-s.period:age
    if(phase< -1.25)continue
    lift=smooth(phase,.22,2.1)
    spread=smooth(phase,.05,.39)
    h=T.MathUtils.lerp(Math.min(.003,.057*phase),y,lift)
    size=smooth(phase,-1.25,-1)*(1-smooth(phase,s.period-2.35,s.period-2))
    if(!size)continue
   }
   pose.position.set(s.x-origin.x+x*lift,h,s.z-origin.z+z*lift)
   pose.rotation.set(0,atan2(.17*sin(a)+.09*sin(b),.24*cos(a)+.066*cos(b)),.22+.95*(1-spread)+.22*sin(b),'YZX')
   pose.scale.setScalar((.001+.00017*sin(seed))*size)
   pose.updateMatrix()
   flies.setMatrixAt(flies.count++,pose.matrix)
   if(spread>0)pair(.25,.21+.64*sin(t*(923+51*cos(seed))+seed),-1.44+.89*spread,.097,.13)
  }
 }

 function update({camera,clock,near,paused,motorcycle}){
  const eye=camera.position,dy=eye.y-lake.level
  const last=previousTime
  previousTime=clock
  group.visible=false
  if(dy>18||dy< -1.6||motorcycle&&Math.abs(dy)>6)return
  camera.getWorldDirection(view)
  const range=motorcycle?7:near==='high'?18:near==='medium'?14:11
  for(const m of batches)m.count=0
  for(const s of sites){
   const x=s.x-eye.x,z=s.z-eye.z,d2=x*x+z*z+dy*dy
   if(d2>range*range||x*view.x+z*view.z-dy*view.y< -3)continue
   if(s.patrol)patrol(s,clock)
   if(d2<(motorcycle?9:30)){
    const elapsed=paused||last==null||s.last!==last?0:Math.min(.16,clock-last)
    swarm(s,clock,elapsed)
    s.last=clock
   }
  }
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   group.visible=true
   m.instanceMatrix.clearUpdateRanges()
   m.instanceMatrix.addUpdateRange(0,m.count*16)
   m.instanceMatrix.needsUpdate=true
  }
 }
 return {update}
}
