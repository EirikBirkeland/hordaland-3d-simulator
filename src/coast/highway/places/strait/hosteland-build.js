import {concrete} from '../../../village/finishes.js'

const sides=[-1,1]
const {hypot,atan2,PI}=Math
const iron=0x465052,galv=0x99a3a4,shadow=0x353e3f

// Interpolate the same mitred offsets as the tunnel, deck and rail posts.
function section(points,i){
 const [x,z]=points[i],[a,b]=points[i-1],[u,v]=points[i+1]
 const before=hypot(x-a,z-b),after=hypot(u-x,v-z)
 const dx=(x-a)/before,dz=(z-b)/before,ux=(u-x)/after,uz=(v-z)/after
 const k=1/(1+dx*ux+dz*uz)
 return {nx:(dz+uz)*k,nz:-(dx+ux)*k,before,after}
}

// The mapped restriction is 4,3 m. Keep the assembly above the opening,
// with the face looking out, independent of the bore's road direction.
function restriction(portal){
 const g=portal.near(180).local(0,5.91,-.19,PI)
 for(const y of [-.19,.19])g.box(0,y,-.095,.46,.046,.207,iron)
 g.rod([0,0,0],[0,0,.04],.397,galv,48)
 g.rod([0,0,.037],[0,0,.049],.387,0xc42a24,48)
 g.rod([0,0,.046],[0,0,.058],.309,0xfaf8ef,48)
 const ink=0x171c1f
 for(const s of sides){
  g.tri([-.081,.2*s,.069],[.081,.2*s,.069],[0,.109*s,.069],ink)
  g.quad([-.032,.194*s,.066],[.032,.194*s,.066],[.032,.306*s,.066],[-.032,.306*s,.066],ink)
 }
 // Strokes are in millimetres relative to the centre of the plate.
 function line(width,...path){
  for(let i=2;i<path.length;i+=2){
   const x=path[i-2],y=path[i-1],X=path[i],Y=path[i+1]
   const a=atan2(Y-y,X-x)
   g.box((x+X)/2000,(y+Y)/2000,.069+i*.00025,(hypot(X-x,Y-y)+4)/1000,width/1000,.006,ink,0,0,a)
  }
 }
 line(29,-157,84,-221,-25,-112,-25)
 line(29,-144,32,-144,-77)
 line(29,-72,-38,-72,-71,-85,-106)
 line(28,-31,50,-10,67,20,67,42,49,42,23,21,3,-6,3)
 line(29,18,3,43,-12,46,-43,26,-65,-12,-65,-34,-44)
 line(23,105,-76,105,30)
 for(const x of [105,167])line(23,x,3,x+24,23,x+46,23,x+62,6,x+62,-76)
}

