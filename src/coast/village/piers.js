// Two small timber floats. The shore end is carried on timber piles and a
// hinged gangway runs down to the freeboard of the moorings. Distances are
// along the original berth axes so that the boat lines meet the bollards.
const boards=[0x998e7b,0x9e9382,0xa59c8a,0x968d7d,0x938876,0xaba08e,0x9a907f]
const steel=0x9fa8a7,iron=0x495356,rubber=0x333c3d,timber=0x665c4f

function bollard(g,x,z){
  const foot=g.local(x,.6,z)
  foot.shadow(0,.004,0,.34,.36,.45)
  foot.box(0,.017,0,.21,.034,.21,iron)
  foot.rod([0,.034,0],[0,.235,0],.055,iron,10)
  foot.rod([0,.235,0],[0,.27,0],.11,iron,12)
  foot.near(90).disc(0,.271,0,.103,.103,0x687070)
}

function berth(v,x,z,endX,endZ,east){
  const yaw=Math.atan2(endX-x,endZ-z), s=Math.sin(yaw), c=Math.cos(yaw)
  const g=v.g.local(x,0,z,yaw), close=g.near(90)
  const pos=(u,f)=>({x:x+c*u+s*f,z:z-s*u+c*f,yaw})
  const length=Math.hypot(endX-x,endZ-z), side=east?1:-1
  // At the eastern boathouse a return along the eaves reaches dry land
  // without taking the walking line through the wall of the shed.
  const start=east?4.23:1.12, hinge=east?5.29:3.53, toe=east?7.37:6.91
  const left=east?-4.46:-.9, y0=1.19, y1=.6

  function span(u0,u1,a,b,ya,yb){
    const u=(u0+u1)/2, f=(a+b)/2, w=u1-u0, d=b-a, y=(ya+yb)/2
    const deck={...pos(u,f),w,d,y,thickness:.23}
    if(ya!==yb){
      deck.height=(px,pz)=>ya+(yb-ya)*Math.max(0,Math.min(1,((px-x)*s+(pz-z)*c-a)/d))
    }
    v.ctx.decks.push(deck)
    const angle=Math.atan2(ya-yb,d), L=Math.hypot(d,ya-yb)
    const n=Math.round(L/.145), pitch=L/n
    // Dark narrow rebates visible between the individual planks nearby.
    g.box(u,y-.065,f,w,.101,L,0x8d8170,0,angle)
    close.box(u,y-.014,f,w-.012,.018,L-.015,0x514c43,0,angle)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      close.box(u,ya+(yb-ya)*t-.011,a+t*d,w,.022,pitch-.008,boards[(5*i+i*i%11)%7],0,angle)
    }
    for(const r of [-1,1]){
      const lip=u+r*(w/2-.052)
      g.box(lip,y-.147,f,.108,.184,L,timber,0,angle)
      g.near(210).box(lip+r*.055,y-.104,f,.03,.083,L-.02,0x847a69,0,angle)
    }
  }

  span(left,.9,start,hinge,y0,y0)
  span(-.9,.9,hinge,toe,y0,y1)
  span(-.9,.9,toe,length,y1,y1)
  for(const u of east?[-3.94,-1.22,.69]:[-.69,.69]){
    const f=hinge-.2, p=pos(u,f)
    const bed=Math.min(.8,v.height(p.x,p.z)-.18)
    g.rod([u,bed,f],[u,y0-.12,f],.102,0x534e40,8)
    if(bed<0)close.rod([u,-.06,f],[u,.19,f],.109,0x414735,8)
  }
  g.box((left+.9)/2,y0-.2,hinge-.2,.9-left,.164,.15,timber)

  // Brushed steel roller plates, rubber anti-slip strips and a single
  // handrail along the free side of each gangway.
  const rail=-.815*side
  const at=(t,h)=>[rail,y0+(y1-y0)*t+h,hinge+(toe-hinge)*t]
  for(const t of [.03,.5,.97]){
    g.rod(at(t,-.06),at(t,.91),.027,steel)
    close.rod(at(t,-.01),at(t,.063),.05,iron)
  }
  g.rod(at(.03,.91),at(.97,.91),.035,steel,8)
  close.rod(at(.03,.46),at(.97,.46),.017,steel)
  v.ctx.blocks.push({...pos(rail,(hinge+toe)/2),w:.065,d:toe-hinge,bottom:y1,top:y0+.92})
  for(const [f,y,r] of [[hinge,y0,-1],[toe,y1,1]]){
    close.box(0,y+.008,f+.088*r,1.57,.016,.176,steel)
    close.rod([-.82,y+.003,f],[.82,y+.003,f],.028,iron)
  }
  for(let i=1;i<6;i++){
    const t=i/6
    close.box(0,y0+(y1-y0)*t+.008,hinge+(toe-hinge)*t,1.39,.018,.043,rubber,0,Math.atan2(y0-y1,toe-hinge))
  }

  const d=length-toe, count=east?3:2
  for(let i=0;i<count;i++){
    const f=toe+d*(i+.5)/count
    g.box(0,.34,f,1.78,.072,d/count-.02,0x4d4c42)
    for(const r of [-1,1]){
      g.box(.5*r,.003,f,.59,.66,d/count-.11,0x343e3f)
      close.box(.5*r,.054,f,.6,.082,d/count-.1,0x3e4536)
    }
    // Smooth cylindrical fenders leave the walking line clear.
    const u=.963*side
    g.rod([u,.018,f],[u,.416,f],.082,0xc3c6bb,8)
    close.rod([u,.402,f],[u,.473,f],.058,0x425467)
    close.rod([u,.46,f],[.86*side,.544,f],.013,0x686453)
  }
  g.box(0,.43,length-.058,1.8,.198,.116,timber)
  g.box(0,.47,length+.017,1.67,.069,.042,rubber)
  bollard(g,.72*side,east?7.56:8)
  bollard(g,.72*side,length-.28)
  // The western bollard also gives a gull a clear perch above the water.
  bollard(g,-.68*side,length-.28)
}

export function piers(v){
  berth(v,-39,-268,-27,-268,false)
  berth(v,150,-222,146,-236,true)
}
