const white=0xf5ffeb,green=0x00975d

// Each face has its own local +Z towards traffic. Mirror the doorway and
// runner so that the pictogram always points back towards the passage.
function exitSymbol(face,dir){
 function strip(a,b,c,d,color=white,z=.006){
  const points=[a,b,c,d].map(([x,y])=>[dir*x,y,z])
  if(dir<0)points.reverse()
  face.quad(...points,color)
 }
 strip([-.215,-.2],[.215,-.2],[.215,.2],[-.215,.2],green,0)
 strip([.085,-.153],[.17,-.153],[.17,.154],[.085,.154])
 strip([.011,.092],[.068,.092],[.068,.147],[.011,.147])
 strip([-.069,-.036],[-.015,-.041],[.04,.072],[-.016,.08])
 strip([-.14,.014],[-.119,-.003],[-.016,.05],[-.016,.08])
 strip([-.003,.026],[.062,-.015],[.075,.009],[.016,.054])
 strip([-.168,-.095],[-.146,-.119],[-.026,-.039],[-.058,-.016])
 strip([-.04,-.034],[.038,-.074],[.055,-.042],[-.014,-.008])
 strip([.016,-.15],[.05,-.15],[.055,-.042],[.018,-.055])
}

export function escapeDoor({p,half,grade=0},side){
 const wall=p.near(210).local(side*(half+.58),0,0,-side*Math.PI/2)
 // Keep the lintel level and let the base disappear into the sloping kerb.
 const base=.15-.8*Math.abs(grade)
 wall.box(0,(2.37+base)/2,.025,1.58,2.37-base,.19,0x21554a)
 wall.box(0,1.23,.13,1.27,2.16,.05,0x192d2c)
 wall.box(0,1.23,.16,1.19,2.08,.03,0x158665)
 for(const x of [-.716,.716])
  wall.box(x,1.27,.134,.076,2.12,.045,0xa1ffc5)

 // Projecting blade stays above head height and inside the raised verge.
 wall.box(0,2.55,.265,.073,.454,.49,white)
 for(const dir of [-1,1])
  exitSymbol(wall.local(dir*.04,2.55,.265,dir*Math.PI/2),dir)

 const door=wall.near(90)
 door.box(0,1.67,.18,.35,.46,.028,0xb2bfba)
 door.box(0,1.67,.2,.292,.398,.024,0x203536)
 door.box(0,1.1,.201,1,.133,.055,0x26413a)
 door.box(0,1.1,.25,.94,.075,.057,0xe8e9da)
 door.box(0,.365,.183,1.17,.335,.021,0x859996)
}
