import {random} from '../../sites.js'

// Separate the pier and wreck populations from the general coastal
// sampling grid. This keeps likely feeding patches near accessible dives
// without covering the entire sound in a uniform carpet of animals.
const berths=[
 [336.7,152.8,28], [57,-445,24], [-27,-268,17], [146,-236,17]
]
export function habitats({terrain:{height,bounds}},valid){
 const rand=random(74319)
 const sites={shore:[],reef:[],open:[],pier:[],wreck:[]}
 function area(x,z){
  if((x+80)**2+(z+75.5)**2<35*35)return 'wreck'
  for(const [cx,cz,r] of berths)if((x-cx)**2+(z-cz)**2<r*r)return 'pier'
 }
 const [x0,z0,x1,z1]=bounds
 // Jittered samples 8 m apart in the outer channel, denser among
 // narrow inlets and the bottom structures around the main attractions.
 for(let i=x0;i<x1;i+=4){
  for(let j=z0;j<z1;j+=4){
   const x=i+4*rand(),z=j+4*rand(),y=height(x,z)
   if(y> -2||y< -111||Math.max(Math.abs(x),Math.abs(z))<53)continue
   const special=area(x,z)
   if(!special&&y< -28&&rand()>.25)continue
   if(!valid(x,y+.55,z,.35))continue
   const k=special??(y> -9?'shore':y> -28?'reef':'open')
   sites[k].push({x,y,z})
  }
 }
 // A small patch under each jetty can easily be missed by the outer
 // grid. Choose additional points locally, leaving clear water overhead.
 for(const [cx,cz,r] of berths){
  for(let i=0;i<96;i++){
   const a=rand()*2*Math.PI,d=(.11+.69*rand())*r
   const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,y=height(x,z)
   if(y< -2&&valid(x,y+.55,z,.35))sites.pier.push({x,y,z})
  }
 }
 for(const list of Object.values(sites)){
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1))
   const t=list[i]
   list[i]=list[j]
   list[j]=t
  }
 }
 return sites
}
