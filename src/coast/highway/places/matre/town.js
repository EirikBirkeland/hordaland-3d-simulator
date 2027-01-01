import {wood,concrete} from '../../../village/finishes.js'
import {gable,windows} from '../hosteland/shop.js'

const chalk=0xe7e7dc,red=0x993931,slate=0x3c3e41,graphite=0x343d43
const stone={layer:concrete,color:0x99978e},blue=0x59788e
const {sin,cos,PI,max,min,ceil}=Math
const both=[-1,1]

// Surveyed house centres and angles stay with the regional footprint
// layer. Colour families and visible floors from the village panoramas
// and Opplev Masfjorden obliques. Hidden facades remain estimates.
export const matreHomes=new Map([
 [920036638,[chalk,slate,2]],[920036661,[0xd9d8c8,slate,1]],
 [920036663,[chalk,0x565658,1]],[920036666,[0x423731,slate,2]],
 [920036668,[chalk,slate,1]],[920036670,[0x743d30,slate,1]],
 [920036672,[chalk,slate,1]],[920036674,[0x55483b,slate,1]],
 [920036687,[0x58453b,slate,2]],[920036690,[chalk,slate,2]],
 [920036782,[chalk,slate,2]],[920036925,[0xede9db,slate,2]],
 [920037039,[red,slate,1]],[920037041,[red,slate,1]],
 [920037046,[chalk,slate,2]],[920037061,[0xd6d6cd,slate,1]],
 [920037088,[0xdedbcc,slate,2]],[920037090,[chalk,slate,2]],
 [920037091,[chalk,slate,2]],[920037155,[0xeeeae2,slate,2]],
 [920037160,[0xe9e4d5,slate,1]],[920037161,[chalk,slate,2]],
 [920038703,[0x603c32,slate,1]],[920038910,[0x7f392d,slate,1]],
 [920039037,[red,slate,1]],[920039605,[chalk,0x513e38,3]],
 [920036645,[red,slate,1]],[920036651,[red,slate,1]],[920039509,[red,slate,1]],
 [920037156,[red,slate,1]],[920036923,[0x983c32,0x716662,1]]
])

// A connected range, with a continuous footing even on the sloping
// school yard. Short returns can be blank where another wing joins.
function range(g,width,depth,h,rise,wall,roof,levels=1,ends=true){
 g.box(0,-3.5,0,width-.06,7,depth-.06,stone)
 const cladding=g.finish(wood,[3,0,0],[0,3,0])(wall)
 g.box(0,h/2,0,width,h,depth,cladding)
 if(rise)gable(g,width,depth,h,rise,wall,roof)
 else g.box(0,h+.123,0,width+.35,.25,depth+.32,roof)
 if(!levels)return
 for(let i=0;i<4;i++){
  if(!ends&&i%2)continue
  const w=i%2?depth:width,d=i%2?width:depth
  const face=g.local(0,0,0,i*PI/2).local(0,0,d/2)
  const n=max(1,Math.floor(w/4))
  for(const s of both)face.near(500).box(s*(w/2-.098),h/2,.042,.154,h,.103,0xc1c2bd)
  for(let j=0;j<n;j++)for(let k=0;k<levels;k++){
   const x=w*((j+.5)/n-.5)
   if(!i&&!k&&j===Math.floor(n/2)){
    windows(face,x,1.233,0,1.92,2.32,2,graphite)
    face.near(260).box(x,2.58,.62,2.42,.146,1.41,graphite)
    face.box(x,-.122,.36,2.38,.26,.87,stone)
   }else windows(face,x,(k+.56)*h/levels,0,min(2.92,w/n-.73),min(1.67,h/levels-.88),2,wall===chalk?graphite:chalk)
  }
 }
}

// OSM 667557344. Projected onto the long axis of the neighbouring
// building 667557343, the outline separates into these staggered wings.
function school(g){
 const f=g.local(0,0,0,1.017-1.8307),roof=0x493d39
 range(f.local(8.25,0,-12.655),30,13.9,3.72,2.51,red,roof,1,false)
 range(f.local(36.74,0,-19.54),23.76,14.49,4.25,2.23,0x994136,roof)
 range(f.local(24.05,.014,-16.06),2.29,7.32,3.17,0,graphite,slate,0)
 range(f.local(-15.14,0,-.412,PI/2),28.82,15.83,4.14,2.93,0x933a30,roof,1,false)
 range(f.local(-13.03,0,14.98),3.62,2.69,3.34,0,graphite,slate,0)
 range(f.local(-20.03,0,24.34),23.59,16.32,3.82,2.78,0x87392d,roof,1,false)
 range(f.local(-21.97,0,36.32),14.2,8.04,3.23,0,graphite,slate,0)
 range(f.local(-17.95,0,44.21,-.612),17.04,13.86,3.62,2.65,red,roof,1,false)
}

