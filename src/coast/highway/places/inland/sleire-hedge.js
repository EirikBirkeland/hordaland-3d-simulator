import {random} from '../../../../sites.js'

const {sin,cos,floor}=Math
const greens=[0x415630,0x536531,0x475c35,0x526a39,0x586535,0x586d39]
const tips=[0x637a3b,0x7d8747,0x768645,0x728245,0x676e3b]

// Dense irregular shoots along the lane-facing edge of the garden west
// of the bakery. Leave an opening for the garage and access to the kiosk.
function bush(g,r,h){
 const near=g.near(80),phase=r()*6.28,w=.49+r()*.15
 g.rod([0,-.15,0],[0,.61,0],.034,0x534532,5)
 for(let j=0;j<4;j++){
  const a=phase+1.57*j
  g.rod([0,.08,0],[.31*cos(a),.39,.31*sin(a)],.016,0x554a33,4)
 }
 const peak=[.035,h,-.07]
 let prev
 for(const [height,width,light] of [[.19,.65,.51],[.39,1,.75],[.79,.9,.97],[.94,.62,1.12]]){
  const ring=[]
  for(let j=0;j<9;j++){
   const a=phase+.698*j+.17*r(),u=w*width*(.84+.28*r())
   ring.push([cos(a)*u,h*(height+.09*r()-.045),sin(a)*u])
  }
  for(let j=0;j<9;j++){
   const k=(j+1)%9,color=greens[floor(r()*greens.length)]
   if(prev){
    const low=prev.light
    g.quad(prev.ring[j],ring[j],ring[k],prev.ring[k],color,[low,light,light,low])
   }
   if(height>.91)g.tri(ring[j],peak,ring[k],color,[light,1.23,light])
   if(height<.3)continue
   const [x,y,z]=ring[j]
   // A short shoot and paired leaves break the clipped silhouette.
   const c=cos(phase+.698*j),s=sin(phase+.698*j)
   const p=(d,f,t)=>[x+c*d-s*f,y+t,z+s*d+c*f]
   const lift=.07+.11*r(),length=.03+.09*r()
   for(const side of [-1,1]){
    const paint=r()<height?tips[floor(tips.length*r())]:color
    const reach=side*(.045+.08*r())
    near.quad(p(-.052,0,-.096),p(.03,reach*.28+.04,lift*.63),
     p(length,reach,lift),p(.03,reach*.28-.037,lift*.48),paint,[.44,.98,1.23,.79])
   }
  }
  prev={ring,light}
 }
}

export function build({x,z,g,height}){
 const hedge=g.near(180),r=random(543892)
 for(const [a,b,c,d,n] of [[-40,9.9,-17.1,.15,38],[-16.7,-.33,-16.56,-5.3,9]]){
  for(let i=0;i<n;i++){
   const t=(i+r()*.27)/n
   const X=x+a+(c-a)*t+.14*r(),Z=z+b+(d-b)*t+.18*r()
   const h=1.12+.1*sin(i*.51)+.21*r()
   bush(hedge.local(X,height(X,Z),Z),r,h)
  }
 }
}
