import * as T from '../../../vendor/three/three.module.js'
import {waveLevel} from '../water/waves.js'
import {coastalShadowReceiver} from '../sky/shadows.js'
import {Builder} from './build.js'

const {cos,sin}=Math
export function world(x,z,yaw,dx,dz){
 return [x+cos(yaw)*dx+sin(yaw)*dz,z+cos(yaw)*dz-sin(yaw)*dx]
}

// Project deck and obstacle centres from their fixed offsets, using exactly
// the same heading as the meshes. The nav grid retains these objects by ref.
export function steer(ship,{x,z,yaw,speed}){
 const c=cos(yaw),s=sin(yaw)
 ship.x=x;ship.z=z;ship.yaw=yaw;ship.speed=speed
 ship.cos=c;ship.sin=s
 ship.main.position.x=x
 ship.main.position.z=z
 ship.main.rotation.y=yaw
 if(ship.dive){
  ship.dive.position.copy(ship.main.position)
  ship.dive.quaternion.copy(ship.main.quaternion)
 }
 for(const {item,dx,dz} of ship.contacts){
  item.x=x+c*dx+s*dz
  item.z=z+c*dz-s*dx
  item.yaw=yaw
 }
}

// A travelling fold growing from a fixed hoist. Move coincident vertices
// together across colour seams and apply the inverse shear to the normals.
function fabric(mesh,{start,end,axis}){
 const {position,normal}=mesh.geometry.attributes
 const base=position.array.slice(start,end),n=normal.array.slice(start,end),side=2-axis
 let low=Infinity,high=-Infinity
 for(let j=axis;j<base.length;j+=3){
  low=Math.min(low,base[j])
  high=Math.max(high,base[j])
 }
 const length=high-low
 const buffers=[position,normal]
 for(const buf of buffers)buf.setUsage(T.DynamicDrawUsage)
 return (clock,wind)=>{
  const speed=length<.5 ? 8 : 5
  const phase=speed*clock+.7*sin(1.4*clock)+mesh.position.x
  const gain=.055+wind*.078
  for(let j=0;j<base.length;j+=3){
   const t=(base[j+axis]-low)/length
   const angle=9*t-phase
   position.array[start+j+side]=base[j+side]+length*t*gain*sin(angle)
   normal.array[start+j+axis]=n[j+axis]-n[j+side]*gain*(sin(angle)+9*t*cos(angle))
  }
  for(const buf of buffers){
   buf.clearUpdateRanges()
   buf.addUpdateRange(start,end-start)
   buf.needsUpdate=true
  }
 }
}

