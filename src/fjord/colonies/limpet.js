import * as T from '../../../vendor/three/three.module.js'

const {cos,sin,PI}=Math

// A limpet needs a clear footprint to seal its rim against the stone.
// Coalesce nearby candidates after placement so other patches keep their
// original seeds. An X sweep also catches neighbours across facet edges.
export function grazingRoom(records){
 const accepted=[]
 let widest=0
 for(const record of records){
  const m=record.matrix.elements
  record.radius=.51*Math.hypot(m[0],m[1],m[2])
  widest=Math.max(widest,record.radius)
 }
 records.sort((a,b)=>a.matrix.elements[12]-b.matrix.elements[12])
 for(const record of records){
  const m=record.matrix.elements
  let clear=true
  for(let i=accepted.length-1;i>=0;i--){
   const other=accepted[i],n=other.matrix.elements
   const dx=m[12]-n[12]
   if(dx>record.radius+widest)break
   if(dx*dx+(m[13]-n[13])**2+(m[14]-n[14])**2<(record.radius+other.radius)**2){
    clear=false
    break
   }
  }
  if(clear)accepted.push(record)
 }
 return accepted
}

// The ridges fan out from a worn apex toward the front of the shell.
// Each pair of sectors shares one of the broader facets of the foot.
export function limpet(rand){
 const xyz=[],rgb=[],index=[]
 function point(x,y,z,tint,light=1){
  const c=new T.Color(tint).multiplyScalar(light)
  rgb.push(c.r,c.g,c.b)
  return xyz.push(x,y,z)/3-1
 }
 const width=.78+.09*rand(),rise=.31+.058*rand(),lean=.068+.057*rand()
 const phase=2*PI*rand(),chalk=new T.Color(0xe6ddc6),rust=new T.Color(0x844e32)
 const apex=point(lean,rise,0,chalk)
 const sole=point(.012,-.03,0,0xab8457,.43)
 const foot=[],rim=[],rib=[]
 for(let i=0;i<16;i++){
  const crest=i%2===0
  const a=i*PI/8+(i%8?.076*(rand()-.5):0)
  const u=cos(a),v=width*sin(a)
  const wear=.45+.29*cos(3*a+phase)+.23*rand()
  const color=new T.Color(0xb29a65).lerp(crest?chalk:rust,.24+.73*wear)
  const r=crest?.5:.452+.019*rand()
  const h=.032+.011*sin(5*a+phase)
  rim.push(point(r*u,h+(crest?.011:0),r*v,color,crest?.61:.33))
  const shoulder=crest?.277:.248
  rib.push(point(lean*.48+shoulder*u,rise*.60+(crest?.031:0),shoulder*v,color,crest?1:.76))
  if(crest)foot.push(point(.012+.414*u,-.021,.414*v,0xc6a173,.49+.21*wear))
 }

 // Mirror the diagonals on either side of each rib, keeping the pale
 // rays continuous all the way down to the scalloped margin.
 for(let i=0;i<8;i++){
  const j=i*2,k=j+1,l=(j+2)%16
  const p=foot[i],q=foot[(i+1)%8]
  index.push(rib[j],apex,rib[k],rib[k],apex,rib[l],
   rim[j],rib[j],rim[k],rim[k],rib[j],rib[k],
   rim[k],rib[k],rib[l],rim[k],rib[l],rim[l],
   p,rim[j],rim[k],p,rim[k],q,q,rim[k],rim[l],p,q,sole)
 }
 const g=new T.BufferGeometry()
 g.name='Common limpet'
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 g.computeVertexNormals()
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}
