import {rockRange} from './fjord/rock-range.js'
import {shingle} from './fjord/geology/drift.js'
import {rockBudget} from './fjord/budget.js'
import {geology} from './fjord/geology.js'
import {flora} from './fjord/flora.js'
import {kelpPatches} from './fjord/flora/patches.js'
import {colonies} from './fjord/colonies.js'
import {gneiss} from './fjord/gneiss.js'
import * as T from '../vendor/three/three.module.js'
import {random,imageUrl} from './sites.js'
const {abs,sin,cos,exp,min,max,hypot,PI}=Math
const up=new T.Vector3(0,1,0)
export function anchor(site,x,z,yaw,scale=1,offset=0,align=true){
 const n=align?site.normal(x,z):up,rot=new T.Quaternion().setFromUnitVectors(up,n)
 rot.multiply(new T.Quaternion().setFromAxisAngle(up,yaw))
 const pos=new T.Vector3(x,site.floor(x,z),z).addScaledVector(n,offset)
 return new T.Matrix4().compose(pos,rot,new T.Vector3().setScalar(scale))
}
export function buildTerrain(site){
 const {rows,cols,depths}=site.data
 const g=new T.BufferGeometry(),pos=[],idx=[],rgb=[]
 // Narrow skirt continues the final mapped heights into the water haze.
 const row=cols+2
 for(let j=-1;j<=rows;j++)for(let i=-1;i<=cols;i++){
  const x=i<0?-140:i===cols?140:(i/(cols-1)-.5)*100
  const z=j<0?-140:j===rows?140:(j/(rows-1)-.5)*100
  pos.push(x,(i<0||j<0||i===cols||j===rows?site.floor(x,z)-5:-depths[i+j*cols]),z)
  rgb.push(1,1,1)
  const n=(j+1)*row+i+1
  // An expanded Duesund has real terrain stitched to these boundary
  // vertices. Only isolated dive squares need the old hidden skirt.
  const inside=i>=0&&i<cols-1&&j>=0&&j<rows-1
  if(i<cols&&j<rows&&(!site.extended||inside))idx.push(n,n+row,n+1,n+1,n+row,n+row+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function occlusion(site){
 // Pack chart depth beside the static occlusion mask at 1/160 m per step.
 // The alpha channel follows the skirts of larger rocks. Sampling this atlas
 // lets the sand colour extend around and partway up real rock geometry.
 const n=1024,a=new Uint8Array(4*n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=4*(j*n+i),depth=Math.min(65535,Math.round(-160*site.floor((i+.5)*100/n-50,(j+.5)*100/n-50)))
  a[k]=255;a[k+1]=depth>>8;a[k+2]=depth&255
 }
 function shade(x,z,r,d,rock=false){
  let i=(x/100+.5)*n,j=(z/100+.5)*n;r*=n/100
  for(let y=max(0,(j-r)|0);y<=min(n-1,j+r);y++)for(let b=max(0,(i-r)|0);b<=min(n-1,i+r);b++){
   const t=max(0,1-((y+.5-j)**2+(b+.5-i)**2)/(r*r)),k=4*(y*n+b)
   a[k]=max(44,a[k]*(1-d*t*t))
   if(rock)a[k+3]=max(a[k+3],255*t*t)
  }
 }
 const tex=new T.DataTexture(a,n,n)
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return {shade,tex}
}
export async function reef(site,water,animals){
 const group=new T.Group(),{index,floor,normal}=site
 const coast=index<2,deep=index===2,survey=index===3
 const rand=random(216+index),pick=a=>a[Math.floor(rand()*a.length)]
 const ao=occlusion(site),u=water.uniforms
 u.dim.value=ao.tex
 group.add(new T.Mesh(buildTerrain(site),water.material(6)))
 u.photographic.value=survey?1:0
 let image
 if(survey){
  image=await new T.TextureLoader().loadAsync(imageUrl('public/data/hola.png'))
  image.colorSpace=T.SRGBColorSpace;image.anisotropy=4;u.photo.value=image
 }
 const stones=Array.from({length:8},()=>[])
 const objects=[],rocks=[]
 function rock(x,z,r,h=r*.68){
  const s=.56+.46*rand(),y=floor(x,z)
  const i=r<.14?6+(rand()>.5?1:0):Math.floor(rand()*6)
  const rot=new T.Quaternion().setFromEuler(new T.Euler(rand()*.43,rand()*6,rand()*.32))
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),rot,new T.Vector3(r,h,r*s))
  stones[i].push(m)
  if(r>.14)rocks.push({x,z,y,r,h})
  ao.shade(x,z,1.55*r,.9,r>.14);ao.shade(x-h*.4,z+h*.36,r*2.3,.46)
 }
 function rooted(id,x,z,s=1,yaw=rand()*PI*2){
  if(index===1&&['oarweed','forest-kelp','sugar-kelp','eelgrass'].includes(id)&&hypot(x-36,z+38)<2.27)return
  // Leave the lobster's tail clear of the red algae beside the Duesund ledge.
  if(index===1&&id==='dulse'&&hypot(x-34.5,z+36.5)<.45)x-=.42
  const mat=anchor(site,x,z,yaw,s,0,true)
  const a=animals.add(id,mat)
  ao.shade(x,z,.15+a.size*s*.47,.64)
  if(a.kind==='kelp')ao.shade(x-.23*s,z+.42*s,s*1.2,.45)
  if(a.kind==='kelp'||a.kind==='wrack'){
   const sun=sin(x*1.2+z*.3)+cos(z*1.5+x*.9)
   a.shade=.12+.13*sun+.09*sin(z*71+x*57)
   a.tint=.12*sin(x*12+z*15)
  }
  objects.push(a)
 }
 const nearStart=(x,z)=>index===0&&abs(x)<1.2&&z<5.8&&z>-.65 || index===2&&abs(x)<1.5&&z>7&&z<13
 for(let j=0;j<(survey?118:deep?520:680);j++){
  let x=rand()*99-49.5,z=rand()*99-49.5
  const r=.15+rand()**2*(coast?1.65:deep?1.7:.16)
  if(nearStart(x,z)||deep&&hypot(x,z)>24&&rand()>.15)continue
  if(survey&&abs(z-.27*x+11)<7)continue
  rock(x,z,r)
  for(let k=0;k<6;k++){
   let a=rand()*6.28,b=r*(.7+rand())
   rock(x+sin(a)*b,z+cos(a)*b,r*(.05+.35*rand()))
  }
 }
 for(let i=0;i<(survey?1250:4400);i++)rock(rand()*99-49.5,rand()*99-49.5,.012+rand()**3*.095)
 if(index===0){
  for(let [x,z,s,h] of [[-2.2,3.6,.97,.96],[2.4,2.05,1.35,1.58],[3.85,3,1.1,.83],[-3,1.1,1.65,1.04],[-.8,1.4,.63,.46],[1.44,3.29,.48,.57],[-1.16,3.72,.44,.34],[.9,2.62,.31,.26],[-1.9,2.41,.61,.54]])rock(x,z,s,h)
  for(let [x,z,s] of [[-1.99,3.76,1.05],[-1.4,3.57,.89],[2.09,3.18,1.13],[2.69,3.4,1.3],[2,1.14,1.3],[-2.74,2.18,1.5],[-3.51,2.66,1.6],[-1.76,1.03,1.18]])rooted('sugar-kelp',x,z,s)
  for(let i=0;i<36;i++)rooted(pick(['oarweed','sugar-kelp','dulse']), (rand()>.5?-1:1)*(1.55+rand()*3.6),rand()*5-1,rand()*.76+.65)
  for(let i=0;i<24;i++)rooted(pick(['dulse','eelgrass','plumose','dead-mans-fingers']),(rand()>.5?-1:1)*(.96+rand()*.98),rand()*2.02+1.9,.75+rand()*.71)
  for(let [id,x,z] of [['starfish',-.58,3.46],['edible-crab',.27,3.29],['lobster',1,2.52],['shore-crab',-.86,3.12],['mussel',.81,3.3],['green-urchin',.95,3.52],['scallop',.68,3.61],['hermit-crab',-.19,3.74]])rooted(id,x,z,1.12,4)
 }
 if(deep){
  for(let i=0;i<54;i++){
   let x=rand()*9-4.5,z=rand()*7+5
   if(nearStart(x,z))continue
   rock(x,z,rand()*.78+.16)
  }
 }
 // Spawn patches in coherent clusters instead of evenly sprinkling each species.
 for(let i=0;i<(coast?650:deep?200:75);i++){
  let x=rand()*97-48.5,z=rand()*97-48.5,depth=-floor(x,z),slope=normal(x,z).y
  if(nearStart(x,z))continue
  if(depth<14&&slope>.5){
   const plant=pick(depth<7&&slope>.96?['eelgrass','eelgrass','oarweed',null,'sugar-kelp']:['oarweed','forest-kelp','sugar-kelp','dulse','dulse'])
   if(plant)for(let k=0;k<(index?12:4);k++){
    let a=x+rand()*2.5-1.25,b=z+rand()*2.5-1.25
    if(!nearStart(a,b))rooted(plant,a,b,.45+rand()*.76)
   }
  }
  const pool=depth>115?['sea-cucumber','sea-cucumber','northern-shrimp','troll-crab','plumose','reef-coral','langoustine']:
   slope<.75?['plumose','dead-mans-fingers','edible-urchin','sunstar','plumose']:
   depth>28?['sea-cucumber','sunstar','edible-urchin','langoustine','troll-crab','scallop']:
   ['shore-crab','mussel','mussel','hermit-crab','starfish','edible-urchin','green-urchin','lobster','edible-crab','plumose','dead-mans-fingers','scallop','sunstar']
  let id=pick(pool)
  if(id==='troll-crab'&&depth<70)id='langoustine'
  if(id==='northern-shrimp'||id==='langoustine'&&slope<.8||survey&&id==='reef-coral')continue
  for(let k=0;k<(id==='mussel'||id==='plumose'||id==='reef-coral'?4:1);k++)rooted(id,x+rand()*.53,z+rand()*.53,.69+rand()*.68)
 }
 if(index===1)for(let i=0;i<100;i++){
  const x=35+rand()*8-4,z=-38+rand()*7-3
  if(floor(x,z)>-16&&hypot(x-36,z+38)>1.45)rooted(pick(['sugar-kelp','forest-kelp','dulse','oarweed','plumose']),x,z,.52+rand()*.7)
 }
 if(deep)for(let i=0;i<65;i++){
  let x=(.61+rand()*3)*(rand()>.5?-1:1)
  rooted(pick(['plumose','reef-coral','sea-cucumber','troll-crab','langoustine']),x,rand()*5+6,.79+rand()*.85)
 }
 // Local invertebrate communities and encrusting species. Skip the
 // intertidal taxa in the atlas when the square contains no tide line.
 const pools=[
  ['dahlia-anemone','horse-mussel','flat-oyster','brittle-star','sea-lemon','harbour-crab','long-clawed-porcelain-crab','brown-shrimp','striped-shrimp','rockpool-prawn','common-whelk','great-spider-crab','long-legged-spider-crab','toad-crab','spiny-squat-lobster','rough-barnacle','spiny-starfish','red-cushion-star','seven-armed-starfish','prideaux-hermit-crab','irish-moss'],
  ['dahlia-anemone','cup-coral','feather-star','brittle-star','great-spider-crab','spiny-squat-lobster','striped-shrimp','rugose-squat-lobster','rough-barnacle','horse-mussel','red-cushion-star','seven-armed-starfish'],
  ['feather-star','rugose-squat-lobster','brittle-star','sea-cucumber'],
  ['feather-star','brittle-star','plumose']
 ]
 for(let j=0;j<(index<2?8:3);j++)for(const id of pools[index]){
  const x=rand()*78-39,z=rand()*72-36
  if(nearStart(x,z))continue
  if(index===1&&id==='spiny-squat-lobster'&&floor(x,z)<-40)continue
  rooted(id,x,z,.78+rand()*.37)
 }
 if(index===0){
  for(const [id,x,z] of [['dahlia-anemone',-.98,3.24],['sea-lemon',.35,3.65],['irish-moss',.49,3.28],['curled-octopus',-.53,2.88],['great-spider-crab',.62,3.51]])rooted(id,x,z)
 }
 // A loose stand on the submerged north-west shoulder of the tidal rock.
 if(index===1)for(const [x,z,s,yaw] of [
  [36.7,-47.3,1.07,1.2],[36.12,-47.64,.84,.81],[36.26,-46.86,.94,2.3],
  [35.76,-46.5,.68,.34],[36.53,-48.11,1.14,1.7],[37.2,-48.39,.93,1.47]
 ])rooted('winged-kelp',x,z,s,yaw)
 const rockMat=water.material(7)
 stones.forEach((ls,i)=>{
  if(!ls.length)return
  const m=new T.InstancedMesh(gneiss(i,2,coast),rockMat,ls.length)
  m.userData.stone=i
  ls.forEach((mat,j)=>m.setMatrixAt(j,mat));group.add(m)
 })
 const props={site,group,rocks,water,ao,animals}
 const ledges=coast?geology(props):null
 if(coast)kelpPatches(props,rooted,ledges.bed)
 const growth=coast?colonies(props):null
 const garden=coast?flora(props):null
 const updateRocks=rockBudget(group,rockMat,coast)
 const shale=survey?null:shingle(site,group,water.material(0))
 function update(camera,t,quality,diver=null,detailMeters=rockRange.initial){
  shale?.(camera,quality,t)
  updateRocks(camera,detailMeters)
  ledges?.update(camera,t,detailMeters)
  growth?.update(camera,t,quality,diver,detailMeters)
  garden?.update(camera,t,quality,detailMeters)
 }
 // A short neighborhood lookup keeps clearance tests cheap for schools.
 const bins=new Map(),key=(i,j)=>i*1024+j
 for(const rock of rocks){
  const extent=rock.r*1.18
  for(let i=Math.floor((rock.x-extent)/3);i<=Math.floor((rock.x+extent)/3);i++)
   for(let j=Math.floor((rock.z-extent)/3);j<=Math.floor((rock.z+extent)/3);j++){
    const k=key(i,j)
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(rock)
   }
 }
 const empty=[]
 function bed(x,z,base=ledges){
  let y=max(floor(x,z),base?.bed(x,z)??-Infinity)
  for(const r of bins.get(key(Math.floor(x/3),Math.floor(z/3)))||empty){
   if(abs(x-r.x)>r.r*1.18||abs(z-r.z)>r.r*1.18)continue
   const q=((x-r.x)**2+(z-r.z)**2)/(r.r*1.18)**2
   if(q<1)y=max(y,r.y+r.h*1.08*Math.sqrt(1-q))
  }
  return y
 }
 const caverns=group.userData.caverns
 // Surface-dwelling animals travel on the roof. A swimmer can pass beneath it.
 const swimBed=caverns?(x,z)=>bed(x,z,caverns):bed
 return {group,bed,swimBed,caverns,rocks,update,nudge:shale?.nudge,creviceSpots:growth?.spots,dispose(){
  group.traverse(m=>{m.geometry?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()})
  image?.dispose();ao.tex.dispose()
 }}
}
