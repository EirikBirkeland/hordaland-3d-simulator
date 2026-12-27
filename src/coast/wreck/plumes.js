import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const V=T.Vector3
const {sin,cos,PI}=Math
const [foot,violet,blue,lagoon,mint,frost]=[
 0x191538,0x55417f,0x247ac4,0x1bbac1,0x66f7d5,0xe2ffff
].map(hex=>new T.Color(hex))

export function plumes(seed){
 const rand=random(seed),positions=[],colors=[],glow=[],index=[]
 const drift=.12+.09*rand(),cross=.12*(rand()-.5)
 function vertex(p,c,light,emission){
  colors.push(c.r*light,c.g*light,c.b*light)
  glow.push(emission)
  return positions.push(p.x,p.y,p.z)/3-1
 }
 // A single continuous skin for each stalk and each curled polyp leaf.
 function tube(n){
  let last
  return {
   ring(p,u,v,r,d,c,ao,e){
    const start=glow.length
    for(let k=0;k<n;k++){
     const a=2*PI*k/n
     vertex(p.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,d*sin(a)),
      c,ao*(.94+.06*cos(a)),e)
     if(last!==undefined){
      const j=(k+1)%n
      index.push(last+k,last+j,start+k,start+k,last+j,start+j)
     }
    }
    last=start
   },
   tip(p,e){
    const end=vertex(p,frost,1,e)
    for(let k=0;k<n;k++)index.push(last+k,last+(k+1)%n,end)
   }
  }
 }

 function pen(h,x,z,angle,pairs){
  const phase=rand()*2*PI,twist=1.12*(rand()-.5)
  const size=.38+.62*h,span=(.147+.034*rand())*size
  const tint=blue.clone().lerp(lagoon,rand()*.67)
  // A low arc opens the spray, then the whole colony trails with the flow.
  function centre(t){
   const s=.15+.85*t+.102*sin(PI*t),bend=t*t*h
   return new V(s*x+bend*drift,h*t,s*z+bend*cross+.027*sin(2*PI*t+phase)*t)
  }
  function frame(t){
   const axis=centre(t+.001).sub(centre(t-.001)).normalize()
   const a=angle+twist*(t-.5)+.135*sin(5*t+phase)
   const side=new V(cos(a),0,sin(a))
   side.addScaledVector(axis,-side.dot(axis)).normalize()
   return {axis,side,face:axis.clone().cross(side)}
  }
  const stalk=tube(6)
  for(const t of [-.05,.049,.13,.21,.32,.43,.54,.65,.76,.86,.94,.978]){
   const {side,face}=frame(t)
   const r=size*(.019-.014*t+.008*Math.exp(-((t-.062)**2)/.005))
   const c=t<.13?foot.clone().lerp(violet,(t+.05)/.18):
    t<.5?violet.clone().lerp(tint,(t-.13)/.37):tint.clone().lerp(mint,2*t-1)
   stalk.ring(centre(t),side,face,r,r*.86,c,.53+.46*t,.34*Math.max(0,t-.21))
  }
  stalk.tip(centre(1),1.4)

  // Offset the two rows. Each leaf bows out, curls towards the crown
  // and pinches in just below its little pearl of light.
  for(let i=0;i<pairs;i++)for(const sign of [-1,1]){
   const f=(i+.48+.17*sign+.2*(rand()-.5))/pairs
   const t=.169+.75*f,root=centre(t),{axis,side,face}=frame(t)
   const fullness=sin(PI*f)**.68
   const width=span*(.23+.79*fullness)*(.91+.16*rand())
   const rise=h*(.059+.073*fullness)*(.89+.16*rand())
   const reach=side.multiplyScalar(sign).addScaledVector(face,.21*sin(9*f+phase)+.3*(rand()-.5)).normalize()
   const normal=reach.clone().cross(axis)
   const thickness=size*(.73+.26*fullness)*(.89+.21*rand())
   const light=.68+.22*f+.1*rand(),spark=.92+rand()*.67
   const edge=lagoon.clone().lerp(mint,.12+.59*f+.24*rand())
   const leaf=tube(3)
   function ring(s,r,d,color,ao,e){
    const p=root.clone().addScaledVector(reach,width*s*(1.3-.3*s))
     .addScaledVector(axis,rise*s*(.39+.61*s))
    const tangent=reach.clone().multiplyScalar(width*(1.3-.6*s))
     .addScaledVector(axis,rise*(.39+1.22*s)).normalize()
    const across=normal.clone().cross(tangent)
    leaf.ring(p,across,normal,r*thickness,d*thickness,color,ao,e)
   }
   ring(0,.009,.005,tint,light*.52,.014)
   ring(.36,.018,.009,tint.clone().lerp(edge,.41),light,.047)
   ring(.69,.011,.006,edge,light,.143)
   ring(.85,.005,.004,edge,light,.27)
   ring(.935,.011,.011,edge.clone().lerp(frost,.46),1,.78*spark)
   leaf.tip(root.addScaledVector(reach,width).addScaledVector(axis,rise),spark)
  }
 }

 const hand=rand()<.5?-1:1
 pen(1,.08*(rand()-.5),.04,.64*(rand()-.5),16)
 pen(.76+.102*rand(),hand*(.376+.059*rand()),-.11,.43+.33*rand(),13)
 pen(.631+.096*rand(),-hand*(.361+.077*rand()),.075,-.35-.43*rand(),11)
 pen(.53+.122*rand(),.16*(rand()-.5),-.34,1.16+.5*rand(),10)
 pen(.423+.081*rand(),.24*(rand()-.5),.315,1.68+.53*rand(),8)

 const g=new T.BufferGeometry()
 g.name='Luminous sea pens'
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
 g.setIndex(index)
 g.computeVertexNormals()
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}
