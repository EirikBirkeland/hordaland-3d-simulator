import {concrete,glass,tiles} from '../../../../village/finishes.js'

// Frontages from work/bergen/bryggen.js and work/osm-5900.json
// (OpenStreetMap contributors, ODbL). The first house turns onto the square.
const north=[
  [1081.49,45828.64,9.68,24.14,-.5787,11.38,0x934638],
  [1089.54,45835.07,9.38,18.57,-.6884,11.24,0xedaf4c],
  [1095.48,45839.95,5.99,17.32,-.6869,10.62,0xad422b],
  [1101.21,45844.67,8.86,17.31,-.6885,10.85,0xab3f29],
  [1107.54,45849.87,7.53,16.09,-.6881,10.28,0xefe9dd],
  [1113.25,45854.57,7.26,16.08,-.6884,10.14,0xefe9dd]
]
const stone={layer:concrete,color:0xb69a85},ash=0x87786a,cream=0xe3d7bd
const slate=0x43464a,copper=0x58887f,dark=0x302d2a,brass=0xf3c269
const pane=glass(0x39454a)
function panel(f,x,y,z,w,h,color){
  const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2
  f.quad([a,l,z],[b,l,z],[b,t,z],[a,t,z],color,[.76,.74,1,1])
}
function windows(f,w,n,levels,trim){
  const m=f.near(340),c=f.near(90)
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5)
    for(const y of levels){
      panel(m,x,y,.04,1.48,2.08,trim)
      panel(m,x,y,.07,1.25,1.86,pane)
      panel(c,x,y,.1,.075,1.9,trim)
      panel(c,x,y+.36,.11,1.3,.08,trim)
      panel(c,x,y-1.04,.12,1.69,.11,cream)
    }
  }
}
function radisson(g,warehouse){
  north.forEach((lot,i)=>warehouse(g,lot,i+12))
  const flank=g.local(1081.49,2.43,45828.64,-.5787).local(-4.84,0,-12.07,-Math.PI/2)
  windows(flank,24,9,[5.6,9.3],cream)
  for(let i=-4;i<=4;i++)panel(flank.near(340),i*2.65,1.7,.05,2.38,2.97,pane)
  flank.near(340).box(0,3.27,.71,19,.26,1.63,slate,0,-.12)
  // Long hotel wings running inland behind the narrow shop units.
  for(const [x,z,w,d] of [[1096,45805,9.6,55],[1108,45810,8,57],[1119,45820,9.5,55],[1124,45829,9,73]]){
    const b=g.local(x,2.43,z,-.698)
    b.box(0,4.5,-d/2,w,13,d,0xa06a50)
    const top=11+w*.37
    b.tri([-w/2,11,0],[w/2,11,0],[0,top,0],0x96553f)
    for(const s of [-1,1]){
      const roof=b.finish(tiles,[0,0,4],[3,-s*2.22,0])(0x88472e)
      b.box(s*w/4,11+w*.185,-d/2,w*.622+.21,.19,d+.37,roof,0,0,-s*.637)
    }
    windows(b,w,3,[2.2,5.6,9],dark)
    if(x===1096)windows(b.local(-w/2,0,-d/2,-Math.PI/2),d,17,[2.2,5.6,9],dark)
  }
}

function clockTower(f){
  f.box(0,11.96,-3.72,7.49,28.08,7.85,stone)
  f.box(0,25.96,-3.72,8.04,.48,8.44,slate)
  const front=f.local(0,0,.205),m=front.near(340)
  windows(front,6.3,2,[7,10,13],dark)
  windows(front,5.7,3,[16.5,19.5],dark)
  for(const s of [-1,1])m.box(3.62*s,12.95,.03,.4,25.5,.36,ash)
  m.box(0,2.25,.04,2.84,4.5,.29,cream)
  panel(m,0,2,.24,2,4,dark)
  m.rod([0,4,.2],[0,4,.28],1,dark,14)
  m.box(0,5.11,.26,3.45,.24,1.12,ash)
  const dial=front.local(0,23.2,0)
  dial.rod([0,0,0],[0,0,.23],1.38,cream,20)
  dial.rod([0,0,.23],[0,0,.28],1.24,dark,20)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    dial.near(340).box(-1.03*Math.sin(a),1.03*Math.cos(a),.31,.095,.29,.08,brass,0,0,a)
  }
  for(const [x,y] of [[-.66,.34],[.78,.69]])dial.rod([0,0,.34],[x,y,.34],.073,brass,5)

  const cap=f.local(0,26.2,-3.72)
  cap.rod([0,0,0],[0,2.27,0],2.17,stone,8)
  cap.rod([0,2.14,0],[0,2.36,0],2.43,slate,12)
  for(let i=0;i<8;i++)panel(cap.local(0,0,0,(i+.5)*Math.PI/4),0,1.16,2.04,.74,1.48,dark)
  const ring=(i,j)=>{
    const a=i*Math.PI/6,b=j*Math.PI/8,r=2.4*Math.cos(b)
    return [r*Math.sin(a),2.36+2.4*Math.sin(b),r*Math.cos(a)]
  }
  for(let i=0;i<12;i++){
    for(let j=0;j<3;j++)cap.quad(ring(i,j),ring(i+1,j),ring(i+1,j+1),ring(i,j+1),copper)
    cap.tri(ring(i,3),ring(i+1,3),[0,4.76,0],copper)
  }
  cap.rod([0,4.6,0],[0,8.2,0],.058,slate,5)
}

function havnekontoret(g){
  // Follow the angled walls around Dreggsallmenningen with a shared roof.
  const plan=[[1038.8,45767.8],[1028.7,45780],[1037.9,45789.5],[1045.6,45793.1],
    [1053.5,45774.4],[1063.4,45751.3],[1052.3,45742.3]]
  const hub=[1047,24.4,45768]
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length]
    const w=Math.hypot(u-x,v-z)
    const b=g.local((x+u)/2,2.43,(z+v)/2,Math.atan2(z-v,u-x)),m=b.near(340)
    panel(b,0,7.75,0,w,19.5,stone)
    g.tri([x,19.93,z],[u,19.93,v],hub,slate)
    b.box(0,.23,.03,w,2.52,.24,ash)
    for(const [y,c] of [[1.5,ash],[5.3,cream],[14.7,copper],[17.5,slate]])b.box(0,y,.09,w+.11,.26,.44,c)
    if(i===6)continue
    windows(b,w,Math.round(w/3),[3.32,7.1,10.12,13.11,16.24],dark)
    if(i===3||i===4||i===0){
      for(const dx of i===4?[-7,6]:[0]){
        m.box(dx,18.58,-1,3,2.26,2.42,stone)
        m.tri([dx-1.66,19.71,.22],[dx+1.66,19.71,.22],[dx,21.2,.22],cream)
        panel(m,dx,18.58,.26,1.21,1.6,pane)
      }
    }
    if(i===3){
      m.box(4,2.36,.21,3.32,4.75,.51,cream)
      panel(m,4,1.94,.51,2.01,3.9,dark)
      m.rod([4,3.84,.47],[4,3.84,.54],1,dark,14)
      m.box(4,4.91,.68,3.71,.19,1.62,copper)
    }
  }
  clockTower(g.local(1029,2.43,45780.3,-.801))
}

export function hotel({g,warehouse}){
  radisson(g,warehouse)
  havnekontoret(g)
}
