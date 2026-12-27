import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {PI,cos,sin}=Math
const up=new T.Vector3(0,1,0)
const root=new T.Color(0x492419),russet=new T.Color(0x814423)
const ochre=new T.Color(0xaa722f),straw=new T.Color(0xd3a65c)

// A low, spreading tier of haptera under the shorter ones on the stipe.
// Work in millimetres, with the attachment plane at y = 0.
export function holdfast(seed){
 const rand=random(Math.imul(seed,2654435761)),jitter=()=>rand()-.5
 const positions=[],colors=[],indices=[]
 function vertex(p,c){
  colors.push(c.r,c.g,c.b)
  return positions.push(.001*p.x,.001*p.y,.001*p.z)/3-1
 }
 function step(p,angle,length,height){
  return new T.Vector3(p.x+length*cos(angle),height,p.z+length*sin(angle))
 }

 // A zero radius closes the tip just below the rock. At the other
 // end, each daughter inherits half of its parent's terminal ring.
 function branch(path,radii,base,tip,ring=null,twist=0){
  const terminal=radii.at(-1)===0
  const sides=ring?.length??6,last=radii.length-(terminal?2:1)
  for(let i=ring?1:0;i<=last;i++){
   const axis=path[Math.min(path.length-1,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize()
   const across=new T.Vector3().crossVectors(axis,up).normalize()
   const rise=new T.Vector3().crossVectors(across,axis)
   const row=[],t=i/last
   const color=base.clone().lerp(tip,t)
   const contact=terminal?t*t:0
   // Widen and flatten each pad where it presses against the substrate.
   const r=radii[i],w=r*(1+.52*contact),h=r*(.91-.51*contact)
   for(let k=0;k<sides;k++){
    const a=k*2*PI/sides+twist*(1-t)
    const point=path[i].clone().addScaledVector(across,w*sin(a)).addScaledVector(rise,h*cos(a))
    const shade=.88+.19*cos(a)+.14*jitter()-.27*contact
    row.push(vertex(point,color.clone().multiplyScalar(shade)))
   }
   if(ring){
    for(let k=0;k<sides;k++){
     const next=(k+1)%sides
     indices.push(ring[k],ring[next],row[k],row[k],ring[next],row[next])
    }
   }else{
    const cap=vertex(path[0].clone().addScaledVector(axis,-r),color)
    for(let k=0;k<sides;k++)indices.push(cap,row[(k+1)%sides],row[k])
   }
   ring=row
  }
  if(terminal){
   const cap=vertex(path[last+1],root)
   for(let k=0;k<sides;k++)indices.push(cap,ring[k],ring[(k+1)%sides])
  }
  return ring
 }

 const phase=2*PI*rand(),count=9+Math.floor(3*rand())
 for(let i=0;i<count;i++){
  const a=phase+2*PI*i/count+.25*jitter()
  const bend=.56*jitter(),reach=77+36*jitter(),height=54+28*jitter()
  const base=new T.Vector3(8*cos(a),height,8*sin(a))
  const knee=step(base,a+bend,reach,.48*height+8*jitter())
  const arm=root.clone().lerp(russet,.59+.4*rand())
  const color=arm.clone().lerp(ochre,.31+.6*rand())
  const ring=branch([base,step(base,a-bend*.6,reach*.31,.78*height),
   step(base,a+bend*.62,reach*.66,.66*height+10*jitter()),knee],
   [12,11,9.6,9],root,arm)

  // Interleave long climbing forks and shorter fingers tucked beneath.
  const split=rand()<.5?1:-1
  for(const side of [-1,1]){
   const seam=side>0?ring.slice(0,4):[ring[0],...ring.slice(3)]
   const dir=a+bend+side*(.39+.26*rand())
   const turn=.76*jitter(),length=39+13*jitter()
   const middle=step(knee,dir,length*.48,.78*knee.y+8*jitter())
   const joint=step(knee,dir+turn*.4,length,13+8*jitter())
   const end=dir+turn,twist=-side*PI/4
   if(side!==split){
    const pad=step(joint,end,19+12*rand(),6)
    branch([knee,middle,joint,pad,step(pad,end-.38*side,9,-4)],
     [9,6.5,4.5,3.8,0],arm,color,seam,twist)
    continue
   }
   const [top,left,bottom,right]=branch([knee,middle,joint],[9,6.5,5.8],arm,color,seam,twist)
   // Both tips share a shallow crease through the centre of the fork.
   const centre=vertex(step(joint,end,2,joint.y-1),color)
   for(const sign of [-1,1]){
    const fork=sign>0?[top,left,bottom,centre]:[top,centre,bottom,right]
    const curl=end+sign*(.53+.24*rand()),span=26+10*jitter()
    const pad=step(joint,curl,span,5)
    const fresh=color.clone().lerp(straw,.52*rand())
    branch([joint,step(joint,curl,.48*span,.66*joint.y+2+2*jitter()),
     pad,step(pad,curl-.57*sign,9,-4)],[5.8,3.8,3.2,0],color,fresh,fork)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}
