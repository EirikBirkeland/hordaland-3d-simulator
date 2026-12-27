// Breisteinvegen (Fv 567) turns east off the E39. Heights follow the
// terrain beyond the shoulder, where the road climbs towards the school.
function junction(g,height){
 const lane=g.near(650)
 let last
 for(let i=0;i<=40;i++){
  const x=4066+i*2,z=35494-.48*(x-4076)-Math.max(0,x-4128)*.15
  const half=4+2*Math.max(0,1-i/28)
  const row=[-half-.55,-half,0,half,half+.55].map(d=>[x,height(x,z+d)+.09,z+d])
  if(last)for(let k=0;k<4;k++)lane.quad(last[k],last[k+1],row[k+1],row[k],
   k===0||k===3?0x999792:0x636567)
  if(i%3===1&&i>5)lane.near(260).rod(last[2],row[2],.082,0xe4c675,4)
  last=row
 }
 const steel=0x667579
 const stop=lane.local(4048,height(4048,35477),35477,1.48)
 stop.box(0,-.83,0,6,1.85,2.85,0x999892)
 stop.box(0,2.62,0,4.6,.18,2.04,steel)
 stop.box(0,1.36,-.81,4.2,2.48,.06,0x83969a)
 const near=stop.near(260)
 for(const x of [-2.08,0,2.08])near.box(x,1.33,-.75,.08,2.55,.09,steel)
 for(const x of [-2.08,2.08]){
  near.box(x,1.31,.05,.05,2.31,1.55,0x99a7aa)
  near.box(x,1.28,.81,.08,2.5,.09,steel)
 }
 near.box(0,.61,-.47,3,.12,.48,0xb68452)
 near.box(0,1.32,-.76,4.15,.073,.1,0xefefdc)
 near.box(1.19,1.61,-.73,.55,.74,.08,0xe4e0d2)
 near.box(-2.08,2.03,.9,.08,.64,.55,0x206198)
 near.box(-2.08,2.07,.94,.09,.33,.36,0xf2f2e5)
}

// Circle K, Nordre Brurås. Local +Z points across the pumps to E39.
function station(g,height){
 const f=g.near(1050).local(4016,0,36136,-2)
 const ground=(x,z)=>height(f.x+x*f.c+z*f.s,f.z-x*f.s+z*f.c)
 const white=0xf6f2e9,red=0xcd2923,orange=0xf38b21,black=0x323539
 const y=Math.max(ground(0,0),ground(0,-16),ground(0,14))+.22
 const lot=f.local(0,y,0)
 lot.box(0,-4,0,58,8,42,0x747475)
 // Taper the apron into Nordre Brurås at the south end.
 const exit=lot.near(650)
 let last
 for(let i=0;i<=12;i++){
  const x=29+i*1.8
  const row=[-5,0,5].map(d=>{
   const z=5+d+.7*i
   return [x,Math.max(ground(x,z)-y+.09,(ground(x,z)-y)*i/12),z]
  })
  if(last)for(let k=0;k<2;k++)exit.quad(last[k],last[k+1],row[k+1],row[k],0x707172)
  last=row
 }
 lot.box(-8,.02,-13,31,.24,15,0xaaa8a0)
 lot.box(-8,2.44,-13,29,4.82,13,0x575957)
 lot.box(-8,4.92,-13,29.5,.38,13.6,black)
 lot.box(-8,2.03,-6.47,24,3.34,.13,0x344652)
 lot.box(-8,4.29,-6.34,29.3,1.05,.42,red)
 const trim=lot.near(420)
 for(let x=-20;x<=4;x+=2)trim.box(x,2.03,-6.35,.09,3.42,.13,0xa2a5a1)
 trim.box(-8,3.82,-6.1,29.3,.16,.09,orange)
 // Low canopy with a continuous two-colour edge and three pump islands.
 lot.box(-6,5.28,8,30,.8,10,red)
 lot.box(-6,4.81,8,30.04,.16,10.04,orange)
 lot.box(-6,4.68,8,29.96,.12,9.96,white)
 for(const x of [-16,-6,4]){
  lot.box(x,2.34,8,.54,4.68,.56,white)
  trim.box(x,.1,8,1.55,.2,6.4,0xb4b1a7)
  for(const z of [6.25,9.75]){
   trim.box(x,1.1,z,.88,1.8,1.13,white)
   trim.box(x,.54,z,.92,.78,1.16,red)
   trim.box(x,1.54,z,.93,.54,.92,black)
  }
 }
 const mast=lot.local(-25,0,17,Math.PI/2)
 mast.box(0,4,0,1.96,8,.57,black)
 mast.box(0,7.32,0,2.45,2.36,.65,red)
 mast.box(0,6.13,0,2.45,.2,.66,orange)
 const face=mast.near(410)
 face.rod([0,7.4,-.35],[0,7.4,.35],.91,white,16)
 face.box(-.37,7.4,0,.29,1.24,.75,red)
 for(const sign of [-1,1]){
  face.box(.15,7.4+sign*.28,0,.98,.29,.75,red,0,0,sign*.85)
  face.box(0,4.43+sign*.43,0,1.41,.17,.61,0xddac70)
 }
 for(let i=0;i<8;i++){
  const x=9+i*2.55
  trim.box(x,.91,-15,.78,1.82,.35,white)
  trim.box(x,1.13,-14.8,.55,1.04,.08,red)
  trim.box(x,1.13,-14.74,.34,.78,.06,black)
  trim.box(x-1.27,.02,-11.8,.1,.04,5.5,white)
 }
}

export function build({g,height}){
 junction(g,height)
 station(g,height)
}
