import {hasWireframe} from '../../wireframe.js'
import * as T from '../../../vendor/three/three.module.js'
import {asset,rangeFor} from '../../library.js'
import {profiles} from '../../species/index.js'
import {castsInto,detailFor} from '../../fjord/budget.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'
import {bindMotion} from '../../fjord/articulation.js'
import {crustMode} from '../../fjord/crustaceans.js'
import {contactMap,presenceAt} from '../../fjord/contacts.js'
import {walkingTips} from '../../fjord/tracks.js'
import {waveGLSL} from '../../fjord/weather/waves.js'
import {diveSkin} from '../../surface/skin.js'

// These communities animate in place. Keep swimmers and crawling crustaceans
// out of the spatial index so crossing a cell boundary never hides them.
const settled=new Set(['kelp','wrack','anemones','benthos','bivalves','corals',
 'feather','lemon','shells','stars'])
const cellSize=24

// These modes select the existing water vertex programs. In particular the
// fourth pose component has different meanings on a skate, a crab and a seal.
function motion(id,kind){
 switch(kind){
  case 'mercury':return 21
  case 'kelp':case 'wrack':return 3
  case 'jelly':case 'medusa':return 4
  case 'mammals':case 'dolphins':case 'whales':return 2
  case 'eels':return id==='gurnard'?1:8
  case 'swimmers':return id==='butterfish'?8:1
  case 'skate':return 5
  case 'bottomfish':return id==='anglerfish'?10:9
  case 'gadoids':case 'pelagic':case 'wrasse':case 'deepfish':
  case 'twilight':case 'cold':case 'silvers':return id==='rabbitfish'?20:1
  default:return crustMode(id)
 }
}

// A cached asset can already be in use inside the original reef. Keep its
// immutable vertex data but give this population separate GPU buffers, poses
// and visibility. Geometry disposal must leave the other renderer intact.
function instanceGeometry(source){
 const g=new T.BufferGeometry()
 const wrap=a=>new T.BufferAttribute(a.array,a.itemSize,a.normalized)
 if(source.index)g.setIndex(wrap(source.index))
 for(const [key,a] of Object.entries(source.attributes)){
  if(!a.isInstancedBufferAttribute)g.setAttribute(key,wrap(a))
 }
 g.userData=source.userData
 return g
}

const dynamic=(capacity,n)=>new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage)
function upload(a,n){
 a.clearUpdateRanges()
 a.addUpdateRange(0,n*a.itemSize)
 a.needsUpdate=true
}

function makeBatch(ctx,id,level,capacity,group){
 const model=asset(id,level),mode=motion(id,model.family),master=level==='master'
 const meshes=model.parts.map(part=>{
  const geometry=master?part.geometry:instanceGeometry(part.geometry)
  const m=ctx.water.material(mode,model.size,mode===4?part.material:null)
  m.defines.SWIMMERS=1
  if(mode===21&&part.name==='Quicksilver')m.defines.QUICKSILVER=1
  // Outside the old 100 m depth chart, projecting feet to its nearest edge
  // would pull legs off the terrain. A 1px fallback disables that projection,
  // leaving the stance fitted to the local bed by the crustacean simulation.
  if(mode>=11&&mode<=19)m.uniforms.dim=m.uniforms.pattern
  if(id==='harbour-seal'){
   // The air twin supplies the portion visible through Snell's window.
   m.fragmentShader=m.fragmentShader.replace('void main(){',waveGLSL+`
    void main(){
     if(P.y>weatherHeight(P.xz,clock,weatherWind))discard;
   `)
  }
  const privatePart={...part,geometry}
  if(id==='cod'||level==='high'||master||model.family==='octopus')diveSkin(id,privatePart,model.size,m,level)
  bindMotion(m,id,privatePart,model.size,level)
  if(m.defines.FISH_MOTION)geometry.setAttribute('gulp',dynamic(capacity,1))
  geometry.setAttribute('pose',dynamic(capacity,4))
  geometry.setAttribute('presence',dynamic(capacity,1))
  const mesh=new T.InstancedMesh(geometry,m,capacity)
  if(m.defines.CROWN_TISSUE)mesh.renderOrder=-1
  mesh.name='Coastal wildlife · '+id+' · '+level
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor=dynamic(capacity,3)
  mesh.frustumCulled=false
  mesh.count=0
  group.add(mesh)
  return mesh
 })
 return {meshes,order:[],capacity,master:master?model:null,glass:mode===4,n:0}
}

