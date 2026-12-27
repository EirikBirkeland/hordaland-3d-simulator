import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,atan2,hypot}=Math
const slate=[0x72736b,0x6c716f,0x777974,0x676964,0x838277,0x6f6e64]
const leaves=[0x506832,0x586d36,0x5f7338,0x4a612e,0x667c41]
const bracken=[0x768741,0x607537,0x7b893c,0x62763a,0x8a9347]
const pick=(r,colors)=>colors[Math.floor(r()*colors.length)]

// The east bank steepens below the nearest pair of house and garage
// footprints. Let the broken shelves die back into the grassy slope.
function ledge(g,height,r,w,d,h){
 const large=h>.33,n=large?11:6
 const mineral=g.finish(concrete,[0,0,1.3],[.55,1.1,0])
 const stone=mineral(pick(r,slate))
 const top=mineral(large&&r()<.48?0x71754f:pick(r,slate))
 const columns=[],dip=large?.18*r()-.05:.06
 for(let i=0;i<n;i++){
  const angle=6.283*(i+.43*r())/n
  const edge=(v)=>Math.sign(v)*Math.abs(v)**.64*(.7+.36*r())
  const u=edge(cos(angle))*w,v=edge(sin(angle))*d
  const x=g.x+u*g.c+v*g.s,z=g.z-u*g.s+v*g.c
  const crest=h*(.55+.5*r())+.17*u+dip*v
  const heel=[u,height(x,z)-g.y-h*.27-.08,v]
  const lip=[u*(.8+.23*r()),crest-h*(.15+.29*r()),v*.91]
  const cap=[u*(.53+.28*r()),crest,v*.75]
  // Offset the lower course across the parting. A narrow return shades
  // the crack without drawing a line over a coplanar stone face.
  const split=.43+.13*v/d
  const seam=heel.map((f,k)=>f+(lip[k]-f)*split)
  columns.push([heel,lip,cap,seam,[seam[0]*.91,seam[1]+.027,seam[2]*.91]])
 }
 for(let i=0;i<n;i++){
  const [a,b,c,l,m]=columns[i],[p,q,s,t,u]=columns[(i+1)%n]
  if(large){
   g.quad(a,l,t,p,stone,[.41,1.02,.95,.48])
   g.quad(l,m,u,t,stone,[.84,.4,.44,.71])
   g.tri(m,b,u,stone,[.59,1.14,.72])
   g.tri(u,b,q,stone,[.69,.98,.89])
  }else g.quad(a,b,q,p,stone,[.37,.95,.86,.43])
  g.quad(b,c,s,q,stone,[.83,1.17,1.07,.98])
  g.tri(c,[0,h,0],s,top,[.86,1.09,.97])
 }
}

// A curved central rib carries successively shorter pairs of leaflets.
// The same branching pattern occurs on the young rowans and in the ferns.
function spray(g,r,length,rise,color,fern=false){
 const n=fern?6:3,bow=fern?.3:.16
 const path=(t,x=0,y=0)=>[length*x,length*(t*rise+4*bow*t*(1-t)+y),length*t]
 const width=fern?.052:.15
 let t=0
 for(let i=0;i<=n;i++){
  const u=.18+.63*i/n
  g.quad(path(t,-.011),path(u,-.008),path(u,.008),path(t,.011),0x768148)
  if(i<n)for(const side of [-1,1]){
   const reach=side*((fern?.25:.36)+.08*r())*(1-.44*i/n)
   const tilt=(r()-.48)*(fern?.12:.27)
   g.quad(path(u),path(u+width,reach*.52,tilt+.04),
    path(u+width*1.6,reach,tilt-.05),path(u-width*.39,reach*.45,tilt),
    color,[.58,1.02,1.21,.89])
  }
  t=u
 }
 g.quad(path(t),path(.88,-width,.034),path(1),path(.89,width,-.02),color,[.7,.95,1.3,.9])
}

