import {concrete,glass} from '../../../../village/finishes.js'

const rubble={layer:concrete,color:0x9e9689},dress=0xc7bdab
const copper=0x63877d,edge=0x445c59,pane=glass(0x253036)

// Octagonal lantern and the two flared copper caps above the square hip.
function crown(f){
  const profile=[[24.7,1.72],[26,1.72],[26.1,2.22],[26.65,1.68],
    [27.5,1.23],[28.25,1.06],[28.6,1.26],[29,1.55],[29.6,1.45],
    [30.25,.82],[30.6,.87],[31.35,.48],[32.6,.2],[33,.08]]
  for(let k=0;k<8;k++){
    const p=([y,r],i)=>[Math.sin(i*Math.PI/4)*r,y,Math.cos(i*Math.PI/4)*r]
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j]
      f.quad(p(a,k),p(a,k+1),p(b,k+1),p(b,k),
        j===1?0x273f40:j===2||j===6||j===10?edge:copper)
    }
    f.rod(p(profile[0],k),p(profile[1],k),.11,copper,4)
  }
  f.rod([0,32.8,0],[0,35,0],.06,0x544633,5)
  f.rod([0,33,0],[0,33.5,0],.24,0xd1ab5d,8)
  f.tri([0,34,0],[1.28,34.65,0],[0,34.76,0],0xd1ab5d)
}

function windowBay(f,x,y,w,h){
  const panel=(u,v,z,half,rise,color)=>f.quad(
    [u-half,v,z],[u+half,v,z],[u+half,v+rise,z],[u-half,v+rise,z],color)
  panel(x,y-.16,.04,w/2+.17,h+.33,dress)
  panel(x,y,.08,w/2,h,pane)
  if(w>1){
    panel(x,y,.11,.054,h,dress)
    panel(x,y+h*.6,.12,w/2,.105,dress)
    f.near(180).box(x,y-.12,.16,w+.52,.2,.34,dress)
  }
}

// Registry point 60.39903 N, 5.31834 E. Local +Z overlooks the harbour road.
export function build({g,height}){
  const x=875,z=45674
  const f=g.near(1600).local(x,height(x,z),z,-.53)
  f.box(0,6,0,18,28,15,rubble)
  f.box(0,18.8,0,18.56,.46,15.56,dress)
  f.box(0,19.66,0,18.36,1.36,15.36,rubble)
  f.box(0,20.36,0,18.54,.16,15.54,edge)
  for(let k=0;k<4;k++){
    const side=f.local(0,0,0,k*Math.PI/2)
    const a=k%2?7.5:9,b=k%2?9:7.5
    const wall=side.near(670).local(0,0,b)
    const r=a-1.25,d=b-1.25
    side.quad([-r,20.4,d],[r,20.4,d],[1.8,25,1.8],[-1.8,25,1.8],copper,[.72,.72,1,1])
    for(let i=-4;i<=4;i++){
      wall.box(i*(a-1)/4,19.77,.195,.59,.36,.06,0x3c3934)
    }
    for(const s of [-1,1]){
      windowBay(wall,s*a*.47,14.65,1.63,2.62)
      windowBay(wall,s*a*.5,9.2,1.32,1.98)
      windowBay(wall,s*a*.55,4.3,.49,1.05)
      const near=wall.near(180)
      for(let i=0;i<23;i++){
        const width=i%2?.52:.84
        near.box(s*(a-width/2),i*.8+.38,.035,width,.755,.085,
          i%3===0?0xb5ac9e:0xaea392)
      }
    }
    windowBay(wall,0,12.1,.55,1.17)
    if(k===0)windowBay(wall,0,.1,1.79,3.08)
  }
  f.box(0,25,0,3.65,.17,3.65,edge)
  crown(f)
}
