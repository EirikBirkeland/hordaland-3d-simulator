// Klauvaneset junction. Simplified OSM centre lines (© OpenStreetMap
// contributors, ODbL), Z relative to 32600. Tellevikvegen passes BELOW
// E39 between the two circles. Only the exposed approaches are drawn.
const lanes=[
 [2.3,[-1150,-126],[-1141,-112],[-1127,-89],[-1101,-47],[-1097,-34],[-1097,-21],[-1105,-1]],
 [2.3,[-1086,0],[-1086,-8],[-1083,-14],[-1077,-18],[-1060,-21],[-1049,-19],[-1039,-15],[-1029,-7]],
 [2.4,[-1106,12],[-1101,24],[-1097,36],[-1092,43],[-1092,31],[-1089,16]],
 [3.1,[-1092,43],[-1080,64],[-1066,88]],
 [3.6,[-1086,9],[-1068,14],[-1058,20],[-1021,38],[-1010,43],[-998,46],[-983,47]],
 [3.6,[-945,47],[-926,48],[-907,49],[-894,49]],
 [2.3,[-933,70],[-947,53],[-954,45],[-955,33],[-953,21],[-946,12],[-935,7],[-924,6],[-911,12],[-898,23],[-893,32],[-891,41]],
 [2.3,[-879,37],[-885,27],[-898,12],[-915,2],[-935,-4],[-951,-2],[-971,1],[-983,0],[-1003,-6],[-1020,-17],[-1029,-25]],
 [2.6,[-874,40],[-860,44],[-834,48],[-852,54],[-866,54],[-872,55]],
 [3.6,[-834,48],[-826,46],[-817,41]],
 [3.6,[-762,-33],[-752,-51],[-744,-62]]
]
const viaduct=[[-817,41],[-809,35],[-800,26],[-791,15],[-780,-3],[-762,-33]]
for(const [x,z] of [[-1096,6],[-882,49]]){
 const ring=[3.8]
 for(let i=0;i<=24;i++){
  const angle=i*Math.PI/12
  ring.push([x+11.7*Math.cos(angle),z+11.7*Math.sin(angle)])
 }
 lanes.push(ring)
}

const cells=new Set()
const key=(x,z)=>Math.floor(x/8)*128+Math.floor(z/8)
for(const [,first,...rest] of [...lanes,[5,...viaduct]]){
 let [x,z]=first
 for(const [u,v] of rest){
  const count=Math.ceil(Math.hypot(u-x,v-z)/5)
  for(let i=0;i<=count;i++){
   const k=key(x+(u-x)*i/count,z+(v-z)*i/count)
   for(const dx of [-128,0,128])for(const dz of [-1,0,1])cells.add(k+dx+dz)
  }
  x=u;z=v
 }
}

export function clear(x,z){
 return x>-1168&&x<-724&&z>32456&&z<32710&&cells.has(key(x,z-32600))
}

function roadway(g,ground,path,w,lift,bridge=false){
 let last,length=0
 const start=ground(...path[0]),end=ground(...path.at(-1))
 const total=path.reduce((s,[x,z],i)=>i?s+Math.hypot(x-path[i-1][0],z-path[i-1][1]):0,0)
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i]
  const d=Math.hypot(u-x,v-z),n=Math.ceil(d/3)
  const [a,b]=path[i+1]||path[i]
  const finalYaw=Math.atan2(a-x,b-z)
  const yaw=last?.yaw??Math.atan2(u-x,v-z)
  for(let j=last?1:0;j<=n;j++){
   const t=j/n,X=x+t*(u-x),Z=z+t*(v-z),s=(length+t*d)/total
   const angle=yaw+t*Math.atan2(Math.sin(finalYaw-yaw),Math.cos(finalYaw-yaw))
   const Y=start+(end-start)*s+1.4*Math.sin(Math.PI*s)
   const point=(offset,h=0)=>{
    const px=X+offset*Math.cos(angle),pz=Z-offset*Math.sin(angle)
    return [px,lift+h+(bridge?Y:ground(px,pz)),pz]
   }
   const row={yaw:angle,left:point(-w),right:point(w)}
   if(last)g.quad(last.left,row.left,row.right,last.right,0x686a6b)
   if(bridge){
    for(const side of [-1,1]){
     const edge=point(side*w),base=point(side*w,-1.3),rail=point(side*w,1.08)
     if(last){
      const old=last[side]
      const wall=[old.edge,edge,base,old.base]
      g.quad(...(side===1?wall:wall.reverse()),0xaaa99e)
      g.rod(old.rail,rail,.065,0xbcbfbf,4)
      g.rod(old.edge,edge,.21,0xcccac0,4)
     }
     g.rod(edge,rail,.053,0x90999a,4)
     row[side]={edge,base,rail}
    }
    if(last)g.quad(last[1].base,row[1].base,row[-1].base,last[-1].base,0x747572)
    if(j===n&&(i===2||i===4)){
     const bottom=Math.min(Y-2,ground(X,Z)-2)
     g.box(X,(bottom+Y-1)/2,Z,5.5,Y-bottom-1,1.45,0x99998e,angle)
    }
   }
   last=row
  }
  length+=d
 }
}

function shelter(f){
 f.box(0,.06,0,2.1,.18,5,0xb9b5aa)
 f.box(0,2.56,0,1.93,.18,4.55,0x334349)
 f.box(-.8,1.36,0,.08,2.12,4.2,0x637e86)
 for(const z of [-2.1,0,2.1])f.box(-.71,1.32,z,.1,2.5,.1,0x304045)
 f.box(-.43,.62,.35,.48,.12,2.5,0x9c7454)
 f.box(-.72,1.55,-1.47,.06,1.23,.72,0xdde2db)
 f.box(.8,1.66,2.55,.07,3.4,.07,0xa3a9a8)
 f.box(.8,3,2.55,.57,.69,.08,0x2a679d)
 f.box(.8,3,2.55,.42,.44,.09,0xe9eaea)
}

export function build({g,height}){
 const f=g.local(0,0,32600).near(720)
 const ground=(x,z)=>height(x,z+32600)
 lanes.forEach(([w,...path],i)=>roadway(f,ground,path,w,.09+i*.004))
 roadway(f,ground,viaduct,4.6,.14,true)
 shelter(f.near(320).local(-1079,ground(-1079,-46),-46,.6))
 shelter(f.near(320).local(-974,ground(-974,18),18,1.4))

 // Telleviksveien toll point, on the exit of the western roundabout.
 const toll=f.near(420).local(-1097,ground(-1097,36),36,.49)
 for(const x of [-3.3,3.3]){
  toll.box(x,2.1,0,.23,7.4,.25,0xa7adaf)
  toll.box(x,-.42,0,.62,2,.75,0x8c8f8c)
 }
 toll.box(0,5.72,0,6.9,.34,.44,0xb7bec0)
 for(const x of [-1.45,0,1.45]){
  toll.box(x,5.4,0,.39,.3,.65,0x434b50,0,.28)
  toll.box(x,5.34,.31,.29,.2,.08,0x1a2227,0,.28)
 }
}
