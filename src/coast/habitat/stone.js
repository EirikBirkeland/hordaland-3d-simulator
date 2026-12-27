import * as T from '../../../vendor/three/three.module.js'

// Carve the shoulders with oblique joint planes. Intersecting rays with
// the planes keeps the shell star-shaped even at a deeply chipped corner.
function joints(rand){
 const cuts=[]
 for(let i=0;i<8;i++){
  const x=(i&1?1:-1)*(.25+rand()),y=(i&2?1:-1)*(.25+rand()),z=(i&4?1:-1)*(.25+rand())
  const s=1/(Math.hypot(x,y,z)*(.82+.47*rand()))
  cuts.push([x*s,y*s,z*s])
 }
 return cuts
}

export function stone(center,size,options={},seed=1){
 const {yaw=0,pitch=0,roll=0,detail=8,shape=4,rough=.065,tint=0}=options
 const n=T.MathUtils.clamp(Math.round(detail),2,16), stride=n+1
 const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
 const origin=new T.Vector3(...center), v=new T.Vector3()
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const cuts=joints(rand), split=rand()-.5, dip=.42*rand()-.21, phase=rand()*6.283
 const amount=Math.min(1,rough/.07), p=T.MathUtils.clamp(shape,2,8)
 const positions=[], seams=[], indices=[], ids=new Uint16Array(stride**3)
 const bounds=new T.Box3()

 // Share the integer lattice between all six faces, including the corners.
 // Jitter only within a face or along an edge to preserve ray ordering.
 function coord(i){
  return (i+(i===0||i===n?0:(rand()-.5)*.34*amount))*2/n-1
 }
 function vertex(i,j,k){
  const key=(i*stride+j)*stride+k
  if(ids[key])return ids[key]-1
  const x=coord(i),y=coord(j),z=coord(k)
  const norm=(Math.abs(x)**p+Math.abs(y)**p+Math.abs(z)**p)**(1/p)
  let cut=norm
  for(const plane of cuts)cut=Math.max(cut,x*plane[0]+y*plane[1]+z*plane[2])
  v.set(x,y,z).divideScalar(norm+amount*(cut-norm))
  const fold=.09*Math.sin(v.x*3+v.z*1.6+phase)
  const layer=v.y+dip*v.x-.17*v.z+fold-split
  const seam=1/(1+(layer*n*1.25)**2)
  const ridge=Math.sin(5.3*layer+phase+.42*v.z)
  const grain=.42*ridge+.36*Math.sin(3.8*v.z+2.6*v.x-phase)+.52*(rand()-.5)
  v.multiplyScalar(1+rough*(grain-1.52*seam))
  bounds.expandByPoint(v)
  positions.push(v.x,v.y,v.z)
  seams.push(seam)
  ids[key]=seams.length
  return seams.length-1
 }

 // Cyclic permutations give +X, +Y and +Z faces. Reverse the winding
 // opposite each one and alternate diagonals to break up the grid.
 for(let axis=0;axis<3;axis++)for(const h of [0,n]){
  const point=(u,w)=>axis===0?vertex(h,u,w):axis===1?vertex(w,h,u):vertex(u,w,h)
  for(let u=0;u<n;u++)for(let w=0;w<n;w++){
   const a=point(u,w),c=point(u+1,w+1)
   const b=h?point(u+1,w):point(u,w+1),d=h?point(u,w+1):point(u+1,w)
   if(rand()<.5)indices.push(a,b,c,a,c,d)
   else indices.push(a,b,d,b,c,d)
  }
 }

 // Fit the chipped shell back into the requested local dimensions before
 // rotating it. Broad silver and warm lenses follow the terrain's dip.
 const mid=bounds.getCenter(new T.Vector3())
 const scale=new T.Vector3(...size).divide(bounds.getSize(new T.Vector3()))
 const colors=[], warmth=.32*(rand()-.5)+tint, tone=.88+.22*rand()
 for(let i=0;i<seams.length;i++){
  v.fromArray(positions,3*i).sub(mid).multiply(scale).applyQuaternion(q).add(origin)
  v.toArray(positions,3*i)
  const along=.45*v.x+.893*v.z, across=.405*v.x+.891*v.y-.204*v.z
  const bend=across+.38*Math.sin(.73*along+.3*across)+.11*Math.sin(1.68*along)
  const pale=Math.sin(2.43*bend+.58*Math.cos(.42*v.x+.75*v.y))
  const mineral=.5+.5*Math.sin(1.1*bend+.36*along)
  const light=tone*(1-.34*seams[i])*(.15+.032*pale+.048*mineral+.026*(rand()-.5))
  colors.push(light*(1.03+.21*warmth+.08*mineral),light,light*(.95-.15*warmth-.13*mineral))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
