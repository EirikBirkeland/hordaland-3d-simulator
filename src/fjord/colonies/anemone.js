import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI}=Math
const tau=2*PI

// A narrow inner whorl stands over the mouth. The outer tentacles arch
// out over the rock and trail a little farther in the current.
function tentacle(mesh,a,outer,palette,rand){
 const radial=new T.Vector3(cos(a),0,sin(a))
 const side=new T.Vector3(-sin(a),0,cos(a))
 const base=outer?.171:.101
 const reach=outer?.194+.091*rand():.033+.14*rand()
 const rise=outer?.086+.15*rand():.19+.132*rand()
 const hook=.157*(rand()-.5)
 const root=radial.clone().multiplyScalar(base)
 root.y=.179
 const bend=root.clone().addScaledVector(radial,reach*(.42+.19*rand()))
 bend.addScaledVector(side,.32*hook+.038*(rand()-.5))
 bend.x+=.015
 bend.y+=rise*.73+(outer?.037:.007)
 const tip=root.clone().addScaledVector(radial,reach).addScaledVector(side,hook)
 tip.x+=.032
 tip.y+=rise
 // Sweep the two triangular sections across the curve. Keeping the
 // sections perpendicular to its axis gives the outstretched arms volume.
 const width=.044+.008*rand(),phase=tau*rand(),light=.72+.27*rand()
 function section(p,d,r,c){
  d.normalize()
  const u=side.clone().addScaledVector(d,-side.dot(d)).normalize()
  const v=u.clone().cross(d)
  return Array.from({length:3},(_,i)=>{
   const angle=phase+tau*i/3
   const q=p.clone().addScaledVector(u,r*cos(angle)).addScaledVector(v,r*sin(angle))
   return mesh.v(q.x,q.y,q.z,c,light*(.91+.085*cos(angle)))
  })
 }
 const foot=section(root,bend.clone().sub(root),width,palette.base)
 const mid=section(bend,tip.clone().sub(root.clone().lerp(bend,.49)),width*.68,palette.band)
 const end=mesh.v(tip.x,tip.y,tip.z,palette.tip,light)
 for(let i=0;i<3;i++){
  const j=(i+1)%3
  mesh.tri(foot[i],mid[i],foot[j])
  mesh.tri(foot[j],mid[i],mid[j])
  mesh.tri(mid[i],end,mid[j])
 }
}

function cup(mesh,palette,rand){
 const foot=[],waist=[],rim=[],lip=[]
 for(let i=0;i<12;i++){
  const a=tau*i/12,ruffle=sin(3*a)+.44*cos(5*a)
  const shade=.78+.2*rand()-.24*(i%2)
  function ring(r,y,c){
   return mesh.v(r*cos(a),y,r*sin(a),c,shade)
  }
  foot.push(ring(.269+.021*ruffle,-.043,0x441e29))
  waist.push(ring(.234+.006*ruffle,.116,palette.wall))
  rim.push(ring(.248+.009*ruffle,.234+.008*ruffle,i%2?palette.wall:palette.base))
  if(i%2===0)lip.push(mesh.v(.056*cos(a),.235,.024*sin(a),palette.lip,shade))
 }
 const mouth=mesh.v(0,.174,0,0x340a15)
 for(let i=0;i<12;i++){
  const j=(i+1)%12,k=Math.floor(i/2)
  mesh.tri(foot[i],waist[i],foot[j])
  mesh.tri(foot[j],waist[i],waist[j])
  mesh.tri(waist[i],rim[i],waist[j])
  mesh.tri(waist[j],rim[i],rim[j])
  mesh.tri(rim[i],lip[k],rim[j])
  if(i%2){
   const next=lip[(k+1)%6]
   mesh.tri(rim[j],lip[k],next)
   mesh.tri(lip[k],mouth,next)
  }
 }
}

const blush={wall:0xbb3630,base:0xff8a74,band:0xd84460,tip:0xffddd1,lip:0xffb586}
const lilac={wall:0x8a4939,base:0xf3d7be,band:0xbe68b4,tip:0xffefeb,lip:0xde9173}

export function anemone(rand){
 const xyz=[],rgb=[],indices=[],color=new T.Color()
 const mesh={
  v(x,y,z,c,shade=1){
   color.set(c).multiplyScalar(shade)
   rgb.push(color.r,color.g,color.b)
   return xyz.push(x,y,z)/3-1
  },
  tri(a,b,c){indices.push(a,b,c)}
 }
 const palette=rand()<.55?blush:lilac
 cup(mesh,palette,rand)
 for(let i=0;i<18;i++){
  const angle=tau*(i<12?i:(i-12)*2+.5)/12+.092*(rand()-.5)
  tentacle(mesh,angle,i<12,palette,rand)
 }
 const g=new T.BufferGeometry()
 g.name='Rock anemone'
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}
