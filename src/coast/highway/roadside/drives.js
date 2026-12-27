import {concrete} from '../../village/finishes.js'

const {abs,min,max,hypot}=Math
const limit=(x,r)=>min(r,max(-r,x))
const ease=x=>x*x*(3-2*x)
const gravel=[0xa09784,0x938d80,0xa1988a,0x92856e]
const asphalt=[0x6b6a64,0x706f69,0x656666]
const chips=[0xc0b69c,0x6f695e,0x99968f,0x807663]

// Aim for the road-facing wall of the oriented footprint. Allow a bend
// when the entrance has been shifted along the road to clear a post.
function approach(p,home){
 const dx=home.x-p.x,dz=home.z-p.z
 if(hypot(dx,dz)>32)return
 const c=Math.cos(home.yaw),s=Math.sin(home.yaw)
 let x=s,z=c,w=home.w,d=home.d
 if(abs(c*p.nx-s*p.nz)>abs(s*p.nx+c*p.nz)){
  x=c;z=-s;w=home.d;d=home.w
 }
 if(x*p.nx+z*p.nz<0){x=-x;z=-z}
 const along=x*p.tx+z*p.tz,out=x*p.nx+z*p.nz
 const u=dx*p.tx+dz*p.tz-along*(d/2+1.15)
 const v=dx*p.nx+dz*p.nz-out*(d/2+1.15)
 const shift=limit(u,max(0,min(3,.24*(v-2))))
 const length=v+(u-shift)*along/out
 if(length<4||length>30||abs(u-shift)>out*(w/2-.55))return
 return {along,out,length,shift}
}

// Lay the drive just above the same terrain triangles the rider sees.
// Fit the full width before accepting an entrance, so neither wheel track
// dives into a hillside. Tip each side down into the turf at the toe.
export function drive(site,s,side,home){
 const p=site.sample(s,side),target=approach(p,home)
 if(!target)return false
 const {along,out,length,shift}=target
 const rand=i=>site.hash(home.id,400+i)
 const farm=['farm','barn','cabin','shed'].includes(home.kind)
 const paved=rand(0)<(farm ? .06 : .38)
 const width=1.36+.19*rand(1)+(paved ? .11 : 0)
 const palette=paved?asphalt:gravel
 const color=palette[Math.floor(rand(2)*palette.length)]
 const lip=asphalt[Math.floor(rand(3)*asphalt.length)]
 const rows=[],n=Math.ceil((length-1.34)/2.05)
 for(let j=-1;j<=n;j++){
  const d=j<0 ? .12 : 1.34+(length-1.34)*j/n
  const flare=max(0,1-d/3.1)**2
  const end=ease(max(0,1-(length-d)/min(length-1.34,6)))
  const span=width+(2.74-width)*flare+.38*end
  const toe=span+.35+.12*rand(j+6)
  const offset=shift*ease(max(0,(d-2)/(length-2)))
  const x=p.x+d*p.nx+offset*p.tx,z=p.z+d*p.nz+offset*p.tz
  const tx=p.tx+end*((out-1)*p.tx-along*p.nx)
  const tz=p.tz+end*((out-1)*p.tz-along*p.nz)
  const ground=u=>site.height(x+tx*u,z+tz*u)
  if(j>0&&!site.clear(x,z,toe+.12,home))return false
  if(j===0)for(const u of [-1.65,0,1.65]){
   if(!site.clear(x+tx*u,z+tz*u,1.02,home))return false
  }
  const left=ground(-span),right=ground(span),middle=ground(0)
  let slope,y
  // The first strip crosses the existing half-metre gravel shoulder.
  // Seat its inner edge under the pavement and ease away from the road.
  if(j<=0){
   slope=(site.sample(s+span,side).y-site.sample(s-span,side).y)/(2*span)
   y=p.y-(j<0 ? .05 : .054)
  }else{
   slope=limit((right-left)/(2*span),.085)
   y=max(middle,left+slope*span,right-slope*span,
    ground(-.75)+.75*slope,ground(.75)-.75*slope)+.108
  }
  if(!(y>.2))return false
  rows.push({x,z,d,tx,tz,y,slope,span,toe,flare,end,
   low:min(left+slope*span,right-slope*span,middle),
   a:ground(-toe)-.09,b:ground(toe)-.09})
 }
 // Carry a gentle grade over small hollows. Decline sites that would
 // need a retaining wall, or where the fill would overtop the shoulder.
 for(let i=2;i<rows.length;i++){
  const a=rows[i-1],b=rows[i]
  b.y=max(b.y,a.y-.155*(b.d-a.d))
 }
 for(let i=rows.length-1;i>0;i--){
  const a=rows[i-1],b=rows[i]
  if(b.y-b.low>.5)return false
  if(i>2)a.y=max(a.y,b.y-.155*(b.d-a.d))
  else if(b.y-a.y>.155*(b.d-a.d))return false
 }
 return g=>surface(g,rows,side,site.height,color,lip,paved,rand)
}

