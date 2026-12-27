import {BufferAttribute} from '../../../vendor/three/three.module.js'
import {anatomy} from '../../surface/anatomy.js'
import {landmarks} from './landmarks.js'

const {abs,max,min,sin,round,PI,sqrt}=Math
const limit=v=>max(0,min(1,v))
function fade(a,b,v){
 const t=limit((v-a)/(b-a))
 return t*t*(3-2*t)
}

function mandible(u,y,mouth){
 const [tip,front,hinge,back,arch=0]=mouth
 if(u>=hinge||u<tip-15)return 0
 const t=limit((u-tip)/(hinge-tip))
 const seam=front+(back-front)*t+arch*sin(PI*t)
 const lip=max(1.7,(hinge-tip)*.043)
 // The seam remains a narrow strip of flexible tissue. Below it, even
 // projecting teeth and chin barbels turn rigidly with the lower jaw.
 const throat=tip>20?fade(tip-10,tip+1,u):1
 return throat*fade(1,.8,t)*fade(lip,-lip,y-seam)
}

function operculum(u,y,z,rig){
 const [rear,lo,hi,sweep,width]=rig.gill
 if(y<=lo||y>=hi||u<rear-sweep-width||u>rear+width)return 0
 const v=(y-lo)/(hi-lo),h=2*v-1
 const edge=fade(1,.56,abs(h))*fade(.28,.80,z/width)*fade(1.35,1.05,z/width)
 if(rig.spacing){
  // Five independent creases on sharks. The thin skin between them also
  // expands slightly. The rear crease must end before the pectoral fin.
  const d=(u-rear)/rig.spacing
  return edge*fade(2.65,2.10,abs(d))*(.58+.42*fade(.5,.05,abs(d-round(d))))
 }
 let rim=rear-sweep*h*h
 if(rig.depth&&!rig.simple)rim=153+91*sqrt(max(0,1-h*h))-13*h
 else if(rig.hooked)rim=rear-sweep*(1-v)**3
 // A wide anchored leading edge and narrower trailing edge model the
 // hinge of the gill cover without pulling the whole cheek outwards.
 return edge*fade(-.97,-.08,(u-rim)/width)*fade(.49,.015,(u-rim)/width)
}

// Compute once per cached mesh. The tissue mask already separates eyes from
// the overlapping cheek and the fine catchlights from neighbouring spots.
export function motionWeights(id,part,size,level){
 const rig=landmarks(id,level),g=part.geometry
 const p=g.attributes.position
 const tissue=rig.simple?null:g.attributes.tissue||anatomy(id,part,size)
 const [ex,ey,rx,ry]=rig.eye
 const out=new Uint8Array(4*p.count),scale=1000/size
 const curve=rig.curve
 const rear=rig.gill[0]
 for(let i=0;i<p.count;i++){
  const u=500-p.getX(i)*scale,y=p.getY(i)*scale
  const mid=curve?curve*sin(PI*u*.001)*sin(2.7*PI*u*.001-.58):0
  const z=abs(p.getZ(i)*scale-mid)
  let mobile=1
  if(abs(u-ex)<1.32*rx&&abs(y-ey)<1.32*ry){
   const r=sqrt(((u-ex)/rx)**2+((y-ey)/ry)**2)
   if(rig.simple||tissue.getY(i)>.45)out[i*4]=round(255*fade(1.05,.61,r))
   // The large lower eyelid on lanternfish overlaps the upper lip.
   mobile=fade(1.05,1.32,r)
  }
  if(u<rig.mouth[2])out[i*4+1]=round(255*mobile*mandible(u,y,rig.mouth))
  out[i*4+2]=round(255*mobile*operculum(u,y,z,rig))
  // The head is bony. Contraction runs through myotomes behind the gills
  // and dies out before the free membrane of the caudal fin.
  out[i*4+3]=round(255*fade(rear,rear+145,u)*fade(888,677,u)*fade(115,72,z))
 }
 // Keep every canine rigid even where it crosses the moving mouth seam.
 for(const {first,end,lower} of g.userData.canines??[]){
  for(let i=first;i<end;i++)out[4*i+1]=lower?255:0
 }
 return new BufferAttribute(out,4,true)
}
