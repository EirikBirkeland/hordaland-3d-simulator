import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {cos,sin,PI}=Math
const tau=2*PI

function foliage(){
 const xyz=[],rgb=[],flex=[],indices=[]
 function vertex(x,y,z,c,light,bend){
  xyz.push(x,y,z)
  rgb.push(c.r*light,c.g*light,c.b*light)
  flex.push(bend)
  return flex.length-1
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
 }
 return {vertex,indices,finish}
}

// The stiff quills taper all the way up. The shorter lobelia leaves widen
// near a rounded end and turn their upper faces towards the light.
function rosette(broad){
 const {vertex,indices,finish}=foliage(),rand=random(broad?3434:1533)
 const base=new T.Color(0x393623),body=new T.Color(broad?0x52864d:0x678442)
 const tip=new T.Color(broad?0xabbd63:0xbfbc62),old=new T.Color(0xa97c3d)
 const widths=broad?[.4,.54,.78,.96,1,.87,.58,.08]:[1,.87,.7,.46,.24,.035]
 const n=broad?14:21
 for(let i=0;i<n;i++){
  const age=i/(n-1),angle=2.4*i+.34*rand(),dx=cos(angle),dz=sin(angle)
  const length=(broad?.11:.22)*(.8+.38*rand())*(1-.26*age**2)
  const width=(broad?.009:.0038)*(.79+.38*rand())
  const lean=age*(broad?1.2:.93)+.16*rand(),curve=.2+.52*rand()
  const twist=rand()*1.7-.85,drift=(rand()-.5)*.22
  const color=body.clone().lerp(old,age**4*rand()).multiplyScalar(.68+.54*rand())
  let r=.012*age,y=-.012
  for(let j=0;j<widths.length;j++){
   const t=j/(widths.length-1),pitch=lean+curve*(t-.29),roll=twist*t
   if(j){
    r+=length*sin(pitch)/(widths.length-1)
    y+=length*cos(pitch)/(widths.length-1)
   }
   const offset=length*drift*t*t
   const c=base.clone().lerp(color,Math.min(1,t*2.7)).lerp(tip,.48*t**3)
   const bend=length*(broad?.034:.059)*t*t
   for(let k=-1;k<=1;k++){
    const span=width*widths[j],side=offset+k*cos(roll)*span
    const fold=(k*sin(roll)+(k===0?.32:0))*span
    const reach=r+cos(pitch)*fold
    const v=vertex(dx*reach-dz*side,y-sin(pitch)*fold,dz*reach+dx*side,c,k===0?1.22:.9,bend)
    if(j&&k>-1)indices.push(v-4,v-3,v-1,v-1,v-3,v)
   }
  }
 }
 return finish()
}

// A low, ragged pad with overlapping sprays of paired pointed leaves.
function moss(){
 const {vertex,indices,finish}=foliage(),rand=random(7651)
 const shade=new T.Color(0x253e29),leaf=new T.Color(0x548048),tip=new T.Color(0xa3aa54)
 const heart=vertex(0,.037,0,leaf,.66,0)
 for(let i=0;i<14;i++){
  const a=i*tau/14,r=.086+.049*rand(),u=cos(a)*r,v=sin(a)*r
  const p=vertex(.77*u,.012+.018*rand(),.77*v,leaf,.34+.32*rand(),0)
  vertex(u,-.026,v,shade,.72,0)
  const q=i===13?1:p+2
  indices.push(heart,q,p,p,q,p+1,p+1,q,q+1)
 }
 for(let i=0;i<25;i++){
  const a=i*2.4,r=.022*Math.sqrt(i),yaw=a+rand()*2
  const x=r*cos(a),z=r*sin(a),dx=cos(yaw),dz=sin(yaw)
  const h=(.063+.026*rand())*(1-3.1*r),w=.013+.009*rand()
  const c=leaf.clone().lerp(tip,rand()*.66)
  function point(t,s,color,light){
   const reach=.44*h*t*t
   return vertex(x+reach*dx-s*dz,t*h-.007,z+reach*dz+s*dx,color,light,.003*t*t)
  }
  let p=point(0,-.006,shade,.62)
  point(0,.006,shade,.62)
  for(let j=1;j<=3;j++){
   const t=j*.25,u=.006-.001*j
   const q=point(t,-u,leaf,.48+t)
   point(t,u,leaf,.48+t)
   const left=point(t+.12,-w,c,.62+t*.66)
   const right=point(t+.1,w,c,.6+t*.59)
   indices.push(p,p+1,q,q,p+1,q+1,p,q,left,p+1,right,q+1)
   p=q
  }
  indices.push(p,p+1,point(1,.002,c,1.23))
 }
 return finish()
}

// Sample by metres of bank, including the reverse side of the island
// outlines. Probe both normals so the winding order is immaterial.
function sites(lake){
 const rand=random(362714),patches=[]
 function add(x,z,dx,dz,shore){
  patches.push({x,z,dx,dz,shore,seed:Math.floor(rand()*4294967296)})
 }
 for(const ring of [lake.points,...lake.holes]){
  const gap=ring===lake.points?20:8
  let next=rand()*gap
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z)
   if(!len)continue
   const dx=(u-x)/len,dz=(v-z)/len
   for(;next<len;next+=gap*(.46+1.17*rand()))add(x+dx*next,z+dz*next,dx,dz,true)
   next-=len
  }
 }
 for(let i=0;i<7;i++){
  const a=2.4*i,r=2.6+i*1.72
  add(lake.entry.x+r*cos(a),lake.entry.z+r*sin(a),-sin(a),cos(a),false)
 }
 if(lake.pike){
  const {x,z}=lake.pike.home
  for(const d of [-1,0,1])add(x+.4*d,z-.91*d,.91,.4,false)
 }
 return patches
}

