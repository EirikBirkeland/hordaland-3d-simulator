import * as T from '../../../vendor/three/three.module.js'

// Local x runs from the beak to the feeding end. The straighter edge
// follows the hinge. Only the last three pairs of lips separate.
const margin=[
 [0,0],[.185,-.096],[.535,-.153],[.879,-.173],[1,-.036],
 [.934,.161],[.638,.289],[.356,.22],[.105,.094]
]
const crown=[
 [.113,.009,.069],[.423,-.045,.139],[.718,-.084,.127],
 [.89,.022,.091],[.677,.166,.104],[.337,.118,.112]
]

// Nine points on the margin, six on the vaulted face of each valve.
const valve=[
 [0,1,9],[1,10,9],[1,2,10],[2,11,10],[2,3,11],[3,12,11],
 [3,4,12],[4,5,12],[5,13,12],[5,6,13],[6,14,13],[6,7,14],
 [7,8,14],[8,9,14],[8,0,9],
 [9,10,14],[10,11,13],[10,13,14],[11,12,13]
]

export function mussel(rand){
 const positions=[],rgb=[],indices=[],uv=[]
 const jitter=()=>rand()-.5
 const width=1+.16*jitter(),depth=1+.15*jitter()
 const gape=.009+.041*rand()**1.4
 const blue=new T.Color(0x1c3053).lerp(new T.Color(0x454056),rand())
 const bloom=blue.clone().lerp(new T.Color(0x6796ae),.2+.39*rand())
 const bronze=new T.Color(0x665135).lerp(new T.Color(0xb6a082),rand())
 const lip=blue.clone().lerp(bronze,.06+.34*rand())
 const ink=new T.Color(0x10172a),throat=new T.Color(0x180e15)
 const colours=[bronze,blue,bloom,blue,bloom,blue]
 const shade=.87+.39*jitter()
 function point(u,v,w,c,light=1){
  const k=light*shade*(v<0?.73:1)
  rgb.push(c.r*k,c.g*k,c.b*k)
  uv.push(u,w)
  return positions.push(u-.5,v*depth,(w-.058)*width)/3-1
 }

 // Where the valves part, the common edge recedes into the shadow of
 // the mantle. The other six vertices meet directly along the hinge.
 const seam=margin.map(([u,w],i)=>i>=3&&i<=5?
  point(u-.017,0,w*.92,throat):point(u,0,w,i===0?bronze:ink))
 for(const side of [-1,1]){
  const edge=seam.slice()
  for(let i=3;i<=5;i++){
   const [u,w]=margin[i]
   edge[i]=point(u,side*gape*(i===4?1:.59),w,lip,i===4?1.4:.78)
  }
  crown.forEach(([u,w,h],i)=>{
   edge.push(point(u,side*(h+gape*u*u),w,colours[i],.94+.4*jitter()))
  })
  const face=(a,b,c)=>side>0?indices.push(a,c,b):indices.push(a,b,c)
  for(const [a,b,c] of valve)face(edge[a],edge[b],edge[c])
  for(let i=2;i<6;i++){
   if(i>2)face(edge[i],seam[i],edge[i+1])
   if(i<5)face(seam[i],seam[i+1],edge[i+1])
  }
 }
 const g=new T.BufferGeometry()
 g.name='Blue mussel'
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 g.computeBoundingBox()
 g.translate(0,-g.boundingBox.min.y-.018,0)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return g
}

// The byssus fixes the beak while the opposite end can rise into the
// water column. Find the actual contact after rolling each pair of valves.
export function musselBed(g,rand){
 const {position}=g.attributes
 const lean=new T.Quaternion(),angles=new T.Euler(),axis=new T.Vector3()
 const crown=new T.Vector3()
 // The upper valve is built second. Young shells settle on its domed face.
 for(const i of [22,23,25,26])crown.add(axis.fromBufferAttribute(position,i))
 crown.multiplyScalar(.25)
 function orient(q,scale){
  angles.set(1.46*(rand()-.5),.63*(rand()-.5),.04+.36*rand()**2,'YZX')
  q.multiply(lean.setFromEuler(angles))
  scale.y*=1.04+.33*rand()
  scale.z*=.92+.27*rand()
 }
 function seat(matrix,n,s,color){
  const m=matrix.elements
  const x=axis.setFromMatrixColumn(matrix,0).dot(n)
  const y=axis.setFromMatrixColumn(matrix,1).dot(n)
  const z=axis.setFromMatrixColumn(matrix,2).dot(n)
  let h=Infinity
  for(let i=0;i<position.count;i++)
   h=Math.min(h,x*position.getX(i)+y*position.getY(i)+z*position.getZ(i))
  h+=.059*s
  m[12]-=n.x*h;m[13]-=n.y*h;m[14]-=n.z*h
  // Older valves have a worn, olive-brown periostracum.
  const wear=rand()**3
  color.r*=.79+2.56*wear
  color.g*=.79+.79*wear
  color.b*=1-.68*wear
 }
 return {orient,seat,crown}
}
