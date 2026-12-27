import {cars} from '../../../village/cars.js'
import {wood,concrete,zinc,tiles} from '../../../village/finishes.js'
import {letters,windows} from '../hosteland/shop.js'
import {cafe} from './cafe.js'
import {marina,quay} from './marina.js'

const {PI,hypot,atan2,sin,cos}=Math
const both=[-1,1],white=0xf1eee1,cream=0xdad8cb,iron=0x353b3d,galv=0x97a4a2
const blue=0x2d5360,red=0xa33c32,slate=0x42474a,oak=0x9b8367
const cast=color=>({layer:concrete,color})

// Each front faces +Z. The two falling roof planes share their ridge,
// while the ends of the bargeboards extend past the gutters.
function house(g,w,d,h,rise,color,roof,layer=zinc){
 const depth=d/2,angle=atan2(rise,depth),run=depth+.37,length=run/cos(angle)
 const high=h+rise,edge=high-length*sin(angle),mid=(high+edge)*.5
 const detail=g.near(350)
 g.shadow(0,.012,0,w+1.42,d+1.25,.51)
 g.box(0,-.19,0,w+.06,.86,d+.06,cast(0x858581))
 for(const s of both){
  const end=g.local(w*.5*s,0,0,s*PI/2)
  const wall=end.finish(wood,[0,3.33,0],[3.56,0,0])(color)
  end.quad([-depth,.2,0],[depth,.2,0],[depth,h,0],[-depth,h,0],wall,[.7,.76,.9,.89])
  end.tri([-depth,h,0],[depth,h,0],[0,high,0],wall,[.9,.89,.8])
  const face=g.local(0,0,depth*s,s<0?PI:0)
  face.quad([-w/2,.2,0],[w/2,.2,0],[w/2,h,0],[-w/2,h,0],
    face.finish(wood,[0,3.33,0],[4.7,0,0])(color),[.83,.8,.73,.72])
  const metal=g.finish(layer,[3.44,0,0],[0,-4*sin(angle),4*s*cos(angle)])
  g.box(0,mid,s*run/2,w+.68,.18,length,metal(roof),0,s*angle)
  g.box(0,edge-.073,s*run,w+.78,.215,.115,iron)
  for(const k of both){
   detail.box(k*w/2,h/2,s*depth,.163,h,.163,cream)
   detail.box(k*(w/2+.35),mid,s*run/2,.12,.26,length+.11,white,0,s*angle)
   const x=k*(w/2-.19),z=s*(depth+.105)
   detail.rod([x,edge-.11,s*run],[x,edge-.43,z],.058,iron)
   detail.rod([x,edge-.43,z],[x,.17,z],.052,iron)
  }
 }
 g.box(0,high+.091,0,w+.8,.113,.263,roof)
}

function rail(g,w,n,paint){
 const m=g.near(350),fine=g.near(100)
 for(let i=0;i<=n;i++){
  const x=w*(i/n-.5)
  m.box(x,.5,0,.092,1.04,.092,paint)
  if(i<n)for(let j=1;j<=7;j++)fine.box(x+w*j/(8*n),.536,0,.055,.834,.041,paint)
 }
 for(const y of [.12,1])m.box(0,y,0,w+.1,.081,.113,paint)
}

function chimney(g,x,y,z){
 g.box(x,y,z,.55,1.65,.62,cast(0x64625c))
 const m=g.near(350)
 m.box(x,y+.78,z,.71,.084,.76,iron)
 m.box(x,y+.9,z,.39,.2,.42,iron)
 m.box(x,y+1.02,z,.61,.068,.65,galv)
}

function balcony(g,w,bays,d){
 const deck=g.finish(wood,[0,0,3.3],[3,0,0])(oak)
 g.box(0,3.15,d/2,w,.23,d,deck)
 g.box(0,3.1,d,w+.09,.29,.117,cream)
 rail(g.local(0,3.265,d-.03),w,2*bays,white)
 for(const s of both)rail(g.local(s*w/2,3.265,d/2,PI/2),d,1,white)
 const m=g.near(350)
 for(let i=0;i<=bays;i++){
  const x=(w-.17)*(i/bays-.5)
  g.box(x,1.52,d-.14,.155,3.04,.155,cream)
  m.box(x,.124,d-.14,.194,.248,.194,iron)
  m.box(x,2.74,d-.42,.115,.126,.79,cream,0,-.79)
 }
 g.shadow(0,.012,d/2,w+.6,d+.54,.37)
}

function doors(g,x,y){
 windows(g,x,y+1.132,0,1.016,2.056,1,white)
 const m=g.near(200)
 m.box(x,y+.432,.136,1.01,.74,.044,cream)
 m.box(x+.326,y+1.103,.174,.185,.038,.077,iron)
}

