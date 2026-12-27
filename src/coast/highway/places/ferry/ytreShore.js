import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

// The low apron east of the linkspan has two shallow scallops. Follow
// the terrain's waterline here, short of the further works to the east.
const stone=[0x939290,0x8c8881,0x838584,0x9d9283,0x7a7976,0x9c9e9a,0x787b7f]
const wash=[0x787569,0x6e6c60,0x818078,0x716957,0x73736e]
const tint=(palette,r)=>({layer:concrete,color:palette[Math.floor(r()*palette.length)]})

// Clip the footprint along the bisector to each neighbouring stone.
// The inset shoulders then leave narrow, irregular joints between blocks.
function cut(outline,dx,dz){
 const limit=.5*(dx*dx+dz*dz),next=[]
 const distance=([x,z])=>x*dx+z*dz-limit
 let a=outline.at(-1),u=distance(a)
 for(const b of outline){
  const v=distance(b)
  if((u>0)!==(v>0)){
   const t=u/(u-v)
   next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
  }
  if(v<=0)next.push(b)
  a=b;u=v
 }
 return next
}

function block(g,r,x,z,ground,outline){
 const y=ground(x,z),size=.26+.42*r()
 const rock=tint(y<.24+.26*r()?wash:stone,r)
 const crown=[x,y+size,z],tilt=(r()-.5)*.55
 const ring=outline.map(([dx,dz])=>{
  const bed=ground(x+dx,z+dz)
  const f=.86+.12*r(),k=.46+.37*r()
  const shoulder=bed+size*(.2+.35*r())
  const top=y+size+k*(.56*(bed-y)+dx*tilt)+.065*(r()-.5)
  return {
   foot:[x+dx,bed-.22,z+dz],
   edge:[x+dx*f,shoulder,z+dz*f],
   tip:[x+dx*k,top,z+dz*k],
   shade:.47+.42*Math.min(1,Math.max(0,shoulder*1.5))
  }
 })
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length]
  g.quad(a.foot,b.foot,b.edge,a.edge,rock,[.22,.22,b.shade,a.shade])
  // Fractured shoulders have a different normal on either side of the cut.
  g.tri(a.edge,b.edge,b.tip,rock,[a.shade,b.shade,1.05])
  g.tri(a.edge,b.tip,a.tip,rock,[a.shade,1.05,1.05])
  g.tri(a.tip,b.tip,crown,rock,[1.05,1.05,1.1])
 }
}

export function build({g,x,z,height,clearance}){
 const local=g.local(x,0,z),bank=local.near(180),fine=local.near(80)
 const ground=(u,v)=>height(x+u,z+v),r=random(436995073)
 const points=Array.from({length:17},(_,j)=>Array.from({length:40},(_,i)=>
  [21+i+.82*(r()-.5),-3+j*.84+.66*(r()-.5)]))
 for(let j=2;j<points.length-2;j++)for(let i=2;i<points[j].length-2;i++){
  const [u,v]=points[j][i],y=ground(u,v)
  // Narrow the strip towards either end and break up the crest.
  const spread=Math.min(1,(u-22)*.22,(59-u)*.18)
  if(y<-.23||y>.34+spread*(.53+.41*r())||clearance(x+u,z+v)<7.8)continue
  let outline=[[-1.3,-1.3],[-1.3,1.3],[1.3,1.3],[1.3,-1.3]]
  for(let b=j-2;b<=j+2;b++)for(let a=i-2;a<=i+2;a++){
   if(a===i&&b===j)continue
   const [p,q]=points[b][a]
   outline=cut(outline,p-u,q-v)
  }
  const kept=outline.filter(([p,q],k)=>{
   const [a,b]=outline[(k+1)%outline.length]
   return Math.hypot(p-a,q-b)>.028
  })
  if(kept.length>=3)block(bank,r,u,v,ground,kept)
  // Small broken wedges bedded in the gaps where three stones meet.
  for(const [dx,dz] of kept){
   if(dx<0||dz<0||r()<.18)continue
   const a=u+dx,b=v+dz,h=ground(a,b),s=.08+.13*r()
   if(h<-.07)continue
   const tip=[a,h+s,b],color=tint(h<.36?wash:stone,r)
   const base=[]
   for(let k=0;k<5;k++){
    const t=1.257*(k+r()*.42),w=s*(.83+.66*r())
    const p=a+w*Math.sin(t),q=b+w*Math.cos(t)
    base.push([p,ground(p,q)-.05,q])
   }
   for(let k=0;k<5;k++)fine.tri(base[k],base[(k+1)%5],tip,color,[.38,.38,1.02])
  }
 }
}
