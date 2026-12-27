// Fjon-M, local -Z towards the slip. Double-ended, driven by two shore wires.
// Moulded beam 11 m. Keep the machinery envelope within a 13 m overall beam.
const navy=0x1e5281, shade=0x143859, steel=0x7c898e, alloy=0xb6bfc0
const tread=0x282f34, rubber=0x161e22, white=0xe1e4dc
const signs=[-1,1]

function shell(b){
  // Horizontal sections [height, half beam, half length, paint up to next section].
  // The immersed ends rake sharply to allow the pontoon to approach the slip.
  const sections=[
    [-1,4.78,13.42,0x593f39],[-.94,5.04,14.12,0x67473e],
    [-.80,5.29,14.84,0x744d41],[-.63,5.43,15.39,0x795042],
    [-.43,5.5,15.87,0x825548],[-.25,5.5,16.2,0x754d43],
    [-.13,5.5,16.36,0x473f39],[0,5.5,16.5,0x354042],
    [.083,5.5,16.58,0x273840],[.16,5.5,16.65,0x214366],
    [.26,5.5,16.73,navy],[.59,5.5,16.97,0x1d507d],
    [1.23,5.5,17.4,shade],[1.46,5.5,17.5,0x2b5b7f],
    [1.55,5.5,17.5]
  ]
  const rings=sections.map(([y,x,z])=>[
    [.65-x,y,z],[x-.65,y,z],[x,y,z-1.1],[x,y,1.1-z],
    [x-.65,y,-z],[.65-x,y,-z],[-x,y,1.1-z],[-x,y,z-1.1]
  ])
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    b.tri([0,-1,0],rings[0][j],rings[0][i],0x533d37)
    for(let k=1;k<rings.length;k++){
      const a=rings[k-1],c=rings[k]
      b.quad(a[i],a[j],c[j],c[i],sections[k-1][3])
    }
  }

  // Non-slip grey plating with darker wheel tracks and steel margins.
  const strip=[-5.5,-5.31,-4.85,-3.82,-3.38,-2.31,-1.71,-.64,0,.64,1.71,2.31,3.38,3.82,4.85,5.31,5.5]
  const plating=[0x889195,0x868f94,0x879094,0x899194,0x858f93]
  const margin=x=>17.5-Math.max(0,Math.abs(x)-4.85)*1.1/.65
  for(let i=1;i<strip.length;i++){
    const a=strip[i-1],d=strip[i],x=Math.abs((a+d)/2)
    const zs=[null,-15.8,-11.24,-6.9,-2.4,2.5,6.9,11.24,15.8,null]
    for(let j=1;j<zs.length;j++){
      const p=(u,k)=>[u,1.55,zs[k]??(k?margin(u):-margin(u))]
      const col=x>5.3?0x3d4a52:x>4.84?0x65747b:x>3.8?0x727e84:
        (x>1.7&&x<2.31?0x79858b:plating[(i*3+j)%5])
      b.quad(p(a,j),p(d,j),p(d,j-1),p(a,j-1),col)
    }
  }
}

// The sheaves at each end feed the cable to a casing amidships. The straight run
// inside the shields meets each external wire at [±5.83, .91, ±16.23].
function fairlead(b,s,t){
  const z=16*t, x=5.83*s
  b.box([s*5.85,1.258,z],[.82,.085,.64],shade)
  b.box([s*5.86,.56,z],[.84,.096,.64],navy)
  b.box([s*6.1,.91,z],[.055,.62,.46],navy)
  b.box([s*5.56,.91,z],[.075,.62,.46],shade)
  for(const sign of signs){
    const y=.91+sign*.152
    // Waisted guide roller, polished running surface and outer cheek bearing.
    b.rod([x-.255,y,z],[x+.255,y,z],.131,steel,12)
    for(const u of signs){
      b.rod([x+u*.065,y,z],[x+u*.16,y,z],.131,tread,12,.149)
    }
    b.rod([s*6.12,y,z],[s*6.17,y,z],.101,0x38474d,10)
    b.rod([s*6.17,y,z],[s*6.204,y,z],.057,alloy,6)
    b.box([s*5.91,1.32,z+sign*.252],[.74,.05,.054],0xcbac5f)
  }
  b.tri([s*5.47,.13,z-.27*t],[s*5.47,.54,z-.27*t],[s*6.16,.54,z-.27*t],shade)
}

// Simple painted block lettering on the outboard machinery covers.
function nameplate(b,s){
  // Letter coordinates in a 4 x 6 grid. The port side reads bow to stern.
  const glyphs=[
    [[0,0,0,6],[0,6,4,6],[0,3.3,3.2,3.3]],
    [[1,6,4,6],[3.3,6,3.3,1],[3.3,1,2.3,0],[2.3,0,.9,0],[.9,0,0,1],[0,1,0,1.6]],
    [[0,1,0,5],[0,5,1,6],[1,6,3,6],[3,6,4,5],[4,5,4,1],[4,1,3,0],[3,0,1,0],[1,0,0,1]],
    [[0,0,0,6],[0,6,4,0],[4,0,4,6]],
    [[.6,2.7,3.4,2.7]],
    [[0,0,0,6],[0,6,2,2.6],[2,2.6,4,6],[4,6,4,0]]
  ]
  glyphs.forEach((strokes,index)=>{
    const p=(u,v)=>[6.475*s,.692+.072*v,s*(17-6*index-u)*.072]
    for(const [a,c,d,e] of strokes){
      const f=.4/Math.hypot(d-a,e-c),u=(d-a)*f,v=(e-c)*f
      b.quad(p(a-u-v,c-v+u),p(a-u+v,c-v-u),p(d+u+v,e+v-u),p(d+u-v,e+v+u),white)
    }
  })
}

