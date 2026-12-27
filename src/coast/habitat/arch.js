// The passage faces the afternoon light. In this frame positive x climbs
// the slope to the right, and negative z swims out into the open fjord.
export function arch({site,floor,rock,rand}){
 const turn=Math.PI*.75,k=Math.SQRT1_2
 const world=(x,y,z)=>[site.x+(z-x)*k,y,site.z-(x+z)*k]
 function slab(x,y,z,w,h,d,roll,pitch,yaw,detail,tint,shape=4){
  rock(world(x,y,z),[w,h,d],{yaw:turn+yaw,roll,pitch,detail,tint,shape,rough:.078})
 }

 // The outer wall is deeply split. Steep faces lean into the chamber on
 // the low side and expose a shelf on the uphill side.
 slab(-10.5,-24,-2,7,18,9,-.26,.07,-.14,9,-.4)
 slab(-9.2,-24.5,4.5,6.2,18,7.8,-.32,-.15,.22,8,.35)
 slab(-8,-26.3,7.5,5.1,14,5.6,-.15,-.16,-.35,8,.12,3)
 slab(-8.7,-29.5,-7.7,4.7,7,5.5,-.37,.05,-.27,7,-.36)
 slab(10.3,-21,-3.3,6.1,15,8.6,-.06,-.09,.21,8,.35)
 slab(8.5,-21,4,7.4,16.6,8.8,.28,-.08,-.2,9,.05,3.4)
 slab(7.3,-24.4,8.2,5.9,10,6.2,.42,.15,-.5,7,-.2)
 slab(8.6,-26,-8.3,5,6,5.4,-.29,.3,.2,6,.52,3)

 // A standing blade and a shorter splinter divide the far mouth. Both
 // passages share the same large chamber on the near side of the blade.
 slab(.28,-24.6,-3.5,2.86,14.8,4.3,-.32,.1,.19,11,.52,3.4)
 slab(.45,-27.6,-2.7,1.95,6.6,3.5,-.51,.05,.35,8,.22)
 slab(-.42,-29.4,-5.7,4.8,4.6,5.8,-.46,.19,.06,7,-.22,2.8)

 // Two broken sheets of gneiss bridge the deeper channel. The lower
 // shoulder on the opposite side leaves a smaller oblique window.
 slab(-3.5,-15.4,-3.25,16.5,6.7,7.3,-.27,.12,-.13,11,.1,3.6)
 slab(6.3,-18.3,-2.6,10.5,4.8,9.5,.19,-.1,.09,10,.25)
 slab(-1.3,-15.8,4.35,17.2,6,7.5,.14,.09,.09,11,-.45,3.8)
 slab(-5.8,-18.9,3.55,7.2,2.3,8,-.28,.14,-.11,8,.52,5)
 slab(4.25,-19.6,3.3,7.4,2.4,6.5,.29,-.19,-.31,8,-.3)
 slab(2.7,-13.2,-1.45,10.8,5.8,8.7,-.16,-.09,.17,9,.4,3)
 slab(-6.5,-13,2.5,7.6,5.4,7.8,.27,.15,.21,8,.33)

 // Low ledges at the water-worn foot of the walls and in the foreground.
 slab(-8.4,-29.6,1,5.5,8.4,7.8,-.21,.3,-.18,8,-.36,3.3)
 slab(-6.9,-31.6,6,6.7,5.4,6.5,-.39,-.29,.2,7,.47)
 slab(6.65,-28.2,-6.3,5,4.1,7.8,.38,.19,.38,7,-.1)
 slab(5.9,-28.6,5.4,5.8,7.4,7,.51,-.08,.11,8,.56,3)
 slab(3.6,-29.9,8.2,4.6,5,5.1,.28,.16,.48,7,-.27)
 slab(.4,-30.35,6.3,3.8,2.5,3.9,.27,.11,.74,6,.12,3.1)
 slab(-7.2,-19.5,-3.7,10.6,2.4,5.4,.61,.04,.11,8,.38,5)

 // Small detached flakes collect along both margins. Set each one into
 // the actual bed, which rises by over five metres across the chamber.
 for(const [x,z] of [[-4.9,4.2],[-4,3.9],[-3.9,4.8],[-5,-5],[-5.2,-6.3],
  [-2.25,-2.1],[-1.8,-.9],[-1.5,.3],[1,1],[1.7,-6.3],[3.7,-8.6],
  [-.8,4.15],[-1.4,3.5],[.1,3.1],[1.2,2.9],[2,2.4],[3.5,1.8]]){
  const [u,,v]=world(x,0,z),s=.6+1.25*rand()
  slab(x,floor(u,v)+s*.09,z,s,s*(.45+.36*rand()),s*.82,
   rand()-.5,rand()-.5,rand()*3,4,rand()*1.3-.65,3)
 }

 // Holding forward takes the diver through the taller opening. The
 // return leg passes behind the fin and back through the smaller window.
 const eye=world(-.1,-28,9.4),target=world(-2.8,-24.3,-3.5)
 return {name:'Twin arches',eye,target,route:[
  target,world(-4.16,-22.44,-10),world(1,-22.5,-11),world(4.4,-23.8,-8),
  world(4.45,-24.2,-4),world(3.6,-24.5,.2),world(.3,-24,3.8),world(-2,-23,11)
 ]}
}
