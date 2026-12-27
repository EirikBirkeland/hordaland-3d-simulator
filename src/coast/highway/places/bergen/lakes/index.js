import {random} from '../../../../../sites.js'
import {water} from '../../romarheim/water.js'
import {lakes} from './data.js'
import {lakes as cityLakes} from './city.js'

// Shore sections visible beside the open carriageway. Leave distant
// banks and the high ground over the tunnel to the terrain and forest.
const banks={
 Husdalsvatnet:[[9855,16554],[9937,16810],[10212,17014],[10418,17366],
   [10710,17734],[10760,18145],[10636,18430],[10455,18582],[10380,18802]],
 Fyllingsnestjørna:[[4614,23830]],
 Hjelmåsvatnet:[[3067,23882],[3092,23986],[3067,24132]],
 Kråvatnet:[[3795,36302]],
 Langavatnet:[[2674,36946],[2331,36873],[2254,36817]],
 Forvatnet:[[1495,37669],[1446,37788]],
 Griggastemma:[[1045,39785],[959,39585]],
 Jordalsvatnet:[[1179,41410],[1087,41529]]
}
const sedge=[0x969545,0x76843f,0xa39756,0x637337,0x8e8948]
const gneiss=[0x68706e,0x777c73,0x85867e,0x737676]

function reeds(f,rand){
 const h=.57+.48*rand()
 for(let i=0;i<11;i++){
  const a=i*2.4,r=.066*Math.sqrt(i)
  const u=r*Math.cos(a),v=r*Math.sin(a)
  const w=.025+.03*rand()
  const tip=[1.7*u+.09,h*(.67+.47*rand())-.6*r,1.7*v]
  f.tri([u-w,-.12,v],[u+w,-.12,v+.048],tip,sedge[Math.floor(rand()*sedge.length)],[.33,.55,1.4])
  if(i<2)f.tri([tip[0]-.016,tip[1]-.12,tip[2]],tip,
    [tip[0]+.037,tip[1]-.035,tip[2]+.03],0x85613c)
 }
}

function stone(f,rand){
 const w=.28+1.3*rand()**2,d=w*(.43+.36*rand()),h=w*(.3+.35*rand())
 const color=gneiss[Math.floor(rand()*gneiss.length)]
 const top=[w*.19,h,-d*.17],rim=[],base=[]
 for(let i=0;i<5;i++){
  const a=(i+.3*rand())*Math.PI*.4
  const x=w*Math.cos(a),z=d*Math.sin(a)
  base.push([x,-w*.47,z])
  rim.push([.72*x,h*(.35+.4*rand()),.74*z])
 }
 for(let i=0;i<5;i++){
  const j=(i+1)%5
  f.quad(base[i],rim[i],rim[j],base[j],color,[.24,.93,.88,.27])
  f.tri(rim[i],top,rim[j],color,[.93,1.1,.88])
 }
}

function bank(g,height,{points,y},centres){
 const rand=random(Math.floor(y*11987))
 // The exported outer rings run clockwise in x,z. Offset along their
 // left normal and sample the finished ground before placing each clump.
 for(let i=0;i<points.length;i++){
  const [a,b]=points[i],[c,d]=points[(i+1)%points.length]
  const length=Math.hypot(c-a,d-b)
  const dx=(c-a)/length,dz=(d-b)/length
  for(let t=rand()*8;t<length;t+=7+rand()*6){
   const x=a+dx*t,z=b+dz*t
   if(!centres.some(([u,v])=>(x-u)**2+(z-v)**2<44**2))continue
   const rocky=rand()<.37
   for(let j=0;j<9;j++){
    const along=(rand()-.5)*6,across=rand()*2.9-.64
    const X=x+along*dx-across*dz,Z=z+along*dz+across*dx,Y=height(X,Z)
    if(Y<y-.26||Y>y+(rocky ? .67 : .32))continue
    const f=g.local(X,Y,Z,Math.atan2(-dz,dx)+.57*(rand()-.5))
    if(rocky)stone(f,rand)
    else reeds(f,rand)
   }
  }
 }
}

export function build(scene){
 water(scene,lakes,3)
 water(scene,cityLakes,3)
 const g=scene.g.near(180)
 for(const lake of lakes){
  const centres=banks[lake.name]
  if(centres)bank(g,scene.height,lake,centres)
 }
}