// Shared walls with the grocery. These two gables face the fjord at
// slightly different angles, following the breaks in the quay frontage.
function lodgings(hotel,apartments){
 house(hotel,11.28,9.84,6.34,3.71,0x9e4736,0x47494b,tiles)
 house(apartments,11.74,11.85,5.94,3.39,0xe5e2d6,0x514d48,tiles)
 chimney(hotel,-2.31,10.06,.97)
 chimney(apartments,2.85,9.23,-.87)
 for(const [houseFrame,w,d,h] of [[hotel,11.28,9.84,6.34],[apartments,11.74,11.85,5.94]]){
  const front=houseFrame.local(w/2,0,0,PI/2)
  const sea=houseFrame.local(-w/2,0,0,-PI/2)
  const wing=houseFrame===hotel
  // The adjoining grocery masks the right 1.8 metres of the hotel gable.
  const street=wing?front.local(-.78,0,0):front,bay=wing?2.56:d*.304
  balcony(sea,d-.79,2,wing?1.51:1.87)
  windows(sea,0,h+1.17,0,1.32,1.28,2,white)
  windows(front,0,h+1.17,0,1.32,1.28,2,white)
  for(const s of both){
   windows(street,s*bay,1.59,0,1.82,1.37,2,white)
   for(const y of [0,3.16]){
    windows(sea,s*d*.303,y+1.53,0,2.09,1.42,2,white)
    doors(sea,s*1.04,y)
   }
  }
  doors(street,0,0)
  for(const x of [-bay,0,bay])windows(street,x,4.64,0,1.76,1.31,2,white)
  street.box(0,2.57,.66,2.89,.154,1.58,slate,0,.125)
  for(const s of both)street.near(350).box(s*1.08,1.19,1.285,.106,2.38,.106,cream)
  const side=houseFrame.local(0,0,(wing?1:-1)*d/2,wing?0:PI)
  for(const y of [1.54,4.63]){
   for(const x of [-3.52,0,3.52])windows(side,x,y,0,1.648,1.31,2,white)
  }
  if(wing){
   sea.box(0,2.99,1.56,8.98,.739,.135,blue)
   letters(sea.near(350),'SANDNESBRYGGJA',0,2.99,1.662,.562,.102)
  }
 }
}

// Small missing strokes in the local shop alphabet (Æ, U, I, K).
export function shopSign(g){
 g.box(0,0,0,7.25,.887,.141,white)
 const f=g.near(200),h=.572,c=0x333e3d
 function pen(i,...p){
  for(let k=2;k<p.length;k+=2){
   const x=p[k-2],y=p[k-1],dx=p[k]-x,dy=p[k+1]-y
   f.box(h*(i-5+x+.5*dx),h*(y+.5*dy),.105,h*(hypot(dx,dy)+.055),.115*h,.044,c,0,0,atan2(dy,dx))
  }
 }
 for(const [i,a] of [[0,'N'],[2,'R'],[3,'B'],[5,'T'],[9,'E'],[10,'N']])letters(f,a,(i-5)*h,0,.105,h,.115,c)
 pen(1,-.46,-.36,-.095,.355,.43,.355)
 pen(1,.005,.35,.005,-.355,.43,-.355)
 pen(1,-.276,-.018,.386,-.018)
 pen(4,-.305,.355,-.305,-.236,-.18,-.355,.18,-.355,.305,-.236,.305,.355)
 pen(6,0,.355,0,-.355)
 for(const i of [7,8]){
  pen(i,-.29,.355,-.29,-.355)
  pen(i,.33,.355,-.285,-.104)
  pen(i,-.05,.073,.334,-.355)
 }
}

function grocery(g){
 house(g,24.66,13.26,5.96,2.72,0xdcd8ca,slate)
 const front=g.local(0,0,6.63)
 const sea=g.local(0,0,-6.63,PI)
 for(let i=-3;i<=3;i++){
  windows(front,3.37*i,4.638,0,1.49,1.25,2,white)
  windows(sea,3.305*i,4.64,0,1.83,1.27,2,white)
 }
 for(const x of [-7.51,7.51])chimney(g,x,8.62,-.92)
 // Shopfront with a separate loading bay and a glass pair of sliding doors.
 for(const x of [-5.67,-1.12,3.05])windows(front,x,1.52,0,x>0?3.37:4.04,1.94,3,red)
 front.box(-10.1,1.47,.05,3.54,2.9,.121,iron)
 front.box(-10.1,1.42,.126,3.27,2.78,.092,front.finish(zinc,[0,1.97,0],[2.7,0,0])(0x8d9594))
 const entry=front.local(7.06,0,0),m=entry.near(200)
 windows(entry,0,1.386,0,3.75,2.51,4,iron)
 entry.box(0,2.957,.978,5.86,.181,2.151,slate,0,.085)
 entry.box(0,2.826,2.04,5.87,.235,.112,red)
 shopSign(entry.local(0,3.345,2.05))
 entry.shadow(0,.013,1.01,6.15,2.48,.32)
 m.box(0,1.05,.175,3.72,.074,.033,white)
 for(const s of both){
  entry.box(2.62*s,1.405,1.79,.109,2.81,.109,iron)
  m.box(s*1.42,1.73,.146,.575,.72,.029,s>0?red:0x566c42)
  for(let i=0;i<3;i++)m.box(s*1.42,1.88-i*.1,.168,.42,.053,.021,white)
 }
 // A seat beside the entrance and a small glazed noticeboard above it.
 const bench=front.near(200).local(11.07,0,.535)
 bench.shadow(0,.014,0,1.94,.91)
 for(const s of both){
  bench.box(.622*s,.209,0,.09,.418,.474,iron)
  bench.box(.622*s,.67,-.224,.07,.498,.075,iron)
 }
 for(const z of [-.16,0,.16])bench.box(0,.448,z,1.67,.064,.146,oak)
 for(const y of [.66,.82])bench.box(0,y,-.156,1.67,.145,.062,oak)
 bench.box(0,1.783,-.47,1.24,.915,.121,blue)
 for(let i=0;i<3;i++){
  bench.box((i-1)*.354,1.814-.09*(i%2),-.396,.292,.556,.036,i===1?0xe7c882:cream)
 }
 // Modest upper storey above the shop, timber gallery overlooking the berths.
 balcony(sea,22.9,5,1.79)
 for(const x of [-8.97,-4.48,0,4.48,8.97]){
  if(x===0)doors(sea,x,0)
  else windows(sea,x,1.68,0,2.56,1.33,3,white)
 }
 for(const x of [-8.26,8.26])doors(sea,x,3.16)
}

