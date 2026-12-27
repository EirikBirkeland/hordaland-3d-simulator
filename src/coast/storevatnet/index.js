import * as T from '../../../vendor/three/three.module.js'
import {basin} from './basin.js'
import {optics} from './optics.js'
import {canopy} from './canopy.js'
import {humus} from './humus.js'
import {outcrops} from './outcrops.js'
import {understory} from './understory.js'
import {deadwood} from './deadwood.js'
import {woodpecker} from './woodpecker.js'
import {lakebed} from './bed-material.js'
import {substrate} from './substrate.js'
import {macrophytes} from './macrophytes.js'
import {sedges} from './sedges.js'
import {benthos} from './benthos.js'
import {motes} from './motes.js'
import {insects} from './insects.js'
import {otter} from './otter.js'
import {trout} from './trout.js'
import {pike} from './pike.js'
import {dipper} from './dipper.js'
import {sandpiper} from './sandpiper.js'
import {deer} from './deer.js'

const {max,min,hypot,exp}=Math
function near({x,z}){return x>15400&&x<17100&&z> -4300&&z< -3000}

export function storevatnet(ctx){
 const root=new T.Group()
 root.name='Storevatnet · woodland and freshwater habitats'
 ctx.coast.add(root)
 const rises=ctx.lakeSurface.material.uniforms.rises.value
 let cursor=0
 function ripple(x,z,strength=1){
  rises[cursor].set(x,z,ctx.water.uniforms.clock.value,strength)
  cursor=(cursor+1)%rises.length
 }
 const lake={...basin(ctx.highway),root,ripple,trees:[],island:{x:16434,z:-3588},entry:{x:15803,z:-3332}}
 const {height,level,inside,onIsland}=lake
 const lens=optics(ctx,level)
 const trees=canopy(lake),floor=humus(lake),rocks=outcrops(lake),wood=deadwood(lake)
 lake.snags=wood.snags
 // Order matters. Place benthic cover before animals, then surface prey
 // and the hunting otter before the trout choose a course.
 const brook=dipper(lake),shoal=trout(lake)
 lake.pike=pike(lake,shoal.fish)
 const parts=[trees,floor,rocks,understory(lake),wood,woodpecker(lake),lakebed(lake),
  substrate(lake),macrophytes(lake),sedges(lake),benthos(lake),motes(lake),
  insects(lake),otter(lake),lake.pike,shoal,brook,sandpiper(lake),deer(lake)].filter(Boolean)
 // Resolve watch points from the actual chosen snag and perch. A change
 // to tree spacing or shoreline height should never leave an empty view.
 function lookout(spot){
  if(spot.id==='storevatnet-pike')return lake.pike?.lookout(spot)??spot
  const snag=lake.snags[0]??lake.trees.find(tree=>tree.r>.1),bird=spot.id==='storevatnet-snag'
  const target=bird?snag:spot.id==='storevatnet-dipper'?brook.perch:null
  if(!target)return spot
  const dx=bird?.4:-1.06,dz=bird?1.83:-.64
  const x=target.x+dx,z=target.z+dz
  const y=bird?max(height(x,z),rocks.floor(x,z))+1.65:max(level+.46,height(x,z)+.3)
  return {...spot,x,y,z,heading:Math.atan2(-dx,dz)*180/Math.PI,
   tilt:Math.atan2(target.y+(bird?1.8:.08)-y,hypot(dx,dz))*180/Math.PI}
 }
 function under(p){return p.y<level&&inside(p.x,p.z)}
 function constrain(p,old,dt,{diving,ascend,descend,clearance}){
  const eye=1.65
  if(onIsland(p.x,p.z)&&p.y<height(p.x,p.z)+12){
   for(const t of lake.trees){
    const dx=p.x-t.x,dz=p.z-t.z,d=hypot(dx,dz),r=t.r+.17
    if(d>=r||d<.0001)continue
    p.x=t.x+dx*r/d;p.z=t.z+dz*r/d
   }
  }
  const wet=inside(p.x,p.z),road=wet?null:ctx.motorcycle.surface(p.x,p.z,old.y-eye)
  const bed=max(road?.y??height(p.x,p.z),rocks.floor(p.x,p.z),lake.rockTop?.(p.x,p.z)??-Infinity)
  const standing=bed+eye
  if(!wet||bed>=level){
   p.y=diving?standing:max(standing,p.y)
  }else if(!diving){
   p.y=max(p.y,bed+clearance)
  }else if(descend||old.y<level){
   // Close to shore, rise naturally out of the water as the bottom rises.
   const lift=T.MathUtils.smoothstep(bed,level-1.4,level)
   p.y=max(p.y,bed+clearance+lift*(eye-clearance))
   if(ascend)p.y=min(max(standing,level+.34),p.y)
  }else{
   const target=max(standing,level+.24)
   p.y=max(target,old.y-min(dt*7,(old.y-target)*(1-exp(-12*dt))))
  }
  return p
 }
 function update(frame){
  const {x,z}=frame.camera.position
  root.visible=frame.fullRange||(x-16270)**2+(z+3620)**2<2250**2
  if(!root.visible)return
  for(const part of parts)part.update(frame)
 }
 function dispose(){
  lens.dispose()
  for(const part of parts)part.dispose?.()
 }
 return {near,under,level,lookout,constrain,update,render:lens.render,dispose}
}
