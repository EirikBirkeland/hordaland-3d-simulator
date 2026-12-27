import * as T from '../../../vendor/three/three.module.js'
import {breadth,random} from './common.js'

const {cos,sin,PI}=Math
// Each mat spreads from a few large lobes, with smaller growth round the edges.
// Larger mats occupy bare plate between the low scuttles. Small patches
// climb the bow, just below the first groups of anemones.
const mats=[
 // x, y, side, radius, direction, pigment
 [12.38,.89,1,.123,.14,0],[16.26,1.02,1,.086,-.41,2],
 [21.48,.38,1,.109,.9,1],[23.81,.84,1,.144,-.16,0],
 [29.31,.44,1,.092,-1.33,1],[33.08,1.06,1,.113,.29,2],
 [14.69,.37,-1,.084,-.65,2],[18.63,.79,-1,.125,.18,1],
 [24.82,.51,-1,.137,-.8,0],[30.35,.57,-1,.092,.81,1],
 [33.93,1.61,-1,.099,.12,0],
 [.55,2.67,1,.087,-1.17,3],[2.52,2.19,1,.136,.42,2],
 [3.29,1.63,1,.166,-.23,0],[3.64,1.58,1,.075,.54,1],
 [5.47,2.18,1,.109,.72,1],[8.21,1.14,1,.145,-1.27,3],
 [4.28,1.84,-1,.123,.98,2],[9.23,1.19,-1,.116,-.24,1],
 [21.58,.68,-1,.153,-.73,3],[23.81,1.42,-1,.103,.12,2]
]
const palettes=[
 [0x913f23,0xef7334,0xffc779],
 [0x855327,0xe9ad3d,0xffdf87],
 [0x816949,0xdcc39b,0xffecc0],
 [0x782c21,0xd95330,0xffab79]
]

export function sponge(w){
 const rand=random(74093)
 for(const detail of [false,true]){
  const xyz=[],rgb=[],indices=[]
  for(const [x,y,side,r,turn,pigment] of mats){
   const [root,skin,lip]=palettes[pigment].map(c=>new T.Color(c))
   const color=new T.Color()
   function point(u,v,h,tint,light){
    const X=x+u*cos(turn)-v*sin(turn),Y=y+v*cos(turn)+u*sin(turn)
    xyz.push(X,Y,side*(breadth(X,Y)+h))
    if(tint<0)color.copy(skin).lerp(root,-tint)
    else color.copy(skin).lerp(lip,tint)
    rgb.push(color.r*light,color.g*light,color.b*light)
    return xyz.length/3-1
   }
   function face(a,b,c){
    if(side>0)indices.push(a,b,c)
    else indices.push(c,b,a)
   }

   function lobe(u,v,size,n){
    const radius=r*size,height=radius*(.32+rand()*.49)
    const phase=rand()*2*PI,tilt=.51+rand()*.39
    const dx=.36*(rand()-.5),dy=.32*(rand()-.5)
    const mouth=.094+.093*rand()
    // Follow the steel at every sample. The outer ring is sunk into the
    // plating so there is no gap under the scalloped edge on the counter.
    const rings=detail?[
     [1,-.013,-1,.29],[.71,height*.71,0,.92],[mouth*1.65,height,.84,1],
     [mouth,height*.94,.21,.76],[mouth*.82,height*.68,-1,.14]
    ]:[
     [1,-.019,-1,.25],[.96,height*.24,-.49,.80],[.69,height*.68,0,.99],
     [mouth*2.23,height*.76,.04,.96],[mouth*1.43,height,.93,1],
     [mouth,height*.94,.33,.78],[mouth*.87,height*.61,-1,.08]
    ]
    const base=xyz.length/3
    for(let i=0;i<n;i++){
     const a=i*2*PI/n+phase
     const fold=.15*sin(3*a+phase)+.11*sin(2*a-phase)+.08*cos(5*a)+.19*(rand()-.5)
     const lift=.12*cos(a+phase)+.18*(rand()-.5)
     const spot=.5+.5*sin(3*a+phase+.7*cos(a-phase))
     // Broad radial grooves fade as they reach the lip of the siphon.
     const groove=Math.max(0,sin(5*a-phase)+.4*cos(3*a))
     for(const [width,h,tint,light] of rings){
      const spread=width*(1+fold*(width+.19)),lean=1-width
      const U=u*r+radius*(cos(a)*spread+dx*lean)
      const V=v*r+radius*(sin(a)*spread*tilt+dy*lean)
      point(U,V,h*(1+lift-.18*width*groove),tint,light*(.62+.26*spot+.31*rand()-.19*width*groove))
     }
    }
    // A pale rolled mouth turns inwards to a recessed, dark osculum.
    const well=point(u*r+radius*dx,v*r+radius*dy,height*.55,-1,.046)
    for(let i=0;i<n;i++){
     const a=base+i*rings.length,b=base+((i+1)%n)*rings.length
     for(let j=0;j<rings.length-1;j++){
      face(a+j,b+j,a+j+1)
      face(a+j+1,b+j,b+j+1)
     }
     face(a+rings.length-1,b+rings.length-1,well)
    }
   }
   if(detail){
    // Fewer profile rings on the smallest growths keep the close-up
    // batch indexed with 16-bit offsets even around dense patches.
    const count=4+Math.floor(3*rand())
    for(let i=0;i<count;i++){
     const a=(i+rand()*.82)*2*PI/count
     lobe(cos(a)*(1.51+.5*rand()),sin(a)*(.56+.39*rand()),.24+.31*rand(),6)
    }
   }else{
    lobe(0,0,1,18)
    lobe(1.12,.14+rand()*.24,.68+rand()*.2,13)
    lobe(-1.04,.38-rand()*.76,.51+rand()*.23,11)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  w.add(g,null,detail)
 }
}
