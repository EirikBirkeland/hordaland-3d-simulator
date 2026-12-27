import {castsInto} from './budget.js'
import {rockRange,fadeStart2} from './rock-range.js'
import * as T from '../../vendor/three/three.module.js'
import {random} from '../sites.js'
import {juvenile} from './flora/juvenile.js'
import {understory} from './flora/understory.js'
import {turf} from './flora/turf.js'
import {red} from './flora/red.js'
import {holdfast} from './flora/holdfast.js'
import {footprints} from './flora/patches.js'
import {veinsGLSL} from './flora/veins.js'
import {pigmentGLSL} from './flora/pigment.js'

export {floraGLSL} from './flora/motion.js'

export const floraFragmentGLSL=`
varying vec3 plantCoord,bladeSurface;
${pigmentGLSL}
${veinsGLSL}
vec3 colourPlant(vec3 base,vec3 P,inout vec3 n,vec3 d,float shallow,sampler2D field){
 vec4 bands=texture2D(field,plantCoord.xy*vec2(.94,.36));
 vec4 pore=texture2D(field,plantCoord.xy*vec2(2.7,1.8));
 vec3 tissue=plantPigment(base,plantCoord,bladeSurface,bands,pore);
 tissue=bladeVeins(tissue,P,n,bladeSurface,bands.r,pore.b);
 // Amber transmitted light at thin margins, strongest looking into the sun.
 float distal=smoothstep(.04,.75,plantCoord.z);
 float margin=smoothstep(.53,1.,abs(bladeSurface.x))*smoothstep(.02,.12,bladeSurface.z);
 float thin=clamp(.34+.44*distal+.29*margin+.34*(bands.r-.47),.22,1.);
 float back=max(0.,-dot(n,sun));
 float through=smoothstep(.32,1.,dot(d,sun));
 float edge=1.-clamp(-dot(d,n),0.,1.);
 float light=day*shallow*back*thin*(.37+1.22*through+.38*edge);
 return max(vec3(0.),tissue)*(1.+vec3(2.05,1.23,.48)*light);
}
`

const up=new T.Vector3(0,1,0)
const {smoothstep}=T.MathUtils

// Each seed is a reusable blade arrangement. Small patches taper back
// into the substratum as they leave the close inspection range.
function plantBatch(build,seed,size){
 const geometry=build(seed)
 const patches=new Map()
 let total=0
 let mesh
 function mount(group,water){
  mesh=new T.InstancedMesh(geometry,water.material(build===holdfast?0:3,size),total)
  mesh.name='Understory '+build.name
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  mesh.frustumCulled=false
  group.add(mesh)
 }
 function update(camera,frustum,limit){
  const attr=mesh.instanceMatrix
  let count=0
  const eye=camera.position,range=Math.sqrt(limit)
  for(const patch of patches.values()){
   if(patch.box.distanceToPoint(eye)>=range)continue
   for(const {matrix,bounds,fadeAt} of patch.shoots){
    const d2=camera.position.distanceToSquared(bounds.center)
    if(d2>=limit||!castsInto(frustum,bounds,mesh.material.uniforms.sun.value,bounds.radius*1.8))continue
    mesh.setMatrixAt(count,matrix)
    if(d2>fadeAt*limit){
     const fade=1-smoothstep(d2,fadeAt*limit,limit)
     const start=16*count
     for(let j=start;j<start+12;j++)attr.array[j]*=fade
    }
    count++
   }
  }
  mesh.visible=count>0
  mesh.count=count
  if(count){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,16*count)
   attr.needsUpdate=true
  }
 }
 function add(p,normal,scale,rand){
  const rot=new T.Quaternion().setFromUnitVectors(up,normal)
  rot.multiply(new T.Quaternion().setFromAxisAngle(up,rand()*2*Math.PI))
  const foot=p.clone().addScaledVector(normal,-Math.min(.005,size*.023)*scale)
  const matrix=new T.Matrix4().compose(foot,rot,new T.Vector3().setScalar(scale))
  const bounds=new T.Sphere(foot,size*scale*1.5)
  // Stagger the start of the fade slightly within a patch.
  // All placement is static. Reject a whole 8 m patch by distance before
  // doing the individual, sun-aware frustum tests on nearby plants.
  const key=[foot.x,foot.y,foot.z].map(x=>Math.floor(x/8)).join(',')
  if(!patches.has(key))patches.set(key,{box:new T.Box3(),shoots:[]})
  const patch=patches.get(key)
  patch.box.expandByPoint(foot)
  patch.shoots.push({matrix,bounds,fadeAt:fadeStart2+.08*(rand()-.5)})
  total++
  return true
 }
 return {mount,update,add}
}

// Sample actual triangle area on exposed upper faces. The collision
// envelope is deliberately too broad to use as a planting surface.
function faces(geometry,matrix,site,rand,plant,density){
 const pos=geometry.attributes.position,idx=geometry.index
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const p=new T.Vector3(),n=new T.Vector3()
 const vertex=(v,i)=>v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(matrix)
 const count=idx?.count??pos.count
 let occupied=false
 for(let j=0;j<count;j+=3){
  vertex(a,j)
  if(a.y< -23)continue
  vertex(b,j+1).sub(a)
  vertex(c,j+2).sub(a)
  n.crossVectors(b,c)
  const area=n.length()*.5
  if(n.y<.22*area||area<.00001)continue
  n.normalize()
  const sun=smoothstep(a.y,-22,-13)
  const samples=area*density*sun+rand()
  for(let i=1;i<=samples;i++){
   let u=rand(),v=rand()
   if(u+v>1){u=1-u;v=1-v}
   p.copy(a).addScaledVector(b,u).addScaledVector(c,v)
   if(p.y<=site.floor(p.x,p.z)+.018)continue
   if(plant(p,n,true))occupied=true
  }
 }
 return occupied
}

