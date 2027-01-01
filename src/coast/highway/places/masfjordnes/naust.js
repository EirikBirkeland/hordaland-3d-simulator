import {wood,tiles,zinc,concrete} from '../../../village/finishes.js'
import {skiff} from '../trade/skiffs.js'
import {windows} from '../hosteland/shop.js'
import {parcel} from './town.js'

const {PI,atan2,hypot,sin,cos}=Math
const both=[-1,1],lime=0xe9e5d7,tar=0x363734,iron=0x424649,galv=0x9fa59f,pine=0x86725b
const masonry=color=>({layer:concrete,color})
const boards=f=>f.finish(wood,[3.52,0,0],[0,3.1,0])
const deck=f=>f.finish(wood,[0,0,3.19],[4,0,0])(0xa08d72)

function panel(f,x,y,z,w,h,color){
 f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,[.71,.72,.94,.94])
}

// Frame the actual opening in the centre shed. Both leaves swing out
// clear of the runners. The hinges and straps turn with each leaf.
function gates(f,w,h,color,trim,open=false){
 const m=f.near(300),half=w/2
 m.box(0,h+.066,.054,w+.34,.157,.158,trim)
 for(const s of both){
  const x=s*half,l=f.local(x,0,.099,open?s*1.91:0)
  const n=l.near(90),u=-x/2
  m.box(x+s*.071,h/2,.061,.127,h,.14,trim)
  l.box(u,h/2,-.042,half-.026,h-.034,.085,boards(l)(color))
  for(const y of [.31,h-.3]){
   panel(l.near(300),u,y,.015,half-.074,.133,color)
   n.box(-x*.19,y,.038,.405*half,.064,.04,tar)
   n.rod([0,y-.072,0],[0,y+.072,0],.036,iron,4)
  }
  n.box(u,h/2,.031,hypot(half-.28,h-.79),.108,.058,color,0,0,-s*atan2(h-.79,half-.28))
  n.box(-x+s*.133,1.08,.081,.046,.241,.048,tar)
 }
}

// Let the last riser meet the earth even where the bank drops away from
// the threshold. Keep a full-width top tread for the double barn door.
function steps(f,height,width){
 const level=(x,z)=>{
  const p=f.local(x,0,z)
  return height(p.x,p.z)-p.y
 }
 let n=1
 while(n<5&&level(0,.49+.33*(n-1))<-.17*(n+1))n++
 const rise=Math.max(.06,Math.min(.17,-level(0,.49+.33*(n-1))/(n+1)))
 for(let i=0;i<n;i++){
  const far=.5+.33*i,top=-(i+1)*rise,depth=i?.33:.5
  const bottom=Math.min(top-.25,level(-width/2,far)-.24,level(width/2,far)-.24)
  f.near(300).box(0,(top+bottom)/2,far-depth/2,width,top-bottom,depth,masonry(0x9b978f))
 }
}

