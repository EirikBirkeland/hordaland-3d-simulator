import {hasWireframe} from './wireframe.js'
import {diveSkin} from './surface/skin.js'
import {bindMotion} from './fjord/articulation.js'
import {addGuests} from './fjord/helm/guests.js'
import {contactMap,presenceAt} from './fjord/contacts.js'
import {detailFor,castsInto} from './fjord/budget.js'
import {crustMode} from './fjord/crustaceans.js'
import {living} from './fjord/living.js'
import * as T from '../vendor/three/three.module.js'
import {asset,levelAt,family} from './library.js'
import {random} from './sites.js'
import {anchor} from './reef.js'
const {PI,cos,sin,min,max}=Math
const v=new T.Vector3(),m=new T.Matrix4(),forward=new T.Vector3(),frustum=new T.Frustum(),ball=new T.Sphere()
const idMode=id=>{
 switch(family(id)){
 case 'mercury':return 21
 case 'kelp':case 'wrack':return 3
 case 'jelly':case 'medusa':return 4
 case 'mammals':case 'dolphins':case 'whales':return 2
 case 'eels':return id==='gurnard'?1:8
 case 'swimmers':return id==='butterfish'?8:1
 case 'skate':return 5
 case 'bottomfish':return id==='anglerfish'?10:9
 case 'gadoids':case 'pelagic':case 'wrasse':case 'deepfish':case 'twilight':case 'cold':case 'silvers':return id==='rabbitfish'?20:1
 default:return crustMode(id)
 }
}

