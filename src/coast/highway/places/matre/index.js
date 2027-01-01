import {athletics} from './grounds.js'
import {waterways,shingle} from './flow.js'
import {streets} from './streets.js'
import {yard} from './yard.js'
import {lines} from './lines.js'
import {runner} from './runner.js'
import {build as station} from './station.js'
import {build as access} from './access.js'
import {build as road} from './road.js'
import {build as tunnel} from './tunnel.js'
import {build as lower} from './lower.js'

// OSM 368033862. Use the terrain on the sloped ends, and leave the
// horizontal road-facing wire behind the red beech crown.
const boundary=[[15682.9,-7328.9],[15678,-7331.9],[15675.8,-7343.9],
 [15674.4,-7345.8],[15672.1,-7347.2],[15656.9,-7350.1],[15639.3,-7322.2],
 [15631.4,-7309.5],[15626,-7301],[15626.9,-7296.9],[15730.2,-7232],
 [15758.3,-7277.4],[15739.5,-7289.1]]
function perimeter({g,height}){
 const f=g.near(290),mesh=g.near(64)
 for(let k=1;k<boundary.length;k++){
  const [x,z]=boundary[k-1],[u,v]=boundary[k]
  const n=Math.ceil(Math.hypot(u-x,v-z)/2.68)
  let prev
  for(let i=0;i<=n;i++){
   const a=x+(u-x)*i/n,b=z+(v-z)*i/n,h=height(a,b)
   if(i||k===1)f.box(a,h+.96,b,.063,2.36,.063,0x6d7778)
   if(prev){
    const [X,Y,Z]=prev
    for(const y of [.15,1.9,2.09])f.rod([X,Y+y,Z],[a,h+y,b],y===1.9?.026:.011,0x909990,4)
    // Thin galvanised mesh resolves only at walking distance.
    for(let j=0;j<12;j++){
     const t=j/12
     const p=[X+(a-X)*t,Y+(h-Y)*t,Z+(b-Z)*t]
     mesh.rod([p[0],p[1]+.15,p[2]],[p[0],p[1]+1.9,p[2]],.006,0x767f80,3)
    }
    for(let j=1;j<9;j++){
     const y=.15+1.75*j/9
     mesh.rod([X,Y+y,Z],[a,h+y,b],.006,0x808789,3)
    }
   }
   prev=[a,h,b]
  }
 }
}

// Footpath and benches alongside the runner. OSM 728195660–662.
function gardens({g,height}){
 const f=g.near(390)
 for(const z of [-7195.6,-7197.9]){
  const a=f.local(15718.2,height(15718.2,z),z,-Math.PI/2)
  for(const side of [-.61,.61]){
   a.box(side,.16,0,.09,.55,.42,0x454b4b)
   a.box(side,.62,-.18,.055,.61,.066,0x474d50,-.15)
  }
  for(let j=0;j<5;j++)a.box(0,.45,.2-.1*j,1.76,.049,.088,0x986448)
  for(let j=0;j<3;j++)a.box(0,.64+.108*j,-.15-.017*j,1.76,.094,.04,0xa8754e,-.15)
 }
 const west=15715.7
 let prev
 for(let i=0;i<=108;i++){
  const z=-7235.9+i*.49,x=west+(z+7210.4)*(z< -7210.4?.028:.043)
  const deck=z>=-7211&&z<=-7199.5
  const row=[-1,0,1].map(j=>{
   const y=height(x+j,z)+.06
   const blend=Math.max(0,Math.min(1,(z+7217)/6,(-7193.5-z)/6))
   return [x+j,y+(5.46-y)*blend,z]
  })
  if(prev){
   for(let j=0;j<2;j++)f.quad(prev[j],row[j],row[j+1],prev[j+1],deck?0x999692:0x86827b)
   if(deck)for(const j of [0,2]){
    const up=(p,h)=>[p[0],p[1]+h,p[2]]
    f.quad(prev[j],row[j],up(row[j],-.46),up(prev[j],-.46),0x777676)
    if(i%3===0)f.rod(row[j],up(row[j],1.14),.037,0x848989)
    for(const h of [.44,1.12])f.rod(up(prev[j],h),up(row[j],h),.03,0x9ca1a1)
   }
  }
  prev=row
 }
 runner(f.local(15710,height(15710,-7220)+.013,-7220,-1.5))
}

export function matre(site){
 const yardFrame=site.g.local(15692,6.36,-7286,-.56)
 yard(yardFrame,115,47,site.height)
 lines(site,yardFrame,115,47)
 for(const add of [perimeter,station,access,road,lower,gardens,tunnel,athletics,waterways,streets,shingle])add(site)
}
