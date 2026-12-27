import {concrete,wood} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

// Indre Haugsdal, OSM 158447806. Return beneath the E39 bridge to the
// approach to Fjon. Follow the graded ground right across the underpass.
const lane=[[15849,-3261],[15850,-3265],[15852,-3271],[15852,-3278],
 [15850,-3283],[15846,-3287],[15840,-3290],[15830,-3291],[15757,-3298],
 [15705,-3304],[15697,-3304],[15687,-3303],[15674,-3300],[15669,-3297],
 [15664,-3293],[15660,-3287],[15658,-3282],[15656,-3277],[15655,-3266],
 [15654,-3248],[15654,-3240],[15655,-3235],[15658,-3232],[15662,-3228]]
const stone=color=>({color,layer:concrete})
const iron=0x50534d
const bolts=0xbabbb4

function approach(g,height){
 const colors=[0x9d9381,0x73716a,0x777671,0x706f6c,0x797872]
 let prev
 for(let i=1;i<lane.length;i++){
  const [x,z]=lane[i-1],[u,v]=lane[i]
  const [a,b]=lane[Math.max(0,i-2)],[c,d]=lane[Math.min(lane.length-1,i+1)]
  const l=Math.hypot(u-a,v-b),r=Math.hypot(c-x,d-z)
  const steps=Math.ceil(Math.hypot(u-x,v-z)/.8)
  for(let j=i===1?0:1;j<=steps;j++){
   const t=j/steps
   const yaw=Math.atan2((1-t)*(u-a)/l+t*(c-x)/r,(1-t)*(v-b)/l+t*(d-z)/r)
   const flare=Math.max(0,2-i-t)*.9+Math.max(0,3-i-t)*.42
   const row=[-2.97,-2.7,-2.44,-2,-.79,0,.79,2,2.44,2.7,2.97].map(w=>{
    const offset=w*(1+flare/2.97)
    const X=x+(u-x)*t+offset*Math.cos(yaw),Z=z+(v-z)*t-offset*Math.sin(yaw)
    return [X,height(X,Z)+.058+.014*(1-Math.abs(w)/2.97),Z]
   })
   if(prev)for(let k=0;k<10;k++)
    g.quad(prev[k],row[k],row[k+1],prev[k+1],stone(colors[Math.min(k,9-k)]))
   prev=row
  }
 }
}

function picnic(f,coffee){
 const timber=f.finish(wood,[2.3,0,0],[0,0,.84])
 const close=f.near(80)
 f.shadow(0,.008,0,2.45,1.87,.38)
 for(const s of [-1,1]){
  const x=s*.74
  f.box(x,.344,0,.093,.122,1.59,timber(0x816245))
  f.box(x,.666,0,.086,.082,.7,timber(0x75563b))
  for(const q of [-1,1]){
   f.box(x,.31,q*.363,.094,.88,.115,timber(0x876648),0,q*.47)
   for(const y of [.354,.655]){
    const z=q*(.36-(y-.31)*.51)
    close.rod([x-.058,y,z],[x+.058,y,z],.016,bolts)
   }
   f.box(0,.441,s*(.56+q*.083),2.16,.072,.156,timber(q>0?0xb39772:0xa58964))
   close.box(x,.478,q*(.56+s*.083),.016,.003,.016,iron)
  }
  f.rod([0,.684,0],[x,.325,0],.032,iron)
 }
 for(let i=-2;i<=2;i++){
  f.box(0,.742,.151*i,2.16,.07,.143,timber([0xae906d,0xb39772,0xa98c6a][(i+2)%3]))
  for(const x of [-.74,.74])close.box(x,.778,.151*i,.014,.003,.014,iron)
 }
 if(!coffee)return
 const flask=close.local(-.45,.777,.08)
 for(const [lo,hi,r,color] of [[0,.026,.057,iron],[.026,.26,.055,0x345448],
  [.26,.285,.052,bolts],[.285,.336,.048,iron]])
  flask.rod([0,lo,0],[0,hi,0],r,color,12)
 const mug=close.local(-.21,.777,.14)
 mug.rod([0,0,0],[0,.092,0],.051,0xd4d2be,14)
 mug.rod([0,.092,0],[0,.097,0],.052,0x363b45,14)
 mug.rod([0,.097,0],[0,.098,0],.046,0x412b1d,14)
 for(const h of [.018,.079])mug.rod([.044,h,0],[.088,h,0],.007,0xe1dbcd)
 mug.rod([.088,.018,0],[.088,.079,0],.007,0xe1dbcd)
}

