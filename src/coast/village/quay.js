// Former landing at Nesjane. The long axis points out from the abutment.
// Local zero in Y is the dry top of the poured slab, 1.25 m above sea level.
const length=Math.hypot(6,32),yaw=Math.atan2(-6,32),c=32/length,s=-6/length
const dry=[0xaaa89d,0xa4a397,0xa7a59b,0xaaa89f,0xa5a598,0xa2a29b,0xa9a79b,0xa6a69e]
const timber=[0x645345,0x735e4c,0x79644f,0x665849,0x716151]
const block=[0x706f64,0x7d7a6e,0x777668,0x777467,0x73736c,0x77766a]

function approaches(v,g){
  // A short concrete apron laps the final metre of the gravel spur.
  const landing=v.roads?.find(r=>r.id===127)?.ys?.at(-1)??1.43
  const rise=Math.max(.20,landing-1.25+.014)
  const ramp=3.25,run=4.35
  const profile=z=>rise*Math.min(1,Math.max(0,-z/ramp))
  const section=z=>[[-2.25,profile(z),z],[2.25,profile(z),z],[2.25,-1.7,z],[-2.25,-1.7,z]]
  let back=section(-run)
  for(const station of [-ramp,0]){
    const front=section(station)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      g.quad(back[j],front[j],front[k],back[k],j===0?0x96958b:0x716f68)
    }
    back=front
  }
  g.quad(...section(-run),0x716f68)
  v.ctx.decks.push({x:60-s*run/2,z:-461-c*run/2,w:4.5,d:run,yaw,y:1.25,thickness:1.7,
    height:(x,z)=>1.25+profile((x-60)*s+(z+461)*c)})
}

// Continuous caisson. The splash zone darkens below the drip edge, then
// greens above the water. Vary the upper edge of the band along each wall.
function seaWall(frame,width,panels,rng){
  const close=frame.near(90)
  let wet=-.80,algae=-1.08
  for(let i=0;i<panels;i++){
    const x=width*(i/panels-.5),u=x+width/panels
    const a=-.72-.20*rng(),b=-1.02-.095*rng()
    const strip=(topL,topR,lowL,lowR,color)=>{
      frame.quad([x,topL,0],[x,lowL,0],[u,lowR,0],[u,topR,0],color)
    }
    strip(-.33,-.33,-.54,-.54,0x504e43)
    strip(-.54,-.54,wet,a,block[i%block.length])
    strip(wet,a,algae,b,0x555749)
    strip(algae,b,-1.68,-1.68,0x373d31)
    strip(-1.68,-1.68,-3.75,-3.75,0x46483f)
    if(i)close.quad([x-.011,-.45,.004],[x-.011,-1.61,.004],[x+.011,-1.61,.004],
      [x+.011,-.45,.004],0x3e403a)
    for(let j=0;j<5;j++){
      const f=(j+rng()*.4)/5,left=x+(u-x)*f
      const y=wet+(a-wet)*f-.02
      close.tri([left,y,.007],[left+.07,y-.08-rng()*.17,.007],
        [left+.045+rng()*.26,y,.007],j%2?0x47493c:0x595d46)
    }
    wet=a
    algae=b
  }
}

// Timber rubbing strakes with scarf gaps, fastener heads and oxide tracks.
function strakes(frame,width,count,rng){
  const d=width/count,close=frame.near(90)
  for(let i=0;i<count;i++){
    const x=(i+.5)*d-width/2
    frame.box(x,-.302,-.03,d-.018,.222,.11,timber[i%timber.length])
    for(const f of [-.45,0,.45]){
      const u=x+f*d
      close.rod([u,-.295,.024],[u,-.295,.045],.031,0x403e36,6)
      close.tri([u-.026,-.30,.026],[u+.013,-.36-rng()*.05,.026],[u+.021,-.30,.026],0x503e2e)
    }
    for(let j=0;j<4;j++){
      const left=x+d*(rng()*.66-.45),h=-.215-rng()*.17
      close.tri([left,h,.028],[left+.06,h-.009,.028],
        [left+.23+rng()*.56,h+.001,.028],0x483d31)
    }
  }
}

