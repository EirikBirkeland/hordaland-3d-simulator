import * as T from '../../../vendor/three/three.module.js'

// Draw by true surface area. A vertical cast would miss the walls and
// the undersides of ledges, and vertex counts would favour finer meshes.
export function samples(geometries,floor,contact,rand){
 const face=new T.Triangle(),{a,b,c}=face
 let ia,ib,ic,total=0
 function load(g,i){
  const ix=g.index?.array
  ia=ix?ix[i]:i
  ib=ix?ix[i+1]:i+1
  ic=ix?ix[i+2]:i+2
  face.setFromAttributeAndIndices(g.attributes.position,ia,ib,ic)
 }
 const rocks=geometries.map(g=>{
  const areas=new Float64Array((g.index?.count??g.attributes.position.count)/3)
  for(let i=0;i<areas.length;i++){
   load(g,3*i)
   total+=face.getArea()
   areas[i]=total
  }
  return {g,areas,end:total}
 })

 const anchors=[],up=new T.Vector3(0,1,0),spin=new T.Quaternion()
 const p=new T.Vector3(),n=new T.Vector3(),probe=new T.Vector3()
 // Bound retries even if a formation lies mostly below the seafloor.
 const budget=Math.min(12000,Math.ceil(total*140))
 for(let attempt=0;attempt<budget&&anchors.length<680;attempt++){
  const draw=rand()*total
  const {g,areas}=rocks.find(rock=>draw<rock.end)
  let lo=0,hi=areas.length-1
  while(lo<hi){
   const mid=(lo+hi)>>>1
   if(draw<areas[mid])hi=mid
   else lo=mid+1
  }
  load(g,3*lo)
  // Reflect the upper half of a unit square into the barycentric triangle.
  let u=rand(),v=rand()
  if(u+v>1){u=1-u;v=1-v}
  const w=1-u-v
  p.copy(a).multiplyScalar(u).addScaledVector(b,v).addScaledVector(c,w)
  if(p.y>-.3||p.y<floor(p.x,p.z)+.1)continue
  face.getNormal(n)

  // Let adjoining rocks share patches of dense growth. Give exposed
  // walls and overhangs a slight advantage over sediment-catching tops.
  const patch=.5+.3*Math.sin(.83*p.x+1.09*p.z-.56*p.y)+.2*Math.cos(1.4*p.y-.5*p.z+1.1*p.x)
  if(rand()>(.17+.83*patch*patch)*(1-.28*Math.max(0,n.y)))continue
  // A nearly tangent sphere leaves room for a colony and excludes faces
  // swallowed by another boulder, including in the interior of the stack.
  if(!contact.clear(probe.copy(p).addScaledVector(n,.14),.135))continue
  if(anchors.some(other=>other.p.distanceToSquared(p)<.16*.16))continue

  // Barycentric weights also give the distance to each edge as a
  // fraction of its altitude. Rigid settlers can request a flat disk.
  const inradius=2*face.getArea()*Math.min(u/b.distanceTo(c),v/c.distanceTo(a),w/a.distanceTo(b))
  const ao=g.userData.ao
  const shade=ao?Math.max(.3,Math.min(1,ao[ia]*u+ao[ib]*v+ao[ic]*w)):1
  const q=new T.Quaternion().setFromUnitVectors(up,n).multiply(spin.setFromAxisAngle(up,2*Math.PI*rand()))
  anchors.push({p:p.clone(),n:n.clone(),q,shade,inradius})
 }
 return anchors
}
