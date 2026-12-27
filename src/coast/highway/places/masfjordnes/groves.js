import * as T from '../../../../../vendor/three/three.module.js'
import {random} from '../../../../sites.js'
import {forestCover,patch} from '../../../terrain/horizon.js'
import {addBatch,forestMaterial,speciesIndex} from '../../../terrain/treeline.js'
import {nearTrees} from '../../forest.js'
import {alignment} from '../austfjord/alignment.js'
import {station} from './verge.js'

const {min,max,floor,sqrt}=Math
const {smoothstep:smooth}=T.MathUtils
const pigment=[0x394c36,0x526836,0x46563d].map(rgb=>new T.Color(rgb))
const tall=[10.9,7.6,7.9],spread=[.53,.85,.88]

// The outer stands reach 158 m from Fv570. Keep them off the continuation
// at Hope, allowing for 4 m between survey points and wider grouped crowns.
const continuation=alignment.slice(0,60)
function nearContinuation(x,z,outer){
 const [X,Z]=continuation[0]
 if((x-X)**2+(z-Z)**2>260**2)return false
 const radius=outer?20:11
 return continuation.some(([u,v])=>(x-u)**2+(z-v)**2<radius**2)
}

// The horizon progressively thins its canopy south of the island. Restore
// individual trunks beside the road and stagger clumps up the outer slopes.
export function groves(ctx,height,roads,cleared){
 const batches=[],point=new T.Vector3(),occupied=new Set()
 for(const road of roads){
  if(road.id!==441&&road.id!==442)continue
  const inland=road.id===441,r=random(71204+road.id)
  const from=inland?650:1170
  for(let start=from,end;start<road.length;start=end){
   // Combine short tails with the last full batch.
   end=road.length-start<525?road.length:start+420
   const batch={stems:[],branches:[],normals:[],colors:[],bounds:new T.Box3(),candidates:[]}
   function seed(s,offset,outer){
    // The eastern branch stays much closer to the original forest.
    const density=inland?smooth(s,from,2100):.36*smooth(s,from,1940)
    if(r()>=density)return
    const {x,z}=station(road,s,offset)
    if(outer&&r()<smooth(Math.abs(offset)+32*patch(.009*x,.009*z),61,146))return
    // Offsets can double back on themselves inside a hairpin. Allow for
    // the outer trunks of a clump where a second bend cuts into its edge.
    const cell=floor(x/3)+65536*floor(z/3)
    if(occupied.has(cell)||cleared(x,z)||inland&&nearContinuation(x,z,outer))return
    if(outer&&(cleared(x-9,z)||cleared(x+9,z)||cleared(x,z-9)||cleared(x,z+9)))return
    const y=height(x,z)
    if(y<2.7||y>630)return
    const dx=height(x-1.5,z)-height(x+1.5,z),dz=height(x,z-1.5)-height(x,z+1.5)
    const inv=1/sqrt(9+dx*dx+dz*dz),ny=3*inv
    if(ny<.7)return
    const cover=forestCover(x,y,z,ny)
    if(r()>=cover)return
    const type=speciesIndex(x,y,z,ny,r()),tint=pigment[type]
    const group=outer&&ny>.82
    const h=tall[type]*(.73+.63*r())*(.86+.16*cover)*(group?1.42:1.07)
    const w=min(31,h*spread[type]*(.86+.29*r())*(group?2.61:1))
    const light=1024*(.74+.62*r())*(1+.18*patch(.012*x+.006*y,.012*z))
    const warm=(r()-.5)*.32
    occupied.add(cell)
    batch.bounds.expandByPoint(point.set(x,y,z))
    if(!group)batch.candidates.push(batch.stems.length/4)
    batch.stems.push(x,y,z,h)
    batch.branches.push(4*type+floor(r()*4)+(group?12:0)+(r()<.5?24:0),8*w)
    batch.normals.push(dx*inv*127,ny*127,dz*inv*127)
    batch.colors.push(min(255,light*tint.r*(1+warm)),min(255,light*tint.g),light*tint.b*(1-warm))
   }
   for(const side of [-1,1]){
    for(let s=start;s<end;s+=5)for(let d=8;d<38;d+=5)
     seed(s+(.1+.8*r())*min(5,end-s),side*(d+.5+4*r()),false)
    if(inland)for(let s=start;s<end;s+=15)for(let d=38;d<143;d+=15)
     seed(s+r()*min(15,end-s),side*(d+r()*15),true)
   }
   if(batch.stems.length)batches.push(batch)
  }
 }
 if(!batches.length)return null
 const mat=ctx.coast.getObjectByName('Duesund · hillside forest')?.material??forestMaterial()
 const local=nearTrees(ctx)
 const stands=batches.map(batch=>{
  const stand=addBatch(ctx,mat,batch)
  stand.name='Masfjordnes · roadside woodland'
  local?.add(stand,batch.candidates)
  return stand
 })
 return {update(frame){
  const {camera,treeReach=Infinity,fullRange}=frame
  const {x,z}=camera.position,reach=min(treeReach,fullRange?Infinity:4250)
  mat.userData.treeReach.value=Number.isFinite(treeReach)?treeReach:0
  for(const stand of stands){
   const {min:a,max:b}=stand.geometry.boundingBox
   stand.visible=max(0,a.x-x,x-b.x)**2+max(0,a.z-z,z-b.z)**2<=reach*reach
  }
  local?.update(frame)
 }}
}
