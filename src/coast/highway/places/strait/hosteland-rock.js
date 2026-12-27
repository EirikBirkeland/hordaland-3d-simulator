import {concrete} from '../../../village/finishes.js'

// Outcrop beside the east mouth of Hostelandtunnelen. The north cutting
// is considerably steeper than the bank down towards Træet. Keep the
// weathered rims inside the surveyed slope at each end of the cutting.
export function build({g,roads,height}){
 const route=roads.find(r=>r.id===657)
 if(!route)return
 const i=route.flags.lastIndexOf(1)+1
 if(!i)return
 const [x,z]=route.points[i],[a,b]=route.points[i-1]
 const portal=g.local(x,route.ys[i],z,Math.atan2(a-x,b-z))
 let seed=570
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const faces=[0x8b867b,0x777771,0x908e87,0x807e73,0x747470,0x74776f,0x847d70]
 const mineral=portal.finish(concrete,[0,0,2.7],[0,2.1,0])
 const deep=mineral(0x64655c)
 const close=portal.near(80)
 for(const side of [-1,1]){
  const north=side<0,start=north?-13:-7.5,end=north?5.3:4.1
  const rows=north?9:6,cols=north?13:8
  let previous
  for(let j=0;j<=rows;j++){
   const line=[]
   for(let k=0;k<=cols;k++){
    const u=(k+(k&&k<cols?.58*random()-.29:0))/cols
    const v=start+(end-start)*u+Math.sin(j*.83+side)*.84
    const edge=4.67+.143*Math.max(0,-v)
    const t=(j+(j&&j<rows?.54*random()-.27:0))/rows
    const w=edge+(10.78+Math.sin(v*1.11)*1.04-edge)*t
    const p=portal.local(side*w,0,v)
    const ground=height(p.x,p.z)-p.y
    // Backfill behind the splay, then dissolve into the terrain.
    const shoulder=Math.max(0,Math.min(4.95,4.76+.65*v))*(1-t)**2
    const rim=k===0||j===rows||k===cols
    const cover=.38*Math.sin(v*1.7+t*3)+.32*random()
    const y=rim?ground-1.35:Math.max(ground+.09+cover,shoulder)
    line.push([side*w,y,v])
   }
   if(previous){
    for(let k=1;k<=cols;k++){
     const corners=[previous[k-1],previous[k],line[k],line[k-1]]
     const center=corners[0].map((_,i)=>corners.reduce((sum,p)=>sum+p[i],0)*.25)
     const inset=.06+random()*.18
     const front=corners.map(p=>{
      const q=p.map((v,i)=>v+(center[i]-v)*(.008+random()*.125))
      q[0]-=side*inset*(j===1?.16:1)
      q[1]+=.07+.16*random()
      return q
     })
     const color=mineral(faces[Math.floor(random()*faces.length)])
     if(random()<.52){
      portal.tri(front[0],front[1],front[2],color,[.92,1,1.1])
      portal.tri(front[0],front[2],front[3],color,[.73,.91,.89])
     }else portal.quad(...front,color,[.82,.87,1.02,.95])
     for(let r=0;r<4;r++){
      const m=(r+1)%4
      portal.quad(corners[r],corners[m],front[m],front[r],r===2?mineral(0x828277):deep)
     }
     // Short pale fracture lines confined to one face, with the break
     // offset slightly above the stone so the edges remain distinct.
     if(random()<.24&&j>1){
      const [a,b]=[1,2].map(j=>front[0].map((f,i)=>front[j][i]-f))
      const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
      const dz=side*.016/(Math.hypot(...n)||1)
      const point=(t,v)=>front[0].map((f,i)=>f+a[i]*t+b[i]*v+n[i]*dz)
      close.tri(point(.04,.11),point(.106,.106),point(.24,.65),0x999886)
     }
    }
   }
   if(!j)for(let k=1;k<=cols;k++){
    const a=line[k-1],b=line[k]
    const foot=p=>[p[0],Math.min(-.57,p[1]-.24),p[2]]
    portal.quad(foot(a),foot(b),b,a,deep)
   }
   previous=line
  }
 }
}