// Each flared return runs away from the headwall. Split the sloping
// castings into pours, with a bevel under the coping and a dark wet toe.
function wing(portal,side){
 const g=portal.local(side*4.29,0,0,atan2(side*.96,-7))
 const close=g.near(80)
 const cast=g.finish(concrete,[0,0,3.2],[0,2.25,0])
 const length=hypot(7,.96),top=z=>4.98-4.36*z/length
 const pt=(z,u,h)=>[side*u,h,z]
 const outer=-.44
 const wall=[0x97968d,0xa19f95,0x99988e,0x96978e]
 for(let i=0;i<4;i++){
  const a=length*i/4,b=length*(i+1)/4
  const section=z=>[
   pt(z,outer,-.49),pt(z,outer,top(z)),pt(z,-.022,top(z)),
   pt(z,.022,top(z)-.048),pt(z,.022,top(z)-.14),pt(z,0,top(z)-.15),
   pt(z,0,.27),pt(z,.036,.238),pt(z,.036,-.49)
  ]
  const p=section(a),q=section(b)
  const tint=[0x85847b,0xb4b2a6,0xb7b4a9,0xa4a398,0x545850,wall[i],0x92968e,0x6b706a]
  for(let j=0;j<8;j++)g.quad(p[j],q[j],q[j+1],p[j+1],cast(tint[j]))
  if(i<3){
   const h=top(b)-.45
   g.near(180).box(side*.004,.27+h*.5,b,.007,h,.021,0x676962)
  }else{
   const end=cast(0x93958c)
   g.quad(q[2],q[3],q[4],q[5],end)
   g.tri(q[1],q[2],q[5],end)
   g.quad(q[0],q[1],q[5],q[6],end)
   g.quad(q[0],q[6],q[7],q[8],end)
  }
  for(const z of [a+.33,b-.33]){
   for(let y=.71;y<top(z)-.25;y+=.94)
    close.rod(pt(z,-.004,y),pt(z,.008,y),.026,0x61645f,8)
  }
  const z=a+.75
  g.near(180).rod(pt(z,-.005,.43),pt(z,.061,.43),.075,0x777d78,10)
  close.rod(pt(z,.054,.43),pt(z,.071,.43),.054,shadow,10)
  close.quad(pt(z-.06,.006,.415),pt(z+.05,.006,.415),
   pt(z+.035,.006,.254),pt(z-.021,.006,.254),cast(0x71786a))
 }
 // Service box and short protected cable run on the south return.
 if(side>0){
  const m=g.near(180).local(0,1.42,1.38,PI*.5)
  m.box(0,0,.12,.64,.93,.25,iron)
  m.box(0,0,.254,.608,.892,.04,0x8e9a99)
  m.box(0,.474,.14,.701,.052,.326,galv,0,.08)
  const f=m.near(80)
  f.box(.224,.021,.285,.032,.153,.033,shadow)
  for(let i=0;i<5;i++)f.box(-.107,-.373+i*.036,.28,.26,.013,.031,0x596567)
  for(const x of [-.18,-.063]){
   m.rod([x,-1.82,.113],[x,-.44,.113],.039,iron,8)
   for(const y of [-1.05,-.57])f.box(x,y,.075,.1,.044,.178,galv)
  }
 }
}

function mouth(g){
 restriction(g)
 const mid=g.near(180),fine=g.near(80)
 // The raised arch and hazard markers belong to tunnels.js. Stop the
 // formwork joints before the drip course so the full curve stays clear.
 mid.box(0,6.26,-.032,8.85,.119,.078,0x666b67)
 for(const s of sides){
  wing(g,s)
  for(const x of [.8,2,3.2,4.17]){
   const start=Math.max(x<3?5.56:0,2.16+3.55*Math.sqrt(Math.max(0,1-(x/3.82)**2)))
   mid.box(x*s,(6.2+start)/2,-.006,.016,6.2-start,.014,0x727570)
   for(let h=5.95;h>start+.14;h-=.8)
    fine.rod([s*(x+.12),h,.002],[s*(x+.12),h,-.009],.03,0x656860,8)
  }
  // Extend each raised tunnel sidewalk into a tapering drainage apron.
  const walk=g.finish(concrete,[1.7,0,0],[0,0,2.4])
  for(let i=0;i<5;i++){
   const a=i*1.54,b=a+1.54
   const row=t=>{
    const h=.155-.026*t,x=3.11+t*.024
    return [[x*s,-.36,-t],[x*s,h-.03,-t],[(x+.034)*s,h,-t],
     [(3.64+.086*t)*s,h-.035,-t],[(3.64+.086*t)*s,-.36,-t]]
   }
   const p=row(a),q=row(b),seam=row(a+.02)
   for(let j=0;j<4;j++){
    const start=j===2?seam:p
    g.quad(start[j],start[j+1],q[j+1],q[j],walk([0x696e69,0xbab9af,0x96978f,0x757a74][j]))
   }
   g.quad(p[2],p[3],seam[3],seam[2],0x585c58)
   if(i===4)g.quad(q[0],q[2],q[3],q[4],walk(0x747670))
  }
 }
}

