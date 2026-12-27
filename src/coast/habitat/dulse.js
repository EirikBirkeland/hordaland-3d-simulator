import * as T from '../../../vendor/three/three.module.js'

// Sea oak (Phycodrys rubens). Each tuft is one mesh, from the little
// attachment disc to the distal ends of the five branching blades.
function seaOak(anchor,rand){
 const positions=[],colors=[],indices=[]
 const {sin,cos,PI}=Math
 const start=new T.Color(0x511b2b),tip=new T.Color(0xd9615a)
 const pigment=new T.Color(0x832039).lerp(new T.Color(0xb33740),rand())
 const vein=new T.Color(0xe58874),paint=new T.Color(),tissue=new T.Color()
 const edge=new T.Color(),ribColor=new T.Color()
 function vertex(p,c){
  positions.push(p.x,p.y,p.z)
  colors.push(c.r,c.g,c.b)
 }
 const p=new T.Vector3()
 vertex(p.set(0,.002,0),start)
 for(let i=0;i<8;i++){
  const a=i*PI/4,r=.0045+rand()*.001
  vertex(p.set(r*cos(a),-.0007,r*sin(a)),start)
  indices.push(0,1+(i+1)%8,1+i)
 }

 // Project a common current onto the shelf, allowing each blade to
 // twist on its own axis. Anchors have random spins about their normal.
 const flow=new T.Vector3(.28,0,.14).applyQuaternion(anchor.q.clone().invert())
 flow.y=0
 const root=new T.Vector3(),centre=new T.Vector3(),axis=new T.Vector3()
 const side=new T.Vector3(),face=new T.Vector3()
 const size=.112+rand()*.038,azimuth=rand()*2*PI
 function blade(i,lobes){
  const a=azimuth+2.4*i+.45*rand(),x=cos(a),z=sin(a)
  const lean=.19+.16*i+.21*rand(),h=cos(lean),s=sin(lean)
  const length=size*(1-.085*i)*(.88+rand()*.12)
  const width=length*(.144+.051*rand())
  const phase=rand()*2*PI,twist=1.4*rand()-.7,bend=.24+.42*rand()
  const red=pigment.clone().multiplyScalar(.7+.41*rand())
  root.set(.0015*x,.0005,.0015*z)
  axis.set(s*x,h,s*z)
  side.set(-z,0,x)
  face.set(h*x,-s,h*z)
  let prev

  function spine(t){
   const u=length*t
   return centre.copy(root).addScaledVector(axis,u).addScaledVector(flow,u*t)
    .addScaledVector(face,u*(t-.55)*bend).addScaledVector(side,.087*u*sin(phase+6*t))
  }

  // Five vertices across. A narrow, raised midrib separates the two
  // laminae. Each pair of teeth sweeps forward along its lateral veins.
  function row(t,left,right,sweep,rib){
   spine(t)
   const roll=twist*(2*t-1)+.41*sin(phase+5*t),c=cos(roll),d=sin(roll)
   const fold=.16*sin(phase+12*t)
   const k=positions.length/3
   tissue.copy(start).lerp(red,Math.min(1,t*3.7)).lerp(tip,.26*t)
   function station(across,out,forward,color){
    p.copy(centre).addScaledVector(side,c*across-d*out)
     .addScaledVector(face,d*across+c*out).addScaledVector(axis,forward)
    vertex(p,color)
   }
   const half=.00074-.00039*t
   edge.copy(tissue).lerp(tip,.22+rib*.24)
   ribColor.copy(tissue).lerp(vein,rib*.28)
   station(-left,left*(fold-.08),sweep*left,edge)
   station(-half,0,0,ribColor)
   station(0,.43*half,0,paint.copy(tissue).lerp(vein,.43-.19*t))
   station(half,0,0,ribColor)
   station(right,right*(fold+.08),sweep*right,edge)
   if(prev!==undefined){
    for(let j=0;j<4;j++)indices.push(prev+j,prev+j+1,k+j,k+j,prev+j+1,k+j+1)
   }
   prev=k
  }
  row(0,.0012,.0012,0,0)
  row(.09,.0014,.0014,0,0)
  for(let l=0;l<lobes;l++){
   const step=.8/lobes,t=.13+step*l
   const w=width*(.56+.44*sin(PI*(l+.5)/lobes))
   const left=w*(.72+.35*rand()),right=w*(.72+.35*rand())
   // The cuts seldom match perfectly across the blade.
   row(t,left*(.42+.28*rand()),right*(.42+.28*rand()),.24,0)
   row(t+.28*step,.88*left,.86*right,.35,0)
   row(t+.44*step,left,right,.38,1)
   row(t+.77*step,left*(.77+.2*rand()),right*(.77+.2*rand()),.29,0)
  }
  row(.961,.27*width,.23*width,.13,0)
  vertex(spine(1),paint.copy(tissue).lerp(tip,.55))
  for(let j=0;j<4;j++)indices.push(prev+j,prev+j+1,prev+5)
 }
 for(const [i,lobes] of [5,4,4,3,3].entries())blade(i,lobes)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function dulse({site,select,rand,emit}){
 const count={gallery:11,wall:8,rift:7}[site.id]
 if(!count)return
 const exposed=({p,n,shade})=>n.y>.42&&p.y>-10.5&&shade>.68&&
  (!site.roof||site.roof(p.x,p.z)<p.y+.004)
 const centres=select(3,exposed,.08)
 if(!centres.length)return
 const tufts=centres.slice()
 for(const range of [.9,1.8,3.6]){
  if(tufts.length===count)break
  const near=a=>centres.some(c=>a.p.distanceToSquared(c.p)<range*range)
  tufts.push(...select(count-tufts.length,a=>near(a)&&exposed(a),.08))
 }
 // 716 triangles per tuft, at most 7,876 at any one site.
 for(const a of tufts)emit(a,seaOak(a,rand))
}
