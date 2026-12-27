import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {cleft} from './cleft.js'

const {sin,cos,abs,atan2,hypot,max,PI}=Math

// Seek the exposed toe of a larger boulder, facing open water. Reserve
// both the stone and a short approach, including the viewpoint above it.
function placements({site,group,rocks,animals}){
 const rand=random(77381+site.index)
 const exclusions=[]
 for(const mesh of group.children){
  if(!mesh.userData.cliff&&!mesh.geometry?.userData.shelters)continue
  const g=mesh.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  exclusions.push(g.boundingBox)
 }
 const ledges=group.userData.caverns
 const placed=[]
 const [sx,sz]=site.start
 const nearStart=r=>(r.x-sx)**2+(r.z-sz)**2
 const hosts=rocks.filter(r=>r.r>.62&&r.y> -22&&r.y< -2)
 hosts.sort((a,b)=>nearStart(a)-nearStart(b))
 function room(x,z,r){
  if(max(abs(x),abs(z))>48.9)return false
  if(placed.some(({origin:p})=>(p.x-x)**2+(p.z-z)**2<6**2))return false
  if(site.spots.some(([,a,b])=>(a-x)**2+(b-z)**2<2.6**2))return false
  if(exclusions.some(({min,max})=>x>min.x-r&&x<max.x+r&&z>min.z-r&&z<max.z+r))return false
  if(rocks.some(p=>(p.x-x)**2+(p.z-z)**2<(1.18*p.r+r)**2))return false
  if(animals?.items.some(({pos:p,kind})=>(p.x-x)**2+(p.z-z)**2<(r+(kind==='kelp'?.48:.09))**2))return false
  const y=site.floor(x,z)
  if(ledges&&ledges.bed(x,z)>y)return false
  for(const u of [-.43,0,.43])for(const v of [-.43,0,.43]){
   const d=site.floor(x+u,z+v)
   if(abs(y-d)>.18||ledges&&ledges.bed(x+u,z+v)>d)return false
  }
  return true
 }
 for(const host of hosts){
  const angle=rand()*2*PI
  for(let i=0;i<12;i++){
   const yaw=angle+2.399963*i,s=sin(yaw),c=cos(yaw)
   const dist=1.18*host.r+.69
   const x=host.x+s*dist,z=host.z+c*dist
   if(!room(x,z,.67)||!room(x+1.01*s+.39*c,z+1.01*c-.39*s,.72))continue
   placed.push({origin:new T.Vector3(x,site.floor(x,z),z),yaw})
   break
  }
  if(placed.length===12)break
 }
 return placed
}

// Use the same clearance ellipsoid as reef.bed. Measure its height
// from the actual vertices, including the edges of an inclined crest.
function obstacle(origin,g){
 const r=.67,p=g.attributes.position,{x,y,z}=origin
 let h=0
 for(let i=0;i<p.count;i++){
  const dy=p.getY(i)-y
  if(dy<=0)continue
  const d=((p.getX(i)-x)**2+(p.getZ(i)-z)**2)/(1.18*r)**2
  h=max(h,dy/Math.sqrt(1-d))
 }
 return {x,y,z,r,h:h/1.08+.005}
}

export function outcrops(props,layer,attach,shrimp){
 const {site,water,rocks,ao}=props,spots=[]
 if(!rocks?.length)return spots
 const rand=random(21691+site.index)
 const material=props.group.children.find(m=>m.userData.stone!==undefined)?.material??water.material(7)
 for(const {origin,yaw} of placements(props)){
  const {geometry,routes,growth,eye,target}=cleft(origin,yaw,rand)
  const block=new T.Mesh(geometry,material)
  block.name=geometry.name
  layer.add(block)
  rocks.push(obstacle(origin,geometry))
  ao.shade(origin.x,origin.z,.95,.91,true)
  for(const {kind,p,n,size} of growth){
   if(p.y<=site.floor(p.x,p.z)+.026)continue
   const species=kind===1&&p.y< -12?4:kind
   attach(species,p,n,size,rand()*2*PI,.93+.16*rand())
  }
  // The marked colony includes two smaller shrimp. Other joints range
  // from solitary occupants to a group, always with separate escape paths.
  for(const route of routes){
   if(!spots.length||route===routes[1]||rand()<.54)shrimp.occupy(route,4.6)
  }
  if(!spots.length){
   const {x,z}=eye,dir=target.sub(eye)
   const bearing=atan2(dir.x,-dir.z)*180/PI
   const tilt=atan2(dir.y+.03,hypot(dir.x,dir.z))*180/PI
   spots.push(['Shrimp crevice',x,z,bearing,tilt,eye.y-site.floor(x,z)])
  }
 }
 return spots
}
