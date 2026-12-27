import {cars} from '../../../village/cars.js'
import {concrete,glass} from '../../../village/finishes.js'

const steel=0x919c9e, iron=0x444e51, dark=0x283237, cream=0xe0dfd2
const cast={layer:concrete,color:0x999990}, rubber=0x26282a

// The mapped commercial building and warehouse are uphill from the
// landing. The tyre service is documented, the individual fittings and
// which bays are occupied are interpretations. Keep the existing sign.
function shop({g,height},b){
 const front=g.local(b.x,b.y,b.z,b.yaw).local(0,0,b.d/2)
 const mid=front.near(180), fine=front.near(80)
 // Leave the entrance between the two vehicles free. Follow the apron
 // height, including the steeper sill transition next to the building.
 const ground=(x,z)=>{
  const depth=(x-front.x)*front.s+(z-front.z)*front.c
  return Math.max(height(x,z)+.065,front.y-.12-.15*depth)
 }
 const parking=[[-4.02,4.56,.027],[5.09,4.39,Math.PI-.045]].map(([u,v,turn])=>{
  const {x,z,yaw}=front.local(u,0,v,turn)
  return {x,z,y:ground(x,z),yaw,height:ground}
 })
 cars({g,parking,ctx:{blocks:[]}})

 // The painted sign plane is 183 mm proud of the wall. Cap its edges
 // and put the returns behind it, clear of the over-door rain hood.
 mid.box(0,3.01,.083,9.68,.874,.17,iron)
 mid.box(0,3.466,.127,9.81,.046,.321,steel,0,.09)
 for(const s of [-1,1]){
  mid.box(s*4.828,2.996,.114,.052,.895,.194,steel)
  mid.box(s*.714,2.395,.48,.054,.089,.938,iron)
  mid.rod([s*.714,1.98,.031],[s*.714,2.38,.712],.028,iron)
  mid.box(s*.574,1.13,.076,.077,2.17,.151,iron)
 }
 // Flashings follow the openings of houses.js including the central
 // upstairs window directly over the door.
 for(let i=-2;i<=2;i++)for(const base of [.81,4.02]){
  if(i===0&&base===.81)continue
  const x=i*b.w/5
  mid.box(x,base+.011,.093,2.015,.058,.233,steel,0,.14)
  mid.box(x,base+1.445,.079,2.029,.052,.178,iron)
  for(const side of [-1,1])mid.box(x+side*.928,base+.735,.069,.071,1.367,.092,iron)
 }
 mid.box(0,6.392,.114,b.w+.21,.107,.217,iron)
 mid.box(0,2.474,.99,1.769,.148,.136,iron)
 fine.box(0,2.419,.654,.68,.065,.213,0xe6dfc2)
 fine.box(0,.178,.097,1.05,.233,.031,steel)
 for(const y of [.915,1.18])fine.rod([.414,y,.087],[.414,y,.198],.018,steel)
 fine.rod([.414,.889,.198],[.414,1.206,.198],.022,steel)
}

// Rounded tyre section with a real opening and two dark tread grooves.
// Axles run along the rack so the open end faces the approaching rider.
function tyre(g,r){
 const profile=[[-.087,.62],[-.112,.76],[-.106,.91],[-.084,.99],
  [-.045,1],[-.032,.98],[.032,.98],[.045,1],[.084,.99],
  [.106,.91],[.112,.76],[.087,.62],[-.087,.62]]
 const sections=16
 const point=([x,radius],j)=>{
  const a=j*2*Math.PI/sections
  return [x,radius*r*Math.cos(a),radius*r*Math.sin(a)]
 }
 for(let i=1;i<profile.length;i++){
  const a=profile[i-1],b=profile[i]
  const col=i===12||i===5||i===7?0x181b1e:i===4||i===8?0x333738:rubber
  for(let j=0;j<sections;j++)g.quad(point(a,j),point(a,j+1),point(b,j+1),point(b,j),col)
 }
}

function rack(frame){
 const g=frame.near(180), fine=g.near(80)
 const paint=0x476079
 g.shadow(0,.009,0,2.21,.91,.43)
 for(const z of [-.253,.253])for(const y of [.168,.974])g.box(0,y,z,1.902,.078,.051,steel)
 for(const s of [-1,1]){
  const x=s*.944
  for(const z of [-.253,.253]){
   g.box(x,.924,z,.062,1.808,.061,paint)
   g.box(x,.018,z,.126,.056,.126,iron)
   for(const y of [.168,.974])fine.box(x,y,z,.076,.102,.085,0xbb7439)
  }
  g.box(x,1.781,0,.057,.079,.505,paint)
  fine.rod([x,.187,-.241],[x,.81,.241],.017,steel)
  fine.rod([x,1.003,.241],[x,1.695,-.241],.017,steel)
 }
 for(const [y,count,r] of [[.168,7,.349],[.974,5,.316]]){
  const centre=y+.039+Math.sqrt(r*r-.228**2)
  for(let j=0;j<count;j++)tyre(g.local(-.767+j*.248,centre,0),r)
 }
 g.box(0,1.809,.279,1.984,.141,.071,paint)
 fine.box(0,1.864,.321,1.949,.014,.017,cream)
}