// Match the Hosteland II kerb and W-beam profiles in bridges.js. The
// straight terminal sections slope into the bank and flare past the pair
// of existing roadside delineators on the east approach.
function terminal(g,side,grade,southWest){
 const pt=(s,u,h)=>[side*(3.05+u),grade*s+h,s]
 const curb=color=>({layer:concrete,color})
 const seat=(s,h)=>[pt(s,.061,-1.1),pt(s,.061,h-.04),pt(s,.09,h),
  pt(s,.593,h),pt(s,.632,h-.04),pt(s,.632,-1.1)]
 const a=seat(0,.146),b=seat(1.64,-.083)
 for(let i=0;i<5;i++)g.quad(a[i],b[i],b[i+1],a[i+1],curb([0x868782,0xadaea7,0x9e9d97,0xaaa9a0,0x81827b][i]))
 g.quad(b[0],b[1],b[4],b[5],curb(0x828480))
 g.quad(b[1],b[2],b[3],b[4],curb(0x93948c))
 if(southWest)return // Hosteland's longer approach rail continues here.
 const beam=[[0,.465],[-.062,.506],[-.062,.58],[0,.621],[-.062,.662],[-.062,.736],[0,.777]]
 const frame=s=>{
  const k=Math.max(0,(s-1.4)/4.4)
  return (u,h)=>pt(s,.21+u+.64*k,h-1.16*k)
 }
 let last=beam.map(([u,h])=>frame(0)(u,h))
 for(const s of [1.4,3.32,5.8]){
  const at=frame(s)
  const row=beam.map(([u,h])=>at(u,h))
  for(let j=0;j<6;j++)
   g.quad(last[j],row[j],row[j+1],last[j+1],[0x69767a,0x9ba6a9,0xc1cbcd][j%3])
  last=row
  if(s===5.8)continue
  const post=g.local(...at(.12,.62))
  post.box(0,-.52,0,.102,1.31,.092,galv)
  post.box(-side*.09,0,0,.11,.18,.127,iron)
  post.near(80).rod([-side*.144,0,0],[-side*.104,0,0],.023,0xc9cecb)
 }
 g.rod(pt(0,.33,1.11),pt(1.4,.33,.713),.057,galv,8)
 g.rod(pt(0,.33,.326),pt(1.4,.33,.38),.034,0x8e9a9f)
}

function crossing(g,r,start,end){
 const {points,ys}=r
 for(const dir of sides){
  const i=dir>0?end:start
  const [x,z]=points[i],{before,after,nx,nz}=section(points,i)
  const grade=(ys[i+dir]-ys[i])/(dir>0?after:before)
  const post=g.local(x,ys[i],z,atan2(-dir*nz,dir*nx))
  for(const side of sides)terminal(post,side,grade,dir>0&&side>0)
 }
 // Follow the actual deck camber and post spacing. Reinforcing collars
 // grip the top bar and four fasteners seat each baseplate on the kerb.
 const distance=[0]
 for(let i=start+1;i<=end;i++)
  distance.push(distance.at(-1)+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 const span=distance.at(-1)-.42,n=Math.round(span/1.9)
 for(let i=0;i<=n;i++){
  const s=.21+span*i/n
  const j=distance.findIndex(d=>d>=s)
  const t=(s-distance[j-1])/(distance[j]-distance[j-1])
  const k=start+j,[x,z]=points[k-1],[u,v]=points[k]
  const left=section(points,k-1),right=section(points,k)
  const nx=left.nx+t*(right.nx-left.nx),nz=left.nz+t*(right.nz-left.nz)
  const y=ys[k-1]+t*(ys[k]-ys[k-1])
  for(const side of sides){
   const w=side*3.38
   const m=g.near(80).local(x+t*(u-x)+w*nx,y,z+t*(v-z)+w*nz,atan2(u-x,v-z))
   m.rod([0,1.11,-.064],[0,1.11,.064],.071,0x76858a,10)
   m.rod([-side*.155,.621,0],[-side*.108,.621,0],.023,0xc1c8c7)
   for(const a of sides)for(const b of sides)
    m.rod([a*.072,.186,b*.079],[a*.072,.211,b*.079],.016,galv)
  }
 }
}

export function build({g,roads,x,z}){
 // Only the near portal and the short span either side of the route split.
 for(const r of roads){
  if(r.id!==501&&r.id!==657)continue
  const near=i=>hypot(r.points[i][0]-x,r.points[i][1]-z)<90
  if(r.id===657){
   const i=r.flags.findIndex((v,j)=>v===1&&r.flags[j+1]!==1&&near(j+1))+1
   if(!i||i+1===r.points.length)continue
   const [X,Z]=r.points[i],{nx,nz}=section(r.points,i)
   mouth(g.local(X,r.ys[i],Z,atan2(nz,-nx)))
  }else{
   const start=r.flags.findIndex((v,i)=>v===2&&r.flags[i-1]!==2&&near(i))
   if(start<1)continue
   let end=start+1
   while(r.flags[end]===2)end++
   if(end+1<r.points.length)crossing(g,r,start,end)
  }
 }
}
