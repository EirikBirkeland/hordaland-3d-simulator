import {concrete,wood} from '../../../village/finishes.js'

// X follows the berth toward the boathouse. +Z looks across the sound.
// The landing is mapped. Deck dimensions and equipment are estimates.
const left=-18.5,right=12,width=right-left,mid=(left+right)/2
const iron=0x445057,zinc=0xa6acaa,ochre=0xe3b038,rubber=0x282b2b
const aggregate=color=>({layer:concrete,color})
const cast=aggregate(0x9b9a91)
const stone=[0x706e64,0x787874,0x656968,0x6c706b,0x8c8a7f,0x74746c].map(aggregate)
const plank=[0x948671,0x8b7e6b,0x978d77,0x827764,0x898274,0xa0957f]

// The shop doors are just above the quay. Continue the wearing surface
// up the bank towards the actual endpoint of the access road.
function apron(g,height){
 g.box(mid,-1.71,-8,width,3.1,11,aggregate(0x524f46))
 const slabs=[0x9c9b92,0x96978f,0xa09f98,0x9e9e94,0x999893].map(aggregate)
 for(let i=0;i<7;i++){
  const w=width/7,x=left+(i+.5)*w
  for(let j=0;j<3;j++)g.box(x,-.083,-2.5-(j+.5)*11/3,w-.017,.166,11/3-.016,slabs[(3*i+j)%5])
 }
 const cols=48,rows=10
 const point=(x,j)=>{
  const z=-13.5-j*5.5/rows,p=g.local(x,0,z)
  const h=height(p.x,p.z)-g.y
  return [x,Math.max(0,h+.052),z]
 }
 const low=([x,,z])=>[x,-1.55,z]
 for(let i=0;i<cols;i++){
  const x=left+width*i/cols,u=left+width*(i+1)/cols
  for(let j=0;j<rows;j++){
   const a=point(x,j),b=point(u,j),c=point(u,j+1),d=point(x,j+1)
   g.quad(a,b,c,d,slabs[Math.floor(i*7/cols)%5])
   if(j===rows-1)g.quad(d,c,low(c),low(d),cast)
   if(!i)g.quad(a,d,low(d),low(a),cast)
   if(i===cols-1)g.quad(c,b,low(b),low(c),cast)
  }
 }
 // Irregular ashlar skins visible on the returns and through the piles.
 const n=g.near(180)
 for(const [x,z,length,angle] of [[left,-2.5,width,0],[left,-13.5,11,-Math.PI/2],[right,-2.5,11,Math.PI/2]]){
  const side=n.local(x,0,z,angle)
  for(let row=0;row<5;row++){
   const count=Math.ceil(length/(1.1+.17*Math.sin(row*7)))
   let a=0
   for(let i=0;i<count;i++){
    const b=(i+1)*length/count+(i+1===count?0:.16*Math.sin(i*3.8+row))
    side.box((a+b)*.5,-.414-row*.48,-.034,b-a-.024,.457,.235+.065*Math.cos(17*i-row),stone[(row+i*5)%6])
    a=b
   }
  }
 }
}

function deck(g){
 // Partial timber rebuild on the seaward strip of the older stone quay.
 g.box(mid,-.144,-1.25,width,.113,2.5,0x514a3d)
 for(const z of [-.14,-1.2,-2.2])g.box(mid,-.316,z,width,.28,.21,0x675a49)
 const pitch=width/180
 const board=g.finish(wood,[24*pitch,0,0],[0,0,2.5])
 for(let i=0;i<180;i++){
  const x=left+(i+.5)*pitch
  g.box(x,-.046,-1.25,pitch-.007,.092,2.49,board(plank[(i*17+Math.floor(i/7))%6]))
 }
 for(let i=0;i<13;i++){
  const x=left+.45+i*(width-.9)/12
  g.box(x,-.573,-1.21,.245,.244,2.54,0x574838)
  g.rod([x,-4,-.37],[x,-.658,-.37],.208,0x5c5141,10)
  g.near(180).rod([x,-2.17,-.37],[x,-1.31,-.37],.214,0x3e473c,10)
  g.rod([x,-1.9,-.37],[x,-.675,-1.94],.084,0x493d30)
 }
}

// Worn tyres and the rescue ring have the same axis, across the berth.
function ring(g,r,t,depth,segments,paint){
 const point=(i,j)=>{
  const a=i*2*Math.PI/segments,b=j*Math.PI/4
  const radius=r+t*Math.cos(b)
  return [radius*Math.cos(a),radius*Math.sin(a),depth*Math.sin(b)]
 }
 for(let i=0;i<segments;i++)for(let j=0;j<8;j++){
  g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),paint(i,j))
 }
}

