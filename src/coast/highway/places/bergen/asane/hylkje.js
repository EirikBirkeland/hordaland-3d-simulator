import {letters,windows} from '../../hosteland/shop.js'

// OSM shop nodes 691538511 and 6055752701, Hylkjebakken 1 and 3.
// Local +Z faces the highway across the forecourt.
export function clear(x,z){
 return x>2418 && x<2517 && z>33308 && z<33442
}

const ivory=0xf7f6ea, charcoal=0x323638
function fascia(f,kiwi){
 f.box(0,0,0,9,2.1,.24,kiwi?0x409439:0xca252b)
 const detail=f.near(430)
 if(!kiwi){
  letters(detail,'SPAR',-.92,0,.18,1.68,.16)
  detail.box(3.54,0,.14,1.92,2.08,.06,ivory)
  detail.tri([2.8,-.47,.19],[4.28,-.47,.19],[3.54,.81,.19],0x187743)
  detail.box(3.54,-.6,.21,.23,.45,.07,0x187743)
  return
 }
 // Block letters on the green fascia
 for(const u of [-3.4,-1.53,2.96])detail.box(u,0,.18,.33,1.52,.12,ivory)
 for(const sign of [-1,1]){
  detail.box(-2.84,.345*sign,.19,1.18,.32,.13,ivory,0,0,.81*sign)
  detail.box(.77+1.12*sign,0,.18,.34,1.56,.12,ivory,0,0,-sign*.26)
  detail.box(.77+.45*sign,-.12,.18,.33,1.28,.12,ivory,0,0,sign*.36)
 }
}

function shop(g,height,x,z,kiwi){
 const f=g.near(950).local(x,0,z,-.56)
 const ground=(a,b)=>height(x+a*f.c+b*f.s,z-a*f.s+b*f.c)
 const y=Math.max(ground(-15,15),ground(0,15),ground(15,15))+.19
 const hall=f.local(0,y,0)
 const accent=kiwi?0x76b938:0x276347
 hall.box(0,-3,0,39,6,30,0x85837b)
 hall.box(0,3,0,39,6,30,kiwi?0x515651:0xd3cabc)
 hall.box(0,6,0,39.6,.48,30.5,charcoal)
 hall.box(0,5.66,15.11,39,.27,.28,accent)
 hall.box(-19.6,5.66,0,.25,.27,30,accent)
 const front=hall.near(520)
 windows(front,-9,1.92,15,16,3.1,8)
 windows(front,5,1.66,15,6,3.28,4)
 windows(front,13,1.95,15,8,3,4)
 front.box(5,3.57,16.35,8,.35,3,charcoal)
 for(const u of [1.3,8.7])front.box(u,1.75,17.58,.16,3.5,.16,0xaeb1ac)
 fascia(front.local(5,4.97,15.25),kiwi)
 fascia(front.local(-19.78,4.56,8,-Math.PI/2),kiwi)
 for(const u of [-8,8]){
  front.box(u,6.79,-4,4.6,1.2,3,0x909391)
  front.box(u,6.8,-2.48,4.2,.65,.1,0x484e4f)
 }
 // Blend the paved apron down from the shop threshold to the existing grade.
 const lot=f.near(450)
 const point=(u,v)=>[u,Math.max(ground(u,v)+.1,y-.075*(v-15)),v]
 const skirt=(a,b)=>lot.quad(a,[a[0],a[1]-5,a[2]],[b[0],b[1]-5,b[2]],b,0x878883)
 for(let u=-20;u<20;u+=4){
  skirt(point(u,31),point(u+4,31))
  for(let v=15;v<31;v+=4){
   if(u===-20)skirt(point(u,v),point(u,v+4))
   if(u===16)skirt(point(u+4,v+4),point(u+4,v))
   lot.quad(point(u,v),point(u,v+4),point(u+4,v+4),point(u+4,v),0x747576)
  }
 }
 for(let u=-18;u<0;u+=3){
  const a=point(u,19),b=point(u,24)
  lot.near(200).rod([u,a[1]+.045,19],[u,b[1]+.045,24],.06,ivory,4)
 }
}

export function build({g,height}){
 shop(g,height,2469,33408.6,false)
 shop(g,height,2483,33343,true)
}
