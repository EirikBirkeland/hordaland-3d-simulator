// Flesland T3. Local +X faces the forecourt. The lower pier backs onto
// the apron and the main folded roof opens towards the drop-off.
// Architecture reference: https://nordicarch.com/projects/bergen-airport
const glass=0x456674,steel=0x35434a,silver=0xbec8c8,wood=0xc58c56
const panes=[0x466778,0x506f7a,0x527584,0x3f6676,0x496c78]
const glyphs={
 B:[[[0,0],[0,5],[2.25,5],[3,4.4],[3,3.05],[2.2,2.55],[0,2.55]],[[2.2,2.55],[3.15,2],[3.15,.65],[2.3,0],[0,0]]],
 E:[[[3,0],[0,0],[0,5],[3,5]],[[0,2.55],[2.5,2.55]]],
 R:[[[0,0],[0,5],[2.35,5],[3,4.35],[3,3.1],[2.35,2.45],[0,2.45]],[[1.4,2.45],[3.2,0]]],
 G:[[[3.1,4.4],[2.4,5],[.8,5],[0,4.2],[0,.8],[.8,0],[2.45,0],[3.1,.6],[3.1,2.25],[1.7,2.25]]],
 N:[[[0,0],[0,5],[3.25,0],[3.25,5]]]
}
function letters(g){
 for(const [i,c] of [...'BERGEN'].entries()){
  const point=([u,v])=>[27.4,9.1+v,12.85-4.5*i-u]
  for(const line of glyphs[c])for(let j=1;j<line.length;j++){
   const a=point(line[j-1]),b=point(line[j])
   const dy=b[1]-a[1],dz=b[2]-a[2]
   g.box(a[0],a[1]+dy/2,a[2]+dz/2,.34,.61,Math.hypot(dy,dz)+.32,0xf7faf4,0,-Math.atan2(dy,dz))
  }
 }
}

export function terminal(g){
 const fittings=g.near(890),kerb=g.near(440)
 // Airside pier and flat-sided blocks flanking the departures hall.
 g.box(-26,4.8,0,22,12.6,272,0x84949a)
 g.box(-26,11.3,0,22.5,.5,273,0xc5ced0)
 g.box(-37,7.5,0,.27,3.75,271,0x334e5b)
 for(const side of [-1,1]){
  const z=side*111
  g.box(4,5.9,z,44,14,49,0x64727a)
  g.box(4,13,z,45,.75,50,0x9da9ac)
  for(let i=0;i<3;i++){
   g.box(26.1,2.6+i*3.8,z,.25,2.15,48,0x314954)
   g.box(6,2.6+i*3.8,side*135.6,40,2.15,.3,glass)
   g.box(3,14,side*(98+i*12),11,1.5,5,0x7e8988)
  }
  for(let j=0;j<=16;j++)fittings.box(26.3,6.3,side*(87+j*3),.3,12.6,.19,silver)
  // Last few metres of the hall rise over the lower end blocks.
  const end=g.local(0,0,side*87,side===1?0:Math.PI)
  end.quad([-21,12.8,0],[26,12.8,0],[26,22,0],[-21,22,0],glass)
 }
 g.box(3,6.6,0,46,16.2,174,0x293f4a)
 // The wing climbs from a central valley. Separate roof and soffit
 // surfaces preserve the timber colour when seen from street level.
 const roof=z=>16+Math.abs(z)*.076
 for(const side of [-1,1]){
  const start=side<0?-90:0,stop=start+90
  const a=roof(start),b=roof(stop),angle=-Math.atan2(b-a,90),length=Math.hypot(90,b-a)
  g.quad([-20.1,11,start],[-20.1,11,stop],[-20.1,b,stop],[-20.1,a,start],glass)
  g.box(7,(a+b)/2,side*45,63,.85,length,0x828d91,0,angle)
  g.box(31.9,(a+b)/2-.57,side*45,13.3,.32,length,wood,0,angle)
  g.box(38.5,(a+b)/2,side*45,.38,1.3,length,0xc2c6c4,0,angle)
  for(let i=0;i<4;i++){
   g.box(-15+11*i,(a+b)/2+.45,side*45,3.1,.32,length-.9,0x4b6472,0,angle)
   fittings.box(28.8+i*2.5,(a+b)/2-.74,side*45,.1,.07,length,0x865939,0,angle)
  }
 }
 for(let i=0;i<58;i++){
  const z=87-3*i,top=roof(z)-.4
  g.quad([26.08,0,z],[26.08,0,z-3],[26.08,roof(z-3)-.4,z-3],[26.08,top,z],panes[i%5],[.46,.46,1.28,1.28])
  fittings.box(26.19,top/2,z,.23,top,.125,silver)
 }
 for(const y of [2.45,4.85,7.35,9.8,12.25,14.7])fittings.box(26.25,y,0,.24,.13,174,steel)
 for(let z=-84;z<=84;z+=14){
  const top=roof(z)-.76
  fittings.box(32,top-.16,z,12.7,.4,.23,steel)
  if(Math.abs(z)>14){
   g.rod([32,0,z],[36.5,top,z],.32,0xe3e4dd,7)
   fittings.rod([32.9,3.4,z],[28,top,z],.19,silver,6)
  }
 }
 g.box(26.72,11.6,0,.7,6.64,31,0x253b45)
 letters(g.near(2100))
 // Raised pedestrian edge, continuous shelter, recessed sliding doors.
 g.box(31,-.27,0,9.9,.92,177,0xa1a4a2)
 g.box(31.25,4.86,0,10.3,.4,174,0x414a4d)
 fittings.box(36.4,4.95,0,.27,.54,174,silver)
 for(const z of [-63,-35,-7,7,35,63]){
  fittings.box(27.1,2.27,z,2,4.36,8.7,steel)
  for(const s of [-1,1]){
   kerb.box(28.16,1.93,z+s*1.79,.18,3.45,3.4,0x73909b)
   kerb.box(28.3,1.66,z+s*1.79,.12,.15,3.4,0xe4ece9)
   kerb.box(34.6,.69,z+s*4.75,.28,1,.28,steel)
  }
  kerb.box(28.2,4,z,.23,.57,7.16,0x1c3041)
  kerb.box(28.33,4,z,.1,.18,3.8,0xffcc48)
  fittings.box(34,2.14,z+5.5,1.2,4,.68,0xae0a6e)
 }
}
