import {Color,Vector3} from '../../vendor/three/three.module.js'
import {east} from './bjornsons-grade.js'

// Two front gardens and the short return into the first garden.
function rows(lo,hi) {
 return east.filter(r=>r[0]>=lo&&r[0]<=hi).map(([s,x,z,n,m,,edge,,y])=>
   [s,x+n*(edge+.51),z+m*(edge+.51),n,m,y])
}
const first=rows(172,193),last=rows(202,213.5)
const [,x,z,,,y]=first.at(-1)
const turn=Array.from({length:10},(_,i)=>[193+i*.5,x-.345*i,z-.36*i,.722,-.692,y+.04*i])
const beds=[[first,1.26],[turn,1.18],[last,.76]]

export function gardenWalls(ctx,quad,stone){
 for(const [rows,height] of beds){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],dx=b[1]-a[1],dz=b[2]-a[2]
   const p=([s,x,z,n,m,y],d,h,u=s/1.65,v=(h+.04)/1.4)=>[x+d*n,y+h,z+d*m,u,v]
   for(const side of [-1,1]){
    const d=side*.51,e=side*.40
    quad(stone,p(a,d,-1.35),p(b,d,-1.35),p(b,d,.224),p(a,d,.224),0x8c8174)
    quad(stone,p(a,d,.224),p(b,d,.224),p(b,e,.238,undefined,.28),p(a,e,.238,undefined,.28),0xbab1a0)
   }
   quad(stone,p(a,-.4,.222),p(b,-.4,.222),p(b,.4,.222,undefined,.72),p(a,.4,.222,undefined,.72),0x443528)
   for(const r of [a,b])if(r===rows[0]||r===rows.at(-1)){
    quad(stone,p(r,-.51,-1.35,0),p(r,.51,-1.35,.62),p(r,.51,.224,.62),p(r,-.51,.224,0),0x90877b)
   }
   ctx.block(a[1]+dx/2,a[2]+dz/2,Math.hypot(dx,dz),.97,height+.2,Math.atan2(-dz,dx))
  }
 }
}

export function gardenLeaves(batch,fan,random){
 const greens=[0x526a37,0x6b803c,0x789148,0x51733d,0x849748].map(c=>new Color(c))
 for(const [rows,height] of beds){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   for(let j=0;j<3;j++){
    const t=(j+.2+.6*random())/3
    const [s,x,z,n,m,y]=a.map((v,k)=>v+t*(b[k]-v))
    const h=height*(.94+.055*Math.cos(s*2.1)+.11*random())
    const angle=Math.atan2(m,n)
    for(const side of [-1,1]){
     const outward=angle+(side<0?Math.PI:0)
     for(let k=0;k<7;k++){
      const d=side*(.065+.135*random()),u=(random()-.5)*.105
      const base=new Vector3(x+n*d-m*u,y+.205,z+m*d+n*u)
      const dir=outward+(random()-.5)*1.3
      const tint=greens[Math.floor(random()*greens.length)]
      const length=h*(.91+.15*random())
      const tilt=Math.PI/2-Math.atan((.035+.092*random())/length)
      fan(batch,base,dir,tilt,.43+.09*random(),length,Math.floor(random()*4),tint,.79+.47*random())
     }
     const crown=new Vector3(x,y+.20+h*.88,z)
     fan(batch,crown,outward,.13+.36*random(),.48,.36,Math.floor(random()*4),greens[2],1.12)
    }
   }
  }
 }
}
