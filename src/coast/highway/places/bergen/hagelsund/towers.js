import {concrete} from '../../../../village/finishes.js'

const cast=color=>({layer:concrete,color})
const shaft=cast(0xb9b8af), base=cast(0x838784), lintel=cast(0xa7aaa4)
const bearing=0x465051, steel=0x828b8b

// Chamfered shafts narrow towards the saddles. The single high transverse
// beam and projecting tips follow the silhouette in Commons/Hagelsundbrua.JPG.
// Section dimensions and saddle fittings are estimated.
function section(y,w,d){
 const c=.13
 return [[c-w,y,-d],[w-c,y,-d],[w,y,c-d],[w,y,d-c],
         [w-c,y,d],[c-w,y,d],[-w,y,d-c],[-w,y,c-d]]
}

function column(f,h){
 const foot=section(1-f.y,1.32,2.04)
 const curb=section(0,.95,1.4)
 const crown=section(h-.59,.76,.98)
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  f.quad(foot[i],curb[i],curb[j],foot[j],shaft,[.48,.84,.84,.48])
  f.quad(curb[i],crown[i],crown[j],curb[j],shaft,[.84,1,1,.84])
 }
 f.box(0,-f.y,0,3.8,2.6,5.4,base)
 f.box(0,h-.49,0,1.64,.26,2.12,lintel)
 f.box(0,h-.18,0,.95,.39,1.91,bearing)
 f.box(0,h+.05,0,.76,.53,1.64,steel)

 const fittings=f.near(210)
 for(const side of [-1,1]){
  fittings.box(side*.48,h-.04,0,.085,.53,1.98,bearing)
  for(const z of [-.79,0,.79])
   fittings.box(side*.51,h-.06,z,.1,.56,.09,steel)
 }
}

export function build({span}){
 const {a,b,r,h,frame}=span
 for(const s of [a,b]){
  const f=frame(s).near(1600)
  for(const x of [-r,r])column(f.local(x,0,0),h)
  f.box(0,-3.6,0,2*r,2.15,2.45,base)
  const y=h*.69
  f.box(0,y,0,2*r,2.04,1.59,lintel)
  const detail=f.near(420)
  detail.box(0,y+1.05,0,2*r,.13,1.75,shaft)
  for(const z of [-.79,.79])
   detail.box(0,y+.91,z,2*r,.095,.05,base)
 }
}
