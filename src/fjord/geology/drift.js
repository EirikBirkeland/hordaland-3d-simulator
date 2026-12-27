import * as T from '../../../vendor/three/three.module.js'
import {growInstances} from '../instances.js'
import {random} from '../../sites.js'

const {cos,sin,PI,floor,min,max}=Math
const {smoothstep}=T.MathUtils
const up=new T.Vector3(0,1,0),tau=PI*2

// One model is a little knot of shell hash. Others are single stones with a
// chipped rim and a dark, buried heel. Size and orientation vary per instance.
function chip(seed,faces,name,flat){
 const rand=random(seed),g=new T.BufferGeometry(),pos=[],colour=[],indices=[]
 for(let k=0;k<(flat?3:1);k++){
  const start=pos.length/3,x=k===0?0:(rand()-.5)*1.91,z=k===0?0:(rand()-.5)*1.58
  const h=flat?.09:.19+.29*rand(),r=k===0?1:.32+.42*rand()
  const tilt=rand()*.7-.35,light=.64+rand()*.26
  for(let i=0;i<faces;i++){
   const a=tau*(i+.44*rand())/faces,w=.34+.23*rand(),u=w*cos(a),v=w*sin(a)*.81
   const peak=h*(.72+.26*rand()+cos(a)*tilt),shine=light+rand()*.22
   const rib=flat?.56+.5*cos(6*a):0
   pos.push(x+r*u*.89,-r*.11,z+r*v*.9,
    x+r*u,r*peak*.45,z+r*v,x+r*u*.72,r*(peak+.03*rib),z+r*v*.78)
   colour.push(.21,.18,.15,.62,.56,.46,shine,shine*.97,shine*.94)
   const l=start+3*i,j=start+3*((i+1)%faces)
   indices.push(l,l+1,j,j,l+1,j+1,l+1,l+2,j+1,j+1,l+2,j+2)
   const centre=start+3*faces
   indices.push(l+2,centre,j+2)
  }
  pos.push(x+.027,r*h*(flat?.6:1.06),z)
  colour.push(1,1,1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
 g.setIndex(indices);g.computeVertexNormals();g.name=name
 return g
}

// Match the tide lobes in bed.js. They break the shore into fingers of
// well sorted sand and patches of dark fine gravel and broken valves.
export function driftLine(x,z){
 const q=sin(1.6*x+.97*z)+.56*sin(2.6*z-.93*x)
 return .5+.24*q+.19*sin(4.3*x+3*z+1.5*q)+.09*cos(11*z+6.3*x)
}

export function shingle(site,group,material){
 const batches=[chip(94,7,'Beach flint'),chip(17,8,'Rolled quartz'),chip(64,5,'Cockle fragments',true)]
 const meshes=batches.map(g=>{
  const m=new T.InstancedMesh(g,material,4608)
  m.name=g.name;m.count=0;m.visible=false;m.frustumCulled=false
  m.userData.grit=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage)
  group.add(m)
  return m
 })
 const shells=[0x968472,0xddd1b5,0x948f92,0xc7b6a0,0xf3eccb,0xc4b397,0x685f64]
 const rock=[0x383334,0x4a423e,0x948672,0x736a60,0x5b5346,0x88827a,0xb0a590,0x866355,0x59565a,0x332f2d]
 const tint=new T.Color(),rot=new T.Quaternion(),yaw=new T.Quaternion()
 const p=new T.Vector3(),n=new T.Vector3(),size=new T.Vector3(),m=new T.Matrix4()
 const {floor:bed}=site
 function build(i,j){
  const rand=random(Math.imul(253741,i+31)^Math.imul(1187561,j+73)^0x7ba590e1)
  const result=[]
  for(let k=0;k<600;k++){
   const x=2*(i+rand()),z=2*(j+rand()),line=driftLine(x,z)
   if(rand()>.065+.88*smoothstep(line,.18,.89))continue
   const shell=rand()<.24
   const s=(.006+.055*rand()**3)*(.75+.38*line)*(shell?.7:1)
   const h=.27*s
   n.set(bed(x-h,z)-bed(x+h,z),h*2,bed(x,z-h)-bed(x,z+h)).normalize()
   if(n.y<.62||rand()>smoothstep(n.y,.62,.88))continue
   const type=shell?2:rand()>.48?1:0
   const palette=shell?shells:rock
   tint.set(palette[floor(rand()*palette.length)]).multiplyScalar(.64+rand()*.56)
   rot.setFromUnitVectors(up,n).multiply(yaw.setFromAxisAngle(up,tau*rand()))
   // Each piece is seated on the exact chart triangle under it. Bury
   // different fractions of the heel in the troughs of the sand.
   p.set(x,bed(x,z),z).addScaledVector(n,-s*(shell?.007:.03+.075*rand()))
   size.set(s,s*(.49+.78*rand()),s*(.43+.57*rand()))
   m.compose(p,rot,size)
   result.push({matrix:Float32Array.from(m.elements),type,tint:tint.clone(),limit:Math.min(6,1.64+94*s)**2,
    batch:0,slot:0})
  }
  const bounds=new T.Box3()
  for(const piece of result)bounds.expandByPoint(p.fromArray(piece.matrix,12))
  return {i,j,pieces:result,bounds:bounds.expandByScalar(.1)}
 }
 const cells=new Map(),view=new T.Matrix4(),last=new T.Matrix4(),clip=new T.Frustum()
 // A walking tip catches loose stones already in the local gravel patch.
 // Keep the new resting place until the patch leaves the neighbourhood.
 const sliding=new Map()
 function nudge(x,z,dx,dz,length,t){
  if(lastTier==='low'||sliding.size>=24)return
  const reach=min(.074,.16*length)
  let best=Infinity,stone,patch
  for(let i=floor((x-reach)/2);i<=floor((x+reach)/2);i++)
   for(let j=floor((z-reach)/2);j<=floor((z+reach)/2);j++){
    const cell=cells.get(i*100+j)
    if(!cell)continue
    for(const piece of cell.pieces){
     const a=piece.matrix,d=(a[12]-x)**2+(a[14]-z)**2
     if(d>=best||d>reach*reach||piece.type===2||sliding.has(piece))continue
     const size=Math.hypot(a[0],a[1],a[2])
     if(size>.14*length||d>(.096*length+.55*size)**2)continue
     best=d;stone=piece;patch=cell
    }
   }
  if(!stone)return
  // A passing crab can push the gravel outside its original bounds.
  patch.bounds=null
  const a=stone.matrix,u=a[12],v=a[14],size=Math.hypot(a[0],a[1],a[2])
  const push=.11*length/(1+30*size)
  sliding.set(stone,{t,u,v,dx:dx*push,dz:dz*push,sink:a[13]-bed(u,v),lift:min(.006,.22*size)})
 }
 function settle(t,fixed){
  for(const [piece,k] of sliding){
   const a=piece.matrix,f=1-(1-T.MathUtils.clamp((t-k.t)/.24,0,1))**3
   a[12]=k.u+k.dx*f
   a[14]=k.v+k.dz*f
   a[13]=bed(a[12],a[14])+k.sink+k.lift*4*f*(1-f)
   // A stationary camera keeps its visibility list. Upload only the
   // three translated coordinates, leaving scale and tint untouched.
   if(fixed&&piece.batch===batch){
    const attr=meshes[piece.type].instanceMatrix,offset=16*piece.slot+12
    attr.array[offset]=a[12];attr.array[offset+1]=a[13];attr.array[offset+2]=a[14]
    attr.addUpdateRange(offset,3);attr.needsUpdate=true
   }
   if(t<k.t||f>=1)sliding.delete(piece)
  }
 }
 const ball=new T.Sphere(new T.Vector3(),.1)
 function upload(a,count){
  a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*count);a.needsUpdate=true
 }
 const footprint=new T.Box3(new T.Vector3(-51,-500,-51),new T.Vector3(51,4,51))
 let lastTier,lastTime,lastFull,batch=0
 function update(camera,quality,t=0){
  const eye=camera.position
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const full=!!camera.userData?.fullRange
  const fixed=view.equals(last)&&lastTier===quality&&lastFull===full
  if(sliding.size&&t!==lastTime)settle(t,fixed)
  lastTime=t
  if(fixed)return
  batch++
  last.copy(view);lastTier=quality;lastFull=full
  for(const mesh of meshes){mesh.visible=false;mesh.count=0}
  if(!full&&quality==='low'){cells.clear();return}
  clip.setFromProjectionMatrix(view)
  if(full&&!clip.intersectsBox(footprint))return
  const span=full?Infinity:3
  const cx=floor(eye.x*.5),cz=floor(eye.z*.5),mult=quality==='high'?1:.36
  if(!full)for(const [key,cell] of cells)if(Math.abs(cell.i-cx)>4||Math.abs(cell.j-cz)>4)cells.delete(key)
  for(let i=max(-25,cx-span);i<=min(24,cx+span);i++)for(let j=max(-25,cz-span);j<=min(24,cz+span);j++){
   const key=i*100+j
   if(!cells.has(key))cells.set(key,build(i,j))
   const cell=cells.get(key)
   if(cell.bounds&&(!clip.intersectsBox(cell.bounds)||!full&&cell.bounds.distanceToPoint(eye)>6*Math.sqrt(mult)))continue
   for(const piece of cell.pieces){
    const {matrix:a,type,tint,limit}=piece
    ball.center.set(a[12],a[13],a[14])
    const d=full?0:eye.distanceToSquared(ball.center)/(limit*mult)
    if(d>=.988||!clip.intersectsSphere(ball))continue
    const mesh=meshes[type]
    if(mesh.count===mesh.instanceMatrix.count)growInstances(mesh)
    const f=1-smoothstep(d,.47,1),idx=mesh.count++,b=mesh.instanceMatrix.array
    piece.batch=batch;piece.slot=idx
    b.set(a,idx*16)
    if(f<1)for(let l=idx*16;l<idx*16+11;l++)b[l]*=f
    mesh.instanceColor.setXYZ(idx,tint.r,tint.g,tint.b)
   }
  }
  for(const mesh of meshes)if(mesh.count){
   mesh.visible=true
   upload(mesh.instanceMatrix,mesh.count);upload(mesh.instanceColor,mesh.count)
  }
 }
 update.nudge=nudge
 return update
}
