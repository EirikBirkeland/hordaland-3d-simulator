import {edge,quayY} from './wharf.js'

const white=0xeae8df,alloy=0xb3bcbe,navy=0x243f58
// Fraction of length, half beam and sheer. Local +X points down the quay.
const sections=[[-.5,1.15,.97],[-.26,1.54,.9],[0,1.61,.91],[.22,1.31,1],[.39,.67,1.12],[.5,0,1.24]]

function sloop(g,length,paint,cover){
 const close=g.near(180)
 const station=([u,w,h],side)=>[
  [u*length,-.18,side*w*.82],[u*length,h-.12,side*w],[u*length,h,side*w]
 ]
 for(const side of [-1,1]){
  const points=sections.map(s=>station(s,side))
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   for(let j=0;j<2;j++){
    const color=j ? (paint===white?navy:white) : paint
    if(side>0)g.quad(a[j],b[j],b[j+1],a[j+1],color)
    else g.quad(a[j+1],b[j+1],b[j],a[j],color)
   }
   if(side>0){
    const mirror=([x,y,z])=>[x,y,-z]
    g.quad(mirror(a[2]),a[2],b[2],mirror(b[2]),0xd7d0bf)
   }
  }
 }
 const a=station(sections[0],1),b=station(sections[0],-1)
 g.quad(a[0],a[2],b[2],b[0],paint)
 g.box(0,1.08,0,.42*length,.4,1.95,white)
 g.box(0,1.35,0,.39*length,.18,1.87,0x273f4b)
 g.box(0,1.48,0,.41*length,.1,1.97,white)
 close.box(-.35*length,.96,0,.26*length,.06,1.77,0x92694b)

 // Bare rigging and the mainsail stowed in its canvas boom cover.
 const mast=.08*length,top=[mast,1.27*length,0]
 g.rod([mast,1.5,0],top,.092,alloy,5)
 g.rod(top,[.495*length,1.23,0],.043,alloy,4)
 g.rod([mast,2.53,0],[-.36*length,2.53,0],.19,cover,6)
 close.rod(top,[-.48*length,.97,0],.019,navy,3)
 for(const side of [-1,1]){
  const tip=[mast,.68*length,side*1.3]
  close.rod([mast,tip[1],0],tip,.032,alloy,4)
  close.rod(top,tip,.018,alloy,3)
  close.rod(tip,[mast,.97,side*1.46],.019,alloy,3)
 }
 for(const u of [-.23,0,.16])close.rod([u*length,.28,-1.69],[u*length,.96,-1.56],.125,white,5)
}

export function sailors({g}){
 const [x,z]=edge[0],[endX,endZ]=edge[1]
 const dx=endX-x,dz=endZ-z,len=Math.hypot(dx,dz)
 const quay=g.near(600).local(x,0,z,-Math.atan2(dz,dx))
 const step=len/Math.round(len/13),y=quayY
 for(const [i,length,paint,cover] of [[5,10.3,white,navy],[6,11.6,navy,0xb77447],[8,9.1,white,0x346969]]){
  const along=step*(i+1)
  sloop(quay.local(along,0,2.12),length,paint,cover)
  for(const side of [-1,1]){
   const at=along+side*step*.5
   quay.near(180).rod([along+side*.46*length,side>0?1.2:.96,side>0?1.92:1],[at,y+.26,-.41],.038,0x988e78,4)
  }
 }
}
