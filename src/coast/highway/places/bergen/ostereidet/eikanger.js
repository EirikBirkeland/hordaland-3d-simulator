import {wood,tiles,zinc,glass,concrete} from '../../../../village/finishes.js'
import {sash} from '../../masfjordnes/cottage.js'

// Approximate footprints from Kartverket Topo at Eikangervåg.
// E39 Båt & Henger, Øyna 1 (e39baat.no). Colours and display stock inferred.
const white=0xe8e7dd, red=0x9c4033, slate=0x404950
const footing={layer:concrete,color:0x928e84}
const homes=[
  [5074,22383,13,9,-1.06,white],
  [5094,22401,12,8,-1.08,red],
  [5119,22428,15,9,-1.19,white],
  [5069,22433,14,10,-1.04,0xd1b378],
  [5125,22460,11,9,.34,red],
  [5082,22467,12,8,-.39,white],
  [5151,22696,10,7,-.27,red],
  [5163,22709,14,10,.39,white],
  [5150,22743,9,6,-1.48,red]
]

function building(b,w,d,h,paint,hall=false){
  const pitch=hall?.17:.59,r=d/2+.36,peak=h+d/2*pitch
  b.box(0,-3,0,w+.06,6,d+.06,footing)
  for(const s of [-1,1]){
    const side=b.local(0,0,s*d/2,s<0?Math.PI:0)
    const end=b.local(s*w/2,0,0,s*Math.PI/2)
    for(const [f,u] of [[side,w/2],[end,d/2]]){
      const wall=f.finish(hall?zinc:wood,[4,0,0],[0,4,0])(paint)
      f.quad([-u,0,0],[u,0,0],[u,h,0],[-u,h,0],wall)
      if(f===end)f.tri([-u,h,0],[u,h,0],[0,peak,0],wall)
      if(!hall){
        for(const k of [-1,1])sash(f,k*u*.58,1.54,1.17,1.32)
        if(f===end)sash(f,0,h+.39,.9,1)
      }
    }
    const roof=b.finish(hall?zinc:tiles,[4,0,0],[0,0,4*s])(hall?0x557084:paint===white?0x844b39:slate)
    b.box(0,peak-r*pitch/2+.06,s*r/2,w+.8,.18,r*Math.hypot(1,pitch),roof,0,s*Math.atan(pitch))
  }
  if(!hall){
    b.near(300).box(.71,peak-.15,.94,.63,1.94,.65,slate)
    b.near(300).box(0,1.04,-d/2,1.06,2.08,.1,0x4c595b)
  }
}

// A flared bow, dark rub strip and outboard on a galvanised trailer.
function runabout(b,color){
  const rim=[[-1,1.4,-2.6],[1,1.4,-2.6],[1.11,1.47,.85],[0,1.86,3.1],[-1.11,1.47,.85]]
  const chine=rim.map(([x,y,z])=>[x*.69,y-.72,z*.88])
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length,a=rim[i],c=rim[j]
    b.quad(a,c,chine[j],chine[i],color)
    b.tri(a,[0,1.31,0],c,white)
    b.rod(a,c,.055,slate,4)
  }
  b.box(0,1.35,-2.85,.55,1.04,.49,slate)
  b.box(0,1.56,.27,1.53,.45,.58,white)
  b.box(0,1.92,.49,1.53,.38,.07,glass(0x395566),0,-.32)
  b.box(0,.58,.4,.16,.19,7.05,0x929999)
  for(const s of [-1,1]){
    b.rod([s*.91,.36,-.5],[s*1.15,.36,-.5],.36,0x2f3435,8)
    b.rod([s*1,.49,-1.86],[0,.57,3.29],.08,0x929999,4)
  }
}

export function build({g,height}){
  for(const [x,z,w,d,yaw,color] of homes){
    const b=g.near(900).local(x,height(x,z)+.55,z,yaw)
    building(b,w,d,3.25,color)
  }
  // The two sheds follow the quay, looking west over the narrow channel.
  const y=Math.max(1.65,height(5207,22898)+.22)
  const yard=g.near(1200).local(5207,y,22898,-1.13)
  yard.box(-5,-2,1,100,4,29,footing)
  const shop=yard.local(-46,0,0)
  building(shop,19,16,5.2,white,true)
  const front=shop.near(520)
  front.box(0,2.14,8.06,17.6,3.33,.11,glass(0x324d60))
  front.box(0,4.47,8.38,19.4,.44,1.15,0x264e73)
  for(let i=-4;i<=4;i++)front.box(i*2,2.21,8.17,.12,3.55,.1,white)
  const storage=yard.local(6,0,-1)
  building(storage,58,16,6.1,0xb2bdc0,true)
  const bays=storage.near(520)
  bays.box(0,5.58,7.08,58,.55,.19,0x244f71)
  for(let i=-3;i<=3;i++){
    bays.box(i*8,2.43,7.08,5.54,4.86,.14,slate)
    bays.box(i*8,2.37,7.17,5.17,4.74,.11,0xe2e1d9)
    bays.box(i*8,3.29,7.26,4.6,.51,.09,glass(0x344c59))
  }
  const display=yard.near(300)
  for(let i=0;i<6;i++)runabout(display.local(-34+i*3.6,0,10.98,.16),[white,0x426183,0xc6ccca][i%3])
  for(let i=-48;i<45;i+=6)display.box(i,-.49,15.6,.33,1.45,.36,0x524c42)
}
