import {concrete} from '../../../village/finishes.js'

// Fv5446 beside E39. Mapped scenic stretch (OpenStreetMap contributors,
// ways 368033884, 368033886, 368033894), ending level with the E39 portal.
export const lane=[
 [15558.5,-7299.23],[15563.53,-7292.19],[15567.54,-7287.32],[15573.01,-7283.1],
 [15578.77,-7281.02],[15587.91,-7278.39],[15617.61,-7271.28],[15628.14,-7267.93],
 [15636.13,-7264.66],[15643.75,-7260.26],[15651.83,-7254.82],[15659.83,-7247.78],
 [15665.23,-7241.89],[15670.52,-7235.57],[15674.75,-7229.42],[15678.68,-7222.94],
 [15682.44,-7215.52],[15684.56,-7210.86],[15686.42,-7205.48],[15689.22,-7193.77],
 [15690.53,-7185.34],[15691.13,-7178.29],[15691.41,-7171.52],[15691.12,-7163.73],
 [15690.1,-7156.97],[15689.58,-7154.29]
]

const bridge=18
const stone=color=>({layer:concrete,color})
const metal=0xbcc3bc

function lowBridge(g){
 const [x,z]=lane[bridge],[u,v]=lane[bridge+1]
 const half=Math.hypot(u-x,v-z)/2+2
 const f=g.local((x+u)/2,3.5,(z+v)/2,Math.atan2(u-x,v-z))
 f.box(0,-.33,0,5.34,.55,2*half,stone(0x918d84))
 for(const s of [-1,1]){
  f.box(0,-1.72,s*(half-.43),5.37,3.28,.76,stone(0x88867d))
  f.box(s*1.63,-.74,0,.54,.44,2*half,stone(0x74736e))
  const a=s*2.51
  f.box(a,-.01,0,.32,.35,2*half,stone(0xb5afa1))
  for(const y of [.24,1.14])f.rod([a,y,-half],[a,y,half],.041,metal,8)
  for(let j=0;j<=96;j++){
   const w=j%12?.022:.071
   f.box(a,.65,(j/48-1)*half,w,.98,w,metal)
  }
  for(const end of [-1,1])
   f.rod([a,1.14,end*half],[a,.19,end*(half+.53)],.041,metal,8)
 }
}

export function build({g,height}){
 const road=g.near(600)
 lowBridge(road)
 const bands=[-2.38,-2.18,-2.08,0,2.08,2.18,2.38]
 let last,distance=0
 for(let i=0;i<lane.length-1;i++){
  const [x,z]=lane[i],[u,v]=lane[i+1]
  const [a,b]=lane[Math.max(i-1,0)],[c,d]=lane[Math.min(i+2,lane.length-1)]
  const start=Math.atan2(u-a,v-b),end=Math.atan2(c-x,d-z)
  const len=Math.hypot(u-x,v-z),count=Math.ceil(len/.5)
  for(let j=i?1:0;j<=count;j++){
   const t=j/count,yaw=start+(end-start)*t
   const p=x+(u-x)*t,q=z+(v-z)*t
   const deck=i===bridge || (i===bridge-1 && (1-t)*len<2.6) || (i===bridge+1 && t*len<2.6)
   const fade=Math.max(0,1-Math.min(distance+t*len,Math.hypot(p-lane.at(-1)[0],q-lane.at(-1)[1]))/3)
   const row=bands.map(w=>{
    const X=p+w*Math.cos(yaw),Z=q-w*Math.sin(yaw)
    return [X,(deck?3.5:height(X,Z)+.05)+.025*(1-Math.abs(w)/2.38)-fade*.19,Z]
   })
   if(last){
    const dash=(distance+t*len)%4<1.5
    for(let k=0;k<6;k++){
     const white=dash&&(k===1||k===4)
     const tone=k===0||k===5?0x88847b:0x777675
     road.quad(last[k],row[k],row[k+1],last[k+1],white?0xe3dfd1:stone(tone))
    }
    for(const k of [0,6]){
     const [x,y,z]=last[k],[u,h,v]=row[k]
     road.quad(last[k],row[k],[u,h-.19,v],[x,y-.19,z],0x686661)
    }
   }
   last=row
  }
  distance+=len
 }
}
