import {concrete,glass} from '../../../../village/finishes.js'

const stone={layer:concrete,color:0x918579},trim=0xc4b6a4
const slate=0x454b52,copper=0x628e85,gold=0xe4be67
const sides=[-1,1]

function lancet(f,r,h,fill){
 function face(w,y,z,color){
  f.quad([-w,y,z],[w,y,z],[w,h,z],[-w,h,z],color)
  f.tri([-w,h,z],[w,h,z],[0,h+1.4*w,z],color)
 }
 face(r+.18,-.16,.04,trim)
 face(r,0,.08,fill)
 f.near(330).box(0,h*.53,.105,.09,h*1.08,.09,stone)
}

function hall(f,w,d,h,ridge){
 f.box(0,h/2,0,2*w,h,2*d,stone)
 for(const s of sides){
  const end=f.local(0,0,d*s,s===1?0:Math.PI)
  end.tri([-w,h,0],[w,h,0],[0,ridge,0],stone)
  end.quad([0,ridge,-d],[0,ridge,d],[w,h,d],[w,h,-d],slate)
  end.box(w,h,0,.35,.32,d*2+.25,slate)
 }
}

function belfry(f){
 f.box(0,13,0,7.6,26,7.6,stone)
 for(const y of [11,18.5,25.9])f.box(0,y,0,8,.36,8,trim)
 for(let i=0;i<4;i++){
  const side=f.local(0,0,0,i*Math.PI/2)
  const face=side.near(670).local(0,0,3.8)
  for(const s of sides){
   lancet(face.local(s*1.03,19.7,0),.73,3.75,0x232528)
   face.box(s*3.35,9.1,.14,.82,18.2,.6,stone)
  }
  side.tri([-4,26,4],[4,26,4],[0,31,4],stone)
  for(const s of sides)side.rod([4*s,26,4],[0,31,4],.19,copper,5)
  const clock=face.local(0,27, .32)
  for(let k=0;k<16;k++){
   const a=k*Math.PI/8,b=(k+1)*Math.PI/8
   const point=(r,t)=>[r*Math.cos(t),r*Math.sin(t),0]
   clock.tri([0,0,0],point(1.3,a),point(1.3,b),0x272e31)
   clock.quad(point(1.3,a),point(1.45,a),point(1.45,b),point(1.3,b),gold)
  }
  clock.rod([-.66,.43,.04],[0,0,.04],.09,gold,4)
  clock.rod([0,0,.04],[.86,.55,.04],.08,gold,4)
  // Fold the square tower corners into the eight facets of the spire.
  side.tri([-4,26,4],[0,31,4],[0,30,0],copper)
  side.tri([0,31,4],[4,26,4],[0,30,0],copper)
 }
 const ring=i=>[4.15*Math.cos(i*Math.PI/4),26,4.15*Math.sin(i*Math.PI/4)]
 for(let i=0;i<8;i++)f.tri(ring(i+1),ring(i),[0,46,0],copper)
 f.rod([0,45.5,0],[0,48,0],.11,gold)
 f.rod([-.68,47.3,0],[.68,47.3,0],.1,gold)
 const front=f.near(670).local(0,0,3.8)
 lancet(front.local(0,.1,0),1.65,3.65,0x523628)
 for(let i=-1;i<=1;i++)lancet(front.local(i*1.4,12.25,0),.46,3.7,glass(0x37434b))
}

export function build({g,height}){
 // Local +Z looks west over Kirkegaten towards the waterfront.
 const x=1264,z=44965
 const f=g.near(1600).local(x,height(x,z)+.65,z,-Math.PI/2)
 const yard=f.near(670)
 yard.box(0,-4,0,24,7.9,45,0x79756c)
 yard.box(0,-.04,0,23.6,.08,44.6,0x788257)
 yard.box(0,.02,20,6,.06,4.9,trim)
 for(const s of sides)yard.box(s*11.7,.26,0,.45,.55,44,stone)
 hall(f.local(0,0,1),8.6,13,10.6,19)
 hall(f.local(0,0,-16),5.7,5,9,15)
 for(const s of sides){
  hall(f.local(s*6,0,-14.8),2.6,2.7,5,7.5)
  const wall=yard.local(s*8.6,0,1,s*Math.PI/2)
  for(let i=-2;i<=2;i++){
   lancet(wall.local(i*5.2,2.2,0),1.17,5.5,glass(0x394550))
  }
  for(let i=0;i<=5;i++){
   const u=i*5.2-13
   wall.box(u,4.9,.24,.84,9.8,1,stone)
   wall.box(u,9.8,.24,.96,.3,1.2,trim)
  }
  lancet(yard.local(s*5.7,2,14),.91,5.2,glass(0x394550))
 }
 belfry(f.local(0,0,14.5))
}
