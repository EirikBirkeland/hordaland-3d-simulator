import {concrete,glass,wood} from '../../../village/finishes.js'

const enamel=0xe8e4d8,steel=0x474b4a,seal=0x303532

// Extend the two existing sectional doors on the mapped garage. Their
// dimensions follow houses.js, including the glazed row above eye level.
function door(f,width,h){
 const a=width/2,mid=f.near(180),fine=f.near(80)
 mid.box(0,h/2,.104,width,h,.023,seal)
 for(const s of [-1,1]){
  mid.box(s*(a+.059),h/2,.073,.104,h,.119,enamel)
  fine.box(s*(a-.004),h/2,.137,.027,h,.054,steel)
 }
 mid.box(0,h+.049,.075,width+.23,.089,.13,enamel)
 const pitch=h/7
 for(let j=0;j<7;j++){
  const y=(j+.5)*pitch
  mid.box(0,y,.127,width-.04,pitch-.019,.035,j%2?0x989b95:0x949790)
  if(j!==5){
   for(const dy of [-.115,.115])fine.box(0,y+dy,.146,width-.07,.012,.012,0x7d807b)
   continue
  }
  const n=Math.round(width),span=.86*width/n
  for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*span
   mid.box(x,y,.155,span-.045,.333,.037,seal)
   mid.box(x,y,.177,span-.095,.273,.013,glass(i%2?0x364952:0x33444c))
   fine.box(x,y-.157,.18,span-.046,.018,.026,0xb8bcb7)
  }
 }
 mid.box(0,.026,.149,width-.03,.055,.049,seal)
 mid.box(0,-.047,.105,width+.21,.092,.256,0x767871)
 for(const s of [-1,1])fine.box(.093*s,.74,.185,.031,.06,.084,steel)
 fine.rod([-.12,.74,.224],[.12,.74,.224],.017,seal,8)
}

// At the downhill jamb the terrain lies 70 cm below the sill. Taper
// the apron to the measured crossfall, closing each exposed slab edge.
function apron(f,ground){
 const surf=f.finish(concrete,[2,0,0],[0,0,2])
 const point=(x,t)=>{
  const z=5.65*t-.06
  return [x,-.012+t*(ground(x,z)+.04),z]
 }
 const below=([x,,z])=>[x,ground(x,z)-.09,z]
 const cuts=[-2.49,-2.37,0,2.37,2.49]
 for(let j=0;j<8;j++){
  for(let i=1;i<cuts.length;i++){
   const x=cuts[i-1],u=cuts[i]
   const a=point(x,j/8),b=point(x,(j+1)/8),c=point(u,(j+1)/8),d=point(u,j/8)
   f.quad(a,b,c,d,surf(i===1||i===4?0x939289:0xa49f93))
   if(i===1)f.quad(a,below(a),below(b),b,surf(0x797970))
   if(i===4)f.quad(d,c,below(c),below(d),surf(0x797970))
   if(j===7)f.quad(b,below(b),below(c),c,surf(0x83837a))
  }
 }
}

export function brHouse({g,buildings,height}){
 const b=buildings.find(b=>b.id===920042515)
 if(!b||b.compact)return
 const {x,z,y,yaw,w,d}=b
 const h=2.35+w*.107,rise=d*.235,angle=Math.atan2(rise,d/2)
 const frame=g.local(x,y,z,yaw),front=frame.local(0,0,d/2)
 const mid=frame.near(180),fine=frame.near(80)
 const ground=(u,v)=>height(x+u*frame.c+(v+d/2)*frame.s,z-u*frame.s+(v+d/2)*frame.c)-y
 door(front,4.6,h-.22)
 door(frame.local(w/2,0,0,Math.PI/2),d*.68,h-.22)
 apron(front,ground)

 // Raised cover battens on the existing red boards, separating the
 // corner casings from the rolling door's cream-painted surround.
 const wall=front.near(180)
 const timber=front.finish(wood,[2.4,0,0],[0,2.4,0])
 const base=front.finish(concrete,[1.7,0,0],[0,1.7,0])
 for(const s of [-1,1]){
  for(let j=13;j<=27;j++){
   wall.box(s*j*.2,h/2,.012,.048,h-.1,.033,timber(j%3?0x9c4031:0x92392e))
  }
  wall.box(s*(w/2-.063),h/2,.034,.166,h,.105,enamel)
  wall.box(s*3.96,.043,.027,3.09,.086,.099,timber(0x772e24))
  wall.box(s*3.96,h-.19,.046,3.09,.121,.119,timber(0x692c25))
 }
 // Only the western end has exposed concrete below the sill.
 wall.box(-4.055,-.598,-.036,3.118,1.206,.115,base(0x85847d))
 wall.box(-4.055,-.085,.037,3.124,.167,.087,base(0x96948b))

 // Standing seams follow the garage roof pitch, with a folded ridge cap
 // and a short offset from the existing gutter into each downpipe.
 const span=(d/2+.34)/Math.cos(angle)
 for(const s of [-1,1]){
  const slope=s*angle
  const peak=h+rise+.065+.0875/Math.cos(angle)
  for(let i=-11;i<=11;i++){
   fine.box(i*.5,peak+.011-span*Math.sin(angle)/2,s*(d/2+.34)/2,
    .028,.032,span-.025,0x626666,0,slope)
  }
  mid.box(0,peak+.035-.102*Math.sin(angle),s*.102*Math.cos(angle),
   w+.78,.044,.215,steel,0,slope)
  const pipe=mid.local(0,0,0,s===1?0:Math.PI)
  const u=-s*(w/2-.265),v=d/2+.112
  const a=[u,h-.155,d/2+.34],knee=[u,h-.435,v]
  const foot=ground(s*u,s*v-d/2)+.19
  pipe.rod(a,knee,.058,steel,10)
  pipe.rod(knee,[u,foot,v],.054,steel,10)
  pipe.rod([u,foot,v],[u,foot-.116,v+.18],.057,steel,10)
  for(const level of [.48,h-1.01]){
   pipe.near(80).box(u,level,v-.064,.131,.041,.121,0x686d6b)
   pipe.near(80).rod([u,level-.02,v],[u,level+.02,v],.061,0x777d7a,10)
  }
 }
}
