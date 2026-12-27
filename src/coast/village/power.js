// OSM BKK minor lines. The pole forms and sag are illustrative. At the
// marked crossing the lowest of all three wires stays above 19 m MSL.
const iron=0x777e7b, cable=0x383e40, glass=0x587270
const phases=[-1.25,0,1.25]

function timber(g,ground,top,tint){
  // A tapered shaft with a darker treated butt. Use shared facets rather
  // than many short cylinders so the grain follows the length of the pole.
  const ring=(h,r)=>Array.from({length:8},(_,i)=>[r*Math.cos(i*Math.PI/4),h,r*Math.sin(i*Math.PI/4)])
  const foot=ring(ground-.55,.163),mid=ring(ground+.55,.158),tip=ring(top,.105)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    g.quad(foot[i],mid[i],mid[j],foot[j],0x50483b)
    g.quad(mid[i],tip[i],tip[j],mid[j],i%3?tint:0x716455)
  }
  const near=g.near(90)
  near.rod([0,top-.03,0],[0,top+.01,0],.116,iron,8)
  near.rod([0,ground+1.62,0],[0,ground+1.72,0],.158,0x80776b,8)
  // Enamel warning plaque, with triangular border and lightning flash.
  const y=ground+2.12
  near.box(0,y,.162,.226,.224,.013,0xd0c9b3)
  near.tri([-.107,y-.084,.17],[.107,y-.084,.17],[0,y+.1,.17],0x272826)
  near.tri([-.084,y-.072,.172],[.084,y-.072,.172],[0,y+.075,.172],0xe4bb48)
  near.tri([.011,y+.046,.174],[-.032,y-.028,.174],[0,y-.012,.174],0x252622)
  near.tri([-.017,y-.008,.175],[.019,y-.056,.175],[.01,y,.175],0x252622)
}

function mast(v,p){
  const {x,z,y,yaw,pair,end}=p, g=v.g.local(x,y,z,yaw),near=g.near(90)
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const u of pair?[-.91,.91]:[0]){
    const px=x+c*u,pz=z-s*u,base=v.height(px,pz)
    timber(g.local(u,0,0),base-y,-.44,x>0?0x786656:0x827664)
    v.ctx.blocks.push({x:px,z:pz,w:.31,d:.31,yaw,bottom:base-.5,top:y-.44})
  }
  g.box(0,-.48,0,3.08,.16,.15,iron)
  for(const side of [-1,1]){
    const a=pair ? .91*side : 0
    g.rod([a,-1.62,.08],[side*1.27,-.5,.08],.035,0x677171,4)
    if(pair)g.rod([a,-1.1,.1],[-a,-4.58,.1],.041,0x777975,4)
  }
  for(const u of phases){
    g.rod([u,-.4,0],[u,0,0],.06,glass,6)
    for(const dy of [-.27,-.19,-.11])near.rod([u,dy,0],[u,dy+.033,0],.103,0x829c97)
    near.box(u,-.025,0,.086,.078,.151,iron)
    if(end){
      // Sealed drops at the land cable transition. A galvanized guard
      // covers the bottom section at the foot of the pole.
      const off=u*.063
      g.rod([u,0,0],[u,-.83,.18],.023,cable)
      g.rod([u,-.83,.18],[off,-1.8,.19],.023,cable)
      g.rod([off,-1.8,.19],[off,p.base-y+2.55,.19],.023,cable)
      near.rod([u,-.62,.135],[u,-.79,.17],.048,0x454c4f)
    }
  }
  if(end)g.box(0,p.base-y+1.12,.19,.25,3.02,.114,iron)
}

// Use a continuous triangular profile along each parabolic span. This avoids
// end caps and pinholes at joints, with only six triangles per segment.
function span(g,a,b,sag){
  const steps=Math.max(5,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/8))
  for(const u of phases){
    let previous
    for(let i=0;i<=steps;i++){
      const t=i/steps, k=1-t, y=k*a.y+t*b.y-4*t*k*sag
      const c=k*Math.cos(a.yaw)+t*Math.cos(b.yaw)
      const s=k*Math.sin(a.yaw)+t*Math.sin(b.yaw)
      const x=k*a.x+t*b.x+u*c,z=k*a.z+t*b.z-u*s
      const ring=[[x,y+.017,z],[x+.015*c,y-.009,z-.015*s],[x-.015*c,y-.009,z+.015*s]]
      if(previous)for(let j=0;j<3;j++){
        const m=(j+1)%3
        g.quad(previous[j],previous[m],ring[m],ring[j],cable)
      }
      previous=ring
    }
  }
}

export function power(v){
  const points=id=>v.source[id].points
  // Stop at the junction west of the playable area. The next mapped
  // support lies outside the high-resolution elevation field.
  const main=[...points(126).slice(-3),...points(124).slice(1),...points(125).slice(1)]
  const branch=points(123)
  const junction=main.findIndex(([x,z])=>x===branch[0][0]&&z===branch[0][1])
  const build=(line,primary)=>{
    const poles=line.map(([x,z],i)=>{
      const [ax,az]=line[Math.max(0,i-1)],[bx,bz]=line[Math.min(i+1,line.length-1)]
      const base=v.height(x,z)
      const pair=primary&&i>=main.length-4&&i<=main.length-3
      return {x,z,base,yaw:Math.atan2(bx-ax,bz-az),pair,end:i===line.length-1,
        y:pair?Math.max(base+12.8,23.9):base+11.5}
    })
    for(let i=1;i<poles.length;i++){
      const a=poles[i-1],b=poles[i],length=Math.hypot(b.x-a.x,b.z-a.z)
      b.sag=Math.min(4.45,.00018*length*length+.18)
      // Clear the sampled terrain on uneven ridges. Lifting a shared mast
      // can only improve clearance on the preceding span.
      let lift=0
      for(let n=1;n<24;n++){
        const t=n/24,k=1-t, floor=v.height(a.x*k+b.x*t,a.z*k+b.z*t)
        lift=Math.max(lift,floor+6.5-a.y*k-b.y*t+4*t*k*b.sag)
      }
      a.y+=lift
      b.y+=lift
    }
    return poles
  }
  const spine=build(main,true),spur=build(branch,false)
  if(junction>=0)spur[0]=spine[junction]
  for(const line of [spine,spur]){
    line.forEach((p,i)=>{
      if(i||line===spine||junction<0)mast(v,p)
      if(i)span(v.g,line[i-1],p,p.sag)
    })
  }
}
