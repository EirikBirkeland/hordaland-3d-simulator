import {wood,concrete} from '../../../village/finishes.js'
import {skiff} from '../trade/skiffs.js'

const {PI,sin,cos,hypot,atan2}=Math
const both=[-1,1],galv=0xa6afad,iron=0x394145,rubber=0x2c3132
const paint=0xeae7d9,orange=0xd95727,float=0x2e495a
const cast=color=>({layer:concrete,color})
const pierX=-2.55,pierW=4.1,quayZ=-13,deckY=.496,outerZ=-33.41
const turnX=pierX+pierW/2,run=5.55,first=turnX+run+.4,pitch=3.55

// Narrow rings sweep through the vertical plane parallel to the quay.
// A dark tread and a recessed bore keep the suspended tyres readable
// against the timber. The rescue rings get four reflective bands.
function ring(g,r,safety=false){
 const n=safety?20:12,inner=r*(safety?.61:.535),d=r*.218
 const slice=i=>{
  const a=(i-.5)*2*PI/n
  const pt=(v,z)=>[v*cos(a),v*sin(a),z]
  return [pt(inner,d),pt(inner,-d),pt(r,-d),pt(r,d)]
 }
 let prev=slice(0)
 for(let i=0;i<n;i++){
  const next=slice(i+1)
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   const color=safety?(i%5===0?paint:orange):[0x1e2425,rubber,0x232728,rubber][j]
   g.quad(prev[j],next[j],next[k],prev[k],color)
  }
  prev=next
 }
}

function rescue(g){
 const m=g.near(350),f=g.near(90)
 m.shadow(0,.005,0,.4,.42,.38)
 m.box(0,.68,0,.092,1.36,.092,galv)
 m.box(0,1.02,0,.67,.097,.09,iron)
 m.box(0,.025,0,.24,.05,.23,iron)
 ring(m.local(0,1.02,-.12),.362,true)
 const point=i=>{
  const t=i*PI/8,r=.36+.083*Math.abs(sin(2*t))
  return [r*cos(t),1.02+r*sin(t),-.12]
 }
 for(let i=0;i<16;i++)f.rod(point(i),point(i+1),.011,paint,4)
}

function ladder(g,steps){
 const m=g.near(350),f=m.near(90)
 for(const x of [-.248,.248]){
  const a=[x,.715,-.225],b=[x,.83,-.109],c=[x,.83,.177]
  m.rod([x,-steps*.29,-.225],a,.035,galv)
  m.rod(a,b,.038,galv)
  m.rod(b,c,.038,galv)
  m.rod(c,[x,0,.177],.037,galv)
  f.box(x,.021,.174,.114,.042,.157,iron)
  f.box(x,-.221,-.074,.063,.066,.327,galv)
 }
 for(let i=0;i<steps;i++)m.box(0,-.146-.29*i,-.225,.528,.044,.082,i<steps-3?galv:0x637267)
}

