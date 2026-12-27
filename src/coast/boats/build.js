// Per-vessel batching. Keep object-space vertices for motion and dual air/dive passes.
import * as T from '../../../vendor/three/three.module.js'

const origin=[0,0,0], one=[1,1,1], up=new T.Vector3(0,1,0)
const box=new T.BoxGeometry()
const matrix=(p,r,s)=>new T.Matrix4().compose(new T.Vector3(...p),
 new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s))

export class Builder {
 constructor(){
  this.xyz=[];this.rgb=[];this.norm=[];this.indices=[]
  this.transform=new T.Matrix4()
  this.color=new T.Color()
 }
 get count(){return this.indices.length/3}
 // Record the cloth span separately so wind animation only uploads this
 // portion of the boat's position and normal buffers.
 cloth(start,axis){
  this.fly={start,end:this.xyz.length,axis}
 }
 at(position,rotation,fn){
  const saved=this.transform
  this.transform=saved.clone().multiply(matrix(position,rotation,one))
  try{fn()}finally{this.transform=saved}
  return this
 }
 _append(g,color,matrix){
  const n=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3()
  const base=this.xyz.length/3
  const {position,normal}=g.attributes
  const c=this.color.set(color)
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(matrix)
   this.xyz.push(v.x,v.y,v.z)
   v.fromBufferAttribute(normal,i).applyNormalMatrix(n)
   this.norm.push(v.x,v.y,v.z)
   this.rgb.push(c.r,c.g,c.b)
  }
  if(g.index)for(const i of g.index.array)this.indices.push(i+base)
  else for(let i=0;i<position.count;i++)this.indices.push(i+base)
  return this
 }
 add(g,color,p=origin,r=origin,s=one){
  if(!g.attributes.normal)g.computeVertexNormals()
  this._append(g,color,this.transform.clone().multiply(matrix(p,r,s)))
  g.dispose()
  return this
 }
 box(p,s,color,r=origin){
  return this._append(box,color,this.transform.clone().multiply(matrix(p,r,s)))
 }
 ball(p,s,color,segments=10,rings=6,r=origin){
  return this.add(new T.SphereGeometry(1,segments,rings),color,p,r,typeof s==='number'?[s,s,s]:s)
 }
 rod(a,b,r,c,sides=7,end=r){
  const p=new T.Vector3(...a),dir=new T.Vector3(...b).sub(p),h=dir.length()
  if(h<1e-7)return this
  const g=new T.CylinderGeometry(end,r,h,sides)
  const m=new T.Matrix4().compose(p.addScaledVector(dir,.5),
    new T.Quaternion().setFromUnitVectors(up,dir.normalize()),new T.Vector3(1,1,1))
  this._append(g,c,this.transform.clone().multiply(m))
  g.dispose()
  return this
 }
 line(points,r,c,sides=5,closed=false){
  // Parallel-transport each ring along the polyline, preserving hose diameter.
  const pts=[]
  for(const p of points){
   const v=new T.Vector3(...p)
   if(!pts.length||v.distanceToSquared(pts.at(-1))>1e-12)pts.push(v)
  }
  if(closed&&pts.length>1&&pts[0].distanceToSquared(pts.at(-1))<1e-12)pts.pop()
  if(pts.length<2)return this
  const n=pts.length,xyz=[],indices=[],nn=[]
  const v=new T.Vector3(),axis=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3()
  const f=new T.Vector3(),g=new T.Vector3()
  for(let i=0;i<n;i++){
   const left=i>0?i-1:closed?n-1:0, right=i<n-1?i+1:closed?0:i
   f.subVectors(pts[i],pts[left]).normalize()
   g.subVectors(pts[right],pts[i]).normalize()
   axis.addVectors(f,g).normalize()
   if(!axis.lengthSq())axis.copy(f)
   if(!i||Math.abs(axis.dot(u))>.999)u.set(Math.abs(axis.x)>.8?0:1,Math.abs(axis.x)>.8?1:0,0)
   w.crossVectors(axis,u).normalize()
   u.crossVectors(w,axis)
   for(let j=0;j<sides;j++){
    const a=j*2*Math.PI/sides
    v.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w,Math.sin(a))
    nn.push(v.x,v.y,v.z)
    v.multiplyScalar(r).add(pts[i]);xyz.push(v.x,v.y,v.z)
    if(i===n-1&&!closed)continue
    const k=i*sides,j1=(j+1)%sides,k1=((i+1)%n)*sides
    indices.push(k+j,k+j1,k1+j1,k+j,k1+j1,k1+j)
   }
  }
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   .setAttribute('normal',new T.Float32BufferAttribute(nn,3)).setIndex(indices)
  return this.add(geo,c)
 }
 tri(a,b,c,col){return this.mesh([...a,...b,...c],[0,1,2],col)}
 quad(a,b,c,d,col){return this.mesh([...a,...b,...c,...d],[0,1,2,0,2,3],col)}
 mesh(positions,indices,color,smooth=true){
  let g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(indices?.length)g.setIndex(Array.isArray(indices)?indices:Array.from(indices))
  if(!smooth&&g.index){const flat=g.toNonIndexed();g.dispose();g=flat}
  return this.add(g,color)
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setIndex(this.indices)
  g.computeBoundingSphere()
  return g
 }
 // Sutherland–Hodgman against the waterline. Discard superstructure for the dive pass.
 submerged(limit=0){
  const out=new Builder(),mapped=new Map(),src=this.xyz
  function copy(i){
   if(!mapped.has(i)){
    mapped.set(i,out.xyz.length/3)
    for(const key of ['xyz','norm','rgb']){
     const a=this[key],k=i*3
     out[key].push(a[k],a[k+1],a[k+2])
    }
   }
   return mapped.get(i)
  }
  const intersect=(i,j)=>{
   const a=i*3,b=j*3,t=(limit-src[a+1])/(src[b+1]-src[a+1]),id=out.xyz.length/3
   for(const key of ['xyz','norm','rgb']){
    const v=this[key]
    for(let k=0;k<3;k++)out[key].push(v[a+k]+(v[b+k]-v[a+k])*t)
   }
   return id
  }
  const ids=this.indices,face=[]
  for(let k=0;k<ids.length;k+=3){
   face.length=0
   let i=ids[k+2]
   for(let d=0;d<3;d++){
    const j=ids[k+d],a=src[3*i+1],b=src[3*j+1]
    if((a-limit)*(b-limit)<0)face.push(intersect(i,j))
    if(b<=limit)face.push(copy.call(this,j))
    i=j
   }
   for(let h=2;h<face.length;h++)out.indices.push(face[0],face[h-1],face[h])
  }
  return out
 }
}
