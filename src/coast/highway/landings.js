import {batch} from '../village/batch.js'
import {concrete} from '../village/finishes.js'

// The centreline ends are mapped. Berths and machinery are representative.
// Local +Z points out into the fjord, with the steel lip at z=0.
const terminals=new Map([
 ['Ytre Oppedal',{length:36,colour:0x365568}],
 ['Rutledal',{length:18,colour:0x526665}],
 ['Sløvåg',{length:27,colour:0x43596b}]
])
const steel=0x97a4a8,iron=0x48545a,dark=0x252c2e,yellow=0xe8ae29,white=0xecece1
const cast={layer:concrete,color:0xa09f97}

function pile(g,height,radius){
 const bed=Math.min(-3,height(g.x,g.z)-g.y-.65)
 g.rod([0,bed,0],[0,-.12,0],radius,iron,10)
 g.rod([0,-1.99,0],[0,-1.26,0],radius+.018,0x424a40,10)
 g.near(210).rod([0,-1.26,0],[0,-1.17,0],radius+.012,0x86533b,10)
}

function lamp(g){
 g.box(0,.13,0,.58,.26,.58,cast)
 g.rod([0,.26,0],[0,7.2,0],.087,steel,8)
 g.box(0,7.19,0,1.31,.1,.112,iron)
 for(const s of [-1,1]){
  g.box(s*.42,7.21,.17,.51,.34,.18,iron,s*.28,.63)
  g.near(210).box(s*.446,7.15,.244,.46,.28,.023,0xf1eace,s*.28,.63)
 }
}

function lift(g,height,s,colour){
 pile(g,height,.47)
 g.box(0,-.08,0,1.07,.29,1.24,cast)
 g.box(0,1.76,0,.51,3.43,.65,colour)
 g.box(0,.18,0,.73,.22,.87,iron)
 g.box(-s*.34,3.47,0,1.36,.3,.74,steel)
 g.box(-s*.34,3.65,0,1.43,.078,.8,iron)
 // Cantilever and hydraulic cylinder over the outside edge of the span.
 const x=-s*.79
 g.rod([x,1.43,0],[x,3.34,0],.131,colour,10)
 g.rod([x,.1,0],[x,1.5,0],.077,steel,10)
 g.rod([x,1.4,0],[x,1.57,0],.154,dark,10)
 g.rod([x,.12,-.18],[x,.12,.18],.115,iron,8)
 const n=g.near(210)
 for(const side of [-1,1]){
  n.box(0,1.78,side*.341,.62,3.06,.046,steel)
  n.box(0,1.89,side*.38,.45,1.76,.036,yellow)
  for(let i=0;i<5;i++){
   const y=1.02+i*.334,z=side*.403
   n.quad([-.225,y,z],[.225,y+.21,z],[.225,y+.36,z],[-.225,y+.15,z],dark)
  }
 }
}

function stop(g,half){
 // Two half-booms meeting over the centre of the approach.
 for(const s of [-1,1]){
  const x=s*half
  g.box(x,.56,.21,.38,1.12,.32,yellow)
  g.box(x,1.145,.21,.4,.077,.34,iron)
  g.rod([x,1.04,-.08],[x,1.04,.43],.11,iron,10)
  for(let i=0;i<10;i++)g.box(x*(i+.5)/10,1.04,0,half/10,.151,.116,i%2?0xb82720:white)
 }
 const n=g.near(210)
 g.rod([-half,.95,.23],[-half,2.69,.23],.053,iron)
 g.box(-half,2.29,.086,.4,.84,.26,dark)
 for(const [y,col] of [[2.48,0xff331c],[2.1,0x1f4039]]){
  n.rod([-half,y,-.044],[-half,y,-.087],.138,col,14)
  n.box(-half,y+.142,-.158,.334,.025,.23,iron)
 }
}

