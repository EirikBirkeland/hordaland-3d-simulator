// The bed rises about twelve metres on the way north. Two sets of joints
// meet at the chockstone, then turn east again above the bend.
export function rift({site,floor,rock,rand}){
 const at=(x,y,z)=>[site.x+x,y,site.z+z]
 const bed=(x,z)=>floor(site.x+x,site.z+z)
 function mass(x,z,crest,w,d,yaw,pitch,roll,shape,detail,tint){
  // Bury the downhill toe, even on the steep face at the south entrance.
  const base=Math.min(bed(x,z),bed(x,z+d*.43))-1.35
  rock(at(x,(base+crest)*.5,z),[w,crest-base,d],
   {yaw,pitch,roll,shape,detail,tint,rough:.072})
 }

 // Split buttresses. The two crests are staggered along the fissure.
 mass(-4.96,2.6,-7.7,6.2,9.6,.32,-.15,.044,4.9,12,-.53)
 mass(4.69,1.1,-9.3,5.8,10.4,.39,-.18,.048,4.3,12,-.58)
 mass(-6.75,-5.4,-10.1,6.1,8.9,-.43,-.1,.046,4.2,10,-.33)
 mass(4.9,-7,-7.1,6.6,8,-.51,-.17,.08,5.2,10,-.37)
 mass(-3.8,8.1,-14.2,6.4,7.2,-.19,-.24,.14,3.6,10,-.21)
 mass(6.5,7.4,-12.3,5.9,7.7,.04,-.27,.07,4.1,10,-.08)

 // The roof is a single tilted block caught between the two faces.
 rock(at(.05,-12.45,2.35),[6.95,3.9,4.4],
  {yaw:.15,pitch:-.23,roll:-.41,shape:3.25,rough:.094,detail:13,tint:.74})

 // Lower fins along the outer flanks and the broken ends of the ridge.
 mass(-8.5,3.7,-11.5,5.4,10.3,.31,-.18,.13,4.2,8,.24)
 mass(-8.8,-4.8,-13.3,5.2,9,-.38,-.15,.23,3.5,7,.18)
 mass(8.5,-1.6,-12.7,6.2,10,.36,-.19,.08,3.8,8,.29)
 mass(9.6,6.5,-17.5,4.7,7.6,.08,-.22,-.08,4,7,.37)
 mass(-3.45,-9.8,-14.95,4.9,5.8,-.46,-.12,.24,3.8,8,-.16)
 mass(-6.8,9.1,-19.6,5.7,5.4,-.24,-.36,.16,3.4,7,-.18)
 mass(3.7,10.7,-20.7,5.2,3.9,.15,-.19,.33,3.3,7,-.08)

 // Thin lips break up the long faces, providing shelves above the rubble.
 function lip(x,y,z,w,h,d,yaw,roll,tint){
  rock(at(x,y,z),[w,h,d],{yaw,pitch:-.25,roll,shape:4.4,rough:.085,detail:7,tint})
 }
 lip(-1.38,-19.9,5.78,3.5,1.35,5.1,.35,.14,.32)
 lip(-1.74,-20.9,5.95,3.4,.62,4.7,.32,.15,-.48)
 lip(4.17,-18.45,4.38,4.2,1.9,4.2,.42,.26,.41)
 lip(3.51,-20.7,3.42,3.8,2.3,4.6,.39,-.22,.12)
 lip(-3.86,-11.41,-.93,2.4,1.45,5.1,.31,.1,.22)
 lip(-4.36,-17.91,-4.78,2.95,1.6,4.3,-.42,.19,.26)
 lip(.97,-12.45,-3.48,2.1,1.8,3.25,-.48,-.31,-.26)
 lip(2.45,-9.3,-7.32,2.6,1.35,4.78,-.49,-.29,.28)
 lip(-2.19,-15.86,4.1,2.78,1.58,5.75,.31,-.49,.19)

 // A few scree fans on the low side of each fracture. The largest
 // fragments are embedded at the foot of the wall, the chips trail out.
 for(const [x,z,drift] of [[-.26,9.64,1],[1.25,.23,-1],[-2.98,-4.48,1],[9,-8.26,1],[-11.4,1,-1]]){
  for(let i=0;i<5;i++){
   const u=x+drift*(.8*Math.sqrt(i)+.45*rand()),v=z+1.7*rand()-.85+i*.63
   const w=(2.25-.43*i)*(.66+rand()*.45)
   rock(at(u,bed(u,v)+.08*w,v),[w,w*(.57+rand()*.46),w*(.77+rand()*.55)],
    {yaw:rand()*2,pitch:rand()*.6-.53,roll:rand()-.5,shape:3+rand(),rough:.09,detail:i===0?5:3,tint:rand()-.5})
  }
 }

 const eye=at(2.05,-17.15,9.9),target=at(-.94,-16.25,.12)
 const route=[eye,at(1.24,-17.41,6.1),at(-.06,-17,2.31),target,
  at(-1.67,-15.94,-3.4),at(-.18,-14,-7.43),at(2.68,-11.7,-12.9)]
 // The plume garden just beneath the chockstone.
 const closeup={eye:at(1.34,-17.08,2.13),target:at(1.55,-17.06,1.46),route:route.slice(2)}
 return {name:'Chockstone cleft',eye,target,route,closeup}
}
