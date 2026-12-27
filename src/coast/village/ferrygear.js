// The local +Z axis follows the cable ferry out of Duesund.
const zinc=0x979f9f, iron=0x49555b, tar=0x232c31, rubber=0x222629
const ochre=0xd6a132, enamel=0xd7d7c9, steel=0xb6bfc1, rust=0x805640

function obstacle(v,g,w,d,bottom,top){
  v.ctx.blocks.push({x:g.x,z:g.z,w,d,yaw:g.yaw,bottom,top})
}

// Steel tubes have a distinct damp splash zone and a corroded collar.
function pile(v,g,r,top){
  const bed=Math.min(-1.4,v.height(g.x,g.z)-.8)
  g.rod([0,bed,0],[0,top,0],r,iron,12)
  g.rod([0,-.56,0],[0,.34,0],r+.009,0x353e36,12)
  const mid=g.near(210)
  mid.rod([0,.34,0],[0,.45,0],r+.012,rust,12)
  mid.rod([0,top-.07,0],[0,top+.01,0],r+.055,tar,12)
  obstacle(v,g,2*r,2*r,bed,top)
}

function lift(v,g,s){
  const n=g.near(90), m=g.near(210)
  pile(v,g,.42,1.49)
  // Fixed ledge, flanged column and cantilever for the linkspan ram.
  g.box(0,1.59,0,.89,.24,1.13,0x85867d)
  g.box(0,3.26,0,.39,3.1,.52,iron)
  g.box(0,1.8,0,.59,.18,.73,0x5c6464)
  g.box(-s*.32,4.84,0,1.19,.29,.57,zinc)
  g.box(-s*.32,5.01,0,1.24,.07,.62,iron)
  for(const k of [-1,1]){
    m.box(0,3.28,.268*k,.51,3.0,.044,zinc)
    m.tri([-s*.19,4.19,.19*k],[-s*.19,4.7,.19*k],[-s*.49,4.7,.19*k],iron)
    // Bolt heads on the column base, hazard strips facing both approaches.
    for(const j of [-1,1]) n.rod([.23*j,1.88,.318*k],[.23*j,1.93,.318*k],.031,steel)
    m.box(0,3.52,.302*k,.39,1.42,.033,ochre)
    for(let i=0;i<4;i++){
      const y=2.83+.325*i, z=.321*k
      n.quad([-.195,y,z],[.195,y+.17,z],[.195,y+.31,z],[-.195,y+.14,z],tar)
    }
  }
  // Land the lower bearing just inside the rail at ±5.17 m.
  const x=-s*.72
  g.rod([x,3.06,0],[x,4.76,0],.121,0x4c626a,10)
  g.rod([x,1.7,0],[x,3.13,0],.065,steel,8)
  m.rod([x,3,0],[x,3.15,0],.144,tar,10)
  m.box(x,1.69,0,.24,.29,.28,iron)
  m.rod([x,1.74,-.18],[x,1.74,.18],.076,zinc,8)
  n.rod([x,3.24,-.1],[x,4.55,-.17],.019,tar)
  n.rod([x,4.55,-.17],[0,4.58,-.19],.019,tar)
  // Cable socket at ±5.83 m from centre, level with the ferry wire ends.
  const axis=s*.11
  g.box(axis,1.25,.44,.39,.42,.16,iron)
  g.rod([axis,1.25,.47],[axis,1.25,.78],.123,ochre,10)
  m.rod([axis,1.25,.67],[axis,1.25,.76],.142,tar,10)
  g.rod([axis,1.25,.77],[axis,1.25,1.25],.033,iron)
  obstacle(v,g,.86,1.08,1.48,5.05)
}

function dolphin(v,g){
  pile(v,g,.48,2.55)
  const m=g.near(210), n=g.near(90)
  // Rubber bearing and sacrificial vertical rubbing strips facing the ship.
  g.box(-.56,.92,0,.43,2.04,.54,tar)
  g.box(-.83,.9,0,.18,2.74,1.36,iron)
  g.box(-1.02,.9,0,.23,2.67,1.28,rubber)
  for(const i of [-1,0,1]){
    m.box(-1.17,.91,i*.413,.11,2.65,.382,i===0?0x45494a:0x393d3f)
    for(const y of [.24,1.86])n.rod([-1.221,y,i*.413],[-1.235,y,i*.413],.045,tar)
  }
  obstacle(v,g.local(-.82,0,0),.84,1.36,-.47,2.27)
  g.rod([0,1.99,0],[0,2.47,0],.487,ochre,12)
  m.rod([0,2.17,0],[0,2.29,0],.493,enamel,12)
  g.rod([0,2.56,0],[0,2.86,0],.16,iron,8)
  g.rod([0,2.86,0],[0,2.94,0],.22,zinc,8)
}

function serviceWinch(v,g){
  const m=g.near(210), n=g.near(90)
  m.shadow(0,.008,0,2.44,1.57,.42)
  g.box(0,.08,0,1.94,.16,1.24,0x8b8881)
  g.box(0,.21,0,1.8,.13,1.08,iron)
  // Wire wound on the horizontal drum, with side flanges and geared motor.
  g.rod([-.47,.79,0],[.29,.79,0],.29,0x606667,14)
  for(const x of [-.47,.29]){
    g.rod([x-.041,.79,0],[x+.041,.79,0],.43,0x3b505c,14)
    const a=x<0?-.58:.4
    g.box(a,.568,0,.095,.64,.59,0x50626a)
    m.rod([a-.09,.79,0],[a+.09,.79,0],.156,zinc,10)
    m.box(a,.34,.45,.076,.19,.09,iron)
    for(const k of [-1,1]) n.tri([a,.27,k*.49],[a,.27,k*.23],[a,.82,k*.23],iron)
  }
  for(let i=0;i<9;i++){
    const x=-.399+i*.071
    n.rod([x,.79,0],[x+.038,.79,0],.295,0x838585,12)
  }
  g.rod([.44,.79,0],[.84,.79,0],.228,0x385664,10)
  n.rod([.8,.79,0],[.87,.79,0],.231,tar,10)
  m.box(.65,1.04,0,.24,.18,.26,zinc)
  m.box(-.08,.44,.45,1.27,.12,.124,ochre)
  obstacle(v,g,1.94,1.24,g.y,g.y+1.22)
}

function floodlight(v,g){
  const m=g.near(210)
  m.shadow(0,.007,0,.83,.83,.39)
  g.box(0,.12,0,.49,.24,.49,0x878783)
  g.rod([0,.24,0],[0,2,0],.11,iron,8)
  g.rod([0,2,0],[0,6.96,0],.076,zinc,8)
  g.box(0,6.94,0,1.19,.083,.095,iron)
  for(const s of [-1,1]){
    const yaw=.18+.27*s
    g.box(s*.39,6.98,.15,.44,.32,.14,iron,yaw,.56)
    m.box(s*.39+.072*Math.sin(yaw),6.935,.15+.072*Math.cos(yaw),.38,.265,.05,0xe0decf,yaw,.56)
  }
  obstacle(v,g,.36,.36,g.y,g.y+7.2)
}

export function ferrygear(v){
  const slip=v.g.local(336.7,0,152.8,Math.atan2(-.28,.96))
  for(const side of [-1,1])lift(v,slip.local(side*5.72,0,-1.25),side)
  for(const z of [5,17.4])dolphin(v,slip.local(7.7,0,z))
  serviceWinch(v,slip.local(-6.8,1.88,-8.82))
  floodlight(v,slip.local(-7.82,1.88,-10.96))
}
