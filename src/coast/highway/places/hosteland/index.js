import {wood,concrete,zinc} from '../../../village/finishes.js'
import {cars} from '../../../village/cars.js'
import {shop,letters} from './shop.js'
import {offices,west} from './centre.js'

const steel=0x9da3a4,black=0x262728,white=0xf2f0e6,slab={layer:concrete,color:0x8a8982}
const signs=[-1,1]

// Eviny node 11169096631. Six positions, paired outlets, separate
// protection arches and short drooping leads resting on the cabinets.
function eviny(g,yard){
 const canopy=g.local(-38.03,42.67,4.91)
 canopy.box(0,0,0,17.82,.31,5.94,white)
 canopy.box(0,.163,0,17.62,.047,5.74,canopy.finish(zinc,[2.02,0,0],[0,0,2.02])(0xd9d8cf))
 for(const s of signs){
  canopy.box(0,-.179,s*2.52,17.64,.13,.16,0x6e7474)
  canopy.box(s*8.9,-.07,0,.08,.32,5.96,white)
 }
 for(let k=0;k<=3;k++){
  const x=(k-1.5)*5.6,y=yard(x-38.03,2.75)-42.67
  canopy.box(x,-.293,0,.2,.2,5.59,steel)
  canopy.box(x,y/2-.19,-2.16,.21,-y-.14,.21,steel)
  canopy.rod([x,-1.34,-2.16],[x,-.329,1.11],.062,steel)
  if(k<3)canopy.near(180).box(x+2.8,-.16,.33,1.36,.09,.24,white)
 }
 for(let i=0;i<3;i++){
  const x=-38.03+(i-1)*5.6,f=g.local(x,yard(x,2.61),2.61)
  const m=f.near(120)
  f.box(0,-.052,0,1.24,.25,.94,slab)
  f.box(0,1.128,0,.85,2.13,.72,0xe4e5de)
  f.box(0,1.365,.35,.77,1.48,.09,0x213637)
  f.box(0,1.956,.408,.76,.249,.05,0x5abda4)
  f.box(0,1.46,.414,.344,.448,.052,0x729399)
  m.box(0,1.39,.443,.222,.057,.009,white)
  m.box(0,1.14,.437,.174,.115,.03,black)
  for(const s of signs){
   const cable=[[.13,2.16],[.33,2.46],[.61,2.27],[.83,1.64],[.81,.79],[.7,.49],[.6,.52],[.47,1.16]]
   for(let j=1;j<cable.length;j++){
    const p=([u,v])=>[s*u,v,.21]
    m.rod(p(cable[j-1]),p(cable[j]),.033,black)
   }
   f.box(s*.47,1.25,.22,.12,.25,.11,black)
   f.rod([s*.84,-.16,.63],[s*.84,.62,.63],.05,steel)
   m.rod([s*.84,.47,.63],[s*.84,.577,.63],.052,0xe4b14c)
  }
  f.rod([-.84,.62,.63],[.84,.62,.63],.05,steel)
 }
 const x=-48.5,f=g.local(x,yard(x,3),3)
 f.box(0,1.45,0,.12,3.3,.124,steel)
 f.box(0,2.82,0,.83,.96,.075,white)
 f.box(0,2.82,.05,.77,.9,.042,0x275383)
 letters(f,'P',0,2.82,.09,.69,.14)
 f.box(0,2.08,0,.83,.47,.067,white)
 f.box(0,2.08,.04,.36,.16,.034,0x174638)
 f.box(0,2.17,.04,.23,.114,.034,0x174638)
 for(const s of signs)f.rod([.117*s,1.985,.04],[.117*s,1.985,.086],.044,black)
}

function hardware(g,yard){
 // Lamp heads, service yard, delivery container and pallet stacks.
 for(const [x,z] of [[-49,18],[-24,-9],[25,22],[-68,21]]){
  const a=g.local(x,yard(x,z),z)
  a.box(0,.1,0,.43,.4,.43,slab)
  a.rod([0,.1,0],[0,5.02,0],.073,steel,8)
  a.rod([0,4.72,0],[0,4.93,0],.19,0x575e5b,10)
  a.rod([0,4.94,0],[0,5.102,0],.38,white,14)
  a.rod([0,5.1,0],[0,5.17,0],.285,steel,14)
 }
 const container=g.local(29.7,36.99,-6.35,Math.PI/2)
 container.box(0,-.67,0,6.1,1.34,2.5,slab)
 container.box(0,1.3,0,6.1,2.6,2.5,container.finish(zinc,[1.54,0,0],[0,3,0])(0x6d807d))
 for(const s of signs){
  for(const t of signs)container.box(s*3.01,1.3,t*1.25,.12,2.59,.09,0x425253)
  container.box(s*3.05,1.3,0,.05,2.53,2.44,0x697c78)
  for(const u of [-.95,-.19,.19,.95])container.near(120).box(s*3.103,1.3,u,.05,2.46,.051,steel)
 }
 for(let k=0;k<3;k++){
  const a=g.near(130).local(24.16,36.97,-8.34+k*1.4,k*.09)
  const plank=a.finish(wood,[2,0,0],[0,2,0])(0xa1825e)
  for(let j=0;j<k+3;j++){
   for(let i=-1;i<=1;i++)a.box(i*.34,.076+j*.15,0,.11,.133,1.16,plank)
   for(let i=-3;i<=3;i++)a.box(0,.143+j*.15,i*.17,.84,.027,.121,plank)
  }
 }
}