// The dark two-storey office faces Fv5444. The post line, low covered
// link and the main white research halls use different roof heights.
function institute(g,height){
 const a=g.local(-1.27,0,.37),w=36.84,d=12.58,wall=0x304657
 range(a,w,d,6.48,2.83,wall,0x303438,0)
 for(const side of both){
  const f=a.local(0,0,side*d/2,side===1?0:PI)
  for(const h of [1.68,4.99]){
   for(let i=0;i<8;i++)windows(f,-15.67+i*4.48,h,.014,3.12,1.49,2,0xabb6ae)
  }
  for(let j=0;j<144;j++)f.near(140).box((j-71.5)*.255,3.24,.029,.038,6.48,.061,0x253a49)
  const end=a.local(side*w/2,0,0,side*PI/2)
  windows(end,0,5.99,.021,3.73,3.46,2,graphite)
  for(const u of [-4.2,4.2])windows(end,u,1.74,0,2.58,1.55,2)
  windows(end,0,1.26,0,2.56,2.49,2)
  end.box(0,3.17,1.3,d+.13,.247,2.73,chalk)
  for(const u of [-5.95,0,5.95])end.box(u,1.32,2.51,.135,3.65,.143,0x959d9f)
 }
 const f=a.local(0,0,d/2)
 f.box(0,3.16,1.28,w+5.28,.272,2.83,chalk)
 f.box(0,2.982,1.27,w+5.23,.103,2.72,0x747879)
 f.box(0,-.163,1.425,w+5.32,.32,2.98,stone)
 for(let i=-4;i<=4;i++){
  const x=i*4.466
  f.box(x,1.44,2.53,.133,3.17,.143,0xb2b7b6)
  f.box(x,2.88,1.276,.113,.111,2.62,graphite)
 }
 for(const side of both){
  const q=f.local(side*(w/2+1.3),0,1.39)
  const foot=height(q.x,q.z)-q.y
  q.box(0,foot/2-.19,0,2.6,max(.42,.39-foot),2.756,stone)
 }
}

// Tanks on the shore side. Lid diameters and spacing estimated from
// the cross-fjord oblique. Keep each drum below the adjacent roof.
function tanks(g){
 for(let i=0;i<4;i++){
  const a=g.local(-9.12+i*6.08,0,-11.22)
  a.rod([0,-2.6,0],[0,3.34,0],2.89,blue,18)
  a.rod([0,3.19,0],[0,3.47,0],3,0x415667,18)
  const rim=j=>[3*cos(j*PI/9),3.44,3*sin(j*PI/9)]
  for(let j=0;j<18;j++)a.tri(rim(j+1),rim(j),[0,5.74,0],0x7397b4)
  a.rod([0,5.62,0],[0,5.96,0],.245,0x425f72,10)
 }
}

function shed(g,w,d,h,wall,roof){
 range(g,w,d,h,.13*d,wall,roof,0)
 for(const side of both){
  const front=g.local(0,0,side*d/2,side<0?PI:0)
  const n=ceil(w/8.8)
  for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*w
   if(i===1||i===n-1){
    const door=front.local(x,0,0)
    door.box(0,h*.41,.052,3.47,h*.82,.113,graphite)
    door.box(0,h*.405,.122,3.23,h*.804,.05,0x929796)
    for(let j=1;j<10;j++)door.near(190).box(0,h*.08*j,.156,3.2,.025,.024,0x666866)
   }else windows(front,x,h*.688,.021,3.28,.83,3)
  }
  const end=g.local(side*w/2,0,0,side*PI/2)
  windows(end,0,1.6,0,min(d*.54,6),1.21,3)
 }
}
export function matreStructure(g,site,height){
 const {id,w,d}=site
 switch(id){
  case 667557344:school(g);break
  case 667557343:range(g.local(0,0,.8),41.48,14.87,4.63,2.84,red,0x493e3e);break
  case 920039425:shed(g,50.1,7.86,3.61,red,0x483f3e);break
  case 920039487:range(g,39,18.71,4.92,3.37,0x903b30,0x493f3f);break
  case 920039323:range(g,w,d,2.71,1.2,red,slate,1);break
  case 920039454:institute(g,height);break
  case 920039653:
   shed(g.local(6.7,0,1.97),44,24.98,4.62,chalk,0xabaeaa)
   range(g.local(-22.43,0,4.56),14.37,8.87,3.15,0,chalk,0x9d9d97,1,false)
   break
  case 920039469:shed(g.local(-1,0,-.35),74.17,11.98,3.41,red,slate);break
  case 920039893:
   shed(g,w,d,4.26,0xb6c1c4,0x8b9295)
   tanks(g)
   break
  case 920039612:shed(g,w,d,3.63,0x969998,0x565b5b);break
  case 368033883:shed(g,w,d,4.66,0xbac0bd,0x677072);break
  case 920039767:
   range(g.local(0,0,.59),48.53,12.27,5.54,2.68,0x863e33,slate,2)
   for(let i=-2;i<=2;i++)g.box(8.11*i,8.05,.13,.55,1.76,.68,0x704d41)
   break
  case 920039432:
   for(const side of both)range(g.local(side*13.6,0,.3,side>0?-.222:.294),17.6,10.4,5.84,2.47,0xbab4a2,slate,2,false)
   range(g.local(0,0,-1.59),11.72,10.7,6.38,2.32,0xc1b5a1,slate,2,false)
   break
  default:return false
 }
 return true
}