function sheds(shed,shop){
 house(shed,8.46,7.26,3.78,2.33,0x984031,0x4e5252)
 house(shop,11.94,4.52,3.26,1.67,0xaf543b,0x606361)
 const end=shed.local(-4.23,0,0,-PI/2)
 const m=end.near(200)
 end.box(0,1.59,.032,4.72,3.17,.143,white)
 for(const s of both){
  const x=1.13*s
  end.box(x,1.512,.134,2.233,2.991,.104,end.finish(wood,[3.33,0,0],[0,4,0])(0x7e362d))
  for(const y of [.42,2.61]){
   m.box(x,y,.208,2.12,.143,.068,0xa84c37)
   m.box(x+s*.73,y,.256,.674,.073,.034,iron)
  }
  m.box(x,1.5,.211,2.9,.155,.07,0xa84c37,0,0,s*.8)
  m.rod([.147*s,1.218,.248],[.147*s,1.438,.248],.036,galv)
 }
 windows(end,0,4.33,0,1.21,.876,2,white)
 const road=shed.local(4.23,0,0,PI/2)
 doors(road,-2.18,0)
 windows(road,.856,1.71,0,2.84,1.41,3,white)
 windows(road,0,4.33,0,1.21,.876,2,white)
 const side=shed.local(0,0,-3.63,PI)
 for(const x of [-2.22,1.99])windows(side,x,1.998,0,1.6,1.136,2,white)
 const stall=shop.local(0,0,2.26)
 doors(stall,-.55,0)
 for(const x of [-3.51,2.944])windows(stall,x,1.528,0,3.01,1.48,3,cream)
 windows(shop.local(-5.97,0,0,-PI/2),0,1.69,0,2.43,1.36,3,cream)
 windows(shop.local(5.97,0,0,PI/2),0,1.69,0,2.43,1.36,3,cream)
}

function shop(g){
 // Site-local coordinates, fitted to OSM buildings 920037732, 920039300,
 // 677827304 and the pair 677827303 / 920037726 farther up the shoreline.
 grocery(g.local(-7,0,-2.09,-.038))
 lodgings(g.local(-23.36,0,-3.82,-1.455),g.local(10.82,0,-1.69,-1.669))
 sheds(g.local(38.08,0,3.44,-1.778),g.local(33.01,.005,.87,-1.761))
 const m=g.near(350)
 for(let i=0;i<=10;i++)m.box(-15.85+i*2.82,.011,12.26,.094,.02,4.87,0xd5d0b8)
 // Posten collection point I18205, mapped at node 9673679797.
 const post=m.local(1.608,0,5.853,-.038)
 post.box(0,.58,0,.097,1.16,.107,galv)
 post.box(0,1.188,0,.581,.754,.34,0xca3029)
 post.box(0,1.395,.183,.406,.085,.036,iron)
 post.box(0,1.459,.207,.468,.046,.117,red)
 post.box(0,1.134,.184,.241,.178,.034,white)
}

export function waterfront({g,height}){
 const shore=g.near(1500)
 const site=shore.local(-113,2.17,931,atan2(.785,.62))
 quay(site)
 shop(site)
 marina(site.local(0,-site.y,0))
 cars({ctx:{blocks:[]},g:site.near(350),parking:[{x:10.94,y:0,z:12.26,yaw:PI},{x:-3.16,y:0,z:12.04,yaw:.02},
  {x:2.48,y:0,z:12.15,yaw:PI-.028}]})
 cafe(shore.local(-113.93,Math.max(2.17,height(-121,1006)+.07),1005.48,-.072),height)
}
