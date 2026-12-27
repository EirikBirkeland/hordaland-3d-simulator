import {wood,tiles,glass} from '../../../../village/finishes.js'

// Street ends along the bend of Sjøgaten. Local +Z faces the street.
// The northern group leaves the opening at Skuteviksboder 12.
const sheds=[
 // x, z, yaw, width, length, eaves, paint, roof
 [1021,45180,1.57,10,36,8.6,0xe7dfc9,0x98472e],
 [1025,45192,1.57,11,39,9.1,0xa04332,0x713f31],
 [1028,45205,1.57,12,42,9.7,0xf0eadb,0xad5436],
 [1028,45229,1.57,11,33,8.8,0xe7dcc6,0x564f4b],
 [1024,45242,1.57,12,37,9.1,0x983d30,0x9e5139],
 [1009,45270,1.07,10,30,8.4,0xe7dbbe,0x92432f],
 [1003,45280,1.07,11,32,8.6,0xece5d7,0xa55136],
 [995,45292,1.07,12,37,9.2,0xb14835,0x774434],
 [987,45305,1.07,11,34,8.8,0xe5decd,0x9c4e36],
 [977,45318,1.07,12,39,8.5,0xeae2d1,0x4f4b46]
]

function gable(f,w,h,r,paint){
 const trim=0xf5efde, hatch=paint.color===0x983d30||paint.color===0xb14835?0x57372d:0x76392d
 f.tri([-w/2,h,0],[w/2,h,0],[0,h+r,0],paint)
 const mid=f.near(420),detail=f.near(160)
 for(const side of [-1,1]){
  mid.box(side*w/4,h+r/2,.19,Math.hypot(w/2,r)+.48,.22,.16,trim,0,0,-side*Math.atan2(r,w/2))
  mid.box(side*(w/2-.09),h/2,.04,.2,h,.14,trim)
 }
 // Stacked loading doors beneath a projecting hoist.
 for(let i=0;i<4;i++){
  const y=h*i/3+1.16, width=i===3?1.4:2.22
  mid.box(0,y,.055,width+.24,2.34,.14,trim)
  mid.box(0,y,.14,width,2.15,.08,hatch)
  detail.box(0,y,.19,.045,2.14,.035,0x382d28)
  for(const dy of [-.73,.73])
   detail.box(0,y+dy,.2,width-.12,.07,.05,0x43352e)
  if(i===3)continue
  for(const side of [-1,1]){
   const x=side*w*.308
   mid.box(x,y+.15,.05,1.28,1.52,.13,trim)
   mid.box(x,y+.15,.13,1.06,1.31,.06,glass(0x395260))
   detail.box(x,y+.15,.17,.054,1.31,.04,trim)
   detail.box(x,y+.15,.17,1.06,.06,.04,trim)
  }
 }
 mid.box(0,h+2.56,.79,.23,.25,1.78,0x493b31)
 mid.box(0,h+2.86,.62,1.96,.16,1.45,0x56443b)
 detail.box(0,h+2.27,1.45,.14,.34,.18,0x302c2a)
}

export function build({g}){
 for(const [x,z,yaw,w,d,h,color,roof] of sheds){
  const f=g.near(1100).local(x,2.38,z,yaw)
  const paint=f.finish(wood,[0,4,0],[4,0,4])(color)
  const rise=w*.42
  f.box(0,-.43,1.4,w+.54,.86,d+4.4,0x615850)
  for(const u of [-w*.4,0,w*.4])for(const v of [-d/2,-d+.4])
   f.near(420).box(u,-2.05,v,.52,3.1,.55,0x403931)
  f.box(0,h/2,-d/2,w,h,d,paint)
  for(const s of [-1,1]){
   const pitch=-s*Math.atan2(rise,w/2)
   const tile=f.finish(tiles,[0,0,3.2],[s*3,-2.52,0])(roof)
   f.box(s*w/4,h+rise/2+.1,-d/2,Math.hypot(w/2,rise)+.56,.19,d+.56,tile,0,0,pitch)
  }
  gable(f,w,h,rise,paint)
  gable(f.local(0,0,-d,Math.PI),w,h,rise,paint)
 }
}
