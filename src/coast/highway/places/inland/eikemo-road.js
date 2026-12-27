import {random} from '../../../../sites.js'
import {wood} from '../../../village/finishes.js'

const {cos,sin,floor}=Math
const hazel=[0x5d7537,0x586d37,0x74833c,0x475f32,0x6d793a]
const willow=[0x61764c,0x567042,0x6e814e,0x425d40,0x728651]

// A stool of regrowth along the cut. Each cane bends out into the light,
// carrying sprays with a dark core and separate leaves on the exposed tips.
function stool(g,r,size,colors){
 const tips=g.near(80),n=5+floor(r()*4)
 for(let i=0;i<n;i++){
  const angle=2.4*i+.44*r(),c=cos(angle),s=sin(angle)
  const h=size*(.92-.46*i/n+.21*r()),reach=size*(.12+.43*i/n+.18*r())
  const joint=[reach*.56*c,(.21+.087*sin(angle))*h,reach*.56*s],tip=[reach*c,h,reach*s]
  const color=colors[floor(r()*colors.length)]
  g.rod([0,-.12,0],joint,.018*size,0x574d38,5)
  g.rod(joint,tip,.011*size,0x6b5d41,4)
  for(let j=0;j<6;j++){
   const t=.11+.16*j,a=angle+2.4*j+.67*r(),u=cos(a),v=sin(a)
   const len=size*(.21+.17*r())*(1-.38*t)
   const x=joint[0]+t*(tip[0]-joint[0]),z=joint[2]+t*(tip[2]-joint[2])
   const y=joint[1]+t*(h-joint[1])
   const p=(l,w,dy)=>[x+len*(u*l-v*w),y+len*dy,z+len*(v*l+u*w)]
   const lift=.25+.84*t,root=[x,y,z],bud=p(1,0,lift)
   // Offset the folds of adjacent leaf fans to break the silhouette.
   for(const sign of [-1,1]){
    const wing=p(.55,sign*(.32+.29*r()),lift*.65+.24*r())
    g.tri(root,wing,bud,color,[.41,.78,1.13])
    for(let k=0;k<3;k++){
     const start=.25+.25*k+.06*r(),w=sign*(.27+.22*r())
     const rise=start*lift,tilt=.13+.27*r()
     tips.quad(p(start,0,rise),p(start+.21,w*.56,rise+tilt*.55+.08),
      p(start+.24,w,rise+tilt),p(start+.03,w*.64,rise+tilt*.58),
      colors[floor(r()*colors.length)],[.51,.96,1.22,.81])
    }
   }
  }
 }
}

// Longer grass left around the post feet. Old stems bend away from
// the clump, while the younger leaves grow almost vertically.
function tuft(g,r){
 const blades=[0x7a843b,0x909655,0x6d7a3b,0xa29759,0x8e8042]
 const size=.22+.26*r()
 for(let i=0;i<21;i++){
  const a=2.4*i+.28*r(),age=i/21,c=cos(a),s=sin(a)
  const run=size*(.18+.63*age)*(.7+.56*r()),w=.006+.008*r()
  const h=size*(1-.45*age)*(.65+.48*r()),color=blades[floor(3*r()+2*age)]
  const p=(d,y,k)=>[c*run*d-s*w*k,y,s*run*d+c*w*k]
  const l=p(.43,.76*h,-.66),u=p(.43,.76*h,.66)
  g.quad(p(.18,-.047,-1),p(.18,-.047,1),u,l,color,[.28,.26,.87,.78])
  g.tri(l,u,p(1,h*(1.17-.46*age),.37),color,[.78,.87,1.21])
 }
}

// A short inferred stretch of sheep netting on the edge of the farm.
// Heavier braced strainers hold the ends. Mesh spacing opens towards the top.
function fence(g,r,ground){
 const wire=g.near(80),stakes=[]
 const grass=random(1539)
 const timber=g.finish(wood,[2.4,0,0],[0,1.5,0])
 const grain=[0x81745e,0x746956,0x706852,0x847966,0x756d5c]
 for(let i=0;i<=12;i++){
  const t=-46.8+i*2.65+(r()-.5)*.27,z=5.73+.16*sin(i*.61)+.10*r()
  const y=ground(t,z),end=i===0||i===12,w=end?.083:.056
  const top=1.06+.13*r(),lean=end?0:(r()-.5)*.17
  const base=[t,y-.24,z],cap=[t,y+top,z+lean]
  g.rod(base,cap,w,timber(grain[floor(r()*grain.length)]),8)
  wire.rod([t,y+top-.008,z+lean],[t,y+top+.011,z+lean],w*.94,0xa79775,8)
  if(end){
   const u=t+(i===0?1:-1)*1.52
   g.rod([u,ground(u,z+.09)-.15,z+.09],[t,y+.84,z],.045,timber(0x72624c),7)
  }
  const count=2+floor(7*grass())
  for(let k=0;k<count;k++){
   const a=t+(grass()-.5)*.35*count,b=z+.54*(grass()-.61)
   tuft(wire.local(a,ground(a,b),b),grass)
  }
  // The staples are on the downhill side of each stake.
  stakes.push(h=>[t,y+h,z+w+lean*(h+.24)/(top+.24)])
 }
 for(let i=1;i<stakes.length;i++){
  const left=stakes[i-1],right=stakes[i],sag=.03+.038*r()
  function at(f,h){
   const a=left(h),b=right(h)
   return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])-sag*(1-Math.abs(2*f-1)),
    a[2]+f*(b[2]-a[2])]
  }
  for(const h of [.11,.22,.35,.5,.68,.9]){
   const mid=at(.5,h)
   wire.rod(left(h),mid,.0048,0x777869,4)
   wire.rod(mid,right(h),.0048,0x777869,4)
  }
  for(let j=1;j<11;j++)wire.rod(at(j/11,.11),at(j/11,.9),.0038,0x64685e,3)
 }
}

export function build({x,z,g,height}){
 const r=random(920036975),fringe=random(24353)
 // Along Masfjordvegen towards the NE, with the farm on the right.
 const c=cos(.849),s=sin(.849)
 const verge=g.near(180).local(x,0,z,.849)
 const ground=(t,v)=>height(x+c*t+s*v,z-s*t+c*v)
 const place=(t,v)=>verge.local(t,ground(t,v),v,fringe()*6.28)
 // The steepest rise on the uphill side lies just SW of the pin.
 // Break the understorey as the bank tapers towards the bend.
 for(const [t,v,size,count] of [
  [-81,-7.4,1.61,4],[-56,-7.1,1.32,3],[-49,-7.3,1.98,5],
  [-29,-6.7,1.42,3],[-13,-7,1.77,5],[-4,-6.4,1.26,3],
  [8,-7.8,1.56,4],[29,-6.7,1.31,3],[47,-7.1,1.15,2],
  [68,-6.1,.97,3],[-63,6.3,1.38,3],[-50,6.87,1.24,3],
  [-11,6.8,1.43,3],[3,6.3,.86,3]
 ]){
  const colors=r()<.44?willow:hazel
  for(let i=0;i<count;i++){
   const offset=(i-(count-1)*.5)*1.15
   const a=t+offset+.52*r(),b=v+1.37*(r()-.5)
   stool(place(a,b),r,size*(1.07+.28*r()-.69*Math.abs(offset)/count),colors)
   const n=floor(7*fringe())
   for(let j=0;j<n;j++){
    const edge=b-Math.sign(b)*(.19+.54*fringe())
    tuft(place(a+fringe()-.5,edge).near(80),fringe)
   }
  }
 }
 fence(verge,r,ground)
}
