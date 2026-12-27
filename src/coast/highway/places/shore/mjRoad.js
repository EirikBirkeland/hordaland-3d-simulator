import {concrete} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

// Small exposures on the high side of the bend. The strike follows the
// headland, with a few short ribs turning across it at the east end.
// Pin-relative x,z, bearing, half-length, half-width, relief.
const ledges=[
 [13.3,-17.7,.51,3.8,1.74,.73],[16.8,-19.5,.54,2.7,1.33,.48],
 [19.9,-24.3,.61,4.8,2.02,.82],[24.3,-26.2,.49,3.23,1.56,.61],
 [31.2,-29.4,.79,2.89,1.59,.81],[34.7,-32.7,.58,3.1,1.89,1.01],
 [39.6,-36.5,.43,4.82,2.15,1.21],[42.1,-36.2,.45,3.14,1.42,.52],
 [45.9,-39.3,.57,3.31,1.71,.82],[52.1,-40.2,.36,2.55,1.31,.47],
 [65.2,-45.6,.46,4.05,1.9,.97],[69.2,-45.3,.35,2.53,1.28,.63],
 [71.4,-46.8,.48,2.69,1.41,.82]
]

const granite=[0x797974,0x767471,0x8b867c,0x7d7e79,0x666968,0x8b8881]
const stone=color=>({layer:concrete,color})

function ledge(g,x,z,yaw,w,d,h,ground,r){
 const f=g.local(x,0,z,yaw)
 const base=stone(granite[Math.floor(r()*granite.length)])
 const ridge=r()*.2-.1,phase=6.28*r()
 // Unequal widths and heights across a joint, with a pale mineral seam
 // through the shoulder. The last two rows form the steeper broken face.
 const beds=[[-1,-.28],[-.77,.34],[-.44,.83],[ridge,.96],[ridge+.035,.98],
             [.34,.88],[.43,.79],[.49,.57],[.75,.46],[.86,.34],[1,-.26]]
 let previous
 for(const u of [-1,-.85,-.67,-.38,-.1,.14,.23,.28,.49,.79,1]){
  const row=beds.map(([v,relief],k)=>{
   const a=w*(u*(1-.15*v*v)+.054*v+.036*Math.sin(4*v+phase))
   const b=d*(v*(1-.22*u*u)+.09*Math.cos(4*u+phase)+.11*u)
   const foot=ground(x+a*f.c+b*f.s,z-a*f.s+b*f.c)
   const crown=relief*(1-u**4)+.042*Math.sin(12*u+k)+.077*r()
   const y=foot+(Math.abs(u)===1||relief<0?-.19:h*(crown-(u===.23?.19:0)))
   return [a,y,b]
  })
  if(previous)for(let j=1;j<row.length;j++){
   const a=previous[j-1],b=previous[j],c=row[j],e=row[j-1]
   const tint=j===4?stone(0xaba699):j===7?stone(0x5b5c55):base
   const light=(u===.23?.69:.91)+.13*r()
   f.quad(a,b,c,e,tint,[light,light*.96,light+.06,light])
   if(j>1&&j<7&&r()<.4){
    // A small lichen colony lies in the plane of the first triangle.
    const p=(s,t)=>a.map((v,i)=>v+s*(b[i]-v)+t*(c[i]-v)+(i===1?.009:0))
    const center=p(.36,.31),fine=f.near(80)
    const tint=r()<.35?0x93915f:0xa2a18a
    const rim=[]
    for(let k=0;k<8;k++){
     const t=k*Math.PI/4,rad=.09+.11*r()
     rim.push(p(.36+rad*Math.cos(t),.31+rad*Math.sin(t)))
    }
    for(let k=0;k<8;k++)fine.tri(center,rim[k],rim[(k+1)%8],tint,[.75,1,1])
   }
  }
  previous=row
 }
}

// Angular stones at the inlet, darkening through the tidal band. Sampling
// each foot separately keeps the underside buried on the steepest bank.
function block(g,x,z,w,ground,r){
 const h=ground(x,z),d=w*(.51+.45*r()),rise=w*(.45+.51*r())
 const f=g.local(x,0,z,Math.PI*r())
 const tint=stone(granite[Math.floor(r()*granite.length)])
 const shade=y=>Math.min(1,Math.max(.29,.35+y*.79))
 const ring=[],top=[],count=5+Math.floor(r()*3)
 const dip=.38*r()-.19
 for(let i=0;i<count;i++){
  const t=(i+.32*r())*Math.PI*2/count
  const a=w*Math.cos(t),b=-d*Math.sin(t)
  const y=ground(x+a*f.c+b*f.s,z-a*f.s+b*f.c)
  ring.push([a,y-.35*w,b])
  const bevel=.57+.37*r()
  top.push([a*bevel,h+rise*(.52+.42*r())+dip*a,b*bevel])
 }
 const crest=[0,h+rise,0]
 for(let i=0;i<count;i++){
  const j=(i+1)%count,a=top[i],b=top[j],u=shade(a[1]),v=shade(b[1])
  f.quad(a,ring[i],ring[j],b,tint,[u,.31*u,.31*v,v])
  f.tri(a,b,crest,tint,[u,v,shade(crest[1])])
 }
}

export function mjRoad({g,x,z,height}){
 const ground=(u,v)=>height(x+u,z+v)
 const f=g.local(x,0,z),r=random(5583632)
 for(const led of ledges)ledge(f,...led,ground,r)
 // Bend around the waterline where the inlet approaches within nine
 // metres of Fv5583, then thin out along the two shallower flanks.
 const line=[[44,-11.3],[50,-15.6],[57.4,-20.2],[60.4,-25.2],
             [64.3,-27.7],[70,-28.5],[74.6,-29.2],[79,-28.9],[84,-25.8]]
 const mid=f.near(180),fine=f.near(80)
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[c,d]=line[i]
  const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dz=(d-b)/length
  for(const row of [-1.3,-.48,.29]){
   for(let s=0;s<length;){
    const w=.25+.53*r(),side=row+.58*r()-.29
    const u=a+s*dx-side*dz,v=b+s*dz+side*dx
    if(ground(u,v)>-.4)block(mid,u,v,w,ground,r)
    if(r()<.79)block(fine,u+.47*dx-.43*dz,v+.47*dz+.43*dx,.11+.19*r(),ground,r)
    s+=w*(1.36+.75*r())
   }
  }
 }
}
