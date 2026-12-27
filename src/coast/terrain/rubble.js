import * as T from '../../../vendor/three/three.module.js'
import {growInstances} from '../../fjord/instances.js'
import {random} from '../../sites.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'
import {shells} from '../../fjord/geology/shells.js'

const {cos,sin,PI,floor,abs,min,max}=Math
const up=new T.Vector3(0,1,0)
const swatches=[0x535552,0x81776a,0x605e5b,0x967668,0x464c50,0x928d84,0xb3aa96]

// Dark mica-rich heels, a pale narrow seam on fresh fractures, and a
// smoother bevel on gravel worn round by the current.
function gneiss(split){
 const pos=[],rgb=[],idx=[],n=split?7:9
 const rand=random(split?4179:381)
 const profile=split?[[.83,-.25,.21],[1,.36,.65],[.98,.5,1.36],[.91,.78,.87]]:
  [[.86,-.28,.21],[1,.26,.65],[.86,.66,.87],[.55,.92,1]]
 for(let i=0;i<n;i++){
  const a=(i+.26*rand())*2*PI/n,c=cos(a),s=sin(a)
  const r=(.82+.18*rand())/(split?(c**4+s**4)**.25:1)
  const tilt=.13*c-.08*s+.15*(rand()-.5)
  for(const [scale,h,light] of profile){
   const k=light*(.79+.28*rand())
   pos.push(c*r*scale,h+tilt,s*r*scale)
   rgb.push(k,k,k*.97)
  }
  const j=i*4,l=((i+1)%n)*4
  for(let t=0;t<3;t++)idx.push(j+t,j+t+1,l+t,l+t,j+t+1,l+t+1)
  idx.push(j+3,n*4,l+3)
 }
 pos.push(.11,1,-.17)
 rgb.push(1.08,1.08,1.05)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.name=split?'Gneiss flakes':'Rounded gravel'
 return g
}

// Existing scree is a merged mesh, so mark the occupied metres once.
// Keep individual footprints around colonies, including the scallop bank.
function obstacles(ctx){
 const blocked=new Set(),settled=new Map()
 const key=(x,z)=>floor(x)+1024*floor(z)
 for(const m of ctx.subsea.children){
  if(!m.name.includes('submerged scree'))continue
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i++)blocked.add(key(p.getX(i),p.getZ(i)))
 }
 for(const a of ctx.wildlife?.items??[]){
  if(!a.static)continue
  const {x,z}=a.pos,r=.02+min(1,a.length*.62)
  const margin=r+.32
  for(let i=floor(x-margin);i<=floor(x+margin);i++)for(let j=floor(z-margin);j<=floor(z+margin);j++){
   const k=key(i,j)
   if(!settled.has(k))settled.set(k,[])
   settled.get(k).push({x,z,r})
  }
 }
 return (x,z,r)=>{
  const k=key(x,z)
  return blocked.has(k)||settled.get(k)?.some(a=>(x-a.x)**2+(z-a.z)**2<(r+a.r)**2)
 }
}

// Short lenses along the contours, broken by fields of bare sediment.
// Dimensions are half-length, spread, largest stone radius and shell fraction.
const ledges=[
 [-110.18,87.54, .45,.78,.34,.13,.09],[-112.3,87.78,-.51,.86,.39,.18,.08],
 [-110.7,89.51,-.36,1.7,.49,.23,.04],[-112.8,89.8,.64,1.5,.5,.22,.03],
 [111.14,15.84,.48,.78,.23,.048,.49],[112.01,16.58,-.4,.48,.21,.064,.39],
 [110.88,16.63,.98,.36,.14,.028,.35],[111.49,16.96,.38,.26,.09,.024,.36]
]

