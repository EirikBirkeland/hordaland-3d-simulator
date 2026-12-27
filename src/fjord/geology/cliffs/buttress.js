import * as T from '../../../../vendor/three/three.module.js'

const {sin,cos,abs,min,max}=Math
const sat=x=>min(1,max(0,x))
const feldspar=new T.Color(0x948878),mica=new T.Color(0x48474a)
const quartz=new T.Color(0xc5ba9f),oxide=new T.Color(0x875243)

// Fraction of the height, inner and outer edges, quartz and mica.
// A thin pale lens projects just above a weathered recess in the rock.
const beds=[
 [0,   -.93,.94,0,.54],
 [.06,-1,   1,  0,.31],
 [.23,-.96,.91,0,.12],
 [.38,-.91,.95,0,0],
 [.41,-.82,.81,0,.89],
 [.43,-.88,.92,0,.52],
 [.44,-.9, .93,1,0],
 [.46,-.9, .93,.27,0],
 [.69,-.84,.83,0,.21],
 [.89,-.73,.62,0,.08]
]

export function buttress({site,frame,rand,add,ao}){
 for(const side of [-1,1]){
  const phase=6.28*rand(),points=[],colors=[],index=[]
  const breaks=side<0?[-7,-5.1,-1.9,.31,1.93,5.54,7]:[-7,-4.3,-3.1,-.6,2.93,4.3,7]
  const heights=side<0?[6.7,8.6,9.5,8.7,7.3,6.3]:[6.2,7.6,8.2,9.3,8.6,6.8]
  const n=beds.length,stride=2*n+3
  function face(a,b,c){
   if(side>0)index.push(a,b,c)
   else index.push(a,c,b)
  }
  function quad(a,b,c,d){
   if(points[a].distanceToSquared(points[c])<points[b].distanceToSquared(points[d])){
    face(a,b,c);face(a,c,d)
   }else{
    face(a,b,d);face(b,c,d)
   }
  }

  // A single ring runs up the inner wall, over the crest and down
  // to the buried outer toe. Offset the beds on either side of a joint.
  function ring(s,height,slip,cut){
   const start=points.length,end=sat((abs(s)-6.37)/.63)
   const lift=.22*sin(1.21*s+phase)-.72*end
   const lens=.45+.42*cos(.93*s+phase)+.11*sin(2.51*s)
   function point(t,u,vein=0,dark=0){
    const joint=cut*sat(.66+.37*cos(5*t+phase+s)+.16*sin(9*t+u))
    const width=1.71+.1*cos(s+phase)-.37*end-.59*joint
    const shift=slip+.12*sin(.84*s+3.1*t+phase)+.058*cos(8*t-1.21*s)
    const chip=.038*sin(17*t+2.6*s+u)+.023*cos(9*u+5*s)
    const x=side*(6.8+shift+width*u+chip)
    // Keep the rings planar along the shear and preserve bed order
    // through the narrow lip, even at the deepest part of a fissure.
    const dip=.46*sin(.82*s+phase)+.31*side*Math.sign(u)+1.8*slip
    const y=t*(height+lift-.94*cut)+4*t*(1-t)*dip
    const z=s+.111*(y-4)+.094*(x-side*6.8)
    const p=frame(x,y,z)
    if(!t)p.y=min(p.y,site.floor(p.x,p.z))-1
    points.push(p)

    const fold=.89*y+.35*x-.29*z+.14*sin(x+z+phase)
    const band=.51+.24*cos(2.1*fold)+.14*sin(4.7*fold+phase)
    const stain=sat(.78*sin(1.27*x-.72*y+s)-.28)
    const c=mica.clone().lerp(feldspar,band).lerp(oxide,.43*stain)
     .lerp(mica,dark).lerp(quartz,vein*lens)
    c.multiplyScalar((.76+.23*t+.13*rand()+chip)*(1-.71*joint)*(1-.3*dark))
    colors.push(c.r,c.g,c.b)
   }
   for(const [t,u,,vein,dark] of beds)point(t,u,vein,dark)
   point(.97,-.51);point(1,-.18);point(.96,.42)
   for(let j=n-1;j>=0;j--){
    const [t,,u,vein,dark]=beds[j]
    point(t,u,vein,dark)
   }
   if(start)for(let j=0;j<stride;j++){
    const a=start+j,b=start+(j+1)%stride
    quad(a-stride,a,b,b-stride)
   }
  }

  // Narrow cuts close into intact stone at different depths. Leave
  // both mouths chipped back and carry the same seams across the ends.
  for(let k=0;k<heights.length;k++){
   const slip=.22*(rand()-.5),lean=.72*(rand()-.5)
   for(const t of [0,.04,.16,.39,.66,.86,.96]){
    const s=T.MathUtils.lerp(breaks[k],breaks[k+1],t)
    const cut=t===0&&k>0?.87+.13*rand():t===.04||t===.96?.08:0
    ring(s,heights[k]+lean*(t-.5),slip,cut)
   }
  }
  ring(7,heights.at(-1),0,0)
  for(const last of [false,true]){
   const at=i=>last?points.length-1-i:i
   const opposite=i=>at(stride-1-i)
   for(let i=0;i<n-1;i++)quad(at(i),at(i+1),opposite(i+1),opposite(i))
   face(at(n-1),at(n),at(n+1))
   face(at(n-1),at(n+1),opposite(n-1))
   face(opposite(n-1),at(n+1),opposite(n))
  }

  const g=new T.BufferGeometry().setFromPoints(points)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  add(g)
  for(let z=-6.6;z<=6.6;z+=1.2){
   const p=frame(side*7.6,0,z-.42)
   ao?.shade(p.x,p.z,2.12,.22)
  }
 }
}