function rail(g,yard,terrain){
 const z=23.72,stones=[0x86817a,0x746d63,0x777671,0x96918b,0x696967]
 for(let i=0;i<=24;i++){
  const x=-17.6+i*2.03,y=yard(x,z)
  g.box(x,y+.546,z,.066,1.134,.068,steel)
  if(!i)continue
  const a=x-2.03,b=yard(a,z)
  for(const h of [.18,.51,.83,1.075])g.rod([a,b+h,z],[x,y+h,z],h>1?.039:.012,steel,5)
  for(let j=1;j<8;j++)g.near(110).box(x-j*.253,y+(b-y)*j/8+.627,z,.014,.91,.014,steel)
 }
 const m=g.near(310)
 for(let j=0;j<10;j++){
  for(let x=-19.96;x<34.96;){
   const span=Math.min(34.99-x,.65+.85*(.5+.5*Math.sin(j*31+x*73)))
   const u=x+span/2,top=yard(u,24)-.012-j*.36
   if(top>terrain(u,24.1))m.box(u,top-.174,24.02,span-.018,.344,.093+.124*Math.abs(Math.sin(x)),stones[(Math.floor((x+20)*7)+j)%5],0,0,.018*Math.cos(x))
   x+=span
  }
 }
}

export function build({g,height}){
 // In the store frame +x follows Fv570 southeast and +z faces the road.
 const lot=g.local(-2123.4,0,-2797.2,-.6001)
 const terrain=(x,z)=>height(lot.x+x*lot.c+z*lot.s,lot.z-x*lot.s+z*lot.c)
 const clamp=x=>Math.min(1,Math.max(0,x))
 function yard(x,z){
  const ground=terrain(x,z)+.09
  // The DEM is smoothed through the retaining wall. Restore the flat
  // customer deck and meet the road at grade via the western driveway.
  const deck=37.115-.021*Math.max(0,z-14)
  const blend=clamp((x+29)/5)*clamp((35-x)/5)*clamp((z+22)/7)
  const gallery=37.97-.064*Math.max(0,z+21)
  const entry=clamp((-x-26)/7)*clamp((x+63)/7)*clamp((-z-8)/7)
  return Math.max(ground,ground+(deck-ground)*blend,ground+(gallery-ground)*entry)
 }
 const tar={layer:concrete,color:0x696866}
 function surface(x0,x1,z0,z1,color,extra=0,wall=false){
  const p=(x,z)=>[x,yard(x,z)+extra,z],n=Math.ceil((x1-x0)/1.25),m=Math.ceil((z1-z0)/1.25)
  const skirt=(a,b)=>lot.quad(a,[a[0],a[1]-4.1,a[2]],[b[0],b[1]-4.1,b[2]],b,slab,[1,.67,.67,1])
  const grid=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>p(x0+(x1-x0)*i/n,z0+(z1-z0)*j/m)))
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const a=grid[j][i],b=grid[j+1][i],c=grid[j+1][i+1],d=grid[j][i+1]
   lot.quad(a,b,c,d,color)
   if(!wall)continue
   if(j===m-1)skirt(b,c)
   if(i===n-1)skirt(c,d)
   if(!i)skirt(a,b)
   if(!j)skirt(d,a)
  }
 }
 surface(-70,35,-24,24,tar,0,true)
 // The northern car park follows the two projecting bays of the office.
 surface(-70,25,-54,-24,tar,0,true)
 surface(25,35,-42,-24,tar,0,true)
 surface(-110,-70,16,24,tar,0,true)
 surface(-81,-70,-3,16,tar,0,true)
 surface(-78,-57,24,26.92,tar,0,true)
 surface(-33,-20,24,26.84,tar,0,true)
 surface(-23,22.9,12.11,14.55,0xa3a099,.029)
 surface(-61,-24,-23.91,-21.03,0x9b9a93,.048)
 for(const [x,z,n,step] of [[-45.03,3.62,6,2.8],[-14.6,18.33,16,2.69],[-63,-17.9,5,2.7],[-51,17.8,5,2.71],[-66,-53.4,32,2.71]]){
  for(let j=0;j<=n;j++)surface(x+j*step-.052,x+j*step+.052,z,z+4.96,0xd8d4c6,.043)
 }
 for(let j=0;j<=5;j++)surface(23.82,28.83,-2.3+2.72*j,-2.19+2.72*j,0xd8d4c6,.043)
 shop(lot.local(0,37.16,0))
 offices(lot.local(0,38.04,0))
 west(lot)
 rail(lot,yard,terrain)
 eviny(lot,yard)
 hardware(lot,yard)
 // This is a road-only scene, outside the ferry terminal collision grid.
 function parked(parking){
  cars({ctx:{blocks:[]},g:lot.near(340),parking:parking.map(([x,z,yaw])=>({x,z,yaw,y:yard(x,z)+.021,height:yard}))})
 }
 parked([[-58.96,-15.42,0],[-40.85,6.18,Math.PI],[10.95,20.81,.022],[19.02,20.81,Math.PI],[-47.01,20.24,-.03]])
 parked([[-21.28,-50.98,Math.PI],[26.31,4.55,Math.PI/2],[-53.83,-50.98,-.04],[26.31,10.01,-Math.PI/2]])
}