// Small historic turnout interpreted as a gravel lay-by. Keep the skyline
// open through the rail, with the posts picked out against the water.
function overlook(g,rand){
 const rail=g.near(360),detail=g.near(90)
 const woodgrain=rail.finish(wood,[2.6,0,0],[0,.82,0])
 for(let i=0;i<=18;i++){
  const x=-18+i*2
  rail.box(x,.393,-4.02,.146,1.29,.146,woodgrain(0x786148))
  rail.box(x,1.042,-4.02,.16,.03,.16,0x777a72)
  if(i<18)for(const y of [.37,.912]){
   rail.box(x+1,y,-3.916,1.998,.148,.08,woodgrain(y>.4?0xa58a65:0x947955))
   for(const dx of [.042,1.958])detail.rod([x+dx,y,-3.88],[x+dx,y,-3.864],.013,bolts)
  }
 }
 // The central lookout sits a few metres away from the parked bikes.
 picnic(rail.local(-4,0,-1.37,.08),true)
 picnic(rail.local(8.5,0,-1.35,-.19),false)
 picnic(rail.local(-13,0,-1.54,.14),false)
 for(let i=0;i<210;i++){
  const x=rand()*37-18.5,z=-3.69+rand()*.62
  const h=.09+rand()**3*.51
  for(let j=0;j<7;j++){
   const a=j*2.4,dx=.13*Math.cos(a),dz=.13*Math.sin(a)
   detail.tri([x-dz*.15,0,z+dx*.15],[x+dx,h*(.5+rand()*.6),z+dz],
    [x+dz*.15,0,z-dx*.15],j%2?0x748139:0x90904b,[.46,1.1,.44])
  }
  if(h<.43)continue
  detail.rod([x,0,z],[x,h,z],.005,0x65782f,4)
  for(let j=0;j<9;j++){
   const a=j*2.4,r=.04-j*.003,y=h-j*.019
   detail.box(x+r*Math.sin(a),y,z+r*Math.cos(a),.036,.029,.036,
    j%3?0xb65885:0xe19bba,a,.42)
  }
 }
}

function parkingSign(f){
 f.rod([0,-.18,0],[0,2.27,0],.035,bolts,8)
 f.box(0,1.99,0,.611,.612,.044,0x929592)
 f.box(0,1.99,.025,.59,.59,.01,0xf4f4ee)
 f.box(0,1.99,.033,.56,.56,.01,0x155199)
 const paint=(x,y,w,h)=>f.box(x,y,.04,w,h,.006,0xf3f6f4)
 paint(-.09,1.99,.066,.397)
 for(const y of [2.155,1.982])paint(.004,y,.147,.066)
 paint(.09,2.067,.061,.15)
 for(const y of [2.136,1.997])paint(.071,y,.062,.06)
}

export function rest({g,height}){
 const rand=random(158447806)
 approach(g.near(720),height)
 const pad=g.near(480).local(15795,height(15795,-3303)+.039,-3303)
 // Splayed ends of the gravel fan taper into the local road.
 pad.quad([-23,0,6],[24,0,10],[18,0,-3.82],[-18,0,-3.82],stone(0xa79e89))
 pad.quad([-23,0,7],[23,0,11],[24,0,10],[-23,0,6],stone(0xa79e89))
 for(let j=0;j<740;j++){
  const x=rand()*36-18,z=rand()*8.2-3.8
  const r=.008+rand()**3*.058
  pad.near(80).tri([x-r,.004,z],[x+r,.004,z+.025],[x,.009,z-r*.68],
   j%2?0x827b6d:0xc1b8a3)
 }
 overlook(pad,rand)
 parkingSign(pad.local(17,.01,3.35,.78))
 for(let i=-6;i<=6;i++)if(Math.abs(i)>0&&i!==4){
  const x=i*2.72,z=.63+.067*x
  pad.box(x,.074,z,1.77,.168,.214,stone(0x938d80),-.067)
  for(const s of [-1,1])pad.near(100).box(x+s*.65,.017,z+.041*s,.13,.164,.28,0x68675e)
 }
}
