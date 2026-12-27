import * as T from '../../../../vendor/three/three.module.js'

const {sin,cos,min,max,abs}=Math
const sat=x=>min(1,max(0,x))
const quartz=new T.Color(0xd2c4ad),mica=new T.Color(0x353638),rust=new T.Color(0x925943)

// From the inner toe over a plucked face, a glacially rounded crown and
// the broken outer slope. The last two columns mark mica and quartz beds.
const section=[
 [0,0],[.011,.084],[.054,.124],[.079,.2],[.094,.284,.45],
 [.123,.309,.93],[.104,.321,.55],[.077,.347],[.067,.438],
 [.079,.469,.85],[.072,.478,0,.61],[.068,.492,0,.91],[.075,.503,.55],
 [.098,.574],[.157,.625,.34],[.19,.634,.92],[.174,.661,.76],
 [.156,.702],[.174,.811,.15],[.22,.874],[.245,.935],[.292,.968],
 [.392,1],[.494,.992],[.54,.96,.19],[.577,.885,.83],[.62,.923,.17],
 [.7,.889],[.783,.781],[.809,.607,.48],[.864,.56],[.93,.376],[1,0]
]
const bends=[-6.81,-4.7,-2.88,-.92,1.4,3.48,4.91,6.81]
const shift=[-.09,.42,-.54,-.19,.56,-.43,-.27,.18]

// At a narrow V cut the larger facet can pull a shared vertex normal
// behind its neighbour. Tilt those normals back into the open joint.
function jointNormals(g,index){
 g.computeVertexNormals()
 const {normal,position}=g.attributes
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
 for(let i=0;i<index.length;i+=3){
  a.fromBufferAttribute(position,index[i])
  b.fromBufferAttribute(position,index[i+1]).sub(a)
  c.fromBufferAttribute(position,index[i+2]).sub(a)
  b.cross(c).normalize()
  for(let j=i;j<i+3;j++){
   const k=index[j]
   const d=n.fromBufferAttribute(normal,k).dot(b)
   if(d>=.04)continue
   n.addScaledVector(b,.04-d).normalize()
   normal.setXYZ(k,n.x,n.y,n.z)
  }
 }
}

export function ravine({site,frame,rand,add,ao}){
 const jitter=()=>rand()-.5
 for(const side of [-1,1]){
  const pos=[],rgb=[],index=[]
  const base=new T.Color(side===1?0x81786d:0x746f69)
  const phase=rand()*6.28
  const stride=section.length+1
  const face=(a,b,c)=>side===1?index.push(a,b,c):index.push(a,c,b)
  const joints=bends.map(()=>.45+.54*rand())
  function vertex(p,c){
   pos.push(p.x,p.y,p.z)
   rgb.push(c.r,c.g,c.b)
  }
  // Samples bunch up at cross-joints. The bend is shared by the two
  // walls while the depth and inclination of each break vary separately.
  function slice(z,offset,joint){
   const start=pos.length/3
   const end=abs(z)/6.81
   const shoulder=sat((1-end)*(2.38+.68*side*sin(z*.41)))
   const mouth=1-shoulder
   const inner=1.38+side*offset+.92*mouth+.078*cos(1.8*z+phase)
   const outer=5.57-.92*mouth+.26*sin(z*.85+phase)+.09*jitter()
   const rise=(6.98+.47*sin(z*.7+phase)+.27*cos(z*1.48+phase))*shoulder
   const lens=sat(.52+.47*cos(1.47*z)+.27*sin(3*z+phase))
   const startPoint=frame(side*inner,0,z),endPoint=frame(side*outer,0,z)
   const foot=min(site.floor(startPoint.x,startPoint.z),site.floor(endPoint.x,endPoint.z))-.82
   for(let row=0;row<section.length;row++){
    const [u,v,dark=0,seam=0]=section[row]
    const fold=.32*sin(.72*z+.33*side)+.12*cos(z*1.3+u*3)
    const split=joint*(.7+.28*sin(2*v+phase+z))
    const flake=sin(6*u+z*2.4+phase)*cos(14*v-1.7*z)
    const t=u+v*(1-u)*(.045*sin(5*v+z)+.026*flake+.017*jitter())
    const x=inner+(outer-inner)*(t*shoulder+mouth*row/(section.length-1))+split*v*(1-u)*.65
    const h=rise*(v+v*(1-v)*fold)*(1-.29*split)+v*shoulder*(.076*flake+.04*jitter())
    const along=z+(1-end*end)*(.088*h-.067*(x-3))
    const p=frame(side*x,0,along)
    p.y=site.floor(p.x,p.z)+h-.82*(1-sat(v*11)*shoulder)
    if(end===1)p.y=foot
    const stain=sat(.53*sin(.91*z+8*u-4*v)+.39*cos(7*v+phase))
    const c=base.clone().lerp(mica,dark*(.62+.26*lens)).lerp(rust,.54*stain)
      .lerp(quartz,seam*(.12+.88*lens))
    const exposure=(.46+.46*v+.14*u)*(1-.69*split)*(1-.27*dark)
    vertex(p,c.multiplyScalar(exposure*(1+.15*jitter()+.06*flake)))
   }
   const bottom=frame(side*(inner+outer)*.5,0,z)
   bottom.y=foot-2
   vertex(bottom,base.clone().multiplyScalar(.18))
   if(start)for(let i=0;i<stride;i++){
    const a=start+i,b=start+(i+1)%stride
    face(a-stride,a,b)
    face(a-stride,b,b-stride)
   }
   if(end===1)for(let i=0;i<section.length-1;i++){
    const a=start+i,back=start+section.length
    if(z<0)face(back,a,a+1)
    else face(back,a+1,a)
   }
  }
  for(let i=0;i<bends.length-1;i++){
   const a=bends[i],b=bends[i+1]
   for(const t of [0,.066,.265+.09*jitter(),.51+.13*jitter(),.74+.09*jitter(),.941]){
    const z=a+(b-a)*t
    const joint=i&&t===0?joints[i]:t<.1||t>.9?.08:0
    slice(z,shift[i]+(shift[i+1]-shift[i])*t,joint)
   }
   const p=frame(side*(1.75+side*shift[i]),0,a)
   ao.shade(p.x,p.z,2.54,.59)
  }
  slice(bends.at(-1),shift.at(-1),0)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  jointNormals(g,index)
  add(g)
 }
}