function grow(lake,site,origin){
 const {dx,dz,seed}=site,rand=random(seed)
 let {x,z}=site
 if(site.shore){
  let found=false
  const offset=2+rand()*12
  for(const distance of [offset,offset*.37,offset+6,1.1]){
   for(const side of [-1,1]){
    const u=x+dz*distance*side,v=z-dx*distance*side,d=lake.depth(u,v)
    if(d<.45||d>4.8)continue
    x=u;z=v;found=true
    break
   }
   if(found)break
  }
  if(!found)return []
 }
 const plants=[],up=new T.Vector3(0,1,0),normal=new T.Vector3(),spin=new T.Quaternion()
 const object=new T.Object3D()
 const dominant=rand()<.54?0:1
 const spread=1.9+rand()*3.1,count=4+Math.floor(5*rand())
 for(let i=0;i<count;i++){
  const along=(rand()*2-1)*spread,across=(rand()-.5)*2.7
  const cx=x+dx*along+dz*across,cz=z+dz*along-dx*across
  const species=rand()<.34?2:rand()<.84?dominant:1-dominant
  const number=4+Math.floor(10*rand()),size=.78+.53*rand()
  for(let j=0;j<number;j++){
   const angle=tau*rand(),radius=(species===2?.084:.14)*Math.sqrt(j)*size
   const u=cx+radius*cos(angle),v=cz+radius*sin(angle),d=lake.depth(u,v)
   if(d<.4||d>5.7)continue
   const kind=d>4.2?2:d>2.6&&species===1?0:species
   const y=lake.level-d
   normal.set(lake.bed(u-.1,v)-lake.bed(u+.1,v),.2,lake.bed(u,v-.1)-lake.bed(u,v+.1)).normalize()
   if(normal.y<(kind===2?.71:.86))continue
   if(kind!==2)normal.lerp(up,.55).normalize()
   const scale=size*(.61+.51*rand())
   object.position.set(u,y,v).sub(origin)
   object.quaternion.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,tau*rand()))
   object.scale.set(scale,scale*(.8+.28*rand()),scale*(.73+.41*rand()))
   object.updateMatrix()
   const warmth=rand()-.5
   const color=new T.Color(1+.51*warmth,1,.98-.38*warmth).multiplyScalar((.8+.43*rand())*(1-.075*d))
   plants.push({kind,matrix:object.matrix.clone(),color})
  }
 }
 return plants
}

export function macrophytes(lake){
 const time={value:0},reach={value:22},patches=sites(lake)
 // Preserve millimetre detail in the vertex shader, 16 km from Duesund.
 const origin=new T.Vector3(lake.entry.x,lake.level,lake.entry.z)
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'Storevatnet submerged foliage'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.lakeTime=time
  shader.uniforms.plantReach=reach
  shader.vertexShader='uniform float lakeTime, plantReach; attribute float flex;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float phase=dot(root.xz,vec2(.81,-.38));
   float sway=sin(1.18*lakeTime+phase)+.29*sin(2.21*lakeTime-.57*phase+position.y*11.);
   vec2 flow=vec2(.89*sway,.41*sway+.22*sin(lakeTime+phase));
   transformed.xz+=flex*vec2(dot(flow,instanceMatrix[0].xz),dot(flow,instanceMatrix[2].xz));
   transformed*=1.-smoothstep(.68,1.,length((modelViewMatrix*instanceMatrix[3]).xyz)/plantReach);
  `)
 }
 const batches=[rosette(false),rosette(true),moss()].map((geometry,i)=>{
  const mesh=new T.InstancedMesh(geometry,mat,384)
  mesh.position.copy(origin)
  mesh.name=['Storevatnet · quillwort','Storevatnet · water lobelia','Storevatnet · aquatic moss'][i]
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color())
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.visible=false
  mesh.frustumCulled=false
  lake.root.add(mesh)
  return mesh
 })
 // Generate only the beds a swimmer reaches. Cache them by shoreline
 // station and repack the three draws only after travelling two metres.
 const previous=new T.Vector3(Infinity,0,0)
 function update({camera,clock,near,motorcycle}){
  time.value=clock
  const eye=camera.position
  if(motorcycle||eye.y>lake.level+3||eye.y<lake.level-30){
   if(Number.isFinite(previous.x)){
    previous.x=Infinity
    for(const mesh of batches)mesh.visible=false
   }
   return
  }
  const range=near==='low'?12:near==='medium'?17:22
  if(range===reach.value&&previous.distanceToSquared(eye)<4)return
  reach.value=range
  previous.copy(eye)
  for(const mesh of batches)mesh.count=0
  const visible=[]
  for(const p of patches){
   if((p.x-eye.x)**2+(p.z-eye.z)**2>(range+30)**2)continue
   p.plants??=grow(lake,p,origin)
   for(const plant of p.plants){
    const m=plant.matrix.elements
    plant.distance=(m[12]+origin.x-eye.x)**2+(m[13]+origin.y-eye.y)**2+(m[14]+origin.z-eye.z)**2
    if(plant.distance<(range+2)**2)visible.push(plant)
   }
  }
  visible.sort((a,b)=>a.distance-b.distance)
  for(const {kind,matrix,color} of visible){
   const mesh=batches[kind]
   if(mesh.count===mesh.instanceMatrix.count)continue
   mesh.setMatrixAt(mesh.count,matrix)
   mesh.setColorAt(mesh.count++,color)
  }
  for(const mesh of batches){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   mesh.instanceMatrix.needsUpdate=true
   mesh.instanceColor.needsUpdate=true
  }
 }
 return {update}
}