// The same deformation that a player can control bends an unoccupied
// colony in the current. A close pass makes exposed tube crowns withdraw
// quickly, then reopen over several seconds. Observer has no body in the water.
const colonyTypes={'dahlia-deep':10,'fireworks-anemone':18,'burrowing-anemone':18,'sea-pen':19,'sea-fan':22}
function colonyPose(a,t,visitor,radius){
 const h=t-a.lastFlow
 if(h<=0)return
 a.lastFlow=t
 if(a.pilot||a.move)return
 const pose=a.pose,fan=pose[2]===-22
 const gap=visitor?visitor.distanceTo(a.pos)-radius:Infinity
 const close=!fan&&gap<.14+1.13*a.size
 pose[0]=(a.phase+t*.87+.48*sin(.41*t+a.phase))%(2*PI)
 pose[1]=.25+.16*sin(a.phase+.73*t)
 pose[3]+=((close?.93:0)-pose[3])*(1-Math.exp(-h*(close?7:.41)))
}
export function shoals(water){
 const group=new T.Group(),items=[],totals={},batches=new Map()
 let visible=0,simulation,contacts
 function add(id,mat=new T.Matrix4()){
  const a=asset(id,'low')
  const o={id,mat,kind:a.family,size:a.size,pos:new T.Vector3().setFromMatrixPosition(mat),scale:mat.getMaxScaleOnAxis()}
  const response=colonyTypes[id]
  if(response){
   o.phase=2.17*o.pos.x+1.53*o.pos.z
   o.pose=[o.phase,.25,-response,0]
   o.lastFlow=0
  }
  items.push(o)
  totals[id]=(totals[id]||0)+1
  return o
 }
 function batch(id,level,wire=false){
  const key=id+'/'+level+(wire?'/wire':'')
  if(!batches.has(key)){
   const a=asset(id,level),mode=idMode(id)
   const meshes=a.parts.map(part=>{
    // The selected animal needs its own pose attributes, even when
    // its normal batch is already using this cached species geometry.
    const {material}=part
    const geometry=wire&&level!=='master'?part.geometry.clone():part.geometry
    const m=new T.InstancedMesh(geometry,water.material(mode,a.size,mode===4?material:null),wire||level==='master'?1:totals[id])
    m.material.wireframe=wire
    m.material.defines.SWIMMERS=1
    if(m.material.defines.CROWN_TISSUE)m.renderOrder=-1
    if(mode===21&&part.name==='Quicksilver')m.material.defines.QUICKSILVER=1
    if(a.family==='octopus'||id==='cod'||level==='high'||level==='master')diveSkin(id,wire?{...part,geometry}:part,a.size,m.material,level)
    bindMotion(m.material,id,wire?{...part,geometry}:part,a.size,level)
    if(m.material.defines.FISH_MOTION){
     const age=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count),1)
     m.geometry.setAttribute('gulp',age.setUsage(T.DynamicDrawUsage))
    }
    const attr=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*4),4)
    m.geometry.setAttribute('pose',attr.setUsage(T.DynamicDrawUsage))
    m.geometry.setAttribute('presence',new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count),1).setUsage(T.DynamicDrawUsage))
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0;m.frustumCulled=false
    group.add(m)
    return m
   })
   batches.set(key,{wire,meshes,order:[],n:0,master:level==='master'?a:null})
  }
  return batches.get(key)
 }
 // The one specimen explicitly followed by the camera can afford a
 // separate master. Release its geometry on exit or when switching focus.
 function release(b){
  for(const o of b.meshes){group.remove(o);o.dispose();o.material.dispose();if(b.wire&&!b.master)o.geometry.dispose()}
  if(b.master)for(const {geometry,material} of b.master.parts){
   geometry.dispose();material.map?.dispose();material.dispose()
  }
 }
 // Building articulated fish and skin maps on the first camera pan can
 // take a whole frame per species. At entry, prepare the tiers reachable
 // in a short swim, including animals behind the diver. Keep the actual
 // visibility, draw counts and master specimens on the normal path.
 const lastDiveEye=new T.Vector3(Infinity,Infinity,Infinity)
 function prepareEntry(eye,near){
  if(near==='low')return
  const swim=12,reach=swim+10
  for(const a of items){
   if(a.absent||a.dead)continue
   const d2=eye.distanceToSquared(a.pos)
   if(d2>reach*reach)continue
   const level=detailFor(a,max(.01,Math.sqrt(d2)-swim),near,null)
   if(level&&level!=='low')batch(a.id,level)
  }
 }
 function update(camera,t,near,focus,diving=false,armed=false,vehicle=null){
  visible=0
  simulation?.update(t,vehicle?.pos??(diving?camera.position:null),focus,armed,camera.position,vehicle?.radius??0)
  contacts?.update(camera.position,t)
  const eye=camera.position
  if(eye.y<0){
   if(lastDiveEye.distanceToSquared(eye)>25*25)prepareEntry(eye,near)
   lastDiveEye.copy(eye)
  }
  frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const b of batches.values())b.n=0
  for(const a of items){
   if(!a.awake&&!a.pilot)a.move?.(t)
   if(a.lastFlow!=null)colonyPose(a,t,vehicle?.pos??(diving?camera.position:null),vehicle?.radius??0)
   const d=camera.position.distanceTo(a.pos)
   const visibility=presenceAt(a,t)
   const level=a.absent||a.dead||a.pilot?.eyes?null:detailFor(a,d,near,focus)??(camera.userData?.fullRange?'low':null)
   a.level=null
   if(!level)continue
   ball.center.copy(a.pos);ball.radius=max(a.size*1.5,.48)*a.scale
   if(a.kind==='jelly'||a.kind==='medusa')ball.radius*=3
   if(!frustum.intersectsSphere(ball)&&!(near!=='low'&&d<11&&a.size>.075&&
     castsInto(frustum,ball,water.uniforms.sun.value,a.awake?3.2:1.6*ball.radius)))continue
   const b=batch(a.id,level,hasWireframe(a))
   b.order[b.n]=a
   for(const mesh of b.meshes){
    mesh.setMatrixAt(b.n,a.mat)
    mesh.geometry.attributes.gulp?.setX(b.n,a.lastMeal==null?10:max(0,min(10,t-a.lastMeal)))
    mesh.geometry.attributes.presence.setX(b.n,visibility)
    const p=a.pose
    mesh.geometry.attributes.pose.setXYZW(b.n,p?.[0]??0,p?.[1]??0,p?.[2]??0,p?.[3]??0)
    const u=1+(a.shade??0),w=a.tint??0
    mesh.instanceColor.setXYZ(b.n,u+w,u,u-w)
   }
   a.level=level;b.n++;if(visibility>0)visible++
  }
  for(const [key,b] of batches)if(!b.n&&(b.master||b.wire)){release(b);batches.delete(key)}
  for(const b of batches.values())for(const mesh of b.meshes){
   mesh.count=b.n;mesh.visible=!!b.n
   if(b.n&&mesh.geometry.attributes.gulp)mesh.geometry.attributes.gulp.needsUpdate=true
   if(b.n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=mesh.geometry.attributes.presence.needsUpdate=mesh.geometry.attributes.pose.needsUpdate=true
  }
 }
 function pick(ray,hit){
  let first,dist=Infinity
  for(const b of batches.values()){
   if(!b.n)continue
   for(let i=0;i<b.n;i++){
    const a=b.order[i]
    if(b.meshes[0].geometry.attributes.presence.getX(i)<.1)continue
    if(cameraDistance(ray,a)>dist+a.size*3||ray.ray.distanceToPoint(a.pos)>max(.36,a.size*1.6)*a.scale*(a.kind==='jelly'?3:1))continue
    for(const obj of b.meshes){
     const proxy=new T.Mesh(obj.geometry,obj.material)
     proxy.matrixWorld.copy(a.mat)
     const hits=ray.intersectObject(proxy,false)
     if(hits[0]?.distance<dist){first=a;dist=hits[0].distance;hit?.copy(hits[0].point)}
    }
   }
  }
  return first
 }
 function cameraDistance(ray,a){return ray.ray.origin.distanceTo(a.pos)}
 return {group,items,add,update,pick,start(site,ground){simulation=living(site,ground,items,water);contacts=contactMap(site,items,water.uniforms)},get sim(){return simulation},get visible(){return visible},dispose(){
  for(const b of batches.values())release(b)
  batches.clear();contacts?.dispose();simulation?.dispose()
 }}
}
export function populate(site,reef,shoal,guestID){
 const rand=random(3219+site.index),{floor,index}=site
 const shallow=index<2, trench=index===2
 // Elliptical routes run at species-scaled speeds. Individuals within a school
 // share the trajectory and keep their offsets, with gentle independent drift.
 let route=0
 function swim(id,x,z,h=1,count=1,r=3,speed=.23,scale=1,options={}){
  const {phase=0,absolute=false,spread=1,sign=1,thin=.65}=options
  route++
  for(let i=0;i<count;i++){
   const o=shoal.add(id),s=scale*(count===1?1:.77+.4*rand())
   const ox=i?(rand()-.5)*spread:0,oz=i?(rand()-.5)*spread:0,oy=i?(rand()-.5)*spread*.41:0
   const alpha=rand()*PI*2,sz=o.size*s,rate=sign*speed/r
   const height=absolute?-h:floor(x,z)+h
   const fixed=id==='moon-jelly'||id==='lions-mane'||id==='helmet-jelly'||id==='blue-jelly'
   o.schoolId=count>1?route:-1;o.routeRadius=r
   o.scale=s
   o.move=t=>{
    const a=t*rate+phase
    const px=x+ox+r*(sin(a)-sin(phase))+.045*sin(alpha+t*.7)
    const pz=z+oz+thin*r*(cos(a)-cos(phase))+.048*cos(alpha+t*.64)
    const py=height+oy+(.05+.08*sz)*sin(t*.91+alpha)
    const bearing=Math.atan2(sign*thin*sin(a),sign*cos(a))
    const fx=.42*sz*cos(bearing),fz=-.42*sz*sin(bearing)
    const safeBed=!reef.caverns&&py>floor(px,pz)+4+sz?floor(px,pz):max(reef.bed(px,pz),reef.bed(px+fx,pz+fz),reef.bed(px-fx,pz-fz))
    const minY=safeBed+(fixed?(id==='lions-mane'?2.4:.45):.2*sz+.082)
    const y=min(-max(.38,.21*sz),max(minY,py))
    o.pos.set(px,y,pz)
    const yaw=fixed?alpha+t*.09:bearing
    o.mat.makeRotationY(yaw)
    if(!fixed){
     o.mat.multiply(m.makeRotationZ(.048*cos(alpha+t*.91)))
     o.mat.multiply(m.makeRotationX(.11*sin(a)))
    }
    o.mat.scale(v.setScalar(s));o.mat.setPosition(o.pos)
   }
   o.move(0)
  }
 }
 function rest(id,x,z,yaw=rand()*6.28,scale=1){
  let bx=x,bz=z
  for(let i=0;i<90;i++){
   if(reef.bed(bx,bz)-floor(bx,bz)<.01&&site.normal(bx,bz).y>.75)break
   bx=x+cos(i*2.4)*i*.04;bz=z+sin(i*2.4)*i*.04
  }
  shoal.add(id,anchor(site,bx,bz,yaw,scale,((asset(id,'low').clearance||0)+.002)*scale))
 }
 if(index===0){
  swim('cod',-.34,3.52,2.04,1,.96,.117,1.22,{thin:.45,phase:.12})
  swim('cuckoo-wrasse',.75,3,1.22,1,.86,.095,1.06,{sign:-1})
  swim('ballan-wrasse',-.96,2.21,1.13,1,1.4,.16)
  swim('red-wrasse',1.31,2.62,1.39,1,1,.22,1,{sign:-1})
  swim('saithe',-.9,.38,2.68,16,4,.46,.52,{spread:2.76,sign:-1,phase:.35})
  swim('pollack',1.76,-.16,2.72,2,3,.28,.91)
  swim('lions-mane',-1.43,1.1,3.49,1,1.23,.07)
  swim('moon-jelly',1.09,1.76,2.76,2,1.36,.055,1,{spread:1.22})
  swim('herring',-5,-4,3.19,48,6,.79,1,{spread:3.5})
  swim('mackerel',3,-6,4.74,22,6,.8,1,{sign:-1,spread:3})
  swim('sea-trout',-2,-1,3.68,1,4,.49)
  swim('salmon',6,-2,4.37,2,5,.67,1,{spread:2.2})
  swim('harbour-seal',-6,-3,4.16,1,8,.77)
  swim('porpoise',8,-11,4.78,2,10,1.31,1,{spread:2.5})
  swim('lumpsucker',-.3,.21,1.13,2,1.2,.12)
  swim('whiting',-8,3,2.16,6,3,.26,1,{spread:2})
  for(const [i,id] of ['dab','plaice','flounder','curled-octopus','thornback-ray'].entries())rest(id,-27+i*.42,27.4-i*.5)
  rest('plaice',.13,2.6)
  rest('flounder',.29,1.83)
  rest('dab',-.37,1.88)
  swim('eel',-3,3,.34,1,1.72,.18)
  swim('gurnard',-2.4,2.3,.66,1,1.45,.19)
  swim('spurdog',31,-24,3,2,4,.5,1,{spread:2})
 }else if(index===1){
  swim('pollack',34.65,-35.1,6.58,1,1.76,.24,1,{absolute:true})
  swim('cod',33,-36,6.9,2,2.2,.32,.89,{absolute:true,spread:1.9})
  swim('saithe',30,-33,7,16,3,.61,1,{absolute:true,spread:3.9})
  swim('cuckoo-wrasse',35.12,-36.98,7.02,1,1.35,.15,1.14,{absolute:true,phase:-.84})
  swim('red-wrasse',34.61,-37.12,7.5,1,1.25,.15,.91,{absolute:true,phase:2.2})
  swim('ballan-wrasse',32.95,-36.5,8.2,1,1.25,.22,1,{absolute:true})
  rest('lobster',34.5,-36.5,-.14,1.17)
  rest('edible-crab',35.42,-36.69,.81)
  rest('plaice',35.53,-36.14,-.74)
  rest('flounder',33.93,-38.47,2.55)
  rest('dab',37.29,-39.05,1.17)
  rest('anglerfish',-39,45.8,.35)
  rest('langoustine',-38.38,46.3,.85)
  swim('herring',-9.82,7.1,12.4,63,6,.69,1,{absolute:true,spread:5})
  swim('pollack',-14,7,12.48,2,3,.49,1.24,{absolute:true,spread:2})
  swim('sea-trout',35,-32,4.5,3,3,.67,1,{absolute:true})
  swim('porpoise',32,-30,5.4,2,5,1.15,1,{absolute:true,spread:2.5})
  swim('grey-seal',-9,-4,5.9,1,7,.89,1,{absolute:true})
  swim('herring',-10,8,12,61,7,.79,1,{absolute:true,spread:5})
  swim('blue-jelly',34,-34,5.93,2,1.4,.04,1,{absolute:true})
  swim('spurdog',9,2,3,2,3,.42)
  swim('conger',7.6,3.6,.92,1,1.3,.18)
  swim('wolffish',8.1,3.15,.88,1,1.23,.095)
  swim('redfish',-34,35,1.98,4,2,.14,1,{spread:1.6})
  swim('haddock',-36,32,2.4,6,3,.37,1,{spread:2})
  swim('tusk',-33,34,1.1,1,1.65,.13,.8)
  swim('ling',-35,34,.92,1,2.38,.13,.73)
  swim('northern-shrimp',-39.2,45.34,.15,3,.57,.045,1,{spread:.34})
  rest('troll-crab',-41.2,45.5)
  rest('thornback-ray',-37.6,46.1)
 }else if(trench){
  swim('rabbitfish',-.44,9.9,2.16,1,1.77,.13,1.12)
  swim('ling',1,8.6,1.7,1,2.43,.17,1,{sign:-1})
  swim('tusk',-.86,8.3,1.1,1,1,.13)
  swim('velvet-lanternshark',-2.4,6.9,2.31,4,2.2,.27,1,{spread:1.6})
  swim('grenadier',.45,6.16,2.2,2,2.65,.17)
  swim('redfish',2,7,3.2,4,2.6,.19,1,{spread:2,phase:2.68})
  swim('blackmouth-catshark',-4,-1,2,1,3,.22)
  swim('blue-ling',8,-3,2,1,4,.41)
  swim('greater-argentine',-6,-1,7,5,6,.43,1,{spread:3.5})
  swim('glacier-lanternfish',3,4,230,50,3,.3,1,{absolute:true,spread:4})
  swim('white-beaked-dolphin',12,14,16,3,9,1.8,1,{absolute:true,spread:5})
  swim('mackerel',-6,8,35,34,7,1.09,1,{absolute:true,spread:4.5})
  swim('spurdog',8,3,82,3,8,.68,1,{absolute:true,spread:5.3})
  swim('helmet-jelly',-3,1,185,5,2,.044,1,{absolute:true,spread:4.6})
  swim('velvet-lanternshark',5,4,254,3,4,.49,1,{absolute:true,spread:3.9})
  swim('haddock',5,-6,124,14,5,.38,1,{absolute:true,spread:10})
  swim('silvery-lightfish',-1,-2,145,110,2,.18,1,{absolute:true,spread:2.5})
  swim('helmet-jelly',.32,-2,144.91,2,1.2,.083,1,{absolute:true,spread:.6})
  swim('minke',-4,-3,10,1,15,1.29,1,{absolute:true})
  swim('orca',-7,-21,9,2,15,1.45,1,{absolute:true,spread:10})
  swim('herring',3,-2,9.37,88,7,.66,1,{absolute:true,spread:6})
  swim('mackerel',2,-2,12,41,4,.48,1,{absolute:true,spread:4})
  swim('porpoise',2,-3,6.4,3,5,.95,1,{absolute:true,spread:4})
  rest('anglerfish',2.53,-6.19)
  rest('troll-crab',3.11,-5.42)
  rest('halibut',.83,9.2)
  rest('langoustine',.28,10.35)
 }else{
  swim('redfish',28.2,20.35,1.65,2,1.9,.11,1,{spread:1.5})
  swim('tusk',27,20.31,.6,1,2,.18)
  swim('white-sided-dolphin',-3,1,14,4,7,1.6,1,{absolute:true,spread:6})
  swim('humpback',2,-16,17,1,25,1.3,1,{absolute:true})
  swim('ling',-9,-15,.97,1,2,.21)
  rest('troll-crab',26.3,19.4)
  rest('anglerfish',-10,-16.5)
  rest('halibut',31,17)
 }
 for(let i=0;i<(shallow?70:32);i++){
  const x=rand()*76-38,z=rand()*76-38,depth=-floor(x,z)
  const school=(id,n,s,h,r=3,scale=1)=>swim(id,x,z,h,n,r,s,scale,{phase:rand()*PI*2,spread:1.3+rand()*1.8,sign:rand()>.5?1:-1})
  if(depth<22){
   const n=i%6
   if(n===0)school('goldsinny',7,.22,1,1)
   if(n===1)school('saithe',9,.39,2.8,3,.48)
   if(n===2)school('ballan-wrasse',2,.19,1,1.9)
   if(n===3)school('moon-jelly',3,.07,2.62,1.6)
   if(n===4)school('cod',2,.26,1.75)
   if(n===5)rest('plaice',x,z)
  }else if(depth<78)school(['pollack','saithe','whiting','spurdog'][i%4],4,.35,4)
  else{
   school((depth>280?['tusk','ling','redfish','grenadier','velvet-lanternshark','rabbitfish']:['tusk','haddock','ling','redfish'])[i% (depth>280?6:4)],2,.18,2)
   if(i%2===0)swim('northern-shrimp',x,z,.32,4,1,.065)
   rest(['anglerfish','halibut','troll-crab'][i%3],x,z)
  }
 }
 if(trench){
  const monster=shoal.add('kvikksolvmonsteret',new T.Matrix4().makeTranslation(16,-59,-21))
  monster.routeRadius=4
 }
 // Append station residents after the roaming shoals to preserve their seeded routes.
 if(shallow){
  const [x,z]=index===0?[3,16]:[40,-29],y=reef.bed(x,z)+.78
  for(const [id,dx,dz,dy,yaw,scale] of [
   ['ballan-wrasse',-.09,0,0,0,1.22],['goldsinny',-.23,.29,.035,.94,1.1]
  ]){
   const a=shoal.add(id,new T.Matrix4().makeRotationY(yaw).scale(v.setScalar(scale)).setPosition(x+dx,y+dy,z+dz))
   a.routeRadius=.65
   a.station=true
  }
 }
 coastalFauna(index,swim,rest)
 if(guestID)addGuests(site,reef,shoal,guestID)
 shoal.start(site,reef)
 return shoal.items
}

