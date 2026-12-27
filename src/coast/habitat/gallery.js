// Local u follows the strike down the bank, v points out of the recess
// toward the south-west. The light comes in across the exposed shelves.
export function gallery({site,floor,rock,rand}){
 const strike=-.48,c=Math.cos(strike),s=Math.sin(strike)
 function point(u,y,v){
  return [site.x+c*u+s*v,y,site.z-s*u+c*v]
 }
 function slab(u,y,v,size,detail,yaw,pitch,roll,shape,tint=0,rough=.092){
  rock(point(u,y,v),size,{detail,yaw:strike+yaw,pitch,roll,shape,tint,rough})
 }

 // The north face runs into the shallower western bank. Start the roots
 // below the sediment and take each one up into the broken canopy.
 function root(u,v,top,w,d,detail,yaw,pitch,roll,shape,tint=0){
  const [x,,z]=point(u,0,v),bottom=floor(x,z)-1.6
  slab(u,(top+bottom)/2,v,[w,top-bottom,d],detail,yaw,pitch,roll,shape,tint)
 }
 root(-6.1,-4.1,-7.1,6.9,7.5,8,-.27,-.16,-.18,5.5)
 root(-.4,-5.7,-6.5,10.2,7.8,9,.06,.11,-.09,6.5,-.4)
 root(5.9,-4.5,-7.8,5.5,7.2,8,.26,.22,-.25,6)
 root(8.1,-2.3,-10.6,5.4,5.9,7,.31,-.27,-.15,4.2)

 // A long overhanging tongue, split at its thin end. Short slivers of
 // the next bed are still attached to its underside and exposed edge.
 slab(-1.6,-7.3,-1.6,[10.5,3.1,10.4],12,-.13,-.07,-.11,6.8,.18)
 slab(-5.7,-7.8,-2.2,[6.7,3.4,8.7],9,.3,-.23,-.16,5.5,-.5)
 slab(4.3,-8.1,-1.1,[7.5,3.1,7.2],9,.34,-.15,-.25,6.6)
 slab(-2.7,-6.1,-2.9,[7.9,1.6,6.5],7,-.21,-.1,-.09,6,.55)
 slab(-3.8,-8.6,.8,[5.2,1.65,5.7],7,-.29,-.17,-.17,7.5,.4)
 slab(1.2,-8.9,-.55,[5.4,1.45,4.7],6,-.14,-.12,-.22,6,-.55)
 slab(1.4,-7.45,2.6,[5.8,1.15,3.5],6,.19,-.03,-.18,7,.72)
 slab(5.7,-9.2,.15,[3.6,1.7,3.2],6,.32,-.2,-.17,3.6,.4)

 // A bench of stepped rock across the base leaves the recess open at
 // diver height. The outer lip has broken away above the deeper sand.
 root(-6.7,.8,-11.9,7.5,6.6,8,-.2,-.02,-.24,4,.25)
 root(-1.8,.2,-13.3,9.7,8.6,8,.12,.16,-.18,4.5,-.3)
 root(3.2,.25,-14.3,7.8,6.3,8,-.39,.27,-.19,4)
 root(-1.5,4.3,-14.6,8.5,4.7,7,-.15,.19,-.26,3.4)
 slab(-1.9,-13.35,.5,[6.5,1.5,5.9],7,-.18,.21,-.21,7,.65)
 slab(-4.3,-12.8,3.3,[4.9,1.2,3.1],6,.2,.17,-.19,6.2,.38)
 slab(-2.8,-11.5,-2.3,[4.8,1.2,3.4],6,.26,.15,-.23,6.5,-.4)

 // A detached flake leans away from the far shoulder. Leave daylight
 // between the flake and the wall, visible along the gallery.
 root(5.25,6.7,-8.7,3.2,3.2,9,-.19,-.25,.34,7,.25)
 root(6.7,6.25,-11.8,3.2,4.1,7,-.28,.28,.32,3.4,-.45)
 root(3.8,7.1,-14.9,4.6,4.6,6,.07,.34,.21,2.7)
 slab(4.3,-13.5,6.9,[1.4,6.25,3.5],7,-.16,-.21,.44,6.8,.47)
 slab(5.2,-14.3,7.8,[5.7,2.2,3.2],6,-.2,.51,-1.2,6,-.25)

 // Jagged ends of the same dipping bands in the long central joint.
 slab(-2.2,-8.65,2.7,[4.3,.72,2.6],7,.15,-.26,-.25,7,.66)
 slab(-.4,-8.6,3,[2.5,.63,1.9],6,.31,-.22,-.32,6.5,-.51)
 slab(.1,-9.25,1,[2.6,.78,2.8],6,-.12,-.26,-.28,6.7,.34)
 slab(-.5,-11.55,-2.2,[4.5,2.2,2.3],6,-.19,-.18,-.34,6,-.17)
 slab(.5,-12.85,-1.3,[3.5,.8,2.6],6,.26,.15,-.23,6.6,.65)
 slab(-3.9,-12.67,3.8,[3.4,.71,2.8],6,-.07,.09,-.24,6.5,-.17)
 slab(-3.1,-12.58,3.85,[2.7,.67,1.6],5,.22,.08,-.31,6.5,.75)
 slab(-3.1,-9.2,1.6,[3.6,.86,2.7],7,-.45,-.19,-.32,6.5,.7)
 slab(-1.5,-9,2.15,[2.6,.77,2.55],6,-.19,-.14,-.32,7.5,-.4)
 slab(-.3,-11.4,-1.4,[2.7,.9,2.2],5,.1,.27,-.44,6.5,.56)

 // Fallen plates fan out from the toe of the bench.
 for(const [u,v] of [[-6.8,5.6],[-2.3,7.6],[1.45,4.95],[8.35,2.65]]){
  for(let i=0;i<4;i++){
   const a=u+(rand()-.5)*1.1+(i%2?1:-1)*.71,b=v+i*.58
   const [x,,z]=point(a,0,b)
   const w=(2.3+rand()*.8)/(1+i*.74),h=w*(.32+rand()*.47)
   slab(a,floor(x,z)+.18*h,b,[w,h,w*(.58+rand()*.47)],i<2?4:3,
    rand()*2-.8,rand()-.41,rand()-.66,2.3+rand()*2.3,rand()-.45,.085)
  }
 }
 const eye=point(-6.3,-10.75,3.4)
 return {
  name:'Sunlit gallery',eye,target:point(0,-10.6,3.4),
  route:[eye,point(-3.7,-10.65,2.1),point(-.3,-11.2,.9),
   point(3.2,-11.9,1.1),point(4.5,-12,2.6),point(.5,-11,4.4),point(-.5,-8,8.5)]
 }
}
