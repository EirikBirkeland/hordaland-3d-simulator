// Apron coordinates are metres from the ground under the cabin centre.
// The nose points along +X. The fleet shares the terminal's village batch.
const pearl=0xf1f3f1,alloy=0xb2bec8,dark=0x222e3a,tyre=0x25272b
const paint=[
 // nose, belly, fin, stripe, engine
 [0xd82d36,0xd7dcde,0x233a62,0xec4248,pearl],
 [pearl,0xadbccf,0x175199,0x72d0e6,0xde542e],
 [pearl,0x287266,0x166759,0xaacf5c,0x287266]
]

// Rotated sections, including re-entrant loops for the inlet lips.
function skin(g,z,n,sections){
 let last,lastRadius
 for(const [x,y,r,colour] of sections){
  const ring=Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n
   return [x,y+r*Math.cos(a),z+r*Math.sin(a)]
  })
  if(last)for(let i=0;i<n;i++){
   const j=(i+1)%n
   const tint=typeof colour==='function'?colour(i):colour
   if(!lastRadius)g.tri(last[i],ring[j],ring[i],tint)
   else if(!r)g.tri(last[i],last[j],ring[i],tint)
   else g.quad(last[i],last[j],ring[j],ring[i],tint)
  }
  last=ring;lastRadius=r
 }
}

// Extrude a trapezoidal rib into a thinner, swept outboard section.
function wing(g,s,a,b,tint){
 function rib([z,x1,x2,y,d]){
  return [[x1,y,s*z],[x2,y,s*z],[x2,y-d,s*z],[x1,y-d,s*z]]
 }
 const root=rib(a),tip=rib(b)
 const quad=(a,b,c,d,c0)=>s>0?g.quad(a,b,c,d,c0):g.quad(d,c,b,a,c0)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  quad(root[i],root[j],tip[j],tip[i],i===2?alloy:tint)
 }
 quad(...tip,tint)
}

export function parked(g,livery=0){
 const [nose,belly,fin,stripe,engine]=paint[livery]
 const body=i=>i>=3&&i<=6?belly:pearl
 skin(g,0,10,[
  [-18,5.02,0],[-17.7,5.02,.23,dark],[-16,4.86,.6,alloy],
  [-12,4.24,1.45,body],[-9.4,4.03,1.9,body],[12.2,4.03,1.9,body],
  [14.6,3.99,1.84,nose],[15.85,3.88,1.49,i=>i===1||i===8?dark:nose],
  [16.6,3.72,1.08,i=>i===0||i===9?dark:nose],[17.62,3.58,.6,nose],[18,3.6,0,nose]
 ])
 const detail=g.near(1150)
 for(const s of [-1,1]){
  // Cabin windows sit on the flat facets between the two shoulder rings.
  const side=(x,y,w,h,r,color)=>{
   const z=s*r
   detail.quad([x-s*w/2,y,z],[x+s*w/2,y,z],[x+s*w/2,y+h,z],[x-s*w/2,y+h,z],color)
  }
  side(1.4,3.69,21.5,.11,1.827,stripe)
  for(let i=0;i<28;i++)side(-8+i*.681,4.06,.285,.39,1.825,dark)
  for(const x of [-8.9,11.48]){
   side(x,3.47,.95,1.10,1.838,alloy)
   side(x,3.49,.84,1.05,1.853,pearl)
   side(x,4.09,.23,.3,1.865,dark)
  }
  // Tail and rudder with a two-tone diagonal flash.
  const a=[-16.8,5,s*.15],b=[-8.7,5,s*.15],c=[-14.8,11.87,s*.15],d=[-17,11.87,s*.15]
  if(s>0)g.quad(a,b,c,d,fin)
  else g.quad(d,c,b,a,fin)
  side(-15.9,11.53,2.11,.32,.17,stripe)
  const flag=[[-16.85,7.4],[-12.26,8.8],[-13.71,10.49],[-16.93,8.43]].map(([x,y])=>[x,y,s*.18])
  if(s<0)flag.reverse()
  g.quad(...flag,stripe)
  wing(g,s,[.15,-11.9,-16.3,5.24,.4],[6,-16.4,-17.76,6.14,.12],alloy)
  const kink=[6,.67,-5.33,3.18,.36],tip=[16.68,-4.99,-6.44,4.21,.11]
  wing(g,s,[.9,3.62,-5.33,2.93,.66],kink,0xd1d8de)
  wing(g,s,kink,tip,0xd1d8de)
  wing(g,s,tip,[17.34,-6.24,-6.88,6.41,.08],fin)
  detail.box(-6.57,6.43,s*17.34,.66,.12,.12,s>0?0x2cbb80:0xd43626)
  // Pylon, exhaust cone and recessed fan face.
  g.box(1.55,2.54,s*5,2.7,.79,.37,alloy,0,0,-.18)
  skin(g,s*5,8,[
   [-.52,1.51,0],[.37,1.51,.56,dark],[.46,1.51,.7,alloy],
   [1.48,1.51,1.08,engine],[3.66,1.51,1.09,engine],[3.84,1.51,.917,alloy],
   [3.5,1.51,.88,dark],[3.47,1.51,0,0x16212a]
  ])
  detail.rod([3.5,1.51,s*5],[3.67,1.51,s*5],.21,alloy,5)
  const z=s*2.62
  g.rod([-1.6,.5,z],[-1.33,2.68,z],.142,alloy,5)
  g.rod([-1.6,.51,z-.39],[-1.6,.51,z+.39],.51,tyre,7)
 }
 g.quad([-8.7,5,.15],[-8.7,5,-.15],[-14.8,11.87,-.15],[-14.8,11.87,.15],fin)
 g.quad([-16.8,5,-.15],[-16.8,5,.15],[-17,11.87,.15],[-17,11.87,-.15],fin)
 g.box(-15.9,11.895,0,2.24,.06,.34,stripe)
 g.rod([12.78,.37,0],[12.88,2.45,0],.106,alloy,5)
 g.rod([12.78,.36,-.24],[12.78,.36,.24],.36,tyre,6)
}
