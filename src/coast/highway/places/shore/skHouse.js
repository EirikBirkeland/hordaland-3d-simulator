import {concrete,glass,zinc} from '../../../village/finishes.js'

// Building 300372207, OSM way 920046730. The regional house pass omits
// container buildings. Retain the re-entrant corners and narrow rear annex.
const outline=[
 [0,0],[-8.82,0],[-8.82,14.97],[-5.4,14.97],[-5.4,17.45],[-2.02,17.45],
 [-2.02,14.97],[10.25,14.97],[10.25,.58],[9.1,.58],[9.1,-13.98],[0,-13.98]
]
const trim=0x405463,steel=0x8e999e,white=0xe8e8de,black=0x273138
const glassColors=[0x34464e,0x34454e,0x263a46,0x475760,0x2d3a42].map(glass)
const storey=2.93

function windowBay(g,i){
 const mid=g.near(180),fine=g.near(80)
 g.box(0,0,.032,1.39,1.31,.091,white)
 g.quad([-.62,-.58,.084],[.62,-.58,.084],[.62,.58,.084],[-.62,.58,.084],
  glassColors[i%5],[.61,.61,1.19,1.23])
 mid.box(.275,0,.103,.056,1.17,.057,white)
 mid.box(0,-.658,.101,1.455,.044,.157,steel,0,.11)
 mid.box(0,.672,.078,1.453,.038,.137,0xadbac1)
 // Some roller blinds are partly drawn on the wider pane.
 if(i%4===1||i%7===4){
  const h=.23+(i%3)*.18
  mid.box(-.188,.58-h/2,.091,.871,h,.011,0x969990)
  fine.box(-.188,.575-h,.104,.875,.026,.022,0xb1b2ae)
 }
 for(const x of [-.63,.63])fine.box(x,0,.095,.022,1.169,.036,0x606568)
}

function entrance(g){
 const mid=g.near(180),fine=g.near(80)
 g.box(0,1.09,.049,1.22,2.18,.112,white)
 g.box(0,1.065,.122,1.05,2.09,.05,trim)
 mid.box(0,1.438,.153,.706,.909,.032,black)
 mid.box(0,1.438,.174,.625,.831,.025,glassColors[2])
 mid.box(0,.114,.159,1.05,.21,.036,steel)
 fine.box(.433,1,.168,.066,.282,.072,steel)
 fine.rod([.433,1,.184],[.433,1,.253],.019,white)
 fine.rod([.433,1,.253],[.276,1,.253],.018,white)
 mid.box(.811,1.22,.075,.113,.217,.136,black)
 fine.box(.811,1.278,.145,.057,.025,.011,0x93b680)
 mid.box(0,2.334,.121,.552,.105,.244,steel)
 mid.box(0,2.285,.134,.479,.067,.195,0xf1ecd3)
}

// Galvanised stair across the short road-facing wall. The terrain falls
// toward the fjord by almost a metre across the width of the entrance.
function stairs(g){
 const mid=g.near(180),fine=g.near(80)
 g.box(3.04,-.398,.709,2.104,.706,1.463,0x898b86)
 g.box(3.04,storey-.123,.799,2.09,.179,1.594,steel)
 mid.box(3.04,storey+2.542,.645,2.18,.116,1.344,trim)
 for(const x of [2.08,4])for(const z of [.145,1.485]){
  mid.box(x,1.37,z,.087,2.873,.092,steel)
  mid.rod([x,2.18,z],[x,2.747,.796],.046,steel)
 }
 const run=5.4,rise=3.63,slope=Math.atan2(rise,run)
 for(const z of [.235,1.488]){
  g.box(-.7,storey-rise/2-.181,z,Math.hypot(run,rise),.166,.076,0x646f77,0,0,slope)
  for(let i=0;i<=5;i++){
   const x=2-run*i/5,y=storey-rise*i/5
   mid.rod([x,y-.173,z],[x,y+1,z],.027,steel)
  }
  for(const y of [storey+.49,storey+1]){
   mid.rod([-3.4,y-rise,z],[2,y,z],.029,steel)
   if(z>1){
    mid.rod([2,y,z],[4,y,z],.029,steel)
    mid.rod([4,y,z],[4,y,.076],.029,steel)
   }
  }
 }
 for(const x of [3,4])mid.rod([x,storey-.129,1.488],[x,storey+1,1.488],.027,steel)
 for(let i=0;i<19;i++){
  const x=2-(i+.5)*run/19,y=storey-(i+1)*rise/20-.074
  mid.box(x,y,.861,.297,.057,1.23,0x79858b)
  fine.box(x-.14,y+.011,.861,.032,.046,1.247,i%6===0?0xd6b253:0xb7c0bf)
  for(const z of [.29,1.431])fine.box(x,y-.113,z,.202,.193,.046,steel)
 }
 mid.box(-3.421,-1.016,.85,.826,.548,1.629,0x8b8c85)
 mid.box(-3.764,-1.084,.85,.652,.264,1.604,0x83837e)
}

