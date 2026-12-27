// The bed falls southwest by about 10 m across this outcrop. Lay the
// benches across the slope, with positive run pointing into deep water.
export function sill({site,floor,rock,rand}){
 const strike=-.46,c=Math.cos(strike),s=Math.sin(strike)
 function point(across,y,run){
  return [site.x+c*across+s*run,y,site.z-s*across+c*run]
 }
 function slab(a,y,b,w,h,d,roll,pitch,turn,detail=6,shape=4.7,tint=0){
  rock(point(a,y,b),[w,h,d],{roll,pitch,yaw:strike+turn,detail,shape,tint,rough:.072})
 }

 // A broken stair of wide shelves. The middle lip is raised at either
 // end, leaving a dip at the mouth where the diver can see into the grotto.
 slab( .3,-30.92, 1.5,16.8,6.9,12.7,.128,.136, .05,9,3.8,-.4)
 slab(-2.6,-32.1, 6.7,13.1,5.1,6.9,.13,.17,-.13,7)
 slab( 4.5,-32.7, 8.4, 8.8,5.0,5.2,.09,.24, .21,6)
 slab(-3.3,-34.1,10.4,10.8,4.4,5.6,.16,.12, .16,6)
 slab(-2.2,-28.2,-2.9,10.7,3.9,7.1,.14,.18,-.15,8,4.1,.3)
 slab(-4.5,-28.58,2.8, 7.3,2.3,5.1,.25,.12, .22,6,5.3,.4)
 slab( 4.1,-28.15,5.3, 8.2,3.3,4.8,.19,.19,-.18,7,5.6,.3)
 slab( 6.8,-29.22,7.5, 6.3,3.7,4.2,.18,.29, .03,6,3.5)

 // The two banks fracture differently. Plunging ribs to the left meet
 // the fallen end of the roof. The thicker beds stay intact on the right.
 slab(-7.8,-29.36,-.7, 7.4,9.7,10.8,.27,.23,-.14,8,3.9,-.25)
 slab(-6.6,-24.8, .9, 7.2,4.3, 7.1,.43,.16, .08,8,4.3)
 slab(-8.5,-28.6,4.5, 4.3,8.1, 5.6,.63,.32, .15,7,4.2,.46)
 slab(-7.1,-29.8,6.9, 3.9,6.2, 4.4,.76,.22,-.17,6)
 slab(-6.1,-26.8,5.1, 5.6,1.8, 4.3,.56,.27,-.06,6,5.8,.18)
 slab( 7.4,-25.9,-1.4, 8.5,12.7,11.9,.11,.13,-.22,9,4.2,-.39)
 slab( 8.6,-24.9, 4.9, 6.2,10.1, 6.8,.14,.19, .03,8)
 slab( 6.4,-24.5, 2.6, 6.3, 2.9, 6.1,.19,.16, .05,7,5.9,.61)
 slab( 8.3,-22.5, 5.8, 5.9, 2.2, 5.9,.17,.19, .12,6,5.3,.45)
 slab( 5.1,-23.2,-7.3, 8.1, 9.5, 6.6,.16,.03,-.24,7,3.5)
 slab( 2.2,-24.4,-6.4, 4.6, 7.8, 4.9,.24,.2,-.3,7,4.1)

 // Long sloping ceiling, broken short of the back wall. Leave a slit of
 // sky above the turning point and a window at the end of the west aisle.
 slab(  .2,-19.2,  .3,16.6,4.1,8.9,.286,.136, .06,11,4.5,-.12)
 slab( 1.7,-19.4, 3.1,13.2,2.1,5.6,.24,.17, .17,9,5.5,.37)
 slab(-3.9,-22.5,  .5, 5.4,2.5,6.8,.56,.14, .08,7,4.8,-.1)
 slab( 2.7,-17.6, -.1,12.3,3.7,6.4,.22,.13,-.16,8,4.4,.22)
 slab( 7.3,-17.7, 2.8, 7.9,6.9,6.5,.12,.21,-.14,7,3.7)
 slab( 6.5,-17.3,-3.7, 7.8,5.3,7.3,.16,.07,-.04,7,3.4,-.17)
 slab( 5.8,-14.8,-1.8, 7.2,3.2,5.7,.18,.18,-.2,6,3.6,.24)

 // Detached blocks and splinters collect along the foot of each bank.
 // Bury them individually in the measured bed, including the steep west toe.
 for(const [a,b,w,h,d] of [
  [-10.3,2.7,5.1,6.1,7.6],[-10.7,6.6,3.1,3.8,4.6],[-8.4,9.7,4.6,5.7,4.7],
  [-6.1,12.8,4.7,3.5,3.5],[-.4,13.9,6.6,4.5,3.5],[4.2,12.5,4.2,5.3,4.4],
  [8.2,9.7,4.9,4.8,3.5],[11.5,3.4,6.3,7.2,6.9],[11.5,-3.6,3.6,4.2,6.6],
  [-6.5,-7.2,5.8,5.5,4.4],[-1.5,-8.2,4.2,2.8,4.1],[3.1,-10.2,5.8,4.7,5.3]
 ]){
  const [x,,z]=point(a,0,b)
  slab(a,floor(x,z)+h*.13,b,w,h,d,.1+rand()*.47,.11+rand()*.31,rand()-.5,5,3+rand()*2,rand()-.5)
 }

 // Thin spalls still wedged against the roof and a scatter of fallen
 // pieces on the deeper steps. Keep the joints above the west exit open.
 slab(-3.9,-20.9,4.2,4.8,.98,2.6,.39,.22,-.08,6,6.7,.32)
 slab(-4.5,-21.7,3.6,3.6,.77,2.9,.43,.12,.03,5,5.5,-.46)
 slab( .85,-20.31,5.0,6.5,.91,2.5,.27,.33,.16,6,6.2,-.24)
 slab( 3.7,-20.3,3.6,4.1,1.52,3.9,.22,.38,-.5,5,5.8,.27)
 slab( 4.1,-21.2,3.3,2.4,1.8,3.6,.49,.25,-.28,5,5.2)
 slab( 5.9,-24.08,5.1,3.7,.63,2.4,.22,.18,-.27,4,6.1,.39)
 slab(-5.1,-27.21,6.8,2.7,.78,2.2,.48,.25,-.32,4,5.8,.5)
 slab(-2.9,-27.62,5.1,3.2,.63,2.3,.3,.23,.3,4,5.4,.11)
 slab( 3.6,-26.55,6.1,3.3,.74,1.6,.23,.12,.23,4,6.8,-.13)
 slab( 2.7,-27.07,6.9,2.2,.55,1.7,.21,.22,-.15,4,5.7,.26)
 slab(-.4,-26.3,-.68,3.2,.66,2.1,.18,.17,-.11,4,5.8,.34)

 // The initial heading also takes a diver straight through the aperture.
 const eye=point(.5,-24.32,12.4),target=point(-.92,-24.2,1.6)
 return {name:'Broken sill',eye,target,
  route:[eye,point(-.65,-24.45,5),point(-.35,-24,1),point(-1.55,-23.55,-3.55),
   point(-3,-23.45,-6.3),point(-3.6,-22.7,-10.6)]}
}
