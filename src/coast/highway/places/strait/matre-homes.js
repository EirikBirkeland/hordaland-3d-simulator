import {wood,concrete} from '../../../village/finishes.js'

const sides=[-1,1]
const metal=0x485052
const stone={layer:concrete,color:0x898881}

// Two clipped roadside hedges, broken at the paths to the front steps.
// The slightly narrower crown and irregular outer leaves catch the light
// above a dark hollow, with the lower branches just clear of the grass.
function hedge(g,ground,start,end,v,h,seed){
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const near=g.near(80)
 const n=Math.ceil((end-start)/.26)
 let prev
 for(let j=0;j<=n;j++){
  const u=start+(end-start)*j/n
  const y=ground(u,v),top=y+h+.05*Math.sin(u*1.7)+.05*random()
  const a=.32+.037*random(),b=.33+.04*random()
  const ring=[[u,y+.13,v-b],[u,y+.16,v+a],[u,top-.14,v+a*.91],
   [u,top,v+a*.55],[u,top+.01,v-b*.56],[u,top-.13,v-b*.92]]
  if(!(j%2))g.rod([u,y-.06,v],[u,y+.4,v],.037,0x534333,5)
  if(prev){
   const palette=[0x32442a,0x465c31,0x607637,0x718040,0x607638,0x44592d]
   for(let i=0;i<6;i++){
    const k=(i+1)%6,shade=.95+.11*random()
    g.quad(prev[i],ring[i],ring[k],prev[k],palette[i],[.87,shade,shade,1])
   }
   for(let i=0;i<5;i++){
    const x=u-random()*(end-start)/n
    const t=random(),z=v+.34-t*.086
    const yy=y+.22+t*(top-y-.22)
    const r=.029+.047*random(),c=t>.82?0x808c47:random()<.5?0x607537:0x384d2a
    near.tri([x-r,yy,z-.055],[x+r,yy+.02,z-.023],[x,yy+r,z+.076],c)
   }
  }
  if(j===0||j===n)for(let i=1;i<5;i++)g.tri(ring[0],ring[i],ring[i+1],0x455b31)
  prev=ring
 }
}

function house({g,height},b,tall){
 const {x,y,z,w,d,yaw}=b
 const wall=g.near(180).local(x,y,z,yaw).local(0,0,d/2)
 const ground=(u,v)=>height(wall.x+u*wall.c+v*wall.s,wall.z-u*wall.s+v*wall.c)-y
 const close=wall.near(80)
 const floor=2.78,levels=tall?2:1
 const pitch=w/Math.floor(w/2.6),door=pitch/2
 const trim=tall?0xf1efe6:0x565451
 const boards=wall.finish(wood,[2.35,0,0],[0,2.7,0])
 // Eaves, projecting sills and casing follow the bays in houses.js.
 for(const side of sides){
  const u=side*(w/2-.2),bottom=ground(u,.14)+.145,elbow=floor*levels-.41
  for(const [a,k] of [[[u,elbow+.28,.31],[u,elbow,.14]],
      [[u,elbow,.14],[u,bottom,.14]],[[u,bottom,.14],[u,bottom-.085,.26]]])
   wall.rod(a,k,.044,metal,9)
  for(let j=0;j<levels;j++)for(const m of [.57,2.1])
   close.box(u,j*floor+m,.098,.114,.046,.19,0x687273)
  wall.box(side*(w/2-.065),levels*floor/2,.045,.155,levels*floor,.076,boards(trim))
 }
 for(let j=0;j<levels;j++)for(let u=door-w/2;u<w/2;u+=pitch){
  if(!j&&Math.abs(u-door)<.05)continue
  const base=j*floor+.81
  wall.box(u,base+.018,.104,1.525,.077,.18,trim,0,.11)
  wall.box(u,base+1.472,.078,1.49,.079,.13,trim)
  for(const side of sides)close.box(u+side*.664,base+.754,.097,.09,1.395,.061,boards(trim))
  close.box(u,base+.732,.126,.046,1.347,.043,trim)
 }
 const path=tall?4.42:4.94
 const h=tall?.82:1.08
 for(const side of sides){
  const u=door+side*1.02
  const left=side<0?-w/2-.42:u,right=side<0?u:w/2+.65
  hedge(wall,ground,left,right,path,h,b.id+side)
 }
 // Projected entrance, separate from the existing 78 cm deep stone stoop.
 const porch=wall.local(door,0,0)
 for(const side of sides){
  const u=side*.821,lo=ground(door+u,.84)-.075
  porch.box(u,(lo+2.46)/2,.84,.112,2.46-lo,.112,boards(trim))
  porch.box(u,lo+.107,.84,.16,.29,.16,stone)
  porch.rod([u,1.88,.83],[u,2.377,.19],.048,trim)
  porch.box(u,2.378,.523,.138,.122,1.01,trim)
  close.box(door+side*.58,1.11,.084,.095,2.22,.106,boards(trim))
 }
 const end=path+.87
 const n=Math.ceil((end-.77)/.53)
 for(let j=0;j<n;j++){
  const v=.77+(end-.77)*j/n,q=.77+(end-.77)*(j+1)/n
  const at=(u,z)=>[u,ground(door+u,z)+.023,z]
  for(let k=0;k<3;k++){
   const a=(k-1.5)*.478,b=a+.469
   porch.quad(at(a,v),at(a,q-.009),at(b,q-.009),at(b,v),
     {layer:concrete,color:[0x85857d,0x8b8a81,0x8a887e][(j*2+k)%3]})
  }
 }
 const low=ground(door,.81)
 if(low<-.14)porch.box(0,(low-.16)/2,.915,1.54,-low-.08,.355,stone)
}

export function build(site){
 for(const b of site.buildings){
  if(b.id===920036647||b.id===920036664)house(site,b,b.id===920036647)
 }
}
