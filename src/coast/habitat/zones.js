// Duesund, in the same tangent plane and water datum as terrain/field.js.
// These bounds reserve water for our outcrops when the wider coast is seeded.
export const zones=[
 {id:'arch',x:90,z:-316,r:16,top:-8},
 {id:'gallery',x:-33,z:-193,r:13,top:-3},
 {id:'wall',x:513,z:136,r:16,top:-5},
 {id:'sill',x:245,z:170,r:16,top:-9},
 {id:'rift',x:78,z:11,r:14,top:-3}
]

export function habitatRoof(x,z,pad=0){
 for(const s of zones)
  if(Math.abs(x-s.x)<s.r+pad&&Math.abs(z-s.z)<s.r+pad)return s.top
 return -Infinity
}
