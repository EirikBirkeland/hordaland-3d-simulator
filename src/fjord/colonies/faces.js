import * as T from '../../../vendor/three/three.module.js'

// A skerry, an overhang and the inside of a cave can all occupy the same
// chart column. Sample the exposed triangles, keeping each small colony
// within the face it settled on. This preserves both sides of a fracture.
export function ledgePatches(site,group,rand,patch){
 const triangle=new T.Triangle(),{a,b,c}=triangle
 const center=new T.Vector3(),normal=new T.Vector3(),point=new T.Vector3()
 const face={center,sample(offset,p,n){
  p.addVectors(center,offset)
  if(!triangle.containsPoint(p))return false
  n.copy(normal)
  return true
 }}
 for(const mesh of group.children){
  if(!mesh.userData.ledge)continue
  const g=mesh.geometry,pos=g.attributes.position,q=g.index?.array
  const end=q?.length??pos.count
  for(let i=0;i<end;i+=3){
   a.fromBufferAttribute(pos,q?q[i]:i)
   b.fromBufferAttribute(pos,q?q[i+1]:i+1)
   c.fromBufferAttribute(pos,q?q[i+2]:i+2)
   // A square metre of the shallow tidal rock has many more small
   // facets than a square metre of deep wall.
   const density=a.y> -3.5?49:a.y> -13?4.3:1.45
   const count=Math.min(6,Math.floor(triangle.getArea()*density+rand()))
   if(!count)continue
   triangle.getNormal(normal)
   for(let j=0;j<count;j++){
    const s=Math.sqrt(rand()),t=rand()*s
    point.copy(a).multiplyScalar(1-s).addScaledVector(b,s-t).addScaledVector(c,t)
    if(point.y>-.19||point.y<site.floor(point.x,point.z)+.035)continue
    center.subVectors(point,normal)
    patch(face,point,normal)
   }
  }
 }
}
