import {concrete,wood,glass} from '../../../village/finishes.js'

const steel=0xa8b1b0,iron=0x424d51,salt=0xdddeda,navy=0x28435b
const rubber=0x242f32,rope=0x928774,cast={layer:concrete,color:0x96958a}

// A visiting yacht alongside the inside pontoon. +X is the bow.
// Stations give half beam, sheer and height along the keel.
const hull=[
 [-4.36,1.04,.93,-.17],[-3.5,1.29,.89,-.36],[-2.4,1.46,.87,-.52],
 [-1.1,1.53,.88,-.63],[.12,1.49,.9,-.64],[1.2,1.36,.95,-.56],
 [2.23,1.11,1.02,-.39],[3.2,.74,1.11,-.2],[4.02,.33,1.19,.01],
 [4.53,.043,1.24,.21]
]

function yacht(g){
 const near=g.near(180),fine=g.near(80)
 const shape=([x,w,y,k],side)=>[
  [x,k,0],[x,k*.71,.64*w*side],[x,k*.18,.88*w*side],
  [x,.32+k*.05,.97*w*side],[x,y-.14,w*side],[x,y-.083,w*side],
  [x,y,w*side]
 ]
 for(const side of [-1,1]){
  const bands=[0x373d42,0x414949,0xbabfb9,salt,navy,salt]
  const stations=hull.map(h=>shape(h,side))
  for(let i=1;i<stations.length;i++){
   const a=stations[i-1],b=stations[i]
   for(let k=0;k<bands.length;k++){
    if(side>0)g.quad(a[k],b[k],b[k+1],a[k+1],bands[k])
    else g.quad(a[k+1],b[k+1],b[k],a[k],bands[k])
   }
   const u=a[6],v=b[6]
   near.rod(u,v,.028,iron)
   const rail=([x,y,z])=>[x,y+.55,z*.956]
   near.rod(u,rail(u),.018,steel)
   near.rod(rail(u),rail(v),.014,steel)
   if(side>0)g.quad([u[0],u[1],-u[2]],u,v,[v[0],v[1],-v[2]],0xcbc7b9)
  }
 }
 for(const h of [hull[0],hull[hull.length-1]]){
  const a=shape(h,h[0]<0?1:-1),b=shape(h,h[0]<0?-1:1)
  g.tri(a[0],a[1],b[1],0x414949)
  for(let k=1;k<6;k++)g.quad(a[k],a[k+1],b[k+1],b[k],salt)
 }
 // Raised doghouse, smoked ports and teak cockpit.
 g.box(-2.86,.921,0,2.48,.054,1.64,0x87694e)
 g.box(.16,1.048,0,3.89,.406,1.8,salt)
 g.box(.09,1.262,0,3.8,.095,1.87,0xe3ded2)
 for(const side of [-1,1]){
  for(const x of [-1.12,-.22,.68,1.57])
   near.box(x,1.108,.906*side,.74,.16,.031,glass(0x203844))
  near.box(-2.82,.999,side*.872,2.26,.218,.346,salt)
  near.box(-2.84,1.116,side*.872,2.22,.029,.306,0xa48563)
  near.rod([.73,6.54,0],[.73,6.54,1.43*side],.037,steel)
  near.rod([.73,6.54,1.43*side],[.73,12.61,0],.012,steel)
  near.rod([.73,6.54,1.43*side],[.73,.92,1.37*side],.013,steel)
  near.rod([.73,12.59,0],[-4.24,1,side*.78],.012,iron)
 }
 near.box(-1.802,1.05,0,.033,.35,.74,navy)
 g.rod([.73,1.31,0],[.73,12.74,0],.076,steel,10)
 g.rod([.73,12.46,0],[4.42,1.22,0],.043,0x667881)
 g.rod([.73,2.14,0],[-3.08,2.14,0],.067,steel,8)
 g.rod([.67,2.34,0],[-2.93,2.34,0],.169,navy,9)
 for(let k=0;k<5;k++){
  const x=-2.71+k*.74
  fine.rod([x,2.34,0],[x+.036,2.34,0],.177,0x8a9498,9)
 }
 near.rod([-3,2.14,0],[.73,12.52,0],.012,iron)
 near.box(.73,12.769,0,.134,.133,.141,0xf4eac6)
 for(const [x,width] of hull.slice(2,6)){
  near.rod([x,.28,-width-.113],[x,.754,-width-.113],.114,0xc6cfce,9)
  fine.rod([x,.74,-width-.113],[x,.826,-width-.113],.069,navy,9)
  fine.rod([x,.826,-width-.113],[x,1.39,-width*.96],.014,rope)
 }
}