// Master assets are uncached and reserved for the one animal being followed.
function release(b){
 for(const mesh of b.meshes){
  mesh.removeFromParent()
  mesh.dispose()
  mesh.material.dispose()
  mesh.geometry.dispose()
 }
 for(const p of b.master?.parts??[]){
  p.material.map?.dispose()
  p.material.dispose()
 }
}

const farFirst=(a,b)=>a.viewZ-b.viewZ
function submit(b,clock){
 const {n,meshes,order}=b
 // The bells have no depth writes. Sort their live instances as a shoal
 // turns past the eye, using the same order for the arms and the bell.
 if(b.glass&&n>1){
  order.length=n
  order.sort(farFirst)
 }
 for(const mesh of meshes){
  mesh.count=n
  mesh.visible=n>0
  if(!n)continue
  const {pose,presence,gulp}=mesh.geometry.attributes
  for(let i=0;i<n;i++){
   const a=order[i],p=a.pose
   mesh.setMatrixAt(i,a.mat)
   pose.setXYZW(i,p[0],p[1],p[2],p[3])
   presence.setX(i,a.opacity)
   gulp?.setX(i,a.lastMeal==null?10:T.MathUtils.clamp(clock-a.lastMeal,0,10))
   const shade=1+(a.shade??0),tint=a.tint??0
   mesh.instanceColor.setXYZ(i,shade+tint,shade,shade-tint)
  }
  upload(mesh.instanceMatrix,n)
  upload(mesh.instanceColor,n)
  upload(pose,n)
  upload(presence,n)
  if(gulp)upload(gulp,n)
  // Three also sorts transparent draw calls by the batch centre. Its
  // cached sphere is otherwise left at the first frame's position.
  if(b.glass)mesh.computeBoundingSphere()
 }
}

function detail(a,d,near,focus){
 // Match the reef's frond-width detail budget even on tall plants.
 if(a.kind==='kelp'||a.kind==='wrack'||a.kind==='mercury'||a===focus)return detailFor(a,d,near,focus)
 // Approximate angular size in pixels at 1080p with hysteresis. Hold fine
 // gill movements on approach without drawing a whole distant shoal in high.
 const px=920*a.length/Math.max(.01,d)
 // Keep small shells down to a visible pixel at the requested distance.
 if(d>=10){
  const minPixels=a.small?(a.level ? .85 : 1.1):(a.level?2.8:3.6)
  return px<minPixels?null:'low'
 }
 if(near==='low')return 'low'
 const high=a.level==='high'||a.level==='master',medium=high||a.level==='medium'
 if(near==='high'&&(d<(high?1.95:1.8)||px>=(high?82:96)))return 'high'
 return d<(medium?3.1:2.8)||px>=(medium?30:37)?'medium':'low'
}

// The contact mask sees these small residents even outside the frustum.
// Keep its coverage separate from the visibility used by animal behaviour.
function caster(a){
 if(!a.small||!a.awake)return a
 const {id,kind,length,profile,awake,pos,mat}=a
 return a.bedContact={id,kind,length,profile,awake,pos,mat,absent:true,visibility:0}
}
function hide(a){
 a.level=null
 a.opacity=0
 if(a.bedContact)a.bedContact.absent=true
}