export function rubble(ctx,field){
 const {height,isClear,bounds:[west,north,east,south]}=field
 const shards=shells(random(71329)),material=ctx.water.material(0)
 const batches=[gneiss(false),gneiss(true),shards[1],shards[5]].map((g,i)=>{
  const limit=i<2?2048:512
  const mesh=new T.InstancedMesh(g,material,limit)
  mesh.name='Duesund · '+g.name
  mesh.visible=mesh.frustumCulled=false
  mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*limit),3).setUsage(T.DynamicDrawUsage)
  ctx.subsea.add(mesh)
  return mesh
 })
 const cells=new Map(),cell=14
 const normal=new T.Vector3(),point=new T.Vector3(),scale=new T.Vector3()
 const tilt=new T.Quaternion(),spin=new T.Quaternion(),matrix=new T.Matrix4()
 let occupied
 function build(i,j){
  const rand=random(Math.imul(i,73856093)^Math.imul(j,19349663)^51723)
  const pieces=[],jitter=()=>rand()-rand()
  function patch(cx,cz,angle,length,width,size,shellRate){
   const c=cos(angle),s=sin(angle),phase=2*PI*rand()
   const count=23+floor(rand()*25),host=floor(rand()*6)
   for(let k=0;k<count;k++){
    const u=jitter(),v=jitter()*(1-.64*u*u)+.29*sin(4*u+phase)
    const x=cx+length*c*u-width*s*v,z=cz+length*s*u+width*c*v
    const shell=k>1&&rand()<shellRate
    const r=shell?.009+.023*rand():.007+size*(1-k/count)**2*(.25+.69*rand())
    const y=height(x,z)
    if(y> -3||!isClear(x,z,r)||occupied(x,z,r))continue
    if(pieces.some(a=>(a.x-x)**2+(a.z-z)**2<(.96*(a.r+r))**2))continue
    // The three residents of the deep ledge patrol just above the bed.
    if(abs(z-88)<.43+r&&abs(x+111)<.79+r||abs(z-88.75)<.4+r&&abs(x+111)<1.9+r)continue
    normal.set(height(x-r,z)-height(x+r,z),2*r,height(x,z-r)-height(x,z+r)).normalize()
    if(normal.y<(shell?.85:.68))continue
    // Reject sharp folds under the footprint. Use the local chart triangle,
    // rather than an interpolated shading normal, to seat small fragments.
    let gap=0
    for(const dx of [-r,r])for(const dz of [-r,r])
     gap=max(gap,abs((height(x+dx,z+dz)-y)*normal.y+normal.x*dx+normal.z*dz))
    if(gap>r*(shell?.025:.095))continue
    const type=shell?(rand()<.42?2:3):(rand()<.49?0:1)
    const yaw=-angle+PI*rand()+(type===1?-.62:0)
    tilt.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,yaw))
    const h=r*(type===1?.21+.24*rand():.31+.36*rand())
    if(shell)scale.set(1.84*r,1.91*r,1.8*r)
    else scale.set(r,h,r*(.5+.4*rand()))
    point.set(x,y,z).addScaledVector(normal,shell?-.07*r:-.13*h)
    matrix.compose(point,tilt,scale)
    const tint=new T.Color(shell?0xffffff:swatches[rand()<.55?host:floor(rand()*7)])
    tint.multiplyScalar(.65+.46*rand())
    pieces.push({x,y,z,r,type,tint,m:Float32Array.from(matrix.elements)})
   }
  }
  for(const site of ledges)if(floor(site[0]/cell)===i&&floor(site[1]/cell)===j)patch(...site)
  for(let k=0;k<3;k++){
   const x=(i+rand())*cell,z=(j+rand())*cell,y=height(x,z)
   if(y> -3||!isClear(x,z,.4)||ledges.some(([a,b])=>(a-x)**2+(b-z)**2<16))continue
   const n=field.normal(x,z)
   if(n.y<.68||rand()<(y< -100&&n.y>.97?.72:.29))continue
   patch(x,z,Math.atan2(n.x,-n.z)+.34*jitter(),.92+rand()*2.7,.27+.69*rand(),
    .06+.19*rand(),n.y>.92&&y> -54?.28:.065)
  }
  return pieces
 }
 const last=new T.Vector3(),clip=new T.Frustum(),view=new T.Matrix4(),prev=new T.Matrix4()
 let distance
 return {update({camera,detailMeters=rockRange.initial}){
  const eye=camera.position
  const full=detailMeters>rockRange.max
  if(full)view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(detailMeters===distance&&(full?view.equals(prev):last.equals(eye)))return
  if(full)clip.setFromProjectionMatrix(prev.copy(view))
  else if(distance>rockRange.max)cells.clear()
  last.copy(eye)
  distance=detailMeters
  const radius=detailMeters
  for(const mesh of batches)mesh.count=0
  occupied??=obstacles(ctx)
  // Generate only nearby cells. Seed each cell independently so a long swim
  // and a jump to a landmark reach exactly the same gravel.
  for(let i=floor(max(west,eye.x-radius-4)/cell);i<=floor(min(east,eye.x+radius+4)/cell);i++)
   for(let j=floor(max(north,eye.z-radius-4)/cell);j<=floor(min(south,eye.z+radius+4)/cell);j++){
    const key=i+j*128
    if(!cells.has(key)){
     if(!full&&cells.size>=144)cells.delete(cells.keys().next().value)
     cells.set(key,build(i,j))
    }
    const pieces=cells.get(key)
    if(full){
     if(!pieces.length)continue
     pieces.bounds??=new T.Box3().setFromPoints(pieces).expandByScalar(.6)
     if(!clip.intersectsBox(pieces.bounds))continue
    }
    for(const {x,y,z,r,type,tint,m} of pieces){
     const d2=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2
     const range=full?radius:min(radius,5+r*170)
     if(d2>=range**2)continue
     const mesh=batches[type]
     if(mesh.count===mesh.instanceMatrix.count)growInstances(mesh)
     const slot=mesh.count++,p=16*slot,a=mesh.instanceMatrix.array
     const fade=1-T.MathUtils.smoothstep(d2/range**2,fadeStart2,1)
     a.set(m,p)
     if(fade<1)for(let k=p;k<p+11;k++)a[k]*=fade
     mesh.setColorAt(slot,tint)
    }
   }
  for(const mesh of batches){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,mesh.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }}
}
