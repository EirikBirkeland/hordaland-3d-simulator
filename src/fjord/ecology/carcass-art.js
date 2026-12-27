import * as T from '../../../vendor/three/three.module.js'
import {asset,family} from '../../library.js'

const {sin,cos,PI,abs,min,max}=Math
const {smoothstep,clamp}=T.MathUtils

// A short column of flared vertebrae, paired ribs sweeping aft and the
// much smaller processes above the spine. Dimensions are body lengths.
function skeleton(){
 const position=[],color=[],index=[]
 const tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
 function bone(path,axis,n){
  const points=path.map(([x,y,z])=>new T.Vector3(x,y,z))
  for(let i=0;i<points.length;i++){
   tangent.subVectors(points[min(i+1,points.length-1)],points[max(0,i-1)]).normalize()
   u.crossVectors(tangent,axis).normalize()
   v.crossVectors(tangent,u)
   const [x,y,z,r,shade]=path[i],start=position.length/3
   for(let j=0;j<n;j++){
    const a=r*cos(2*PI*j/n),b=r*sin(2*PI*j/n)
    position.push(x+a*u.x+b*v.x,y+a*u.y+b*v.y,z+a*u.z+b*v.z)
    color.push(.88*shade,.78*shade,.58*shade)
    if(i){
     const k=start+j,l=start+(j+1)%n
     index.push(k-n,l-n,k,l-n,l,k)
    }
   }
  }
 }
 const spine=[],along=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0)
 for(let i=0;i<27;i++){
  const x=.294-.024*i,w=.54+.46*smoothstep(x,-.33,.1)
  spine.push([x,0,0,.008*w,.51],[x-.003,0,0,.011*w,1],[x-.014,0,0,.007*w,.74])
  if(i<3||i>22)continue
  const h=w*(.8+.2*sin(i*1.46))
  bone([[x,0,0,.004,.72],[x-.01,.024*h,0,.003,.92],[x-.026,.048*h,0,.0005,.74]],along,5)
  if(i>16)continue
  for(const s of [-1,1])bone([
   [x,0,0,.004,.59],[x-.006,-.011*h,s*.018*h,.0037,.91],
   [x-.014,-.031*h,s*.027*h,.003,1],[x-.025,-.051*h,s*.022*h,.002,.96],
   [x-.037,-.064*h,s*.009*h,.0005,.63]
  ],along,5)
 }
 bone(spine,up,7)
 return {position,color,index}
}

// Copy just the silhouette, pigment and indices. In particular, never
// borrow or modify a live school's pose or instance buffers.
function specimen(id,bones,phase){
 const {parts,size}=asset(family(id)?id:'herring','medium')
 const side=phase<PI?1:-1,curl=.068+.047*cos(phase),bite=.035+.046*cos(phase)
 const xyz=[],rgb=[],index=[],wear=[]
 for(const {geometry} of parts){
  const {position:p,color:c}=geometry.attributes,offset=xyz.length/3
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/size,y=p.getY(i)/size,z=p.getZ(i)/size
   xyz.push(x,y,z)
   // Desaturate the flank and soften the dark, glassy eye.
   const r=c.getX(i),g=c.getY(i),b=c.getZ(i),grey=.25*r+.6*g+.15*b
   const mist=x>.32&&grey<.05 ? .095 : .028
   rgb.push(.48*r+.48*grey+mist,.48*g+.46*grey+mist,.48*b+.4*grey+mist)
   // Thin the belly first. Offset the two sides and break up the edge
   // so individual ribs appear progressively as scavengers feed.
   const notch=(1-smoothstep(abs(x-bite),.014,.136))*(1-smoothstep(y,-.018,.043))
   wear.push(1.13*abs(x-.035)+.52*y+.05*sin(52*x+24*y+17*z+phase)+side*z-.25*notch)
  }
  const indices=geometry.index
  for(let i=0;i<(indices?.count??p.count);i++)index.push(offset+(indices?indices.getX(i):i))
 }
 const skin=wear.length
 for(const i of bones.index)index.push(skin+i)
 xyz.push(...bones.position)
 rgb.push(...bones.color)
 const geometry=new T.BufferGeometry()
 const pos=new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
 const col=new T.Float32BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage)
 geometry.setIndex(index)
 geometry.setAttribute('position',pos)
 geometry.setAttribute('color',col)
 geometry.boundingSphere=new T.Sphere(new T.Vector3(),.7)

 const rest=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
  const j=3*i,x=xyz[j],tail=max(0,.21-x)
  // The caudal fin droops onto the bed. The bend is fixed even in a surge.
  pos.setX(i,x+.018*tail*tail)
  rest[j+1]=curl*tail*tail
  rest[j+2]=side*.049*smoothstep(tail,.15,.74)
  // Where the trunk is picked clean, the unsupported spine can settle
  // lower. Keep both ends attached to the heavier head and tail.
  rest[j]=side*.028*smoothstep(x,-.32,-.03)*(1-smoothstep(x,.1,.29))
 }
 let previous=-1
 function consume(left){
  const step=Math.round((1-left)*192)
  if(step===previous)return
  previous=step
  const lost=step/192
  const exposed=smoothstep(lost,.035,.31),drop=smoothstep(lost,.28,.68)
  const shade=.64+.36*smoothstep(1-lost,0,.14)
  const edge=.043-.011*lost
  for(let i=0;i<pos.count;i++){
   const j=i*3,x=xyz[j]
   let fullness=exposed,chalk=0
   if(i<skin){
    const eaten=exposed*smoothstep(lost,wear[i]-.045,wear[i]+.54)
    const skull=smoothstep(x,.182,.294),fin=1-smoothstep(x,-.404,-.276)
    fullness=1-eaten*(.984-.72*skull-.46*fin)
    chalk=eaten*.53
   }
   const pigment=shade*(1-chalk)
   col.setXYZ(i,rgb[j]*pigment+shade*chalk*.59,rgb[j+1]*pigment+shade*chalk*.5,rgb[j+2]*pigment+shade*chalk*.37)
   pos.setY(i,rest[j+1]+xyz[j+1]*fullness)
   // Fold rays under the body without cutting the lower ribs in half.
   const z=rest[j+2]+xyz[j+2]*fullness+rest[j]*drop
   const pressure=side*z-edge
   pos.setZ(i,pressure>0 ? side*(edge+.011*pressure/(.011+pressure)) : z)
  }
  pos.needsUpdate=col.needsUpdate=true
  geometry.computeVertexNormals()
 }
 return {geometry,consume,side}
}