export function flora({site,group,rocks,water,ao,animals}){
 const rand=random(899247+site.index),fjord=site.index===1
 const batches=[]
 function pool(build,size,count){
  const forms=Array.from({length:count},()=>plantBatch(build,Math.floor(rand()*1e8),size))
  batches.push(...forms)
  return (p,n,s)=>forms[Math.floor(rand()*count)].add(p,n,s,rand)
 }
 const kelp=pool(juvenile,.65,3)
 const apron=pool(understory,.24,2)
 const fans=pool(red,.13,2)
 const felt=pool(turf,.07,2)
 const dir=new T.Vector3()
 function inGap(x,z){
  if(!fjord)return (Math.abs(x)<1.23&&z<5.8&&z>-.65)||(x+27)**2+(z-29)**2<2.15
  return (x-36)**2+(z+38)**2<1.7**2||(x-34.5)**2+(z+36.5)**2<.54**2
 }
 function plant(p,n,onRock){
  const {x,y,z}=p
  if(Math.abs(x)>49.9||Math.abs(z)>49.9||inGap(x,z))return
  const light=smoothstep(y,-18,-10)
  const patch=.5+.25*Math.cos(x*5+z*2.3)+.25*Math.sin(z*6.1-y)
  const scale=(.5+.77*rand())*(.79+.44*patch)
  const r=rand()
  const kind=y>-1.6?(r<.3?fans:felt):
   r<.055*light*n.y?kelp:r<.22*light*n.y?apron:r<.46||y< -18?fans:felt
  dir.copy(n).lerp(up,kind===kelp?.76:kind===apron?.4:.14).normalize()
  kind(p,dir,Math.min(scale,(-y-.09)/.81))
  if(!onRock)ao.shade(x,z,(kind===kelp?.38:kind===apron?.2:.12)*scale,.52)
  return true
 }
 const m=new T.Matrix4(),p=new T.Vector3(),foreground=[]
 // Keep the exact boulder face under the outermost visible plant root.
 function onStone(mesh,i,matrix,scatter,density){
  const hosts=mesh.userData.hasDetails??=new Uint8Array(mesh.count)
  if(faces(mesh.geometry,matrix,site,rand,scatter,density))hosts[i]=1
 }
 for(const mesh of group.children){
  if(mesh.userData.ledge)faces(mesh.geometry,m.identity(),site,rand,plant,mesh.name.includes('tidal')?10:4.5)
  else if(mesh.isInstancedMesh&&mesh.material.uniforms?.mode?.value===7){
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m)
    if(m.elements[13]< -23||m.getMaxScaleOnAxis()<.15)continue
    onStone(mesh,i,m,plant,fjord?8:4.9)
    p.setFromMatrixPosition(m)
    if(fjord&&(p.x-34)**2+(p.z+37.2)**2<.96)foreground.push([mesh,i,m.clone()])
   }
  }
 }
 // Scatter smaller plants in broken collars around established stipes.
 // Leave the larger, open sand patches between these colonies bare.
 const stones=footprints()
 for(const rock of rocks)if(rock.y> -19)stones.reserve(rock.x,rock.z,rock.r)
 for(const a of animals.items){
  if(a.kind!=='kelp'||a.size<1||a.pos.y< -16||(!fjord&&rand()>.46))continue
  const arc=rand()*2*Math.PI,count=2+5*rand()
  for(let i=0;i<count;i++){
   const angle=arc+i*.52,r=.13+rand()*.42
   const x=a.pos.x+Math.sin(angle)*r,z=a.pos.z+Math.cos(angle)*r
   if(stones.occupied(x,z))continue
   p.set(x,site.floor(x,z),z)
   plant(p,site.normal(x,z),false)
  }
 }
 // Keep the viewing gap between the two foreground stones clear, with
 // small colonies along the brighter crests and in their crevices.
 function fringe(p,n){
  const {x,y,z}=p
  if(inGap(x,z))return
  const colony=Math.sin(14*x+7*z)+Math.cos(18*z-11*y)
  if(colony<.35)return
  const kind=rand()<.23?fans:felt
  return kind(p,dir.copy(n).lerp(up,.23).normalize(),.53+rand()*.62)
 }
 for(const [mesh,i,matrix] of foreground)onStone(mesh,i,matrix,fringe,92)
 // Fit a spreading collar to the stipe's final transform, after geology
 // has moved buried plants and the rock gardens have been established.
 // The tidal specimens already have roots conformed to their own bed.
 const collar=pool(holdfast,.19,2)
 const rootScale={'forest-kelp':1,oarweed:.61,'sugar-kelp':.47,'winged-kelp':.56}
 for(const a of animals.items){
  if(a.tidal||!rootScale[a.id])continue
  dir.setFromMatrixColumn(a.mat,1).normalize()
  collar(a.pos,dir,a.scale*rootScale[a.id])
 }
 for(const batch of batches)batch.mount(group,water)
 const frustum=new T.Frustum(),previous=new T.Matrix4(),light=new T.Vector3()
 let lastRange
 return {update(camera,t,quality='high',detailMeters=rockRange.initial){
  m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const sun=water.uniforms.sun.value
  const range2=detailMeters**2
  if(lastRange===range2&&previous.equals(m)&&light.distanceToSquared(sun)<.0001)return
  lastRange=range2
  light.copy(sun)
  previous.copy(m)
  frustum.setFromProjectionMatrix(m)
  for(const batch of batches)batch.update(camera,frustum,range2)
 }}
}
