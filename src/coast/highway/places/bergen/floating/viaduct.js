import {concrete} from '../../../../village/finishes.js'

const cast=color=>({layer:concrete,color})
const steel=[0x97a6a8,0x627379,0x788b92,0x4a595e]
const stayed=[cast(0xb4b4ad),cast(0x767b78),cast(0x999c97),cast(0x666e6c)]

// The rising roadway separates from the horizontal pontoon girder.
// Reconstruct the intermediate steel bents at roughly 29 m intervals.
function bent(frame){
 const h=frame.y-10.88-2.2
 if(h<=0)return
 const base=frame.local(-1.4,10.88-frame.y,0)
 const cap=Math.min(.78,h*.36)
 base.box(0,h-cap/2+.03,0,8.6,cap+.06,1.35,steel[2])
 for(const side of [-1,1]){
  const x=side*3.05
  base.box(x,(h-cap)/2,0,1.05,h-cap,1.15,steel[2])
  base.near(420).box(x,.16,0,1.48,.34,1.65,steel[1])
 }
}

export function viaduct({g,point,frame,at,edge}){
 function section(s){
  // At the toe only the fascia above the lower deck is exposed.
  const lip=Math.max(.12,Math.min(.55,at(s).y-10.88))
  const half=side=>[
   point(s,edge(s,side),-.12),
   point(s,edge(s,side),-lip),
   point(s,-1.4+side*4.65,-.74),
   point(s,-1.4+side*3.6,-2.2)
  ]
  return [...half(1),...half(-1).reverse()]
 }
 let a=section(861)
 function join(s){
  const b=section(s),palette=s<=1246?steel:stayed
  for(let i=0;i<7;i++){
   g.quad(a[i],b[i],b[i+1],a[i+1],palette[Math.min(i,6-i)])
  }
  a=b
 }
 for(let s=864;s<1226;s+=8)join(s)
 for(const s of [1226,1232,1240,1246])join(s)
 for(let s=1248;s<=1608;s+=8)join(s)
 for(let i=1;i<12;i++)bent(frame(1246-i*350/12))
}
