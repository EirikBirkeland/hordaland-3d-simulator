// Local +z runs from the shore to the pier head. The eastern berth takes a
// small fishing boat. The ladder clears the boat at the seaward end.
const steel=0x94a09e, salt=0xb8c1bc, iron=0x3b4141

// Sweep a section around the horizontal axle. Separate tread and sidewall
// faces on the fenders keep the opening and the worn inner lip in silhouette.
function loop(g,n,section,paint){
  function slice(i){
    const t=(i-.5)*2*Math.PI/n
    return section.map(([x,r])=>[x,r*Math.cos(t),r*Math.sin(t)])
  }
  let a=slice(0)
  for(let i=0;i<n;i++){
    const b=slice(i+1)
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      g.quad(a[j],b[j],b[k],a[k],paint(i,j))
    }
    a=b
  }
}

function tyre(pier,z,y,scale){
  const g=pier.local(2.59,y,z)
  const sidewall=[[.055,.337],[.08,.312],[.086,.23],[.069,.197],
    [-.065,.197],[-.087,.23],[-.08,.31],[-.055,.337]]
  const rubber=[0x383938,0x2d3030,0x383939,0x1c2020,0x282b2b,0x242627,0x2e3030,0x222525]
  loop(g,18,sidewall.map(([x,r])=>[x,r*scale]),(_,j)=>rubber[j])
  // A pair of closed lashings through the bore, back to the rubbing timber.
  const detail=pier.near(90)
  for(const s of [-1,1]){
    const a=[2.54,-.265,z+.205*s]
    const b=[2.679,y+.287*scale,z+.156*s]
    const c=[2.679,y+.158*scale,z+.091*s]
    const d=[2.509,c[1],c[2]]
    detail.rod(a,b,.012,0x766c56,5)
    detail.rod(b,c,.012,0x948772,5)
    detail.rod(c,d,.012,0x706852,5)
    detail.rod(d,a,.012,0x605743,5)
    detail.rod([2.48,a[1],a[2]],a,.026,0x695544)
  }
}

function mooring(pier,x,z,cleat){
  const g=pier.local(x,0,z)
  g.shadow(.035,.004,-.027,.51,.62,.44)
  g.box(0,.019,0,.274,.038,.372,0x514840)
  if(cleat){
    // A low, straight twin-pedestal mooring bar.
    for(const k of [-.103,.103])g.rod([0,.036,k],[0,.14,k],.042,steel,8)
    g.rod([0,.135,-.237],[0,.135,.237],.041,salt,8)
  }else{
    g.rod([0,.037,0],[0,.26,0],.097,iron,12)
    g.rod([0,.223,0],[0,.25,0],.123,0x242c2c,10)
    g.rod([0,.25,0],[0,.31,0],.16,0xb18742,12)
  }
  const detail=g.near(90)
  for(const dx of [-.103,.103])for(const dz of [-.149,.149]){
    detail.rod([dx,.037,dz],[dx,.056,dz],.019,0x877969)
  }
}

function ladder(pier){
  const g=pier.local(2.69,0,30.7,Math.PI)
  for(const side of [-.27,.27]){
    g.rod([0,-2.32,side],[0,-1.09,side],.031,0x536461,8)
    g.rod([0,-1.09,side],[0,.08,side],.031,steel,8)
    g.rod([0,.08,side],[0,.87,side],.032,0xd5a53d,8)
    g.rod([0,.87,side],[0,.9,side],.033,0x414543,8)
    g.box(.181,.018,side,.418,.036,.104,steel)
    g.box(.33,.04,side,.037,.019,.038,iron)
    // The concrete wall sits 21 cm behind the overhanging edge of the slab.
    for(const y of [-.64,-1.82]){
      g.box(.2,y,side,.41,.062,.055,0x687672)
      g.box(.394,y,side,.022,.161,.103,0x58615a)
    }
  }
  for(let i=0;i<8;i++){
    const y=-.13-i*.296
    g.box(0,y,0,.072,.031,.55,i<4?salt:0x697674)
  }
}

function lifebuoy(pier){
  const g=pier.local(-2.17,0,22.5)
  g.shadow(.05,.005,-.05,.41,.48,.39)
  g.box(0,.021,0,.218,.042,.244,0x606965)
  g.box(0,.738,0,.082,1.438,.082,steel)
  g.box(0,1.464,0,.091,.026,.091,iron)
  g.box(.05,1.032,0,.035,.08,.704,0x667270)
  const ring=g.local(.143,1.032,0)
  const profile=Array.from({length:8},(_,i)=>[
    .077*Math.sin(i*Math.PI/4),.303+.077*Math.cos(i*Math.PI/4)
  ])
  loop(ring,32,profile,i=>i%8===0?0xeee9d9:0xde531f)
  // Four lengths of slack grab line secured under the reflective bands.
  const detail=ring.near(90)
  const point=i=>{
    const t=i*Math.PI/12, r=.373+.064*Math.abs(Math.sin(t*2))
    return [0,r*Math.cos(t),r*Math.sin(t)]
  }
  for(let i=0;i<24;i++)detail.rod(point(i),point(i+1),.008,0xddd7bc,4)
}

export function dockgear(v){
  const yaw=Math.atan2(-6,32)
  const pier=v.g.local(60,1.25,-461,yaw).near(210)
  tyre(pier,20,-.68,.97)
  tyre(pier,24,-.74,1.02)
  tyre(pier,28,-.704,1)
  for(const x of [-2.17,2.17]){
    mooring(pier,x,17,true)
    mooring(pier,x,20,false)
    mooring(pier,x,32,false)
  }
  mooring(pier,2.17,12,true)
  mooring(pier,2.17,29,false)
  ladder(pier)
  lifebuoy(pier)
  // Only the lifebuoy stand projects into the walking space above shin level.
  const c=Math.cos(yaw),s=Math.sin(yaw)
  v.ctx.blocks.push({x:60-2.1*c+22.5*s,z:-461+2.1*s+22.5*c,
    w:.32,d:.85,yaw,bottom:1.25,top:2.73})
}