function facade(g,length,bays,side){
 const mid=g.near(180),fine=g.near(80)
 const wall=g.finish(zinc,[2.82,0,0],[0,2.9,0])
 const plinth=g.finish(concrete,[2.2,0,0],[0,2.2,0])
 const panel=(a,b,color,tones)=>g.quad([-length/2,a,0],[length/2,a,0],
  [length/2,b,0],[-length/2,b,0],color,tones)
 panel(-2.16,0,plinth(0x898a83),[.51,.51,1,1])
 for(const y of [0,storey,2*storey]){
  // Fold the flashed ends over each other where the wings turn.
  const fold=side%2*.008
  g.box(0,y,.022,length+.165,.137+2*fold,.126,trim)
  mid.box(0,y+.065+fold,.077,length-.021,.026,.049,0x91a0a9)
 }
 for(let floor=0;floor<2;floor++){
  const y=floor*storey
  panel(y,y+storey,wall(floor?0xd4d6d3:0xc5ccce),[.68,.68,1,1])
  for(let i=0;i<bays;i++){
   const x=((i+.5)/bays-.5)*length
   if(side===10&&i===2)entrance(g.local(x,y,0))
   else if(side===4||side===2||side===8||side===3||side===5){
    if(side===4){
     mid.box(x,y+1.94,.052,.968,.491,.129,trim)
     for(let j=0;j<7;j++)fine.box(x,y+1.752+j*.063,.118,.906,.027,.09,steel,0,.3)
    }
   }else windowBay(g.local(x,y+(side===6?1.8:1.52),0),side*13+i+floor*7)
  }
 }
 for(let i=0;i<bays;i++){
  const x=(i/bays-.5)*length
  mid.box(x,storey,.027,i===0?.111:.065,5.88,.089,i===0?trim:0x98a4a7)
  for(const y of [.154,2.76,3.09,5.69])fine.box(x,y,.084,.092,.096,.027,steel)
 }
 if([0,1,7,9,11].includes(side)){
  const x=.5*length-.237
  mid.rod([x,-1.631,.164],[x,5.84,.164],.059,trim,8)
  mid.rod([x,5.84,.164],[x,5.932,-.032],.06,trim,8)
  for(const y of [.42,1.99,3.89,5.46])fine.box(x,y,.1,.148,.042,.211,steel)
 }
 if(side===10)stairs(g)
}

export function skHouse({x,z,g,buildings}){
 if(buildings.some(b=>b.id===920046730))return
 const f=g.local(x-26.4,3.23,z+28.5,.3),mid=f.near(180)
 const bays=[3,5,1,1,1,1,4,5,1,5,3,5]
 for(let i=0;i<outline.length;i++){
  const [a,b]=outline[i],[u,v]=outline[(i+1)%outline.length]
  const edge=f.local((a+u)/2,0,(b+v)/2,Math.atan2(b-v,u-a))
  facade(edge,Math.hypot(u-a,v-b),bays[i],i)
 }
 const roof=f.finish(zinc,[2.88,0,0],[0,0,4.6])(0x545d63)
 for(const [x0,z0,x1,z1] of [[0,-13.98,9.1,.58],[-8.82,0,0,.58],[-8.82,.58,10.25,14.97],[-5.4,14.97,-2.02,17.45]]){
  f.quad([x0,5.89,z0],[x0,5.89,z1],[x1,5.89,z1],[x1,5.89,z0],roof)
 }
 for(const [u,v] of [[1.8,-9.42],[6.9,-2.1],[-5.8,7.17],[6.84,11.02]]){
  mid.box(u,5.966,v,.772,.163,.773,black)
  mid.rod([u,6.001,v],[u,6.362,v],.229,steel,12)
  mid.rod([u,6.36,v],[u,6.53,v],.254,black,12)
  mid.rod([u,6.526,v],[u,6.586,v],.338,steel,12)
 }
}
