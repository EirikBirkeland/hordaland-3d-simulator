import * as T from '../../../vendor/three/three.module.js'
import {habitat} from './habitat.js'
import {mesh} from './mesh.js'
import {pine} from './pine.js'
import {oak} from './oak.js'
import {verges} from './verges.js'
import {birch} from './birch.js'
import {spruce} from './spruce.js'
import {rowan} from './rowan.js'
import {juniper} from './juniper.js'
import {heather} from './heather.js'
import {fern} from './fern.js'
import {flowers} from './flowers.js'
import {grass} from './grass.js'
import {outcrop} from './outcrop.js'
import {boulder} from './boulder.js'
import {wrack} from './wrack.js'
import {kelp} from './kelp.js'
import {foliage,leafUV} from './foliage.js'
import {mirrorCamera} from '../water/mirror.js'

const ranges=[42,166,Infinity]
const treeLimit=500
const middle=distance=>110+1.4*distance
const stagger=.19
const maxTreeReach=[treeLimit,middle(treeLimit),Infinity].map(d=>d/Math.sqrt(1-stagger))
const settings={
  pine:[pine,ranges],birch:[birch,ranges],oak:[oak,ranges],rowan:[rowan,ranges],spruce:[spruce,ranges],
  juniper:[juniper,[29,92,218]],outcrop:[outcrop,[32,118,400]],
  boulder:[boulder,[21,55,122]],heather:[heather,[15,47]],grass:[grass,[14,82]],
  flowers:[flowers,[11,65]],fern:[fern,[15,42]],kelp:[kelp,[13,48]],wrack:[wrack,[13,40]]
}

function model(build,seed,lod) {
  const m=mesh()
  build(m,seed,lod)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(m.positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(m.colors,3))
  g.computeVertexNormals()
  if ([pine,birch,oak,spruce,rowan,juniper].includes(build)) leafUV(g,m)
  return g
}

const tile=24