function bay({g,height},b){
 // The gable end faces road 603. A short level strip leads to a sloping
 // concrete driveway.
 const face=g.local(b.x,b.y,b.z,b.yaw+Math.PI/2).local(0,0,b.w/2)
 const mid=face.near(180), fine=face.near(80)
 const ground=(x,z)=>{
  const p=face.local(x,0,z)
  return height(p.x,p.z)-b.y
 }
 const top=-.018,back=-.09,strip=1.4,end=6.9
 const point=(x,z)=>[x,z<=strip?top:ground(x,z)+.03,z]
 for(const [a,c] of [[-5.69,-2.7],[-2.7,0],[0,2.7],[2.7,5.69]]){
  const p=point(a,strip),q=point(c,strip),r=point(a,end),s=point(c,end)
  face.quad(point(a,back),p,q,point(c,back),cast)
  face.quad(p,r,s,q,{layer:concrete,color:0x797c7a})
  face.quad(r,[a,r[1]-.23,end],[c,s[1]-.23,end],s,iron)
  if(a!==-5.69)mid.box(a,top+.003,strip/2,.021,.01,strip,iron)
 }
 for(const side of [-1,1]){
  const x=side*5.69
  face.quad(point(x,back),point(x,strip),[x,-.79,strip],[x,-.79,back],cast)
  face.quad(point(x,strip),point(x,end),[x,-.79,end],[x,-.79,strip],cast)
  const guard=mid.local(side*2.583,top,.725)
  guard.box(0,.036,0,.267,.104,.267,iron)
  guard.rod([0,.08,0],[0,.954,0],.083,0xd89f3d,10)
  guard.rod([0,.64,0],[0,.748,0],.087,iron,10)
  guard.rod([0,.944,0],[0,.98,0],.084,steel,10)
  guard.shadow(0,.007,0,.49,.44,.4)
 }
 rack(face.local(4.123,top,.683))

 // Fit a steel track and four panes to the existing sectional door.
 for(const s of [-1,1]){
  mid.box(s*2.371,1.918,.08,.135,3.851,.152,cream)
  mid.box(s*2.288,1.888,.095,.048,3.776,.097,iron)
  const h=2.35+b.w*.107-.22
  for(let i=0;i<7;i++){
   const y=.16+i*h/7
   fine.box(s*2.189,y,.106,.138,.117,.042,steel)
   fine.rod([s*2.253,y,.142],[s*2.131,y,.142],.021,iron)
  }
 }
 mid.box(0,.047,.079,4.531,.09,.081,dark)
 mid.box(0,3.866,.111,4.993,.106,.265,cream,0,.099)
 mid.box(0,2.878,.098,3.983,.374,.041,iron)
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.981
  mid.box(x,2.878,.126,.927,.288,.021,glass(j%2?0x38494f:0x34454e))
  fine.box(x,3.005,.142,.906,.019,.016,0x71858b)
 }
 mid.box(0,4.173,.143,.967,.123,.293,iron)
 mid.box(0,4.126,.181,.873,.075,.172,0xe2dfc6)
 // Weatherproof switch box and the steel conduit feeding the header lamp.
 mid.box(-3.324,1.349,.122,.62,.843,.263,iron)
 mid.box(-3.324,1.352,.261,.566,.797,.041,steel)
 mid.box(-3.324,1.795,.179,.697,.061,.394,iron,0,.089)
 fine.box(-3.524,1.393,.293,.044,.132,.036,iron)
 fine.box(-3.119,1.232,.298,.086,.067,.052,cream)
 fine.rod([-3.12,1.235,.318],[-3.12,1.235,.342],.028,0x9a3b2f,8)
 mid.rod([-3.324,1.762,.084],[-3.324,4.168,.084],.027,steel)
 mid.rod([-3.33,4.168,.084],[-.392,4.168,.084],.027,steel)
 for(const y of [2.036,3.013,4.092])fine.box(-3.324,y,.064,.108,.036,.11,iron)
 mid.box(0,5.384,.047,1.226,.841,.111,cream)
 mid.box(0,5.384,.111,1.114,.757,.057,dark)
 for(let i=0;i<9;i++)mid.box(0,5.057+i*.081,.154,1.096,.033,.103,steel,0,.46)
}

export function build(site){
 for(const b of site.buildings){
  if(b.id===440463251)shop(site,b)
  if(b.id===920046503)bay(site,b)
 }
}