function sapling(g,r,h){
 const bark=0x655849
 const phase=r()*6.283
 for(let j=0;j<5;j++){
  const angle=phase+j*2.4
  const stem=g.local(0,0,0,angle)
  const reach=h*(j===0?.08:.22+.15*r()),rise=h*(j===0?.82:.42+.31*r())
  const base=[0,-.13,.045],knee=[.04,rise*.35,reach*.54],tip=[-.03,rise,reach]
  stem.rod(base,knee,h*.011,bark,6)
  stem.rod(knee,tip,h*.007,0x716855,5)
  for(let i=0;i<5;i++){
   const t=.05+.23*i
   const a=knee.map((v,k)=>v+(tip[k]-v)*t)
   const limb=stem.local(...a,i*2.4+r()*.55)
   const b=[0,.08+h*.13*r(),h*(.12+.105*r())]
   limb.rod([0,0,0],b,.009,0x73674e,4)
   const tint=pick(r,leaves)
   for(let k=0;k<5;k++){
    const f=1-k*.101
    const bud=limb.local(0,b[1]*f,b[2]*f,k*2.27)
    spray(bud,r,.31+.21*r(),r()*1.14-.38,tint)
   }
  }
 }
}

export function build({g,x,z,height,roads}){
 const road=roads.find(p=>p.id===502)
 if(!road)return
 const {points}=road
 const pin=points.findIndex(([a,b])=>a===x&&b===z)
 if(pin<0)return
 const r=random(185722479)
 // Distances along map south from the pin, then perpendicular to E39.
 // Use the surveyed curve rather than extending the pin tangent uphill.
 function bank(s,offset,turn=0){
  let i=pin
  while(points[i][1]>z+s)i--
  while(points[i+1][1]<z+s)i++
  const [a,b]=points[i],[c,d]=points[i+1]
  const dx=c-a,dz=d-b,len=hypot(dx,dz)
  const X=a+(z+s-b)*dx/dz+offset*dz/len,Z=z+s-offset*dx/len
  return g.local(X,height(X,Z),Z,atan2(dx,dz)+turn)
 }

 // Keep the open downhill pasture clear. Break up the woodland edge
 // in the gaps between the existing full-grown crowns on the uphill side.
 for(const [s,u,h] of [[-65,7.8,2.3],[-43,6.9,1.55],[-14,8.1,2.65],
  [-10.4,7.4,1.82],[5.6,8.45,2.42],[24.8,7.9,1.66],[43,7.2,1.8],[76.2,7,1.7]]){
  sapling(bank(s,u).near(180),r,h)
 }
 // The low point between the cut and the shoulder catches loose flakes.
 for(const [s,u,d,h] of [[-59,7.1,1.4,.43],[-6,7.6,1.9,.63],[-3.4,7.8,1.32,.52],
  [46,7.4,1.68,.56],[49,8.1,2.13,.78],[52,7.9,1.53,.69],[56,7.4,1.88,.6],
  [58.4,7.8,1.6,.95],[61,8.3,2.3,1.16],[63.5,7.9,1.44,.72],
  [66,7.8,1.65,.68],[72,7.65,1.62,.84],[83,7.88,2.1,.87],[86.4,7.6,1.64,.59]]){
  ledge(bank(s,u,r()*.3-.15).near(180),height,r,.96+.32*r(),d,h)
  for(let i=0;i<11;i++){
   const radius=.05+.28*r()**2
   const foot=bank(s+(2*r()-1)*d,5.25+r()*1.25,r()*2)
   ledge(foot.near(80),height,r,radius*.81,radius*1.37,radius*.72)
  }
 }
 for(const s of [-80,-67,-59,-38,-25,-14,-7,-2,6,15,28,44,50,54,60,65,73,78,84,90]){
  for(let j=0;j<3;j++){
   const fern=bank(s+j*.54,5.6+r()*.86,r()*6).near(80)
   const scale=.32+.32*r()
   for(let k=0;k<6;k++){
    spray(fern.local(0,-.035,0,k*2.4),r,scale*(.67+.35*r()),.31+.73*r(),pick(r,bracken),true)
   }
  }
 }
}