function surface(g,rng){
  const detail=g.near(90)
  const slab=length/8
  // Each pour has a shallow chamfer flanking its sealed expansion joint.
  for(let i=0;i<8;i++){
    const z=i*slab,end=z+slab
    const top=(x0,x1,y0,y1,color)=>g.quad([-2.46,y0,x0],[-2.46,y1,x1],[2.46,y1,x1],[2.46,y0,x0],color)
    top(z,z+.011,-.012,-.012,0x474842)
    top(z+.011,z+.032,-.012,0,0x98968d)
    const face=(a,b,color)=>g.quad([a,0,z+.032],[a,0,end-.021],[b,0,end-.021],[b,0,z+.032],color)
    face(-2.46,-2.23,0x9d9b90)
    face(-2.23,2.23,dry[i])
    face(2.23,2.46,0x9d9b90)
    top(end-.021,end,0,-.012,0x858379)
    for(const side of [-1,1]){
      const x=2.46*side
      g.quad([x,0,z],[x,0,end],[side*2.5,-.04,end],[side*2.5,-.04,z],0x939082)
      g.quad([side*2.5,-.04,z],[side*2.5,-.04,end],
        [side*2.5,-.177,end],[side*2.5,-.177,z],0x8b887e)
      // Incidental spalling and cracks trailing in from the slab edge.
      let u=x,p=z+.4+rng()*(slab-.95)
      for(let j=0;j<6;j++){
        const t=u-side*(.035+.22*rng()),q=p+(rng()-.48)*.12
        const w=.012-j*.0017
        detail.quad([u,.003,p-w],[u,.003,p+w],[t,.003,q+w],[t,.003,q-w],0x757367)
        p=q
        u=t
      }
      // Aggregate and tiny shell chips on the rougher outer lanes.
      for(let j=0;j<32;j++){
        const a=side*(2.42-2.25*rng()**2),b=z+.07+rng()*(slab-.14),r=.006+.016*rng()
        detail.tri([a-r,.002,b],[a+r,.002,b+r],[a+.4*r,.002,b-r],j%3?0x868478:0xc3c2b6)
      }
    }
  }
  // Recessed steel inspection covers clear of the mooring equipment.
  for(const z of [6.4,18.9,26.9]){
    const x=1.59
    detail.box(x,-.012,z,.38,.033,.53,0x57564e)
    detail.box(x,-.009,z,.32,.029,.47,0x282c29)
    for(let i=-5;i<=5;i++)detail.box(x,.005,z+.041*i,.32,.012,.018,0x787971)
    for(const sign of [-1,1])detail.box(x+sign*.065,.005,z,.012,.01,.47,0x676a64)
  }
}

export function quay(v){
  const g=v.g.local(60,1.25,-461,yaw)
  let seed=887
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  approaches(v,g)
  // The cap overhangs the caisson, shading the upper face of the wall.
  g.box(0,-.305,length/2,4.88,.262,length,0x787567)
  for(const side of [-1,1]){
    const face=g.local(2.50*side,0,length/2,side*Math.PI/2)
    strakes(face,length,8,rng)
    seaWall(face.local(0,0,-.21),length-.42,16,rng)
  }
  strakes(g.local(0,0,length),4.84,1,rng)
  for(const z of [.045,length-.045])g.box(0,-.094,z,4.99,.163,.09,0x878478)
  seaWall(g.local(0,0,length-.21),4.58,3,rng)
  seaWall(g.local(0,0,.21,Math.PI),4.58,3,rng)
  surface(g,rng)
  v.ctx.decks.push({x:57,z:-445,y:1.25,w:5,d:length,yaw,thickness:3.75})
}