function shed(g,height,id,y,h,rise,color,roof,trim,open=false){
 const {x,z,w,d,yaw}=parcel(id),b=g.local(x,y,z,yaw),a=w/2,r=d/2
 const m=b.near(300),peak=h+rise,angle=atan2(rise,r),run=r+(id===920037978?.15:.25)
 const span=run/cos(angle),eave=peak-span*sin(angle),mid=(peak+eave)/2
 const barn=id===920039437
 if(!barn){
  let footing=.43
  for(const [u,v] of [[-a,-r],[-a,r],[a,r],[a,-r],[-a,0],[a,0],[0,r],[0,-r]]){
   const p=b.local(u,0,v)
   footing=Math.max(footing,y-height(p.x,p.z)+.36)
  }
  b.box(0,-footing/2,0,w+.034,footing,d+.034,masonry(0x888881))
 }
 for(const s of both){
  const end=b.local(s*a,0,0,s*PI/2),side=b.local(0,0,s*r,s<0?PI:0)
  const siding=boards(end)(color)
  if(open&&s<0){
   for(const k of both)panel(end,k*(r+1.74)/2,h/2,0,r-1.74,h,siding)
   panel(end,0,(h+2.65)/2,0,3.48,h-2.65,siding)
  }else panel(end,0,h/2,0,d,h,siding)
  end.tri([-r,h,0],[r,h,0],[0,peak,0],siding,[.95,.95,.7])
  const finish=id===920037978?side.finish(wood,[0,3.4,0],[4.5,0,0]):boards(side)
  panel(side,0,h/2,0,w,h,finish(color))
  const cover=b.finish(barn||id===920037978?tiles:zinc,[3.8,0,0],[0,-3*sin(angle),s*3*cos(angle)])
  b.box(0,mid,s*run/2,w+.63,.157,span,cover(roof),0,s*angle)
  m.box(0,eave-.075,s*run,w+.73,.164,.101,iron)
  for(const k of both){
   m.box(k*(a+.31),mid,s*run/2,.112,.224,span+.096,trim,0,s*angle)
   m.box(k*a,h/2,s*r,.138,h,.134,trim)
  }
 }
 b.box(0,peak+.064,0,w+.72,.12,.248,roof)
 const back=b.local(a,0,0,PI/2),front=b.local(-a,0,0,-PI/2)
 if(id!==920037978){
  const u=barn?0:-.82
  panel(back,u,1.075,.045,barn?2.76:1.18,2.15,trim)
  panel(back,u,1.037,.069,barn?2.52:.97,2.074,boards(back)(barn?0x724336:0x504842))
  back.near(90).box(barn?.13:u+.338,1.08,.107,.107,.036,.089,galv)
  steps(back.local(u,0,0),height,barn?3.15:1.39)
  if(!barn)windows(back.near(300),1.01,1.47,0,1,.83,2,trim)
 }
 return {b,front,back,a,r}
}

// Probe the submerged terrain at each post. The dark band follows the
// tide line even when adjoining decks stand at different elevations.
function pile(f,height,x,z,top){
 const p=f.local(x,0,z),bottom=height(p.x,p.z)-p.y-.38
 if(bottom>=top)return
 p.box(0,(top+bottom)/2,0,.247,top-bottom,.247,0x635447)
 if(bottom< -p.y)p.near(300).box(0,.095-p.y,0,.267,.46,.267,0x41443a)
}

function slip(f,height,w,run){
 const drop=f.y+.47,angle=atan2(drop,run),length=hypot(run,drop)
 // Return the concrete sides below grade, including at the submerged toe.
 const stone=masonry(0x8c8980)
 const edge=(x,z)=>{
  const p=f.local(x,0,z),y=-drop*z/run
  return [[x,y,z],[x,Math.min(y-.27,height(p.x,p.z)-p.y-.53),z]]
 }
 let prev
 for(let i=0;i<=4;i++){
  const z=run*i/4,[a,b]=edge(-w/2,z),[c,d]=edge(w/2,z)
  if(prev){
   const [A,B,C,D]=prev
   f.quad(A,a,c,C,stone)
   f.quad(A,B,b,a,stone,[.85,.46,.46,.85])
   f.quad(c,d,D,C,stone,[.85,.46,.46,.85])
  }
  prev=[a,b,c,d]
 }
 const [a,b,c,d]=prev
 f.quad(b,d,c,a,stone)
 // End the runners just short of the door leaves at the top of the slip.
 const inset=.18
 for(const s of both)f.near(300).box(s*w*.316,-drop/2+.036-inset*sin(angle)/2,
  run/2+inset*cos(angle)/2,.152,.094,length-inset,0x6a6051,0,angle)
 for(let i=1;i<run*1.42;i++){
  const t=i/(run*1.42)
  f.near(90).box(0,-drop*t+.088,t*run,w*.777,.058,.135,pine,0,angle)
 }
}