function berth(g,height,s,length){
 // One-sided fender quay. Leave the other side completely open.
 const run=length+12
 g.box(0,-.35,length-run/2,2.36,.74,run,cast)
 g.box(s*.99,.104,length-run/2,.26,.172,run,steel)
 const n=g.near(210)
 pile(g.local(0,0,-10),height,.59)
 pile(g.local(0,0,-4),height,.59)
 for(let z=2;z<length;z+=9){
  const frame=g.local(0,0,z)
  pile(frame,height,.59)
  frame.box(0,-.735,0,2.03,.44,1.42,iron)
  frame.box(-s*1.28,-1.07,0,.36,2.88,1.59,dark)
  for(const dz of [-.52,0,.52])n.box(-s*1.54,-1.06,z+dz,.18,2.76,.472,0x424443)
  frame.rod([0,.01,0],[0,.52,0],.178,yellow,10)
  frame.rod([0,.5,0],[0,.594,0],.252,iron,10)
 }
 lamp(g.local(s*.48,.02,length-1,Math.PI))
 // A ladder with return handles on the outer face.
 for(const z of [4.8,5.31]){
  n.rod([s*1.4,-2.6,z],[s*1.4,.75,z],.042,steel)
  n.rod([s*1.4,.75,z],[s*.86,.75,z],.042,steel)
  n.rod([s*.86,.75,z],[s*.86,.08,z],.042,steel)
 }
 for(let j=0;j<10;j++)n.rod([s*1.4,.42-j*.31,4.8],[s*1.4,.42-j*.31,5.31],.03,yellow)
}

function landing(g,height,half,{length,colour}){
 const mid=g.near(210),fine=g.near(90),edge=half+.86
 // The last twelve metres are graded level with the terminal. Keep the
 // asphalt underneath continuous for the tyre probes and cover the shoulders.
 g.box(0,-.17,-6,2*edge,.374,12,0x697274)
 g.box(0,-1.35,-11.28,2*edge+.24,2.48,1.47,cast)
 g.box(0,-.51,-.115,2*edge,.55,.233,iron)
 for(const z of [-11.87,-.12]){
  g.box(0,.031,z,2*edge,.04,.22,steel)
  for(let x=-half;x<=half;x+=.41)fine.disc(x,.054,z,.033,.033,dark)
 }
 for(let i=0;i<38;i++)fine.box(0,.02,-.36-i*.305,half*2,.012,.043,0x849094)
 for(const side of [-1,1]){
  const u=(edge-.22)*side
  for(const x of [u,side*half*.47])g.box(x,-.45,-6,.23,.52,11.85,iron)
  g.box(u,.077,-6,.44,.13,11.95,steel)
  g.box(side*(half+.4),.08,-6,.137,.14,11.95,yellow)
  mid.box(side*(half-.28),.033,-6,.104,.017,11.42,white)
  for(const y of [.47,.79,1.146])g.box(u,y,-7.15,.06,.067,9.44,y>1?yellow:steel)
  for(let i=0;i<7;i++)g.box(u,.636,-2.44-i*1.57,.077,1.04,.077,steel)
  lift(g.local(u+side*.79,0,-1.89),height,side,colour)
 }
 g.box(0,.036,-3,half*2,.021,.35,white)
 stop(g.local(0,0,-.65),half+.09)
 // Use the clearer side of the approach for the fender quay.
 const offset=edge+2.25
 const obstruction=s=>{
  let score=0
  for(let z=-9;z<=length;z+=3){
   const p=g.local(s*offset,0,z)
   score+=Math.max(0,height(p.x,p.z))
  }
  return score
 }
 const s=obstruction(-1)<obstruction(1)?-1:1
 berth(g.local(s*offset,0,0),height,s,length)
 g.box(s*(edge+.54),-.28,-10.42,1.1,.58,3.16,cast)
 lamp(g.local(s*(edge+.54),0,-11.4))
}

export function landings(ctx,roads,height,destinations=[]){
 const {g,finish,update}=batch(ctx)
 let built=false
 for(const {name,x,z} of destinations){
  const terminal=terminals.get(name)
  if(!terminal)continue
  for(const road of roads){
   const {points,ys}=road
   if(points.length<2)continue
   const at=([a,b])=>Math.hypot(a-x,b-z)<.05
   const first=at(points[0])
   if(!first&&!at(points.at(-1)))continue
   const [u,v]=points.at(first?1:-2),i=first?0:-1
   const frame=g.near(1800).local(x,ys.at(i),z,Math.atan2(x-u,z-v))
   landing(frame,height,road.halfWidths?.at(i)??road.w/2,terminal)
   built=true
   break
  }
 }
 if(built)finish()
 return {update}
}