// A troll crab's outstretched legs span more than four carapace widths.
// Use the same six rest positions as the tracks in the mud. The marks
// share the animal's life state without becoming pickable residents.
function coastalContacts(terrain,items){
 let tips
 const crabs=[],casters=items.map(a=>{
  if(a.id!=='troll-crab')return caster(a)
  tips??=walkingTips(a.id,15)
  const feet=tips.map(()=>Object.assign(Object.create(a),{
   pos:new T.Vector3(),length:.18*a.length,absent:true
  }))
  const shell=Object.assign(Object.create(a),{length:1.46*a.length})
  crabs.push({a,feet,shell})
  return shell
 })
 for(const {feet} of crabs)casters.push(...feet)
 const map=contactMap({floor:terrain.height},casters,terrain.waterContacts)
 if(!crabs.length)return map
 function update(eye,clock){
  for(const {a,feet,shell} of crabs){
   const away=a.absent||a.dead||a.alive===false||eye.distanceToSquared(a.pos)>81
   shell.absent=away
   const phase=a.pose[0]/(2*Math.PI),weight=a.pose[1]
   for(let i=0;i<feet.length;i++){
    const foot=feet[i]
    foot.absent=away
    if(away)continue
    // Mirror crustSpindles' stance and lift. A raised tip casts a much
    // weaker mark, disappearing entirely when its owner leaves the bed.
    const tip=tips[i],cycle=phase+tip.offset+.28,p=cycle-Math.floor(cycle)
    const u=Math.max(0,(p-.56)/.44),lift=weight*(4*u*(1-u))**2
    const x=tip.x+a.size*weight*.32*(.28-p+u*u*(3-2*u))
    const z=tip.z+Math.sign(tip.z)*a.size*.023*lift
    foot.pos.set(x,.089*a.size*lift,z).applyMatrix4(a.mat)
    foot.visibility=(a.visibility??1)*(.72-.58*lift)
   }
  }
  map.update(eye,clock)
 }
 return {update,dispose:map.dispose}
}

