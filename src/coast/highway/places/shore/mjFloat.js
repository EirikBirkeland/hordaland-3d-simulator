import {concrete} from '../../../village/finishes.js'

// Long slotted float south of the slipway. The aerial shows the outline,
// but not how it is held, so use submerged moorings rather than a gangway.
export function mjFloat({g,x,z}){
 const f=g.local(x-23,0,z+31,34*Math.PI/180)
 const mid=f.near(180),fine=f.near(80)
 const deck=f.finish(concrete,[3.4,0,0],[0,0,2.6])
 const cast=f.finish(concrete,[2.2,0,0],[0,1.5,0])
 const rubber=0x252b2c,iron=0x454d4e
 // Three parallel buoyancy chambers. The open channels run lengthways.
 for(const j of [-1,0,1]){
  const v=j*2.32,w=j?1.08:.9
  f.box(0,-.32,v,27.86,.86,w,cast(0x535d53))
  f.box(0,.29,v,27.9,.38,w+.02,cast(0xaaa99e))
  for(let i=0;i<7;i++){
   const u=(i-3)*4
   f.box(u,.51,v,3.978,.14,w+.1,deck(i%2?0xd6d4c7:0xd3d2ca))
   if(j===0)continue
   // Galvanised edge trim and a rubber rubbing strip on either face.
   mid.box(u,.418,j*2.93,3.98,.125,.08,iron)
   mid.box(u,.285,j*2.956,3.97,.114,.1,rubber)
   fine.box(u,.488,j*2.973,3.98,.021,.05,0xa4aaa5)
   for(const d of [-1.57,-.51,.51,1.57]){
    fine.rod([u+d,.412,j*2.967],[u+d,.412,j*2.984],.025,0xa5a7a1)
   }
  }
 }
 for(const side of [-1,1]){
  // Closed end beams and recessed cross ties leave two continuous slots.
  for(const row of [-1,1]){
   f.box(side*13.425,.084,row*1.115,1.12,.99,1.23,deck(0xc7c8bf))
   mid.box(side*4.84,-.24,row*1.115,.38,.49,1.37,cast(0x494f48))
   mid.rod([side*11.8,-.23,row*2.46],[side*15,-2.4,row*6.8],.035,iron)
  }
  for(const u of [-12.43,-4.77,5.07,12.52]){
   const v=2.53*side
   mid.box(u,.604,v,.45,.055,.24,iron)
   mid.rod([u-.15,.626,v],[u-.15,.754,v],.052,iron,8)
   mid.rod([u+.15,.626,v],[u+.15,.754,v],.052,iron,8)
   mid.rod([u-.305,.752,v],[u+.305,.752,v],.052,0x616967,8)
  }
  // Low removable service plates above the end ballast tanks.
  fine.box(side*11.94,.589,0,.79,.019,.67,iron)
  fine.box(side*11.94,.607,0,.74,.02,.62,0x979e9a)
  for(let k=-3;k<=3;k++)fine.box(side*11.94+k*.092,.622,0,.036,.015,.43,0x676e6b)
 }
}
