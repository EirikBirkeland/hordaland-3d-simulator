import {wood,zinc,concrete,glass} from '../../../village/finishes.js'

const cast={layer:concrete,color:0xaaa79f}
const steel=0x9ca8aa,iron=0x38454b,ivory=0xe2e1d7,blue=0x395660

// Life ring facing the queue, with four reflective wraps and grab line.
function lifeRing(f){
 const g=f.near(180),detail=f.near(80)
 g.box(0,.23,.056,.12,.42,.104,iron)
 g.box(0,.198,.124,.23,.039,.177,steel)
 const point=(i,j)=>{
  const a=i*Math.PI/16,b=j*Math.PI/5,r=.299+.077*Math.cos(b)
  return [r*Math.cos(a),r*Math.sin(a),.168+.077*Math.sin(b)]
 }
 const line=k=>{
  const t=k*Math.PI/16,r=.374+.066*Math.cos(2*t)**2
  return [r*Math.cos(t),r*Math.sin(t)-.009,.17]
 }
 for(let i=0;i<32;i++){
  const color=i%8===3||i%8===4?ivory:0xe64b20
  for(let j=0;j<10;j++)
   g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color)
  detail.rod(line(i),line(i+1),.012,0xe7cc98)
 }
}

function windowBay(g,w){
 g.box(0,0,.033,w,.98,.078,ivory)
 g.box(0,0,.078,w-.092,.879,.043,iron)
 const half=w/2
 for(const side of [-1,1]){
  const x=side*(half-.067)/2
  g.box(x,0,.101,half-.105,.82,.034,glass(side<0?0x32474e:0x3c5159))
 }
 g.box(0,0,.111,.053,.91,.06,ivory)
 g.box(0,-.511,.092,w+.061,.04,.196,steel,0,.14)
}

// OSM 601120107. +Z is inland from the lip. The irregular outline
// projects seaward on the east side of the hut. Keep the apron inside
// the space between the existing ramp shoulder and the shore.
function booth(deck){
 const m=deck.near(180),d=deck.near(80)
 deck.box(5.91,-.185,7.72,3.99,.446,8.5,cast)
 for(const x of [4.64,7.17])for(const z of [4.45,9.79]){
  deck.rod([x,-4.52,z],[x,-.37,z],.33,iron,12)
  m.rod([x,-1.98,z],[x,-1.39,z],.345,0x536154,12)
  deck.box(x,-.49,z,.94,.29,.91,cast)
 }
 const plan=[[4.02,5.25],[5.08,5.25],[5.08,3.95],[7.37,3.95],
  [7.37,6.56],[6.57,6.56],[6.57,9.28],[4.02,9.28]]
 for(let i=0;i<plan.length;i++){
  const [a,b]=plan[i],[u,v]=plan[(i+1)%plan.length]
  const f=deck.local((a+u)/2,0,(b+v)/2,Math.atan2(v-b,a-u))
  const w=Math.hypot(a-u,b-v),wall=f.finish(wood,[2.64,0,0],[0,2.45,0])(0xc9c7b7)
  f.quad([-w/2,.04,0],[w/2,.04,0],[w/2,2.6,0],[-w/2,2.6,0],wall,[.64,.64,.99,.99])
  f.box(0,.13,.013,w+.016,.185+i%2*.01,.042,blue)
  f.box(0,2.53,.026,w+.04,.14+i%2*.01,.066,blue)
  f.near(180).box(-w/2+.041,1.33,.022,.084,2.32,.057,ivory)
  if(i===2||i===3||i===7)windowBay(f.near(180).local(0,1.66,0),i===7?3.24:w-.54)
 }
 // Stepped sheet-metal eaves over both parts of the footprint.
 deck.box(6.225,2.64,5.255,2.311,.226,2.628,0x465155)
 for(const [x,y,z,w,l] of [[5.31,2.63,7.25,2.82,4.34],[6.22,2.794,5.26,2.6,2.94]]){
  deck.box(x,y,z,w,.182,l,0x343d42)
  deck.box(x,y+.09,z,w+.045,.05,l+.044,deck.finish(zinc,[2.3,0,0],[0,0,2])(0x444a4d))
  for(let i=-3;i<=3;i++)m.box(x+i*.326,y+.122,z,.022,.028,l,iron)
 }
 const door=m.local(5.86,0,9.28)
 door.box(0,1.14,.04,1.12,2.21,.099,ivory)
 door.box(0,1.117,.107,.988,2.123,.062,blue)
 door.box(0,1.68,.145,.71,.75,.04,glass(0x2c3d47))
 door.box(0,.185,.148,.963,.21,.031,steel)
 d.box(6.22,1.044,9.463,.164,.035,.104,steel)
 lifeRing(deck.local(4.664,1.39,9.28))
 for(let i=0;i<=6;i++){
  const z=3.64+i*1.33
  m.box(7.765,.578,z,.065,1.105,.065,steel)
  d.box(7.765,.074,z,.196,.07,.182,iron)
 }
 for(const y of [.19,.69,1.12])m.box(7.765,y,7.63,.071,.068,8.087,y>1?0xd8a631:steel)
}

// Existing OSM 601120108 has a generic door and a doorstep above grade.
function waitingRoom(g){
 const m=g.near(180),d=g.near(80)
 m.box(1.525,-.329,.397,1.89,.62,1.01,cast)
 for(let i=0;i<3;i++)m.box(1.525,-.46-i*.056,1.055+i*.306,1.89,.66-i*.112,.306,cast)
 for(const x of [.663,2.387]){
  m.rod([x,-.03,.18],[x,.86,.18],.032,steel)
  m.rod([x,.86,.18],[x,.86,.763],.032,steel)
  m.rod([x,.86,.763],[x,.495,1.549],.032,steel)
  m.rod([x,.495,1.549],[x,-.384,1.549],.032,steel)
 }
 m.box(1.525,.178,.091,1.031,.232,.047,steel)
 d.box(1.919,.986,.138,.158,.031,.119,steel)
 // WC marker on the jamb between the window and entrance.
 const f=m.local(.296,1.676,.065)
 f.box(0,0,0,.696,.401,.105,ivory)
 f.box(0,0,.054,.665,.367,.022,0x264867)
 const draw=points=>{
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i]
   f.rod([a,b,.074],[u,v,.074],.021,ivory)
  }
 }
 draw([[-.258,.105],[-.204,-.103],[-.129,.031],[-.07,-.103],[-.019,.105]])
 draw([[.25,.079],[.191,.111],[.113,.09],[.077,.029],[.077,-.042],[.115,-.098],[.19,-.111],[.252,-.08]])
}

export function build({g,x,z,roads,buildings}){
 const ramp=roads.find(r=>r.id===609)
 if(ramp&&!buildings.some(b=>b.id===601120107)){
  const [a,b]=ramp.points[1]
  booth(g.local(x,ramp.ys[0],z,Math.atan2(a-x,b-z)))
 }
 const house=buildings.find(b=>b.id===601120108)
 if(house)waitingRoom(g.local(house.x,house.y,house.z,house.yaw).local(0,0,house.d/2))
}
