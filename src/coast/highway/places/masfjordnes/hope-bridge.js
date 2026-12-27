import {concrete} from '../../../village/finishes.js'

// OSM way 1157450086. The short crossing turns east between two bends.
// Model the channel near the road only. The stream bed is illustrative.
const yaw=Math.atan2(9.1,-1.2),c=Math.cos(yaw),s=Math.sin(yaw)
const X=1207.25,Z=5909.2
const {abs,min,max,sin}=Math

export function gradeBrook(x,z,h){
 if(abs(x-X)>24||abs(z-Z)>24)return h
 const u=c*(x-X)-s*(z-Z),v=s*(x-X)+c*(z-Z)
 const d=max(abs(v-.07*u)-2.55,abs(u)-13)
 const t=min(1,max(0,d/2.45))
 const y=1.1-.018*u
 return min(h,y+(h-y)*t*t*(3-2*t))
}

export function bridgeAtHope(g){
 const bridge=g.near(600).local(X,0,Z,yaw),m=bridge.near(220),n=bridge.near(85)
 const stone={color:0x8e9089,layer:concrete},steel=0x8d999c
 // Recess the deck beneath the shared road strip. No coplanar top faces.
 bridge.box(0,4.04,0,7.15,.62,9.38,stone)
 for(const side of [-1,1]){
  const a=side*3.35
  bridge.box(0,2.69,side*4.16,7.34,2.92,.94,stone)
  bridge.box(a,4.44,0,.43,.34,9.34,stone)
  for(const end of [-1,1]){
   const f=bridge.local(side*4.21,0,end*4.65,-side*end*.47)
   f.box(0,2.37,0,2.24,3.06,.42,stone)
   f.box(0,3.92,0,2.28,.12,.51,0xa9a89e)
  }
  for(let i=-3;i<=3;i++){
   const z=i*1.46
   bridge.box(a,5.05,z,.116,1.0,.119,steel)
   m.box(a,4.64,z,.236,.085,.22,0x696f72)
   n.box(a-.077*side,5.34,z,.03,.136,.08,0xf0edcc)
  }
  for(const y of [4.95,5.19,5.57])bridge.box(a,y,0,.135,.098,9.1,steel)
 }
 // The riffles narrow where the banks close back over the cut.
 let prev
 for(let i=0;i<=62;i++){
  const u=-15.5+i*.5,y=1.58-.018*u-.27*max(0,abs(u)-13)
  const row=[-1,-.54,.6,1].map(k=>[u,y+.021*sin(1.5*u+4*k),.07*u+k*(2.29+.17*sin(1.36*u))])
  if(prev)for(let k=0;k<3;k++){
   bridge.quad(prev[k],prev[k+1],row[k+1],row[k],k===1?0x435e5c:0x627a6d)
   if(i%5===k){
    const [x,h,z]=row[k]
    m.tri([x,h+.038,z],[x-.44,h+.034,z+.28],[x-.23,h+.033,z+.42],0xb4beb7)
   }
  }
  prev=row
 }
}
