import {concrete} from '../../../../village/finishes.js'

const slate=[0x74746e,0x686b65,0x767770,0x828077,0x656762]
const turf=[0x666b4e,0x747457,0x646b51,0x565f48]

// The concrete coping ends at z=.165. Seat the net on the remaining
// exposed strip of deck, ahead of the broken stone.
function catchFence(p,width){
 const g=p.near(210),wire=p.near(90)
 const bays=Math.ceil(width*2/2.7),pitch=2*width/bays
 for(let i=0;i<=bays;i++){
  const x=i*pitch-width
  g.box(x,6.96,.43,.074,1.29,.081,0x545e5f)
  if(!i)continue
  for(const y of [6.48,7.52])g.box(x-pitch/2,y,.39,pitch,.034,.035,0x737d7c)
  // Diamond netting, cut flush against each post.
  const cells=Math.ceil(pitch/.53),dx=pitch/cells
  for(let j=0;j<cells;j++){
   const a=x-j*dx,b=a-dx
   for(const s of [1,-1]){
    const y=s>0?6.48:7.52
    wire.quad([b,y,.4],[b,y+.019,.4],[a,7.019,.4],[a,7,.4],0x4c5657)
    wire.quad([b,7,.4],[b,7.019,.4],[a,y+.019,.4],[a,y,.4],0x4c5657)
   }
  }
 }
}

export function brow({p,half,height,k},fenced){
 const w=half+1.36,g=p.near(600)
 const mineral=g.finish(concrete,[2.4,0,0],[0,1.8,0])
 let seed=(k*743+Math.round(p.x*13+p.z*37))>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 // Sample the shoulders outside the road cut, as in the ridge mesh.
 const bank=[-11,11].map(x=>{
  const q=p.local(x,0,5)
  return height(q.x,q.z)-q.y
 })
 const count=Math.ceil(w*1.8)
 let prev
 for(let i=0;i<=count;i++){
  const end=i===0||i===count
  const x=w*(2*i/count-1)+(end?0:.42*(rand()-.5))
  const incline=Math.min(1,Math.max(0,((bank[0]+bank[1])/2+(bank[1]-bank[0])*x/22-6.24)/9))
  const rise=.57+.77*incline+.37*rand()+.16*Math.sin(x*1.3+k)
  const shift=end?0:.33*(rand()-.5)
  // Sink the rear row into the ridge inside its guaranteed crown width.
  const row=[
   [x,6.29,.72+.28*rand()],
   [x+shift,6.34+rise*.56,1.05+.5*rand()],
   [x+shift,6.34+rise,1.67+.68*rand()],
   [x*.96,6.54+.8*incline+.27*rand(),3.05+.54*rand()],
   [x*(half+.8)/w,5.91,5]
  ]
  if(prev){
   for(let j=0;j<4;j++){
    const palette=j<2?slate:turf
    const tint=palette[Math.floor(rand()*palette.length)]
    const c=j<2?mineral(tint):tint
    const a=prev[j],b=prev[j+1],d=row[j],e=row[j+1]
    g.tri(a,b,e,c,[.75,1.04,.96])
    g.tri(a,e,d,c,[.75,.96,.84])
   }
  }
  if(end){
   for(let j=1;j<4;j++){
    const a=row[j],b=row[j+1]
    g.tri(row[0],i?a:b,i?b:a,mineral(0x686961))
   }
  }
  prev=row
 }
 if(fenced)catchFence(p,w-.29)
}