export function green(ctx,plant) {
  const leaves=foliage()
  const rock=ctx.terrain.stone || new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const wet=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:25})
  const pool=ctx.water.material(3,1.45)
  const submerged=ctx.water.material(0)
  const floating=ctx.water.material(3,.43)
  for (const m of [submerged,floating]) {
    if (m.isShaderMaterial) m.fragmentShader=m.fragmentShader.replace('void main(){','void main(){\n if(P.y>.025)discard;')
  }

  const records=new Map(),tiles=new Map()
  function add(name,variant,matrix) {
    const a=matrix.elements
    const key=name+variant
    if (!records.has(key)) records.set(key,{name,variant,cells:new Map()})
    const cells=records.get(key).cells
    const i=Math.floor(a[12]/tile),j=Math.floor(a[14]/tile),id=i+j*65536
    let cell=tiles.get(id)
    if (!cell) {
      cell={x:(i+.5)*tile,z:(j+.5)*tile,min:a[13],max:a[13]}
      tiles.set(id,cell)
    }
    cell.min=Math.min(cell.min,a[13])
    cell.max=Math.max(cell.max,a[13])
    if (!cells.has(id)) cells.set(id,{cell,data:[]})
    const list=cells.get(id).data
    for(let k=0;k<16;k++) list.push(a[k])
  }
  const isClear=habitat(ctx,add)
  rock.userData.finishTreeShade?.()
  verges(ctx,add)
  plant?.(add)
  // Use one volume per patch for every species and detail level. Include
  // the upper branches, wind motion and a margin around the outer crowns.
  for(const c of tiles.values()) {
    const center=new T.Vector3(c.x,(c.min+c.max)*.5+9,c.z)
    c.radius=Math.hypot(tile*Math.SQRT1_2+8,(c.max-c.min)*.5+12)
    c.bounds=new T.Sphere(center,c.radius)
  }
  const batches=[]
  for (const {name,variant,cells} of records.values()) {
    const [build,distances]=settings[name]
    const intertidal=name==='boulder'||name==='wrack'
    const sea=name==='kelp'
    const material=sea?pool:name==='wrack'?wet:name==='outcrop'||name==='boulder'?rock:
      name==='pine'||name==='spruce'||name==='juniper'?leaves.needles:distances===ranges?leaves.tree:leaves.small
    const regions=Array.from(cells.values())
    for(const c of regions) c.data=new Float32Array(c.data)
    const counts=regions.map(c=>c.data.length/16).sort((a,b)=>b-a)
    const levels=distances.map((distance,lod)=>{
      // Upper bound from the most densely populated tiles covering a
      // diameter. Never allocate a near copy of an entire distant forest.
      const reach=lod===distances.length-1?Infinity:distances===ranges?maxTreeReach[lod]:distance
      const capacity=counts.slice(0,(Math.ceil(reach*2/tile)+2)**2).reduce((a,b)=>a+b,0)
      const geometry=model(build,5381+variant,lod)
      function make(parent,mat) {
        const node=new T.InstancedMesh(geometry,mat,capacity)
        node.name='Duesund · '+name+' '+variant+'/'+lod
        node.instanceMatrix.setUsage(T.DynamicDrawUsage)
        node.frustumCulled=false
        node.count=0
        node.visible=false
        node.castShadow=parent===ctx.coast && lod<2 && distances.length===3
        node.receiveShadow=parent===ctx.coast
        parent.add(node)
        return node
      }
      const node=make(sea?ctx.subsea:ctx.coast,material)
      const twin=intertidal?make(ctx.subsea,name==='wrack'?floating:submerged):null
      if (twin) twin.userData.submergedOnly=true
      const level={distance,lod,node,twin}
      if (distances===ranges && node.castShadow) {
        // Only the leading instances intersect the local sun map. Both
        // the regular view and the mirror still receive the entire stand.
        node.onBeforeShadow=()=>{node.count=level.casters}
        node.onAfterShadow=()=>{node.count=level.count}
      }
      return level
    })
    batches.push({levels,regions,tree:distances===ranges,limit:distances.at(-1)})
  }

  const previous=new T.Vector3(Infinity,0,0),heading=new T.Quaternion()
  const view=new T.Frustum(),reflection=new T.Frustum(),vp=new T.Matrix4()
  const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4()
  let lastAir,lastScale,lastFull,lastDistance,lastRange,lastReach
  function update({camera,air,near,clock,weather,fullRange=false,treeDistance=200,treeReach=Infinity,shadowRange=192}) {
    leaves.update(clock,weather)
    const p=camera.position
    const factor=air?(near==='high'?1:near==='medium'?.79:.58):.66
    const distance=T.MathUtils.clamp(treeDistance,40,treeLimit)
    if(lastReach===treeReach&&lastFull===fullRange&&lastAir===air&&lastScale===factor&&lastDistance===distance&&lastRange===shadowRange&&
       previous.distanceToSquared(p)<.56&&Math.abs(camera.quaternion.dot(heading))>.99995&&
       projection.equals(camera.projectionMatrix))return
    heading.copy(camera.quaternion)
    projection.copy(camera.projectionMatrix)
    previous.copy(p)
    lastAir=air
    lastFull=fullRange
    lastScale=factor
    lastReach=treeReach
    lastDistance=distance
    lastRange=shadowRange
    const casterReach=(Math.hypot(shadowRange*.7072,Math.max(180,.8*shadowRange))+tile+3)**2
    const airTrees=[distance,middle(distance),Infinity]
    if(air){
      mirrorCamera(camera,mirror,vp)
      reflection.setFromProjectionMatrix(vp)
      view.setFromProjectionMatrix(vp.multiplyMatrices(projection,camera.matrixWorldInverse))
    }
    for(const c of tiles.values()){
      c.dist=(c.x-p.x)**2+(c.z-p.z)**2
      // Leave room for a small camera turn between updates. The mirror
      // sees a wider arc, including some slopes hidden from the eye.
      c.caster=c.dist<casterReach
      if(air)c.bounds.radius=c.radius+.021*Math.sqrt(c.dist+(c.bounds.center.y+p.y)**2)
      c.visible=!air||view.intersectsSphere(c.bounds)||reflection.intersectsSphere(c.bounds)
      // A crown outside the frame can throw a long shadow into it.
      if(!c.visible && c.caster){
        c.bounds.radius+=42
        c.visible=view.intersectsSphere(c.bounds)||reflection.intersectsSphere(c.bounds)
      }
    }

    for (const {levels,regions,tree,limit} of batches) {
      for(const l of levels){
        l.count=l.casters=0
        l.radius2=fullRange&&l===levels.at(-1)?Infinity:(air && tree?airTrees[l.lod]:factor*l.distance)**2
        l.live=l.twin&&!air?l.twin:l.node
        if (l.twin) l.twin.visible=l.node.visible=false
      }
      // The refracted cone above a diver intersects only the nearby coast.
      const reach=tree&&air?(treeReach+tile)**2:fullRange?Infinity:(Math.min(air?Infinity:235,limit*factor)+tile)**2
      for (const c of regions) {
        if (!c.cell.visible || c.cell.dist>reach) continue
        const data=c.data
        for(let k=0;k<data.length;k+=16) {
          // Switch individual trees over a band beyond the selected
          // distance. Nearby pines may all lean in the same direction.
          let d=(data[k+12]-p.x)**2+(data[k+13]-p.y)**2+(data[k+14]-p.z)**2
          if(air&&tree){
            if(d>treeReach*treeReach)continue
            const t=data[k+12]*.773+data[k+14]*.301
            d*=1-stagger*(t-Math.floor(t))
          }else d*=1+.17*Math.abs(data[k])
          const l=d<levels[0].radius2?levels[0]:d<levels[1].radius2?levels[1]:levels[2]
          if (!l || d>=l.radius2) continue
          const dst=l.live.instanceMatrix.array
          let j=l.count++*16
          if(tree && l.node.castShadow && c.cell.caster){
            const first=l.casters++*16
            if(j!==first) dst.copyWithin(j,first,first+16)
            j=first
          }
          for(let t=0;t<16;t++) dst[j+t]=data[k+t]
          // Let the tips of the smaller plants recede into the turf.
          if (limit<Infinity && l===levels.at(-1) && d>.71*l.radius2) {
            const fade=Math.max(.01,1-T.MathUtils.smoothstep(d/l.radius2,.71,1))
            for(let t=0;t<12;t++) dst[j+t]*=fade
          }
        }
      }
      for(const {live,count} of levels) {
        live.count=count
        live.visible=count!==0
        if(!count)continue
        const attr=live.instanceMatrix
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,count*16)
        attr.needsUpdate=true
      }
    }
  }
  return {update,isClear}
}
