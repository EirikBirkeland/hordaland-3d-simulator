// The bed steepens east of the site centre. Let the backs of the slabs
// disappear into that slope, with a much steeper face on the seaward side.
export function wall({site,floor,rock,rand}){
 const at=(x,y,z)=>[site.x+x,y,site.z+z]
 function slab(x,y,z,w,h,d,yaw,pitch,roll,detail,shape=4.5,tint=0){
  rock(at(x,y,z),[w,h,d],{yaw,pitch,roll,detail,shape,tint,rough:.048+.033*rand()})
 }

 // The continuous wall. Its two steepest ribs lean towards one another
 // above a narrow recess, then diverge again towards the foot.
 slab( .9,-19.7,-10.6, 9.7,15.8,6.6,  .21, .085, .16,  9,3.7)
 slab(1.8,-21.2, -6.2,11.8,22.3,7.8,  .33, .19,  .09, 11,5.3)
 slab( .2,-17.3,  -.7,10.2,18.6,8.6, -.18,-.17, -.05, 10,4.7)
 slab(1.3,-19.3,  5.5,10.1,19.9,8.3, -.29,-.15,  .06, 10,4.6)
 slab(-.8,-17.4, 10.1, 9.3,12.5,7.9,  .24,-.05,  .24,  8,3.9)
 slab(4.8,-28.6, -3.6, 7.9,15.2,9.9,  .32, .19,  .16, 10,4.1,-.34)
 slab(4.5,-28.2,  6.5, 6.6,14.3,8.2, -.34,-.27,  .08,  9,4.6,-.28)

 // A glacially rounded crown on the landward side and split caps
 // where the folds break through the top of the wall.
 slab(-6.7,-12.7,-5.8,11.4,6.9,10.5,  .38, .26,-.13, 7,2.6)
 slab(-5.9,-11.7, 3.9,12.1,7.5,11.3, -.26,-.23,-.04, 8,3.2)
 slab( 1.8, -9.4, 1.8, 8.6,4.5, 6.2, -.36, .22,-.19, 8,4.1,.28)
 slab(  .4,-10.4,-5.7, 7.3,3.1, 7.9,  .31, .39,-.18, 7,3.6)
 slab(-2.4,-11.1,10.8, 7.6,3.9, 5.5,  .21,-.23, .14, 6,3.2)

 // North prow. The upper blade projects beyond its root, leaving room
 // to duck into the shadow underneath it halfway down the dive.
 slab( 6.2,-17.2,-4.1, 6.3,11.8,5.6, .43, .32,-.26,10,5.7,.22)
 slab( 5.7,-14.3,-5.9, 5.4, 8.3,3.9, .41, .36,-.32, 8,3.9,-.14)
 slab( 7.9,-17.6,-3.3, 3.9, 9.2,1.8, .54, .34,-.33, 8,4.1,.33)
 slab( 5.6,-23.9,-8.6, 4.9,13.1,5.2, .43, .23, .26, 7,3.5)
 slab( 8.2,-28.4,-5.2, 4.1, 8.7,5.6, .48, .51, .27, 8,4.4,-.48)

 // Shorter ribs on the near shoulder. These ledges also leave pockets
 // of level stone for the sessile colonies and resident fish.
 slab( 5.1,-13.2, 2.2, 5.9, 7.9,5.4,-.45,-.36,-.25, 9,4.4)
 slab( 5.9,-18.1, 3.7, 4.2, 8.4,4.2,-.42,-.52, .24, 8,5.8,-.42)
 slab( 6.6,-14.9, 4.3, 4.7,1.45,5.3,-.41, .21, .08, 7,4.8,.44)
 slab( 6.9,-15.8, 4.1, 4.2, .65,3.4,-.37, .21, .05, 6,5.2,-.22)
 slab( 4.6,-16.7, 8.6, 4.9, 9.2,5.7,-.36,-.23, .29, 7,3.8)
 slab( 5.6,-21.4, 9.6, 5.3, 9.5,3.3,-.27,-.19, .16, 7,4.9)
 slab( 6.7,-21.8, 1.9, 4.3, 1.9,5.1,-.48,-.26, .17, 6,5.7,.16)
 slab( 6.6,-26.3,  .3, 3.7, 9.5,4.7,-.32,-.37,-.21, 7,3.4)

 // The broken toe follows the actual bed into deeper water. Larger
 // fragments sit close to the wall with smaller ones farther downslope.
 for(const [x,z,s] of [[8,-10,2.6],[9,-7.4,1.7],[10,-4,2.3],[10.3,-1.8,1.7],
  [9.1,.4,2.9],[12.6,.8,.95],[10.8,3.1,1.5],[9,6.3,1.7],[7.2,10.7,2.8],
  [11.2,10.2,1.3],[12.5,8.9,.8]]){
  const y=floor(site.x+x,site.z+z)
  slab(x,y+.34*s,z,1.65*s,2.3*s,1.8*s,.84*rand()-.4,rand()-.5,.31+rand()*.56,4,3.3,-.3)
 }

 // Fractured edges of the top lip. Keep the upper pieces pitched
 // into the face and the loose flakes bedded on the shelf below.
 slab( 7.2,-12.25,3.9, 1.9,4.9,2.1,-.47,-.23,-.24,6,5.2,-.4)
 slab( 7.1,-12.65,4.6, 1.3,3.9, .9,-.39,-.21,-.21,5,5.7,.4)
 slab( 7.2,-13.96,4.8, 2.1, .6,3.2,-.37, .34, .07,5,5.1,-.6)
 slab( 7.2,-14.48,6.1, 1.5, .8,2.8,-.61, .31, .17,5,5.1,.27)
 slab( 5.8,-15.03,7.5, 2.6,3.9,2.1,-.45,-.27, .14,6,4.4,-.5)

 // Look north past the lip. Swimming straight ahead clears both ribs.
 // The deeper route turns back south along the rubble at the foot.
 const eye=at(11,-10.7,10.1),target=at(10.35,-16.7,1.6)
 const route=[eye,target,at(10.8,-21,-2),
   at(10.1,-23,-4.8),at(11.8,-26,-6.4),at(12.3,-31,-4),
   at(12.2,-33,.8),at(12.2,-34,6.4),at(10.4,-30,10.4),
   at(9.7,-23,11.2),at(9.5,-17.5,10.5),eye]
 // Dead man's fingers on the prow, looking along the drop.
 const closeup={eye:at(10.185,-26.64,-6.18),target:at(9.98,-26.86,-5.51),
  route:route.slice(4).concat(route.slice(1,5))}
 return {name:'Folded wall',eye,target,route,closeup}
}