function cableDrive(b,s){
  b.rod([5.83*s,.91,-16.23],[5.83*s,.91,16.23],.021,0x625e54,8)
  // Blue weatherproof cover with a projecting lip and seam across its base.
  b.box([5.95*s,.884,0],[.96,1.064,5.64],shade)
  b.box([6.437*s,.911,0],[.054,.866,5.59],navy)
  b.box([5.985*s,1.423,0],[1.02,.096,5.77],0x36648b)
  b.box([5.965*s,.38,0],[1.0,.11,5.69],0x192d3e)
  nameplate(b,s)
  for(const t of signs){
    const z=t*2.05
    b.box([6.469*s,.89,z],[.021,.639,.735],shade)
    b.box([6.484*s,.89,z],[.012,.578,.679],0x2f5b7b)
    for(let i=0;i<5;i++)b.box([6.488*s,.746+i*.076,z],[.012,.036,.493],0x183a52,[0,0,s*.35])
    b.box([5.83*s,.91,2.834*t],[.31,.356,.05],rubber)
    b.box([5.83*s,.91,2.87*t],[.14,.159,.025],steel)
    fairlead(b,s,t)
    // Cantilevered shelves, wire shields and welded triangular knees.
    b.box([5.887*s,1.395,9.566*t],[.82,.112,13.36],navy)
    b.box([6.268*s,1.31,9.566*t],[.102,.09,13.36],shade)
    b.box([5.772*s,.499,9.27*t],[.595,.079,12.89],shade)
    for(let j=0;j<5;j++){
      const zp=t*(3.63+2.674*j)
      b.tri([5.45*s,.10,zp],[5.45*s,.48,zp],[6.064*s,.48,zp],shade)
      b.box([6.148*s,.89,zp],[.096,.86,.11],navy)
      b.box([6.146*s,.509,zp],[.326,.105,.13],0x234768)
      b.box([6.155*s,1.296,zp],[.235,.123,.127],0x264f71)
    }
    // Superimposed rubber on steel rubbing bars.
    b.box([6.178*s,.635,9.31*t],[.16,.181,12.78],0x1f2a30)
    b.rod([6.257*s,.635,2.91*t],[6.257*s,.635,15.71*t],.086,tread,8)
    b.box([6.246*s,1.29,9.29*t],[.178,.129,12.795],rubber)
    for(let i=0;i<7;i++){
      const zp=t*(3.8+i*1.81)
      b.box([6.344*s,1.296,zp],[.034,.146,1.748],i%3===0?0x30373b:0x282f32)
    }
  }
}

function sternAndBow(b,t){
  // Reinforced transom and tapered, rubber-faced landing pads either side of the flap.
  b.box([0,1.36,17.458*t],[9.67,.238,.12],shade)
  b.box([0,1.472,17.48*t],[9.67,.048,.088],steel)
  for(const s of signs){
    const x=s*4.247
    b.box([x,.938,t*17.23],[.913,.999,.22],shade,[.556*t,0,0])
    for(const offset of [-.28,0,.28]){
      b.box([x+offset,.897,t*17.328],[.236,.94,.113],rubber,[.556*t,0,0])
    }
    b.box([x,1.407,t*17.548],[.892,.077,.079],0xd6b762)
  }
}

// Under the pontoon, broad plate joints, zinc bars and screened cooling intakes.
function bottom(b,s){
  for(const x of [1.56,3.21,4.43]){
    b.box([x*s,-1.006,0],[.042,.017,26.63],0x423a36)
  }
  for(let k=-3;k<=3;k++){
    b.box([s*2.373,-1.005,k*3.88],[4.738,.013,.036],0x473a35)
    const z=k*3.87+.17
    b.box([s*5.499,-.304,z],[.071,.099,.615],0x45423b)
    b.box([s*5.548,-.304,z],[.044,.083,.457],0x888883)
    b.box([s*4.06,-1.017,z],[.127,.044,.678],0x352f2c)
    b.box([s*4.06,-1.055,z],[.10,.068,.50],0x8a8375)
  }
  const x=s*2.35,z=5.33*s
  b.box([x,-1.014,z],[.813,.042,1.108],0x443834)
  b.box([x,-1.043,z],[.686,.022,.975],0x201f1e)
  for(let k=-5;k<=5;k++)b.box([x,-1.07,z+k*.083],[.688,.039,.034],0x6f5d51)
  b.box([x,-1.092,z],[.045,.025,.96],0x68574d)
  for(const t of signs){
    // Draught graduations on the last full-width panel before the chine.
    for(let i=-3;i<=6;i++){
      const w=i%5===0?.232:.115
      b.box([s*5.504,i*.1+.024,t*(14.42+w/2)],[.013,.032,w],0xcccebe)
    }
  }
}

export function ferryhull(b){
  shell(b)
  for(const s of signs){
    cableDrive(b,s)
    sternAndBow(b,s)
    bottom(b,s)
  }
}
