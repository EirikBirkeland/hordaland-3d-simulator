// AMFI Knarvik, simplified from OpenStreetMap way 245941453.
// +Z faces the bus terminal. Coordinates match the forecourt in parking.js.
const glass=0x385361, zinc=0x828883, trim=0xd3d2c9, charcoal=0x393f42
function panel(f,x,y,z,w,h,color){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  f.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],color)
}

function amfi(f){
  panel(f,0,0,0,10.6,3.35,0xb92136)
  // Letter strokes on the projecting fascia
  for(const [a,b,c,d] of [
    [-4.5,-1.16,-3.55,1.16],[-3.55,1.16,-2.6,-1.16],[-4.1,-.36,-3,-.36],
    [-1.95,-1.16,-1.95,1.16],[-1.95,1.16,-.84,-.27],[-.84,-.27,.27,1.16],[.27,1.16,.27,-1.16],
    [1.24,-1.16,1.24,1.16],[1.24,1.01,3,1.01],[1.24,0,2.72,0],[4,-1.16,4,1.16]
  ]){
    const n=Math.hypot(c-a,d-b),x=(d-b)*.19/n,y=(a-c)*.19/n
    f.quad([a+x,b+y,.04],[c+x,d+y,.04],[c-x,d-y,.04],[a-x,b-y,.04],0xfff9ee)
  }
}

function frontage(f,w,h){
  const detail=f.near(475)
  for(let y=2;y<h-1;y+=4.25){
    const tall=y===2?5.4:1.95
    panel(f,0,y,.08,w-.6,tall,glass)
    const bays=Math.ceil(w/3.5)
    for(let i=0;i<bays;i++){
      const x=(i+.5-bays/2)*w/bays
      panel(detail,x,y,.13,w/bays-.23,tall-.18,i%3?0x48626b:0x627982)
      panel(detail,x,y+.22,.16,.08,tall-.46,charcoal)
    }
  }
  f.box(0,4.62,.66,w,.45,1.6,trim)
  for(let x=2-w/2;x<w/2;x+=7)detail.box(x,1.15,1.14,.26,6.5,.26,zinc)
}

function entry(f){
  f.box(0,5.1,0,10,15.2,2.8,charcoal)
  panel(f,0,5.5,1.46,9.4,13.1,glass)
  for(let i=-4;i<=4;i++)panel(f,i,5.5,1.52,.09,13.1,trim)
  f.box(0,4.3,1.85,11,.48,3.9,zinc)
  for(const x of [-4.8,4.8])f.box(x,.62,3.3,.24,7,.24,trim)
  amfi(f.local(0,10.4,1.63))
}

export function build({g,height,road}){
  const m=g.near(1450).local(-830,height(-810,29170),29130,Math.atan(.5))
  function wing(left,right,back,front,h,color){
    const w=right-left,d=front-back
    const f=m.local((left+right)/2,0,(front+back)/2)
    f.box(0,h/2-7,0,w,h+14,d,color)
    f.box(0,h+.16,0,w+.42,.36,d+.42,charcoal)
    return f.local(0,0,d/2)
  }

  // Stepped upper shopping street, with a narrow cross-link to the lower arcade.
  wing(-81,-57,-48,-28,9.4,zinc)
  wing(-57,0,-76,-28,12,trim)
  wing(0,73,-75,-24,10.1,zinc)
  wing(51,81,-85,-58,10.9,trim)
  wing(-6,66,-30,-10,9.7,charcoal)
  const east=wing(66,119,-12,12,12.7,0xa8a69e)
  frontage(east,53,12.7)
  frontage(m.local(119,0,0,Math.PI/2),24,12.7)
  const arcade=wing(-83,68,-12,29,9.2,0xb8b8b2)
  frontage(arcade,151,9.2)
  for(const [left,right,front,h,color] of [
    [-82,-44,45,9.8,0x9da3a2],[-44,-19,46,14,0xb5b7b1],
    [0,38,44,10.2,0x949793],[52,69,41,13.7,0xb8b6ae]
  ])frontage(wing(left,right,28,front,h,color),right-left,h)
  frontage(m.local(69,0,26.5,Math.PI/2),29,13.7)
  entry(m.local(21,0,44))
  entry(m.local(-40,0,46))
  entry(m.local(69,0,18,Math.PI/2))

  // Western rotunda and neighbouring Meny wing.
  frontage(wing(-127,-82,5,62,10.7,0xb6b4ab),45,10.7)
  frontage(wing(-104,-87,61,72,11.1,zinc),17,11.1)
  m.rod([-121,-12,59],[-121,12,59],12,0x9d9d96,20)
  m.rod([-121,12,59],[-121,12.5,59],12.35,charcoal,20)
  for(let i=-4;i<=4;i++){
    const f=m.local(-121,0,59,i*Math.PI/10).local(0,0,12)
    for(const y of [2,7.2])panel(f,0,y,0,3.53,2.7,glass)
  }

  // Roof plant and continuous glazed roof lantern above the arcade.
  const roof=m.near(675)
  for(const x of [-61,-24,12,46]){
    roof.box(x,10.58,7,12,2.2,6,zinc)
    for(let i=-4;i<=4;i+=4)roof.box(x+i,11.9,7,2,.48,3,charcoal)
  }
  roof.box(4,11,-45,98,2.1,9.8,glass)
  for(const side of [-1,1])
    roof.box(4,13,-45+side*2.45,98,.24,5.36,0x7596a0,0,side*.4)
}