// Fixed deck at the shop floor datum. The stone-filled shoulders wrap
// under the two end buildings and step back inland around the car park.
export function quay(g){
 const m=g.near(350),f=g.near(90)
 const apron=cast(0x9d9b91)
 g.box(3.5,-.23,3.5,59,.46,25,apron)
 g.box(-28.5,-.23,0,5,.46,18,apron)
 g.box(38.25,-.23,.5,10.5,.46,19,apron)
 g.box(6.25,-2.22,-8.59,74.5,3.61,.82,cast(0x797a74))
 for(const [x,z,d] of [[-28.5,0,17.9],[38.25,.5,18.9]]){
  const w=x<0?4.99:10.49
  g.box(x,-2.08,z,w,3.28,d,cast(0x777872))
 }
 const planks=g.finish(wood,[3.5,0,0],[0,0,4.2])
 // The timber face stops short of the projecting boathouse shoulder.
 g.box(2.35,-.174,-11,66.7,.348,4,planks(0x998975))
 g.box(2.35,-.293,-12.97,66.8,.45,.22,0x75634d)
 // Piles reach below the fitted bed even where it drops to −3 m.
 for(let i=0;i<=16;i++){
  const x=-30.75+i*66.2/16
  g.box(x,-.458,-11,.27,.303,3.96,0x605748)
  g.rod([x,-5.9,-12.65],[x,-.347,-12.65],.204,0x504b41,8)
  m.rod([x,-3.12,-12.65],[x,-1.73,-12.65],.215,0x373c34,8)
  m.rod([x,-1.91,-12.65],[x,-.48,-10.01],.103,0x645942)
  if(i%2===0||i===7)continue
  m.box(x,.023,-12.44,.36,.046,.36,iron)
  m.rod([x,.042,-12.44],[x,.32,-12.44],.108,iron,8)
  m.rod([x,.25,-12.44],[x,.35,-12.44],.158,0xc7973f,8)
  const y=-1.07+.12*cos(i),r=.36+.035*sin(i)
  ring(m.local(x,y,-13.18),r)
  for(const s of both){
   const end=[x+r*.24*s,y+.39*r,-13.28]
   f.rod([x+.25*s,-.171,-13.064],end,.02,0x877966,4)
   f.rod(end,[end[0],end[1],-13.08],.02,0x877966,4)
  }
 }
 for(const x of [-15.92,28.2])ladder(g.local(x,0,-13.083),10)
 rescue(g.local(turnX+.98,0,-12.49))
 // Two galvanized rails along the open apron between the lodgings
 // and the small shop. Leave the ladder mouth accessible.
 for(const [a,b,count] of [[17.45,27.52,6],[28.88,35.43,4]]){
  for(let i=0;i<=count;i++){
   const x=a+(b-a)*i/count
   m.box(x,.495,-12.81,.058,.99,.061,galv)
   f.box(x,.018,-12.81,.138,.036,.135,iron)
  }
  for(const y of [.515,.972])m.box((a+b)/2,y,-12.81,b-a+.055,.051,.06,galv)
 }
}

// Kartverket's surface model stays level for about 20 m out from
// the quay. The drop to the pontoons is across the head of this pier.
function fixedPier(g,height){
 const mid=g.near(350),length=quayZ-outerZ
 const woodDeck=g.finish(wood,[0,0,3.2],[3.6,0,0])
 g.box(0,-.154,-length/2,pierW,.308,length,woodDeck(0x9b907e))
 g.box(0,-.244,-length,pierW+.08,.376,.14,0x756753)
 for(const s of both){
  g.box(s*1.75,-.416,-length/2,.22,.276,length,0x584e40)
  mid.box(s*pierW/2,-.196,-length/2,.094,.322,length,0x76644e)
 }
 for(let i=0;i<5;i++){
  const z=-length+.38+i*4.6
  g.box(0,-.603,z,pierW-.07,.235,.262,0x655848)
  for(const s of both){
   const x=s*1.73,p=g.local(x,0,z)
   const bed=height?Math.min(-2.8,height(p.x,p.z)-p.y-.6):-9
   g.rod([x,bed,z],[x,-.675,z],.197,0x534b3d,8)
   mid.rod([x,-2.74,z],[x,-1.86,z],.206,0x383d34,8)
   mid.rod([x,-1.84,z],[s*.58,-.677,z],.093,0x635745)
  }
 }
}

// Local -Z now points along the transverse arm.
function gangway(g){
 const m=g.near(350),f=g.near(90),drop=2.17-deckY
 const slope=atan2(drop,run),len=hypot(drop,run)
 const boards=g.finish(wood,[0,3.1*sin(slope),3.1*cos(slope)],[3.6,0,0])(0xb1a089)
 const h=t=>deckY+(1-t)*drop,z=t=>-run*t
 g.box(0,h(.5)-.082,z(.5),1.81,.16,len,boards,0,-slope)
 for(const s of both){
  const x=.904*s
  m.box(x,h(.5)-.024,z(.5),.106,.261,len,galv,0,-slope)
  for(let j=0;j<=3;j++){
   const t=j/3,u=(j+1)/3
   m.box(x,h(t)+.541,z(t),.068,1.029,.068,galv)
   if(j<3)f.rod([x,h(t)+.12,z(t)],[x,h(u)+1.03,z(u)],.023,galv,4)
  }
  for(const y of [.58,1.06])m.rod([x,h(0)+y,z(0)],[x,h(1)+y,z(1)],.042,galv)
  for(const t of [0,1])f.rod([x-.112,h(t),z(t)],[x+.112,h(t),z(t)],.078,iron,8)
 }
 for(const t of [0,1])m.box(0,h(t)+.018,z(t),1.72,.035,.322,galv,0,-slope*.5)
}

