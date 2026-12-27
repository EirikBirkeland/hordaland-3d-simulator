// Kvassnesvegen. Positions and footprints © OpenStreetMap contributors, ODbL.
// The pump loop runs parallel to the street, two driveways around a sign.
const red=0xc72028, orange=0xff8522, white=0xf5f4e8, steel=0x626a6e

function automat(g,height){
 const y=height(-707,29322)+.13
 const a=g.local(-707,y,29322,.5).near(560)
 a.box(0,-1.5,0,23,3,15,0x777979)
 a.box(0,4.84,0,17,.66,9,red)
 a.box(0,4.52,0,17.05,.15,9.05,orange)
 a.box(0,4.4,0,16.95,.12,8.95,white)
 a.box(0,5.18,0,16.7,.08,8.7,steel)
 for(const x of [-4,4]){
  a.box(x,.1,0,4.4,.2,1.45,0xb7b6ac)
  a.box(x-.86,2.26,0,.48,4.52,.48,white)
  a.box(x+.42,1,0,1.38,1.7,.72,red)
  const d=a.near(300)
  d.box(x+.42,1.52,0,1.41,.68,.75,0x202a2d)
  d.box(x+.42,1.63,0,.67,.25,.77,0xb7c7bd)
  d.box(x+.42,1.98,0,1.45,.26,.79,white)
  for(const s of [-1,1]){
   d.rod([x+s*1.88,.2,0],[x+s*1.88,1,0],.1,orange)
   d.box(x,4.31,s*2.3,2,.07,.33,white)
  }
 }
 const p=g.local(-715,height(-715,29302),29302,Math.PI/2+.5).near(510)
 p.box(0,2.45,0,1.62,6.1,.48,steel)
 p.box(0,5.88,0,1.85,1.85,.55,red)
 p.box(0,4.89,0,1.85,.16,.55,orange)
 p.box(0,3.55,0,1.65,2.45,.5,0x242a30)
 for(const side of [0,Math.PI]){
  const f=p.local(0,5.88,0,side).near(320)
  f.rod([0,0,.28],[0,0,.31],.77,white,16)
  f.box(-.28,0,.32,.23,1.12,.04,red)
  for(const s of [-1,1])f.box(.11,s*.23,.32,.81,.22,.04,red,0,0,s*.88)
  for(let i=0;i<3;i++)f.box(.18,-1.64-i*.68,.27,.94,.2,.04,i===0?0xaacd67:0xf4aa60)
 }
}

// No current fuel tag at no. 2. Retain the shop and L-shaped workshop.
function workshop(g,height){
 const f=g.local(-484,height(-466,29080),29074,.48).near(790)
 const detail=f.near(385)
 for(const [x,z,w,d,h] of [[19,8.4,38,16.8,5.9],[9,27,18,20.4,5.2],[-10.5,6,21,12,4.4]]){
  f.box(x,h/2-2,z,w,h+4,d,x<0?0xddd9cb:0xb5b8b5)
  f.box(x,h,z,w+.36,.37,d+.36,0x40494d)
  f.box(x,h+.22,z,w-.7,.12,d-.7,0x878b89)
 }
 f.box(-10.5,1.92,-.06,19,2.72,.14,0x344958)
 f.box(-10.5,3.74,-.57,21,.69,1.24,0x934334)
 for(let x=-20;x<=-1;x+=2.38)detail.box(x,1.92,-.15,.11,2.76,.1,steel)
 for(const x of [4,11,18,25,32]){
  f.box(x,2.06,-.05,5,4.4,.13,steel)
  f.box(x,2.02,-.13,4.67,4.09,.07,0x929b9e)
  f.box(x,2.6,-.19,4.58,.82,.08,0x374956)
  for(const dx of [-1.14,0,1.14])detail.box(x+dx,2.6,-.25,.09,.84,.06,steel)
 }
 for(const x of [10,27]){
  detail.box(x,6.65,9,3,1.15,2.4,0x9fa49e)
  detail.box(x,6.71,7.78,2.63,.68,.1,steel)
 }
}

export function clear(x,z){
 return (x>-727&&x<-688&&z>29298&&z<29337)||
        (x>-506&&x<-434&&z>29049&&z<29111)
}

export function build({g,height}){
 automat(g,height)
 workshop(g,height)
}
