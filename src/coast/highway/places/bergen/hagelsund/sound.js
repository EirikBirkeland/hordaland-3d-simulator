// A sjark stopped to fish off the E39 crossing. Its position is illustrative,
// relative to the mapped main span. The bow faces up the sound.
export function build({g,height,span}){
 const mid=span.frame((span.a+span.b)/2)
 const site=mid.local(122,-mid.y,-46,-Math.PI/2+.18)
 if(height(site.x,site.z)>0)return
 const boat=g.local(site.x,0,site.z,site.yaw).near(650)
 const white=0xe7e4d8,blue=0x244861,rubber=0x283237,glass=0x344952
 // Longitudinal stations give half-beam and height of the gunwale.
 const stations=[[-5,1.45,1],[-3.6,1.81,.95],[.6,1.87,1.11],
  [3,1.48,1.37],[4.5,.75,1.64],[5.1,0,1.76]]
 for(const side of [-1,1]){
  let last
  for(const [z,w,h] of stations){
   const x=w*side
   const edge=[[x*.83,-.42,z*.91],[x,h-.21,z],[x,h,z],[0,h,z]]
   if(last){
    for(const [i,color] of [blue,white,0x838987].entries())
     boat.quad(last[i],edge[i],edge[i+1],last[i+1],color)
   }else boat.quad(edge[0],edge[2],[0,h,z],[0,-.42,z*.91],blue)
   last=edge
  }
 }
 // Wheelhouse, glazing and projecting roof.
 boat.box(0,1.76,1.29,2.65,1.48,3.19,white)
 boat.box(0,2.95,1.29,2.58,.91,3.12,glass)
 boat.box(0,3.49,1.29,2.94,.19,3.47,white)
 boat.box(0,1.28,-2.77,2.15,.69,1.28,0xd89138)
 const rig=boat.near(300)
 for(const side of [-1,1]){
  for(const z of [-.23,1.24,2.81])rig.box(side*1.29,2.94,z,.1,.96,.11,white)
  rig.box(side*.45,2.95,2.85,.09,.95,.09,white)
  rig.rod([side*1.37,1,-4.5],[side*1.22,3.68,-4.2],.075,rubber)
 }
 rig.rod([-1.25,3.68,-4.2],[1.25,3.68,-4.2],.083,rubber)
 rig.rod([0,3.56,.45],[0,5.94,.29],.075,white)
 rig.box(0,4.54,.38,1.46,.14,.2,rubber)
 rig.rod([0,3.58,1.93],[0,3.97,1.93],.37,white,8)
}