export function carcassArt(ground,water){
 const group=new T.Group(),active=new Map(),bones=skeleton()
 const material=water?.material?.(0)??new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 group.name='Fish remains'
 ground.group?.add(group)
 const {bed=()=>0}=ground
 function place(body,a,t,left){
  const {mesh,phase,side}=body,{x,y,z}=a.pos,L=a.length,yaw=a.heading??0
  const dx=cos(yaw),dz=-sin(yaw)
  const falling=a.settled?0:smoothstep((y-bed(x,z))/L,.055,.56)
  if(falling<1&&(x!==body.x||z!==body.z||yaw!==body.yaw)){
   // Fit both axes to the footprint. Limit the influence of a nearby
   // cliff when one end of a small fish projects beyond the ledge.
   const u=.31*L,v=.105*L
   body.pitch=clamp(Math.atan2(bed(x+u*dx,z+u*dz)-bed(x-u*dx,z-u*dz),2*u),-1,1)
   body.bank=clamp(Math.atan2(bed(x+v*dz,z-v*dx)-bed(x-v*dz,z+v*dx),2*v),-.84,.84)
   body.x=x;body.z=z;body.yaw=yaw
  }
  const pitch=body.pitch??0,bank=body.bank??0
  mesh.rotation.set(side*PI*.5+bank*(1-falling)+falling*.32*sin(.88*t+phase),
   yaw,pitch*(1-falling)+falling*(.18*sin(.63*t+phase)-.07),'YZX')
  // Let the last thin fragments darken and settle into the sediment.
  const fade=smoothstep(left,0,.085)
  mesh.position.set(x,y-L*(1-falling)*(.011*(1-left)+.12*(1-fade)),z)
  mesh.scale.setScalar(L*(1-falling*(1-fade)))
  body.consume(left)
 }
 function release(body){
  group.remove(body.mesh)
  body.geometry.dispose()
 }
 function update(remains,t=0){
  for(const body of active.values())body.seen=false
  for(const a of remains){
   const left=clamp(a.remaining??1,0,1)
   if(!left||!(a.length>0))continue
   let body=active.get(a)
   if(!body){
    const phase=(a.seed??.5)*PI*2
    body=specimen(a.id,bones,phase)
    body.phase=phase
    body.mesh=new T.Mesh(body.geometry,material)
    body.mesh.name=a.id+' remains'
    group.add(body.mesh)
    active.set(a,body)
   }
   body.seen=true
   place(body,a,t,left)
  }
  for(const [a,body] of active)if(!body.seen){
   release(body)
   active.delete(a)
  }
 }
 function dispose(){
  group.removeFromParent()
  for(const body of active.values())release(body)
  active.clear()
  material.dispose()
 }
 return {group,update,dispose}
}