function berth(g){
 const n=g.near(180),close=g.near(80)
 for(let i=0;i<13;i++){
  const x=left+.45+i*(width-.9)/12
  g.box(x,-1.02,.107,.308,2.11,.233,0x645444)
  n.box(x,-.88,.238,.239,1.785,.038,0x383b39)
  n.box(x,-.08,.103,.323,.144,.245,iron)
  const y=-.983+.081*Math.cos(i*4.57)
  ring(n.local(x,y,.395),.387,.116,.146,18,(_,j)=>j===0||j===7?rubber:0x343535)
  for(const s of [-1,1]){
   const a=[x+s*.27,-.093,.009],b=[x+s*.184,y+.303,.442]
   close.rod(a,b,.021,iron)
   close.rod([x+s*.27,-.096,-.04],[x+s*.27,-.096,.037],.046,zinc)
   close.rod(b,[b[0],b[1]-.04,.26],.022,iron)
  }
 }
 for(const x of [-17.56,-9.58,3.16,11.05]){
  g.box(x,.036,-.75,.545,.076,.453,iron)
  g.rod([x,.05,-.75],[x,.452,-.75],.14,ochre,10)
  n.rod([x,.066,-.75],[x,.153,-.75],.175,iron,10)
  g.rod([x,.438,-.75],[x,.502,-.75],.212,ochre,12)
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=x+.224*s,z=-.75+.166*t
   close.rod([u,.066,z],[u,.101,z],.028,zinc)
  }
 }
 for(const x of [-14.35,7.85]){
  for(const u of [x-.235,x+.235]){
   n.rod([u,-2.44,.247],[u,.545,.247],.036,ochre)
   n.rod([u,.545,.247],[u,.714,.098],.036,ochre)
   n.rod([u,.714,.098],[u,.714,-.289],.036,ochre)
   n.rod([u,.714,-.289],[u,.558,-.425],.036,ochre)
   n.rod([u,.558,-.425],[u,.028,-.425],.036,ochre)
   n.box(u,.022,-.425,.17,.05,.178,iron)
  }
  for(let i=0;i<9;i++)n.rod([x-.235,-.041-i*.284,.247],[x+.235,-.041-i*.284,.247],.027,zinc)
 }
}

function floodlight(g){
 const n=g.near(180)
 g.box(0,.154,0,.46,.32,.46,cast)
 g.rod([0,.3,0],[0,5.61,0],.071,zinc,9)
 g.rod([0,.3,0],[0,1.2,0],.102,iron,9)
 n.box(0,1.399,-.093,.182,.372,.157,0x757773)
 g.rod([0,5.56,-.07],[0,5.56,.49],.045,iron)
 n.rod([0,5.057,0],[0,5.56,.415],.026,iron)
 const lamp=g.local(0,5.613,.57)
 lamp.box(0,0,0,.691,.355,.179,iron,0,.816)
 lamp.near(180).box(0,-.073,.07,.597,.289,.045,0xe9e5cc,0,.816)
 for(let j=-2;j<=2;j++)n.box(j*.108,5.675,.494,.024,.292,.058,0x586268,0,.816)
}

function lifesaver(g){
 const n=g.near(180)
 g.box(0,.734,0,.12,1.503,.124,0x7d6d54)
 n.box(0,1.1,0,.702,.1,.106,0x7d6d54)
 n.box(0,.161,0,.15,.33,.144,iron)
 for(const s of [-1,1]){
  n.rod([s*.235,1.096,0],[s*.235,1.096,.171],.023,zinc)
  n.rod([s*.235,1.096,.171],[s*.235,1.203,.171],.023,zinc)
 }
 ring(n.local(0,.947,.117),.291,.063,.049,32,i=>i%8<2?0xecead9:0xe95724)
 const near=g.near(80)
 function cord(j){
  const a=j*Math.PI/12,r=.349+.052*Math.sin(2*a)**2
  return [Math.cos(a)*r,.947+Math.sin(a)*r,.117]
 }
 // Overlap the grab rope segments about 2 mm at each cut, hiding the caps.
 for(let i=0;i<24;i++)near.rod(cord(i-.02),cord(i+1.02),.008,0xe4d6ad,5)
}

export function build(site){
 const g=site.g.local(site.x-19,1.77,site.z+12.5,-1.0113)
 apron(g,site.height)
 deck(g)
 berth(g)
 floodlight(g.local(-17.53,0,-4.47,.61))
 floodlight(g.local(10.92,0,-5.36,-.69))
 lifesaver(g.local(10.81,0,-3.41,-2.58))
}