// Permanent timber finger and a small boat with its bow towards the
// shore. Each line runs from a high post down to the nearest gunwale.
function landing(f,height,run,variant){
 f.box(0,-.121,run/2,1.16,.242,run,deck(f))
 const m=f.near(300)
 for(const s of both){
  m.box(s*.528,-.302,run/2,.129,.193,run,0x625446)
  for(let i=0;i<=3;i++)pile(f,height,s*.447,.39+(run-.62)*i/3,-.193)
 }
 if(variant===undefined)return
 const stern=run-.19,x=-1.872
 skiff(m.local(x,-f.y,stern,PI),4.68,variant)
 for(const end of [0,1]){
  const u=-.45,z=stern-4.31*end
  m.box(u,.147,z,.139,.345,.149,tar)
  m.box(u,.291,z,.145,.073,.34,galv)
  f.near(90).rod([u,.26,z],[x+(end?.42:.76),(end?.745:.53)-f.y,z+(end?-.01:-.12)],.021,0x685948,4)
 }
 const ladder=f.near(90).local(-.731,0,stern-1.77)
 const rungs=Math.ceil((f.y+.42)/.294)
 for(const s of both){
  const z=s*.224
  ladder.rod([0,-.294*rungs-.09,z],[0,.479,z],.029,galv,4)
  ladder.rod([0,.479,z],[.322,.479,z],.029,galv,4)
  ladder.rod([.322,.479,z],[.322,0,z],.029,galv,4)
 }
 for(let i=1;i<=rungs;i++)ladder.rod([0,-.294*i,-.224],[0,-.294*i,.224],.023,galv,4)
}

function ring(g,x,y){
 const f=g.near(300).local(x,y,.144)
 f.near(90).box(0,.194,-.073,.056,.046,.198,galv)
 const p=(i,r,z)=>[r*cos(PI*i/8),r*sin(PI*i/8),z]
 for(let i=0;i<16;i++){
  const paint=i%4===0?lime:0xd45829
  f.quad(p(i,.344,0),p(i+1,.344,0),p(i+1,.203,0),p(i,.203,0),paint)
  for(const r of [.344,.203])f.near(90).quad(p(i,r,0),p(i+1,r,0),p(i+1,r,-.108),p(i,r,-.108),paint)
 }
}

function inlet(g,height){
 // Kartverket 1 m DOM cross sections put the two roof crests at about
 // 6.94 and 6.39 m. The long shed has a much lower eave over its slip.
 const {b,r,front,back}=shed(g,height,920037978,2.10,2.15,2.57,0xe4deca,0x93473a,0xf4f1e8)
 const south=b.local(0,0,r)
 gates(south.local(-2.13,0,0),3.42,1.70,0x516465,0x415254)
 slip(south.local(-2.13,0,0),height,3.43,7.59)
 windows(south.near(300),1.49,1.17,0,1.81,.86,3,lime)
 ring(south,3.02,1.21)
 panel(south,4.06,.92,.062,1.01,1.84,boards(south)(0x4a605c))
 landing(south.local(4.06,0,0),height,10.62,1)
 const north=b.local(0,0,-r,PI)
 panel(north,-2.67,.92,.049,1.02,1.84,boards(north)(0x4a605c))
 steps(north.local(-2.67,0,0),height,1.27)
 windows(north.near(300),1.64,1.17,0,1.81,.86,3,lime)
 for(const end of [front,back])windows(end.near(300),0,2.99,0,1.25,.99,2,lime)
 const small=shed(g,height,920037980,1.44,3.23,1.60,0x945032,0x595756,0xc7bda9)
 gates(small.front.local(.41,0,0),2.87,2.28,0x693a28,0xc7bda9)
 slip(small.front.local(.41,0,0),height,2.94,6.88)
 windows(small.front.near(300),0,3.056,0,.77,.68,1,lime)
}