function cleat(g,x,z){
 const m=g.near(350),f=g.near(90)
 m.box(x,deckY+.089,z,.32,.045,.06,galv)
 for(const s of both)f.box(x+s*.074,deckY+.042,z,.047,.082,.045,iron)
}

// Walkable fingers have a flared inboard shoulder for stepping off the
// float. The rub rails continue all the way round the outer end.
function finger(g,end){
 const m=g.near(350),f=g.near(90)
 const board=g.finish(wood,[0,0,3.1],[3.5,0,0])(0xa59781)
 g.box(0,deckY-.096,-3,.55,.192,6,board)
 g.box(0,.083,-5.18,.525,.501,1.51,float)
 m.box(0,.37,-6.006,.606,.139,.062,rubber)
 for(const s of both){
  const a=.275*s,b=.996*s,y=deckY
  // The two outside edges run straight through to the head of the pier.
  const shoulder=s===end?0:.88
  if(shoulder){
   g.tri([a,y,0],[b,y,0],[a,y,-shoulder],board)
   m.quad([a,y,-shoulder],[b,y,0],[b,y-.18,0],[a,y-.18,-shoulder],galv)
   f.tri([a,y-.18,0],[b,y-.18,0],[a,y-.18,-shoulder],iron)
  }
  m.box(.28*s,.372,-3-shoulder/2,.044,.132,6-shoulder,rubber)
  f.box(.255*s,.457,-3-shoulder/2,.047,.088,6-shoulder,galv)
 }
 cleat(g,0,-5.79)
}

// Keep bow and stern lines attached to the hull even with a small
// offset in the berth. The aft fairleads straddle the outboard.
function moored(g,L,variant,offset){
 const m=g.near(350),f=g.near(90),z=outerZ-.53-L
 const boat=g.local(offset,0,z)
 skiff(boat,L,variant)
 for(const s of both){
  const x=1.02*s
  cleat(g,x,outerZ+.14)
  const bow=[offset+L*.056*s,.793,outerZ-.785]
  m.rod([x,deckY+.096,outerZ+.14],bow,.018,0x8a7c68,4)
  const stern=[offset+L*.147*s,.548,z+.051]
  m.rod([s*pitch/2,deckY+.095,outerZ-5.79],stern,.016,0x847b66,4)
  const side=offset+s*(L*.19+.073)
  m.rod([side,.161,z+.32*L],[side,.423,z+.32*L],.086,paint)
  f.rod([side,.423,z+.32*L],[side-.114*s,.55,z+.32*L],.015,iron,4)
 }
}

// Preserve the six outer berths and the open inshore face.
export function marina(g,height){
 const m=g.near(350),plank=g.finish(wood,[3.25,0,0],[0,0,2.4])
 const boats=[[5.41,1,-.19],[6.11,2,.14],[5.06,0,.17],[5.5,4,-.19],[6.35,5,-.105],[5.82,1,.13]]
 const last=first+boats.length*pitch,loEdge=first-1,hiEdge=last+.275
 fixedPier(g.local(pierX,2.17,quayZ),height)
 gangway(g.local(turnX,0,-32.35,-PI/2))
 for(const s of both)m.box((loEdge+hiEdge)/2,.303,-32.35+s*1.049,hiEdge-loEdge,.173,.091,galv)
 for(let i=0;i<=boats.length;i++){
  const x=first+i*pitch
  finger(g.local(x,0,outerZ),i===0?-1:i===boats.length?1:0)
  if(i===boats.length)break
  const lo=i===0?loEdge:x,hi=i===boats.length-1?hiEdge:x+pitch
  g.box((lo+hi)/2,deckY-.157,-32.35,hi-lo-.006,.314,2.12,plank(i%2?0xab9a80:0xaf9f86))
  g.box((lo+hi)/2,.03,-32.35,hi-lo-.11,.449,1.83,float)
  moored(g.local(x+pitch/2,0,0),...boats[i])
  if(i>0)cleat(g,x,-31.45)
 }
 rescue(g.local(last-1.12,deckY,-31.62))
 ladder(g.local(hiEdge,deckY,-32.51,-PI/2),4)
}
