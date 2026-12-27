import * as T from '../../../vendor/three/three.module.js'
import {collisions} from '../geology/cliffs/collisions.js'
import {surface} from '../geology/relief.js'
import {stonework,encrust,shadeDen} from './den-rock.js'
import {rockRange} from '../rock-range.js'

const {sin,cos,atan2,abs,min,max,PI,hypot}=Math
const rad=PI/180

function den(x,z,yaw,L,seed){
 const fx=cos(yaw),fz=-sin(yaw)
 function along(p){return ((p.x-x)*fx+(p.z-z)*fz)/L}
 function across(p){return ((p.z-z)*fx-(p.x-x)*fz)/L}
 function inside(p){return along(p)<1.34&&along(p)>-.35&&abs(across(p))<.42}
 return {x,z,yaw,fx,fz,L,seed,along,across,inside}
}

// Reserve a strip for the walking legs, outstretched claws and the last
// sweep of the antennae. Reject rocks on the route, but let the *outside*
// of the new stone overlap the flanks of an existing boulder.
function runway(d,site,bed){
 const {x,z,L,fx,fz}=d
 let end=-1
 for(let i=-3;i<=15;i++){
  const u=.25*i
  for(const v of [0,-.54,.54]){
   const X=x+L*(fx*u-fz*v),Z=z+L*(fz*u+fx*v)
   if(max(abs(X),abs(Z))>49.8||site.floor(X,Z)>-.82||
      bed(X,Z)>site.floor(X,Z)+.003)return end
  }
  end=u
 }
 return end
}

function choose(c,site,ground,animals,homes,main,seed){
 const {L}=c
 // The Vågen spawn itself is occupied by a rock pile. Its open north
 // face and the Duesund ledge have a clear view down to the opening.
 const [x,z,yaw]=main?(site.index?[34.5,-36.5,.61]:[.57,1.69,1.8]):[c.x,c.z,c.yaw]
 const nearby=animals.filter(a=>a!==c.a&&!a.move&&
  abs(a.pos.x-x)<6&&abs(a.pos.z-z)<6)
 for(let i=0;i<150;i++){
  const r=i?L*(.56+.86*i**.5):0
  const a=x+r*cos(i*2.4),b=z+r*sin(i*2.4)
  if(site.normal(a,b).y<.84||ground.bed(a,b)>site.floor(a,b)+.003)continue
  if(homes.some(d=>hypot(d.x-a,d.z-b)<2.3*(L+d.L)))continue
  if(!main&&nearby.some(o=>hypot(o.pos.x-a,o.pos.z-b)<1.78*L+min(.25,o.size*.36)))continue
  if(site.spots?.some(([,X,Z])=>hypot(a-X,b-Z)<.72+L))continue
  let best
  for(let j=0;j<12;j++){
   const d=den(a,b,yaw+((j%2?1:-1)*Math.ceil(j/2))*PI/6,L,seed)
   const end=runway(d,site,ground.bed)
   if(end<2.75||best&&end<=best.end)continue
   best=d
   d.end=end
   if(end>=3.75)break
  }
  if(best)return best
 }
}

function viewpoint(d,site,label){
 const {x,z,fx,fz,L}=d
 const distance=L*2.18,lift=max(.222,.69*L)
 const u=x+distance*fx,v=z+distance*fz
 const y=site.floor(x+.52*L*fx,z+.52*L*fz)+.165*L
 const tilt=atan2(y-(site.floor(u,v)+lift),distance-.52*L)
 return [label,u,v,atan2(-fx,fz)/rad,tilt/rad,lift]
}

// Keep an upper surface for other animals. The diver and fork instead
// meet the actual triangles, including the underside and the open throat.
function install(ground,meshes,draw){
 const bed=ground.bed,caves=ground.caverns,update=ground.update
 const geometry=meshes.map(m=>m.geometry)
 const roof=surface(geometry),ray=new T.Raycaster(),slide=collisions(geometry)
 ground.bed=(x,z)=>max(bed(x,z),roof.bed(x,z))
 ground.caverns={spots:[],...caves,
  limit(line,distance){
   ray.ray.copy(line)
   ray.far=caves?.limit(line,distance)??distance
   return ray.intersectObjects(meshes,false)[0]?.distance??ray.far
  },
  constrain(p,previous,radius=.35,base=ground.swimBed){
   caves?.constrain(p,previous,radius,base)
   const {x,y,z}=p
   slide(p,previous,radius)
   if((x!==p.x||y!==p.y||z!==p.z)&&base)p.y=max(p.y,base(p.x,p.z)+radius)
   return p
  }}
 ground.update=(camera,t,quality,diver,detailMeters=rockRange.initial)=>{
  update?.(camera,t,quality,diver,detailMeters)
  draw?.(camera,t,detailMeters)
  for(const mesh of meshes){
   const {center,radius}=mesh.geometry.boundingSphere
   // Only the featured den has shell and growth attachments.
   const range=draw&&mesh===meshes[0]?max(40,detailMeters+radius):40
   mesh.visible=camera.userData?.fullRange||camera.position.distanceToSquared(center)<range**2
  }
 }
}

// Identify the featured animal by its original spawn. The controller's
// coordinates may have shifted during settlement in coverMap.
export function dens(site,ground,animals,list,water){
 if(!water||!ground.group||!(site.index===0||site.index===1))return
 const residents=list.filter(c=>c.mode===11)
 if(!residents.length)return
 const [x,z]=site.index?[34.5,-36.5]:[1,2.52]
 const distance=c=>hypot(c.a.pos.x-x,c.a.pos.z-z)
 residents.sort((a,b)=>distance(a)-distance(b))
 const homes=[],meshes=[],build=stonework(site),material=water.material(7)
 const group=new T.Group()
 group.name='Lobster dens'
 let draw
 ground.denSpots=[]
 for(const c of residents){
  const main=!homes.length&&distance(c)<.85
  const d=choose(c,site,ground,animals,homes,main,31763+homes.length*73+site.index)
  if(!d)continue
  const geometry=build(d,main),mesh=new T.Mesh(geometry,material)
  mesh.name=main&&!site.index?'Jordan’s den':'Lobster den'
  mesh.userData.den=true
  meshes.push(mesh)
  group.add(mesh)
  d.spot=viewpoint(d,site,mesh.name)
  if(main){
   ground.denSpots.push(d.spot)
   draw=encrust(site,group,water,d,geometry)
  }
  shadeDen(d,water.uniforms.dim.value)
  homes.push(d)
  c.den=c.a.den=d
  c.x=d.x+.42*d.fx*c.L
  c.z=d.z+.42*d.fz*c.L
  c.yaw=c.goal=d.yaw
  c.state={phase:'watch',left:2+4*c.rand(),hide:1}
 }
 if(!homes.length){material.dispose();return}
 ground.group.add(group)
 install(ground,meshes,draw)
}