// Embed loose aggregate in the actual mouth triangles. Scatter it off
// the compressed wheel paths, including a few chips on the asphalt lip.
function scatter(g,a,b,c,rand,i){
 const t=.11+.63*rand(i),u=(.92-t)*rand(i+1)
 const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*t+(c[k]-v)*u)
 const r=.026+.036*rand(i+2),angle=6.28*rand(i+3)
 const dx=r*Math.cos(angle),dz=r*Math.sin(angle)
 const tip=[x,y+.49*r,z]
 const p=[x+dx,y-.012,z+dz],q=[x-.84*dz,y-.012,z+.84*dx]
 const f=[x-dx+.68*dz,y-.012,z-dz-.68*dx]
 const tint=chips[Math.floor(rand(i+4)*chips.length)]
 g.tri(p,q,tip,tint)
 g.tri(q,f,tip,tint)
 g.tri(f,p,tip,tint)
}

function surface(g,rows,side,height,color,lip,paved,rand){
 const grit=g.finish(concrete,[2.1,0,0],[0,0,2.1])
 const lane=grit(color),apron=grit(lip),bank=grit(0x867963),close=g.near(100)
 let prev
 for(const [i,r] of rows.entries()){
  const {x,z,tx,tz,y,slope,span,toe,flare,end}=r
  const point=(u,h)=>[x+u*tx,h,z+u*tz]
  const wheel=.77+.24*flare+.035*Math.sin(r.d*.91)
  const half=.19+.09*flare+.075*end
  const crown=i<2||paved ? .006 : .019
  const offsets=[-toe,-span,-wheel-half,-wheel+half,wheel-half,wheel+half,span,toe]
  const row=offsets.map((u,k)=>point(u,k===0?r.a:k===7?r.b:y+slope*u-(k===1||k===6?crown:0)))
  if(prev){
   const top=i===1?apron:lane
   const wear=paved||i===1 ? .91 : .78
   for(let k=0;k<7;k++){
    const tone=k===0?[.55,.55,.95,.95]:k===6?[.95,.95,.55,.55]:
     k===2||k===4?[wear,wear,wear,wear]:undefined
    g.quad(prev[k],row[k],row[k+1],prev[k+1],k===0||k===6?bank:top,tone)
    if(i<=2&&(k===1||k===5||k===3&&!paved)){
     const seed=32+90*i+10*k
     scatter(close,row[k],prev[k],row[k+1],rand,seed)
     if(!paved)scatter(close,row[k+1],prev[k],prev[k+1],rand,seed+5)
    }
   }
  }
  if(i===rows.length-1){
   const rim=row.map(([u,,v])=>{
    const X=u-side*.48*tz,Z=v+side*.48*tx
    return [X,height(X,Z)-.08,Z]
   })
   for(let k=0;k<7;k++)g.quad(row[k],rim[k],rim[k+1],row[k+1],bank,[1,.54,.54,1])
  }
  prev=row
 }
}
