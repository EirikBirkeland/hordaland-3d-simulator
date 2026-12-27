import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

// Sandevegen's turnout descends behind an elongated grass island. Each
// transect follows the outside verge, two grass edges and the inner verge.
// Coincident edges at the two throats give the lanes a shared seam.
const course=[
 [-1,-26, -1,-22.6, -1,-22.6, -1,-19.2],
 [-8,-24.8, -6.8,-21.4, -6.8,-21.4, -5.6,-18.1],
 [-15.8,-22, -12.1,-18.9, -12.1,-18.9, -8.9,-15.9],
 [-19.8,-17.4, -16.3,-15.5, -14.4,-14.2, -10.9,-12.2],
 [-23.4,-11, -19.8,-9.3, -16,-7.8, -12.2,-6.3],
 [-27.2,-2, -23.4,-.3, -17.1,1.2, -13.1,2],
 [-30.2,7, -26.1,8, -17.7,9, -13.5,9.9],
 [-31.1,14, -27,14, -18.5,14, -14.3,14.8],
 [-30.7,20, -26.5,18.9, -19.4,17.2, -15.1,17.6],
 [-28.7,25, -25.1,22, -20.4,19.3, -16.1,18.9],
 [-24.4,28.1, -22.1,24.2, -20.8,21.7, -16.7,19.9],
 [-19.8,29.2, -19,24.7, -19,24.7, -16,20.4],
 [-14.1,29.5, -13.8,25.2, -13.8,25.2, -13.2,21]
]
const blend=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
function smooth(rows){
 const out=[rows[0]]
 for(let i=1;i<rows.length;i++){
  out.push(blend(rows[i-1],rows[i],.25),blend(rows[i-1],rows[i],.75))
 }
 out.push(rows.at(-1))
 return out
}

// Match the gravel lip of the existing carriageway and stop there. Do
// this in world space so the offset remains perpendicular on the bend.
function throat({x,z},road,side){
 const i=road.points.findIndex(p=>p[1]>=z+side*25)
 const [a,b]=road.points[i-1],[u,v]=road.points[i]
 const len=Math.hypot(u-a,v-b),nx=(b-v)/len,nz=(u-a)/len
 const edge=road.w*.5+.42
 const center=x-a
 const t=(z+side*25-b)/(v-b)
 const dx=t*(u-a)+edge*nx-center,dz=side*25+edge*nz
 const span=side*(side>0?5.25:4.9)
 return [dx+span*nz,dz-span*nx,dx,dz,dx,dz,dx-span*nz,dz+span*nx]
}

const greens=[0x717f42,0x6f7c39,0x878549,0x838d46,0x989857]
function grass(frame,r){
 for(let i=0;i<9;i++){
  const angle=2.4*i,c=Math.cos(angle),s=Math.sin(angle)
  const h=.09+.18*r(),reach=.04+.1*r(),w=.007+.014*r()
  const u=r()*.07*c,v=r()*.07*s
  const low=[u,-.034,v],mid=[u+c*reach*.31,h*.7,v+s*reach*.31]
  const blade=greens[Math.floor(r()*greens.length)]
  const edge=[mid[0]+w*s,mid[1],mid[2]-w*c]
  frame.quad(low,[u+w*s,-.034,v-w*c],edge,mid,blade,[.48,.48,.95,.99])
  frame.tri(mid,edge,[u+reach*c,h,v+reach*s],blade,[.99,.95,1.18])
 }
}

export function build(site){
 const {x,z,g,height,roads,clearance}=site
 const road=roads.find(p=>p.id===652)
 if(!road)return
 const r=random(83689662)
 const surface=g.finish(concrete,[2.2,0,0],[0,0,2.2])
 const stone=surface(0x827e72),dust=surface(0x938a76)
 const near=g.near(80)
 const path=smooth(smooth([throat(site,road,-1),...course,throat(site,road,1)]))
 let previous
 function station(row){
  const [a,b,c,d,e,f,u,v]=row
  const gap=Math.hypot(c-e,d-f)
  const current=[]
  for(const [lane,X,Z,U,V] of [[0,a,b,c,d],[1,e,f,u,v]]){
   const width=Math.hypot(U-X,V-Z)
   const section=[]
   for(let k=0;k<=12;k++){
    const t=k/12
    const A=x+X+(U-X)*t,B=z+Z+(V-Z)*t
    const inside=k===12*(1-lane)
    const shoulder=k===0||k===12
    const seam=inside&&gap<.1
    const roadLip=Math.max(0,1-(clearance(A,B)-.42)/2.5)
    const y=height(A,B)+.076+.047*Math.sin(Math.PI*t)*(1-roadLip)
    // Game terrain sits 19 cm below the deck. Bring the apron up
    // gently to meet its sloped shoulder.
    const rise=(.116-.076)*roadLip
    const edge=shoulder&&!seam?Math.min(1,inside?gap*.9:1):0
    const P=[A,y+rise-.13*edge*(1-roadLip),B]
    const wear=Math.exp(-((Math.abs(t-.5)-.218)**2)*170)
    const brightness=.99+.09*(r()-.5)-.16*wear+.04*Math.sin(.8*A+.2*B)
    section.push({P,brightness})
    if(shoulder&&!seam&&roadLip<.05&&r()<.59){
     const sign=k===0?-1:1
     const q=(.08+r()*.16)*sign/width
     const sx=A+q*(U-X),sz=B+q*(V-Z)
     const size=.027+.051*r()
     near.box(sx,height(sx,sz),sz,size,.69*size,size*1.31,
      r()<.65?0x847d69:0x676454,6*r(),r()*.39,r()*.33)
    }
   }
   if(previous)for(let k=0;k<12;k++){
    const left=previous[lane],right=section
    const pts=[left[k],right[k],right[k+1],left[k+1]]
    const outside=(lane===0?k:11-k)===0
    const verge=outside||((k===0||k===11)&&gap>.3)
    g.quad(...pts.map(p=>p.P),verge?dust:stone,pts.map(p=>p.brightness))
   }
   current.push(section)
  }
  if(gap>1.8)for(let j=0;j<4;j++){
   const t=.08+.84*r()
   const X=x+c+t*(e-c)+(r()-.5)*.31,Z=z+d+t*(f-d)+(r()-.5)*.39
   grass(near.local(X,height(X,Z),Z,6.28*r()),r)
  }
  previous=current
 }
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  let steps=1
  for(let j=0;j<8;j+=2)steps=Math.max(steps,Math.ceil(Math.hypot(a[j]-b[j],a[j+1]-b[j+1])/.72))
  for(let j=i===1?0:1;j<=steps;j++)station(blend(a,b,j/steps))
 }
}
