const {abs,max,hypot}=Math

export function shelter({site,ao,frame}){
 // Overlapping footprints soften both ends of the roof shadow. A rise
 // in the seabed reduces the angle of sky visible through each mouth.
 for(let z=-5.25;z<6;z+=1.5){
  const p=frame(0,0,z)
  const height=max(1,p.y+5.2-site.floor(p.x,p.z))
  const depth=6-abs(z)
  const cover=depth/hypot(depth,height)
  ao.shade(p.x,p.z,3.6,.13+.17*cover)
  for(const side of [-1,1]){
   const inner=frame(side*2.55,0,z),outer=frame(side*5.2,0,z)
   ao.shade(inner.x,inner.z,3.45,.19+.1*cover)
   ao.shade(outer.x,outer.z,2.95,.27)
  }
 }

 // Keep the tight contact band at the feet of the walls. The atlas
 // multiplies overlapping samples, so use lighter taps in this pass.
 for(const side of [-1,1])for(let z=-5.75;z<6;z+=.5){
  const foot=frame(side*2.6,0,z)
  ao.shade(foot.x,foot.z,1.12,.22)
 }
}