// Keep the original seeded transects stable by adding these groups last.
// Open-water depths are absolute. The other fish ride above local relief.
function coastalFauna(index,swim,rest){
 const surface=(id,x,z,depth,count,r,speed,spread,sign=1)=>
  swim(id,x,z,depth,count,r,speed,1,{absolute:true,spread,sign})
 if(index===0){
  // Eelgrass edge and the broken shells west of the harbour.
  surface('sprat',-19,17,3.7,22,3,.22,1.86)
  surface('garfish',-15,21,1.33,3,4,.47,2.7,-1)
  surface('stickleback',-25,42,2.7,5,1,.12,.61)
  swim('pipefish',-28.5,43.5,1.09,1,.72,.095)
  swim('greater-pipefish',-27.8,43,.48,1,.6,.068)
  swim('two-spotted-goby',1.54,4.03,.87,5,.76,.088,1,{spread:.42})
  swim('black-goby',-27.8,27.8,.16,1,.77,.074)
  swim('corkwing',-2.1,4.82,.69,1,1.21,.14)
  swim('butterfish',-1.41,2.74,.16,1,.58,.071)
  swim('sea-scorpion',-24.88,25.44,.13,1,.89,.092)
  swim('greater-weever',27,-21,.14,1,1.24,.116)
  rest('sea-hare',-27.1,43.24)
  rest('heart-urchin',-27.31,27.85)
  rest('burrowing-anemone',-26.8,27.73)
  rest('queen-scallop',-27.01,26.89)
  rest('blood-star',-.97,3.32)
  rest('violet-slug',-1.32,3.1)
 }else if(index===1){
  // Weed fringe, sandy shelf and the foot of the fjord wall.
  surface('sprat',17,-31,6,15,2.6,.21,1.4,-1)
  surface('horse-mackerel',-4,8,16.4,7,4,.58,2.7)
  swim('shanny',44.4,-45.8,.12,1,.5,.075)
  swim('rock-cook',37.94,-38.83,.54,2,1,.12,1,{spread:.81})
  swim('corkwing',39.86,-41.3,.37,1,1.29,.15)
  swim('two-spotted-goby',40.9,-43.22,.44,4,.6,.09,1,{spread:.38})
  swim('dragonet',15.2,-12.33,.134,1,1.33,.095)
  swim('black-goby',18.03,-13.14,.11,1,.76,.084)
  swim('sea-scorpion',34.24,-39.83,.18,1,.62,.098)
  swim('norway-pout',-39.3,40.13,5.8,6,2.31,.27,1,{spread:1.66})
  swim('hake',-43.3,40.9,4.1,1,3.43,.29)
  rest('violet-slug',40.69,-44.87)
  rest('sea-hare',39.52,-43.71)
  rest('blood-star',36.7,-37.21)
  rest('queen-scallop',17.31,-13.38)
  rest('burrowing-anemone',15.14,-12.72)
  rest('sand-star',15.84,-12.56)
  rest('heart-urchin',15.91,-12.98)
  rest('fireworks-anemone',5.61,6.12)
  rest('sea-pen',4.72,6.4)
  rest('sea-pen',4.89,6.84,1.6,.78)
  rest('sea-pen',4.18,6.24,1.4,.84)
  rest('dahlia-deep',-39.19,46.49)
 }else if(index===2){
  surface('horse-mackerel',-8,-6,27,9,5,.68,3.8,-1)
  surface('basking-shark',-12,14,7.2,1,14,1.12,0)
  surface('porbeagle',4,-9,54,1,11,1.18,0,-1)
  surface('blue-whiting',-7,3,148,10,4,.41,3.28)
  swim('hake',-5.74,-4.2,3.6,1,3.71,.32)
  rest('sea-fan',3.22,-7.23)
  rest('hatpin-urchin',2.04,-6.47)
  rest('dahlia-deep',-.72,9.61)
 }else if(index===3){
  swim('norway-pout',25.3,16.3,6.4,7,3,.26,1,{spread:2.54})
  surface('blue-whiting',-8,-12,189,9,4.7,.43,3.1)
  rest('sea-fan',28.05,21.16)
  rest('hatpin-urchin',-7.76,-14.68)
  rest('sand-star',29.32,20.96)
 }
}
