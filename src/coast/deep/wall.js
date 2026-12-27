import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'

const {sin,cos,abs,min,max,PI}=Math
const {smoothstep}=T.MathUtils

// Thin fan sponges on a few portions of the bare face. Veins run from
// the narrow foot to the curled margin. Each side of the fan is surfaced.
function fan(phase){
 const p=[],c=[],tri=[],across=26,along=8,stride=across+1,side=stride*(along+1)
 for(const face of [1,-1]){
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
   const u=2*i/across-1,t=j/along
   const rib=sin(39*u+phase+t*.52)+.56*cos(17*u+phase-t)
   const edge=.066*sin(11*u+phase)+.052*cos(5*u-phase)+.016*rimNoise(i,phase)
   const wide=.043+.95*t**1.23,thick=.008+.014*(1-t)**3
   const x=wide*(.51*u+.016*sin(6*u+phase+t))+.085*t*sin(phase)
   const y=t*(.78-.29*u*u+edge)+.033*t*t*sin(5*u+phase+t)
   // Grow out of the rock before curling upwards into the current.
   const z=-.024+.42*t-.24*t*t+wide*(.23*u*u+.031*sin(8*u-phase))
   p.push(x,y,z+face*thick+t*.009*rib)
   const vein=1+.19*rib+.10*cos(13*t+phase+u*4)
   const l=(.36+.64*smoothstep(t,0,.52)+.14*t)*vein
   const pale=j===along||i===0||i===across?.084:0
   c.push(.434*l+pale,.301*l+pale,.186*l+pale)
   if(j&&i){
    const k=p.length/3-1
    if(face>0)tri.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
    else tri.push(k-stride,k-stride-1,k,k,k-stride-1,k-1)
   }
  }
 }
 function lip(a,b){tri.push(a,a+side,b,b,a+side,b+side)}
 for(let i=0;i<across;i++)lip(side-1-i,side-2-i)
 for(let i=0;i<along;i++){
  lip((i+1)*stride,i*stride)
  lip(i*stride+across,(i+1)*stride+across)
 }
 return geometry(p,c,tri)
}
function rimNoise(i,p){return sin(i*2.819+p)*cos(i*3.218-p)}

function geometry(p,c,tri){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(tri)
 g.computeVertexNormals()
 return g
}

// Lobed patches spread over the host surface. The centre is slightly
// raised and the growing edge is pale above a narrow line of shade.
function crust(){
 const p=[0,0,.06],c=[.39,.30,.20],tri=[]
 const n=28
 for(let i=0;i<n;i++){
  const a=i*2*PI/n,r=.43+.092*sin(3*a)+.073*cos(7*a)+.054*sin(11*a+3)
  for(const [k,y,l] of [[.6,.09,.88],[1,.043,1.14],[1.06,-.045,.28]]){
   const shade=l*(.84+.31*sin(6*a)+.12*cos(11*a))
   p.push(cos(a)*r*k,sin(a)*r*k,y+.036*sin(5*a+k)+.014*cos(11*a))
   c.push(.36*shade,.273*shade,.164*shade)
  }
  const j=i*3+1,k=1+(i+1)%n*3
  tri.push(0,j,k,j,j+1,k,k,j+1,k+1,j+1,j+2,k+1,k+1,j+2,k+2)
 }
 return geometry(p,c,tri)
}

export function wall(ctx,field){
 const rand=random(673891),jitter=()=>rand()-rand(),{height,normal}=field
 const origin=new T.Vector3(2128,height(2128,-1290),-1290)
 const forms=[fan(.58),fan(3.07),crust()]
 const patches=forms.map(()=>[])
 const side=new T.Vector3(),up=new T.Vector3(),worldY=new T.Vector3(0,1,0)
 const occupied=[]
 function place(x,z,width,type){
  const face=normal(x,z),anchor=new T.Vector3(x,height(x,z),z)
  if(face.y>.61)return
  for(const p of occupied)if(p.anchor.distanceToSquared(anchor)<(.48*(width+p.width))**2)return
  occupied.push({anchor,width})
  side.crossVectors(worldY,face).normalize()
  up.crossVectors(face,side)
  const angle=type===2?rand()*PI:jitter()*.75
  side.applyAxisAngle(face,angle)
  up.applyAxisAngle(face,angle)
  const m=new T.Matrix4().makeBasis(side,up,face)
  if(type!==2)m.multiply(new T.Matrix4().makeRotationX(.22+jitter()*.15))
  const scale=new T.Vector3(width,width*(.87+.43*jitter()),width*(.94+.25*jitter()))
  m.scale(scale).setPosition(anchor)
  const tint=new T.Color().setRGB(1+.13*jitter(),.88+.15*rand(),.82+.3*rand()).multiplyScalar(.79+.33*rand())
  patches[type].push({m,anchor,tint})
 }
 place(2128,-1290,.408,0)
 for(let i=0;i<8;i++){
  const x=origin.x+(i?jitter()*16:0),z=origin.z+(i?jitter()*4:0)
  for(let j=0;j<6;j++)place(x+1.26*jitter(),z+.46*jitter(),.11+.26*rand(),j%2)
  for(let j=0;j<26;j++)place(x+2.05*jitter(),z+.75*jitter(),.046+.122*rand(),2)
 }
 const material=ctx.water.material(0)
 const batches=forms.map((geometry,i)=>{
  const mesh=new T.InstancedMesh(geometry,material,patches[i].length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name=i<2?'Masfjorden · Fan sponges':'Masfjorden · Encrusting sponges'
  mesh.visible=mesh.frustumCulled=false
  ctx.subsea.add(mesh)
  return mesh
 })
 let lastDistance
 const last=new T.Vector3(),matrix=new T.Matrix4(),size=new T.Vector3()
 return {update({camera,detailMeters=rockRange.initial}){
  const eye=camera.position
  if(lastDistance===detailMeters&&last.equals(eye))return
  last.copy(eye)
  lastDistance=detailMeters
  const d=detailMeters
  if(eye.distanceToSquared(origin)>(d+40)**2){
   for(const mesh of batches)mesh.visible=false
   return
  }
  for(const [i,mesh] of batches.entries()){
   mesh.count=0
   for(const {m,anchor,tint} of patches[i]){
    const t=anchor.distanceToSquared(eye)/(d*d)
    if(t>=1)continue
    const s=max(.001,1-smoothstep(t,fadeStart2,1))
    matrix.copy(m).scale(size.setScalar(s))
    mesh.setColorAt(mesh.count,tint)
    mesh.setMatrixAt(mesh.count++,matrix)
   }
   mesh.visible=!!mesh.count
   if(mesh.visible)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
 }}
}
