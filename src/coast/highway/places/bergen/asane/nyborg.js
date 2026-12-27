import {letters,windows} from '../../hosteland/shop.js'

// Simplified OpenStreetMap footprints along the southern edge of E39.
// Local +Z looks out towards the road.
const steel=0x585f60, white=0xf3f0df

function hall(g,height,x,z,yaw,w,d,h,wall,trim){
  const f=g.near(1050).local(x,height(x,z),z,yaw)
  f.box(0,-2,0,w+.2,5,d+.2,0x858883)
  f.box(0,h/2,0,w,h,d,wall)
  f.box(0,h,0,w+.45,.48,d+.45,steel)
  const face=f.local(0,0,d/2)
  face.box(0,h-.68,.1,w,.92,.3,trim)
  const mid=face.near(490)
  for(let i=1;i<w/6;i++)mid.box(i*6-w/2,h/2,.05,.14,h-1.45,.16,steel)
  for(const side of [-1,1]){
    const end=f.local(side*w/2,0,0,side*Math.PI/2)
    end.box(0,h-.68,.1,d,.92,.3,trim)
    end.near(520).box(0,h*.56,.06,d*.72,1.5,.15,0x34464b)
    mid.box(side*w*.25,h+.81,-d*.5,4.3,1.23,2.4,0xa5aaa6)
  }
  return face
}

export function build({g,height,road,network}){
  const red=0xc91c23, green=0x296239
  const j=hall(g,height,2148,36965,Math.PI,106,34,10,0xabaeab,red)
  const panel=j.local(-12,7.4,.35)
  panel.box(0,0,0,15,4.8,.4,red)
  const sign=panel.near(520)
  letters(sign,'J',-4.8,0,.39,3.2,.18)
  letters(sign,'LA',3.2,0,.39,3.2,.18)
  for(const side of [-1,1])sign.box(-1.6+side,.04,.39,.58,2.25,.24,white)
  sign.box(-1.6,-1.08,.39,2.36,.58,.24,white)
  for(const x of [-41,-34,27,34,41]){
    j.box(x,2.6,.16,4.7,4.5,.26,steel)
    j.near(450).box(x,2.6,.33,4.22,4.16,.12,0x939997)
  }

  // Garden centre with parallel glazed ridges.
  const p=hall(g,height,2328,37013,2.89,87,53,6.5,0x8da09e,green)
  for(let i=-4;i<=4;i++){
    const x=i*9.6
    p.tri([x-4.8,6.72,.02],[x+4.8,6.72,.02],[x,9,.02],0xa6bdba)
    for(const side of [-1,1]){
      p.box(x+side*2.4,7.86,-26.5,5.35,.19,53.5,i%2?0xb6c6c2:0xa8b9b6,0,0,-side*.444)
    }
    windows(p.near(580),x,3.12,.15,9.32,4.55,4)
  }
  p.box(0,6.2,.62,24,3.05,.56,green)
  letters(p.near(460),'PLANTASJEN',0,6.2,1.05,2.15,.145)

  const dealer=hall(g,height,1953,37144,-1.78,34,21,7.3,0x373838,0xd97023)
  windows(dealer,0,2.65,.08,25,3.9,8)
  dealer.box(0,4.9,1.2,26,.32,2.5,steel)
  hall(g,height,1907,37118,2.03,46,19,8,0xb9bcb5,steel)
}