function ramp(g,site){
 // Shared seam with the approach path, then a hinged aluminium gangway.
 const point=z=>[12,site.height(g.x+12,g.z+z)+.04,z]
 const a=point(-1),b=point(1),c=[13.5,1.82,-1],d=[13.5,1.82,1]
 g.quad(a,b,d,c,cast)
 g.quad(c,d,[16,1.52,1],[16,1.52,-1],cast)
 g.quad(a,c,[13.5,.54,-1],[12,.54,-1],cast)
 g.quad(b,[12,.54,1],[13.5,.54,1],d,cast)
 g.quad(c,[16,1.52,-1],[16,.54,-1],[13.5,.54,-1],cast)
 g.quad(d,[13.5,.54,1],[16,.54,1],[16,1.52,1],cast)
 g.box(15.88,.965,0,.24,1.088,1.992,cast)
 const angle=-Math.atan2(.89,12),span=Math.hypot(12,.89)
 const mid=g.near(180),fine=g.near(80)
 const decking=g.finish(wood,[3.36,0,0],[0,0,3.36])
 g.box(22,1.018,0,span,.113,1.77,decking(0x9d917e),0,0,angle)
 for(const s of [-1,1]){
  g.box(22,.966,s*.879,span,.21,.082,iron,0,0,angle)
  const at=(i,h)=>[16+2*i,1.52-i*.89/6+h,s*.818]
  for(let i=0;i<=6;i++){
   mid.rod(at(i,-.068),at(i,1),.027,steel,7)
   fine.rod(at(i,-.082),at(i,.057),.043,iron,8)
   if(i!==6)fine.rod(at(i,i%2?.88:.13),at(i+1,i%2?.13:.88),.017,steel)
  }
  g.rod(at(0,1),at(6,1),.036,steel,8)
  mid.rod(at(0,.51),at(6,.51),.022,steel,6)
 }
 for(let i=1;i<24;i++)fine.box(16+i*.5,1.531-i*.89/24,0,.062,.028,1.55,0x605c53,0,0,angle)
 mid.rod([16,1.535,-.91],[16,1.535,.91],.053,steel,8)
 mid.box(28.13,.627,0,.34,.047,1.62,steel)
}

function cleat(g,x,z){
 g.box(x,.618,z,.314,.036,.116,iron)
 for(const s of [-1,1])g.rod([x+s*.067,.62,z],[x+s*.071,.739,z],.032,steel,7)
 g.rod([x-.21,.748,z],[x+.21,.748,z],.031,steel,7)
}

function pontoon(g){
 const near=g.near(180),fine=g.near(80)
 // Concrete pontoons with shore power along the northern edge.
 for(let i=0;i<3;i++){
  const x=32+8*i
  g.box(x,.116,0,7.985,.911,2.38,cast)
  g.box(x,.555,0,7.975,.09,2.385,0xa29f92)
  for(const s of [-1,1]){
   g.box(x,.403,1.211*s,7.968,.216,.155,0x635c51)
   near.box(x,.451,1.293*s,7.859,.076,.055,rubber)
   for(const u of [-2.48,2.48])cleat(near,x+u,1.068*s)
   for(let j=-3;j<=3;j++)
    fine.rod([x+j,.341,s*1.283],[x+j,.341,s*1.305],.025,steel,7)
  }
  const stand=g.local(x+.63,.6,-.972)
  stand.box(0,.435,0,.28,.87,.224,0xd6d7c7)
  stand.near(180).box(0,.89,0,.318,.075,.26,steel)
  for(const s of [-1,1])
   stand.near(80).rod([s*.14,.52,0],[s*.2,.52,0],.053,0x33536b,9)
 }
 const ladder=g.local(51,0,-1.4).near(180)
 for(const s of [-1,1]){
  const x=s*.246
  ladder.rod([x,-1.13,0],[x,1.2,0],.031,steel,8)
  ladder.rod([x,1.2,0],[x,1.2,.565],.031,steel,8)
  ladder.rod([x,1.2,.565],[x,.6,.565],.031,steel,8)
 }
 for(let i=0;i<6;i++)ladder.box(0,.424-i*.266,0,.52,.039,.113,steel)
}

export function build(site){
 const pier=site.g.local(site.x,0,site.z-13)
 ramp(pier,site)
 pontoon(pier)
 yacht(pier.local(37,0,3.1))
 const lines=pier.near(180)
 lines.rod([29.52,.714,1.068],[32.76,.94,2.14],.022,rope)
 lines.rod([45.52,.714,1.068],[41.43,1.227,3.014],.022,rope)
}