export function yard(ctx){
 const enamel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
  specular:0x212528,shininess:38})
 enamel.onBeforeCompile=coastalShadowReceiver
 const submerged=ctx.water.material(0)
 const moving=[],lines=[],passes=[]
 function install(label,b,x,z,yaw,range=500,motion=0,wet=false){
  function batch(geometry,dive){
   const mesh=new T.Mesh(geometry,dive?submerged:enamel)
   mesh.name=label
   mesh.position.set(x,0,z)
   mesh.rotation.order='YXZ'
   mesh.rotation.y=yaw
   if(dive){
    if(!wet)mesh.userData.submergedOnly=true
    ctx.subsea.add(mesh)
   }else{
    mesh.castShadow=mesh.receiveShadow=true
    ctx.coast.add(mesh)
   }
   return mesh
  }
  const main=wet?null:batch(b.geometry(),false)
  const under=wet?b:b.submerged()
  const dive=under.count?batch(under.geometry(),true):null
  const ship={x,z,yaw,main,dive,range,motion,cos:cos(yaw),sin:sin(yaw)}
  if(b.fly)ship.flutter=fabric(main,b.fly)
  if(motion)moving.push(ship)
  passes.push(ship)
  return ship
 }
 function obstacle(ship,dx,dz,w,d,bottom,top){
  const {x,z,yaw}=ship,[cx,cz]=world(x,z,yaw,dx,dz)
  const block={x:cx,z:cz,yaw,w,d,bottom,top}
  if(ship.contacts){
   block.dynamic=true
   ship.contacts.push({item:block,dx,dz})
  }
  ctx.blocks.push(block)
  return block
 }
 function deck(ship,dx,dz,w,d,bottom,y){
  const {x,z,yaw}=obstacle(ship,dx,dz,w,d,bottom,y)
  const item={x,z,yaw,w,d,y,thickness:y-bottom}
  if(ship.contacts){
   item.dynamic=true
   ship.contacts.push({item,dx,dz})
  }
  ctx.decks.push(item)
  return item
 }

 // The shore end stays on the bollard. Each ring closer to the boat
 // inherits more of the bitt's instantaneous displacement.
 function tie(ship,p,q,radius=.012,color=0xa89469,sag=.14,wet=false){
  const anchor=new T.Vector3(...p)
  const start=anchor.clone().applyEuler(ship.main.rotation)
  const end=new T.Vector3(q[0]-ship.x,q[1],q[2]-ship.z)
  const b=new Builder(),segments=12,sides=6
  const rings=[]
  for(let i=0;i<=segments;i++){
   const t=i/segments,v=start.clone().lerp(end,t)
   v.y-=4*sag*t*(1-t)
   if(wet)v.x+=.085*sin(t*Math.PI)
   rings.push(v.toArray())
  }
  if(!wet){
   // Two turns of the same line around the fixed bollard, below its cap.
   // Only the free span follows the boat. The wraps stay on the pier.
   const r=(radius>.013 ? .097 : .055)+radius*.95
   const angle=Math.atan2(start.z-end.z,start.x-end.x)+Math.PI/2
   const path=[]
   for(let j=0;j<=28;j++){
    const a=angle+j*Math.PI/7
    path.push([end.x+r*cos(a),end.y-radius*j/7,end.z+r*sin(a)])
   }
   for(let j=0;j<=segments;j++){
    const t=j/segments
    rings[j][0]+=t*r*cos(angle)
    rings[j][2]+=t*r*sin(angle)
   }
   b.line(rings,radius,color,sides).line(path,radius,color,sides)
  }else b.line(rings,radius,color,sides)
  const rope=install('Mooring line',b,ship.x,ship.z,0,90,0,wet)
  const pos=(wet?rope.dive:rope.main).geometry.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  lines.push({ship,anchor,start,pos,base:pos.array.slice(),sides,segments})
 }
 const offset=new T.Vector3()
 function update({clock=0,camera,weather={},near}){
  const scale=near==='low' ? .56 : near==='medium' ? .78 : 1
  const {x:cx,y:cy,z:cz}=camera.position
  for(const ship of passes){
   const {x,z,range,main,dive}=ship
   // Long cable batches can be close to a diver at either end even
   // when their centre is several hundred metres out of view.
   const half=ship.cullHalfLength
   const along=half?Math.max(-half,Math.min(half,(cx-x)*ship.sin+(cz-z)*ship.cos)):0
   const dist=(cx-x-along*ship.sin)**2+(cz-z-along*ship.cos)**2+cy*cy
   if(main)main.visible=camera.userData?.fullRange||dist<(range*scale)**2
   if(dive)dive.visible=camera.userData?.fullRange||dist<Math.min(range*scale,180)**2
   if(ship.flutter&&dist<22500)ship.flutter(clock,weather.roughness??0)
  }
  for(const ship of moving){
   const {main,dive,x,z,motion:k,cos:c,sin:s}=ship
   if(!main.visible&&!dive?.visible)continue
   const wind=weather.roughness??0
   const u=waveLevel(x,z,clock,wind)
   const v=waveLevel(x+c,z-s,clock,wind)
   const w=waveLevel(x-c,z+s,clock,wind)
   const a=waveLevel(x+1.7*s,z+1.7*c,clock,wind)
   const f=waveLevel(x-1.7*s,z-1.7*c,clock,wind)
   const weight=Math.min(1,k)
   main.position.y=(.34*u+.165*(a+f+v+w))*weight
   main.rotation.x=(f-a)*.145*k
   main.rotation.z=(v-w)*.26*k
   if(dive){
    dive.position.y=main.position.y
    dive.quaternion.copy(main.quaternion)
   }
  }
  for(const {ship,anchor,start,pos,base,sides,segments} of lines){
   if((cx-ship.x)**2+(cz-ship.z)**2>10000)continue
   offset.copy(anchor).applyQuaternion(ship.main.quaternion).sub(start)
   offset.y+=ship.main.position.y
   for(let v=0;v<segments*sides;v++){
    const t=1-Math.floor(v/sides)/segments,i=v*3
    pos.setXYZ(v,base[i]+offset.x*t,base[i+1]+offset.y*t,base[i+2]+offset.z*t)
   }
   pos.needsUpdate=true
  }
 }
 return {install,obstacle,deck,tie,update}
}