function barn(g,height){
 // The western barn sits on the low rock shelf. The DOM gives a 39°
 // pitch with a crest near 6.74 m, well below the municipal building.
 const sill=parcel(920039437).level+.24
 const {b,front,a,r}=shed(g,height,920039437,sill,2.32,2.785,0x8c3e32,0x464445,0xe3d8c1)
 // The bank falls away under the western end. Tie the piles back to
 // the stone footing with three deep beams beneath the floor.
 b.box(a*.4,-1.34,0,a*1.21,2.54,2*r,masonry(0x7d7971))
 b.box(0,-.12,0,a*2,.24,r*2,deck(b))
 for(const z of [-r+.23,0,r-.23]){
  b.box(-a*.61,-.328,z,a*.82,.254,.243,tar)
  for(const x of [-a+.22,-a*.61])pile(b,height,x,z,-.334)
  b.near(300).rod([-a+.22,-1.56,z],[-a*.64,-.413,z],.102,pine,4)
 }
 const f=front.near(300)
 for(const x of [-1.99,1.99])windows(f,x,1.32,0,1.1,.866,2,lime)
 for(const x of [-3.34,-.24,2.86])windows(b.near(300),x,1.29,r,.886,.94,2,lime)
 panel(front,0,3.08,.039,1.76,1.91,lime)
 panel(front,0,3.08,.067,1.58,1.75,boards(front)(0x65392e))
 panel(f,0,3.08,.085,.027,1.75,tar)
 for(const x of [-.57,.57])for(const y of [2.45,3.71])panel(f,x,y,.101,.44,.067,iron)
 f.box(0,4.32,.611,.196,.236,1.58,tar)
 f.rod([0,4.33,1.314],[0,3.91,1.314],.025,iron)
 f.rod([-.069,3.91,1.314],[.069,3.91,1.314],.119,tar,8)
}

function row(g,height){
 // The three surveyed long axes differ slightly. Work in each gable's
 // own frame to retain the narrow alleys between buildings.
 const sites=[
  [920039977,2.04,0x9d4535,0x683e35,0x464a4c,8.17],
  [920039989,2.04,0xae503b,0x864330,0x4b5152,7.49],
  [920039990,2.24,0x8e4034,0xc6beab,0x404649,7.13]
 ]
 for(const [id,y,paint,door,roof,run] of sites){
  const open=id===920039989
  const {front,a,r}=shed(g,height,id,y,3.364,2.36,paint,roof,lime,open)
  gates(front,3.48,2.65,door,lime,open)
  windows(front.near(300),0,3.923,0,1.51,1.11,2,lime)
  slip(front,height,3.33,run)
  if(open){
   const m=front.near(300),depth=2*a-.07
   panel(front,0,1.45,-depth,2*r,2.9,boards(front)(0x43392f))
   m.quad([-r,.012,0],[-r,.012,-depth],[r,.012,-depth],[r,.012,0],deck(m),[.7,.17,.17,.7])
   m.box(0,2.96,-a,2*r,.124,2*a-.03,0x503e31)
   // Recess the door jambs to meet the first overhead beam.
   for(const s of both)m.box(s*1.817,1.37,-.115,.154,2.74,.238,boards(m)(pine))
   for(const z of [-.18,-2.56,-4.94,-7.32]){
    m.box(0,2.818,z,2*r,.202,.179,pine)
    if(z===-.18)continue
    m.box(0,.139,z,2.082,.276,.233,tar)
    for(const s of both)m.box(s*.522,.395,z,.61,.281,.181,pine,0,0,s*.415)
   }
   skiff(m.local(0,.663,-7.674),5.61,0)
  }else{
   const north=id===920039977
   if(north)landing(front.local(-2.83,0,0),height,11.62,3)
   else landing(front.local(2.549,0,0),height,6.98)
   if(north)ring(front,-2.64,1.58)
   else windows(front.near(300),-2.602,1.68,0,.726,.743,1,lime)
  }
 }
}

export function naust({g,height}){
 inlet(g,height)
 barn(g,height)
 row(g,height)
}
