import {concrete} from '../../../village/finishes.js'

const cast=color=>({layer:concrete,color})
const iron=0x444c4c,zinc=0x939ea1,brass=0xd6a238,rubber=0x292f32
const grade=.101,pitch=Math.atan(grade),stretch=Math.hypot(1,grade)
const top=v=>-grade*v

// Mjåneset has a fixed concrete Ro-Ro slip, recorded as 22 m by the
// county. The approach bearing and sill height follow road 632. Its
// short existing bridge ends at v=0. The far end runs under the tide.
function slip(g){
 const material=g.finish(concrete,[2.9,0,0],[0,0,3.2])
 const cuts=[-4.5,-2.84,-1.19,-.84,-.52,.52,.84,1.19,2.84,4.5]
 const wear=[.93,.87,1,.81,.95,.96,.8,1,.87,.93]
 const wet=z=>1-.59*Math.max(0,Math.min(1,(z-12)/7))
 const row=(a,b,da,db,tint)=>{
  const point=(i,v,d)=>[cuts[i],top(v)+d,v]
  for(let i=0;i<cuts.length-1;i++){
   const j=i+1,shoulder=i===0||i===8
   const shade=(k,z)=>wear[k]*wet(z)*(shoulder?1:tint)
   const left=shoulder||i===1,right=shoulder||j===8
   g.quad(point(i,a,left?0:da),point(i,b,left?0:db),
    point(j,b,right?0:db),point(j,a,right?0:da),
    material(shoulder?0xb2b0a7:0xaba9a2),
    [shade(i,a),shade(i,b),shade(j,b),shade(j,a)])
  }
 }
 // Recess transverse traction grooves into the cast surface. Fade them
 // out across the drainage margins, leaving smooth service ledges.
 for(let i=0;i<88;i++){
  const v=i*.25
  row(v,v+.205,0,0,1)
  row(v+.205,v+.226,0,-.009,.68)
  row(v+.226,v+.25,-.009,0,.95)
 }
 const wall=cast(0x848581),tide=cast(0x545c53)
 for(const s of [-1,1]){
  const x=4.5*s
  for(let i=0;i<11;i++){
   const a=2*i,b=a+2
   // Continuous foundation sunk into the local seabed. The wet strip
   // stays level while the formwork courses follow the slope.
   const edge=v=>[x,top(v),v]
   const mark=v=>[x,Math.min(-1.78,top(v)-.06),v]
   g.quad(edge(a),edge(b),mark(b),mark(a),wall,[1,1,.64,.64])
   g.quad(mark(a),mark(b),[x,-4,b],[x,-4,a],tide)
   const n=g.near(80)
   for(const v of [a+.31,b-.31])for(const d of [.16,.52]){
    const y=top(v)-d
    n.rod([x-.01*s,y,v],[x+.007*s,y,v],.029,iron,8)
   }
  }
 }
 for(const v of [0,22]){
  g.quad([-4.5,top(v),v],[4.5,top(v),v],[4.5,-4,v],[-4.5,-4,v],v?tide:wall)
 }
}

// Bridge rails line up at ±3.13. Leave the opening beside the shore
// power platform and return both rails before the ferry's loading area.
function railing(g,s){
 const x=3.13*s,start=s===1?1.64:0,end=10.3
 const mid=g.near(180),fine=g.near(80)
 const curb=(a,b)=>{
  const z=(a+b)/2
  g.box(x,top(z)+.062,z,.55,.17,(b-a)*stretch,cast(0xb8b6ab),0,pitch)
 }
 curb(start,end+.21)
 if(s===1){
  curb(0,.3)
  // A level threshold also covers the existing abutment wing.
  g.box(3.67,-.101,.976,1.65,.122,1.36,cast(0x9e9e96))
  for(let i=0;i<11;i++)fine.box(2.91,-.036,.4+i*.115,.109,.009,.042,iron)
 }
 for(const h of [.33,.66,1.11]){
  const a=s===1?start+.12:0
  g.rod([x,top(a)+h,a],[x,top(end)+h,end],h>1?.054:.033,h>1?0xa6b1b2:zinc,8)
 }
 const first=start+.12,count=s===1?5:6
 for(let i=0;i<=count;i++){
  const v=first+(end-first)*i/count,y=top(v)
  g.rod([x,y+.14,v],[x,y+1.11,v],.048,zinc,8)
  mid.box(x,y+.163,v,.214,.044,.22,iron,0,pitch)
  if(i===count||i===0&&s===1){
   mid.box(x,y+.9,v,.141,.195,.112,rubber)
   fine.box(x,y+.9,v-.058,.081,.133,.014,0xe2daba)
  }
  for(const u of [-.072,.072])for(const w of [-.07,.07])
   fine.rod([x+u,y+.17,v+w],[x+u,y+.207,v+w],.016,zinc)
 }
 // Low, interrupted wheel curb along the tidal part of the slip.
 for(let i=0;i<4;i++){
  const a=10.61+i*1.74,b=a+1.65,v=(a+b)/2
  curb(a,b)
  mid.box(s*2.946,top(v)+.15,v,.126,.016,1.62*stretch,i===3?0x968045:brass,0,pitch)
 }
}

// Twin steel ropes are attached to the ramp. The anchor hardware,
// cable lead and the point where each rope submerges are inferred.
function anchor(f){
 const n=f.near(180),fine=f.near(80)
 f.box(0,.034,0,.88,.32,1.63,cast(0x93918a))
 f.box(0,.225,0,.705,.07,1.29,iron)
 for(const s of [-1,1]){
  const x=s*.115
  f.box(x,.405,.08,.077,.325,.62,iron)
  f.rod([x-.039,.54,.31],[x+.039,.54,.31],.173,iron,12)
  n.rod([x,.278,-.52],[x,.518,.128],.052,0x6b6c63,8)
  for(const z of [-.51,-.17,.17,.51]){
   fine.rod([s*.278,.26,z],[s*.278,.277,z],.049,0x7f6951,10)
   fine.rod([s*.278,.275,z],[s*.278,.321,z],.033,zinc)
  }
  n.rod([s*.166,.54,.31],[s*.193,.54,.31],.093,brass,10)
 }
 f.rod([-.22,.54,.31],[.22,.54,.31],.069,zinc,10)
 f.rod([-.072,.54,.31],[.072,.54,.31],.119,0x696e68,12)
 f.rod([0,.54,.31],[0,.499,.77],.064,zinc,10)
 n.rod([0,.512,.617],[0,.5,.76],.075,iron,10)
 n.rod([0,.5,.76],[0,.49,.87],.057,brass,10)
 const rope=d=>[0,.5-.088*d-.0023*d*d,.76+d]
 for(let i=0;i<28;i++)f.rod(rope(i),rope(i+1),.021,0x55564d,8)
}

export function mjEdge({g,x,z,roads}){
 const approach=roads.find(r=>r.id===632)
 if(!approach)return
 const [u,v]=approach.points[1]
 const slipway=g.local(x,approach.ys[0],z,Math.atan2(x-u,z-v))
 slip(slipway)
 for(const side of [-1,1]){
  railing(slipway,side)
  anchor(slipway.local(side*3.94,top(8.35),8.35))
 }
}