export function render(ctx){
 const group=new T.Group(),items=[],counts=new Map(),batches=new Map()
 const mobile=[],cells=new Map(),nearby=[mobile]
 const clip=new T.Frustum(),view=new T.Matrix4(),sphere=new T.Sphere()
 const proxy=new T.Mesh(),hits=[]
 let visible=0,contacts,surfaceActor
 group.name='Coastal wildlife below the surface'
 ctx.subsea.add(group)

 function add(id,x,y,z,scale=1){
  const {family:kind,size,clearance}=asset(id,'low')
  const pos=new T.Vector3(x,y,z),mat=new T.Matrix4().makeScale(scale,scale,scale).setPosition(pos)
  const length=size*scale
  const plant=kind==='kelp'||kind==='wrack'
  const a={id,kind,size,length,clearance:clearance??0,scale,pos,mat,static:settled.has(kind),
   renderRange:rangeFor(id),small:false,bedContact:null,opacity:0,
   pose:[0,0,0,0],awake:!plant,coast:true,profile:profiles[id],visibility:1,level:null}
  const tentacles=id==='lions-mane'||id==='blue-jelly'
  a.radius=Math.max(.08,length*(tentacles?4.6:1.55))
  if(a.static){
   // A small algal fan or colony is detail. A full canopy is habitat,
   // and even the smallest swimming fish use their ordinary range.
   a.small=length<=(plant ? .5 : .30)
   const key=Math.floor(x/cellSize)+','+Math.floor(y/cellSize)+','+Math.floor(z/cellSize)
   let cell=cells.get(key)
   if(!cell)cells.set(key,cell={bounds:new T.Box3(),members:[],active:false,small:true})
   if(!a.small)cell.small=false
   cell.bounds.expandByPoint(pos)
   cell.members.push(a)
  }else mobile.push(a)
  items.push(a)
  counts.set(id,(counts.get(id)??0)+1)
  return a
 }

 function update({camera,near='high',clock,air,focus,fullRange=false,detailMeters=rockRange.initial}){
  if(!contacts&&ctx.terrain?.waterContacts){
   contacts=coastalContacts(ctx.terrain,items)
  }
  clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const eye=camera.position,sun=ctx.water.uniforms.sun.value
  const deep=fullRange&&ctx.deep?.contains(eye.x,eye.z)
  const cameraFrame=camera.matrixWorldInverse.elements,limit2=detailMeters**2
  for(const b of batches.values())b.n=0
  visible=0
  surfaceActor=null
  // Cull by anchor position, including depth. Clear a departed patch's
  // detail history once, even after a jump to a different entry point.
  nearby.length=1
  sphere.center.copy(eye)
  for(const cell of cells.values()){
   // A grazing urchin can move a few centimetres from its attachment.
   sphere.radius=(cell.small&&!focus?.small?detailMeters:rockRange.max)+.05
   if(fullRange||sphere.intersectsBox(cell.bounds)){
    nearby.push(cell.members)
    cell.active=true
   }else if(cell.active){
    for(const a of cell.members)hide(a)
    cell.active=false
   }
  }
  for(const list of nearby)for(const a of list){
   const r2=eye.distanceToSquared(a.pos)
   if(air&&a.airTwin&&a.airMesh?.visible)surfaceActor=a
   const small=a.small&&a!==focus
   const outside=fullRange?ctx.deep&&deep!==ctx.deep.contains(a.pos.x,a.pos.z):r2>=(small?limit2:a.renderRange**2)
   if(outside||a.absent||a.dead||a.alive===false||(air&&a.airTwin)){
    hide(a)
    continue
   }
   const fade=small&&!fullRange?1-T.MathUtils.smoothstep(r2,limit2*fadeStart2,limit2):1
   if(a.bedContact){
    a.bedContact.visibility=presenceAt(a,clock)*fade
    a.bedContact.absent=!(a.bedContact.visibility>0)
   }
   sphere.center.copy(a.pos)
   sphere.radius=a.radius
   if(a!==focus&&!clip.intersectsSphere(sphere)&&!(near!=='low'&&r2<121&&a.length>.075&&
    castsInto(clip,sphere,sun,a.awake?3.2:1.6*a.radius))){
    a.level=null
    continue
   }
   const d=Math.sqrt(r2)
   const level=a.level=detail(a,d,near,focus)??(fullRange?'low':null)
   if(!level)continue
   a.opacity=presenceAt(a,clock)*(fullRange?1:small?fade:1-T.MathUtils.smoothstep(d,.86*a.renderRange,a.renderRange))
   if(!(a.opacity>0))continue
   const wire=hasWireframe(a)
   const key=a.id+'/'+level+(wire?'/wire':'')
   let b=batches.get(key)
   const capacity=wire||level==='master'?1:counts.get(a.id)
   if(!b||b.capacity<capacity){
    if(b)release(b)
    batches.set(key,b=makeBatch(ctx,a.id,level,capacity,group))
    b.wire=wire
    if(wire)for(const mesh of b.meshes)mesh.material.wireframe=true
   }
   if(b.glass)a.viewZ=cameraFrame[2]*a.pos.x+cameraFrame[6]*a.pos.y+cameraFrame[10]*a.pos.z
   b.order[b.n++]=a
   visible++
  }
  contacts?.update(eye,clock)
  for(const [key,b] of batches){
   if(!b.n&&(b.master||b.wire)){
    release(b)
    batches.delete(key)
   }else submit(b,clock)
  }
 }

 function pick(ray,hit){
  let first,point,distance=Infinity
  // Keep the same guide target as the seal breaks the surface and its
  // dry mesh takes over. The two meshes have matching body transforms.
  if(surfaceActor){
   const a=surfaceActor
   proxy.matrixWorld.copy(a.mat)
   proxy.geometry=a.airMesh.geometry
   proxy.material=a.airMesh.material
   hits.length=0
   ray.intersectObject(proxy,false,hits)
   if(hits.length){
    distance=hits[0].distance
    first=a
    point=hits[0].point
   }
  }
  for(const b of batches.values())for(let i=0;i<b.n;i++){
   const a=b.order[i]
   if(a.opacity<.1||ray.ray.origin.distanceTo(a.pos)>distance+a.radius||
    ray.ray.distanceSqToPoint(a.pos)>a.radius*a.radius)continue
   proxy.matrixWorld.copy(a.mat)
   for(const mesh of b.meshes){
    proxy.geometry=mesh.geometry
    proxy.material=mesh.material
    hits.length=0
    ray.intersectObject(proxy,false,hits)
    if(hits.length&&hits[0].distance<distance){
     distance=hits[0].distance
     first=a
     point=hits[0].point
    }
   }
  }
  if(!first||ctx.habitat?.occluded?.(ray,distance))return
  hit?.copy(point)
  return first
 }

 function dispose(){
  contacts?.dispose()
  for(const b of batches.values())release(b)
  batches.clear()
  group.removeFromParent()
 }
 return {add,items,update,pick,get visible(){return visible},dispose}
}
