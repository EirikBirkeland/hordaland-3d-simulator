// Signed survey IDs join through roads in driving order. Trim the ends well
// clear of the slipways, the Matre hairpins and any crossing traffic. Values
// following each list are cruise m/s, mean headway (s), start and end (m).
const runs=[
 [[500,501,-657,-645],16,145,0,14700],       // Fv570 via Hosteland
 [[502],16.5,157,360,13300],                 // Fv571 to Eikemo
 [[502],20,111,21600,27350],                 // E39 towards Matre
 [[608,637,638,-631],20,119,390,9100],       // E39 through Kringla
 [[603],20,105,700,8840],                    // E39 south of Ytre Oppedal
 [[612,-619,620,-647],17,164,660,30300],     // Fv57 via Leversund
 [[622],15,181,320,14800],                   // Fv602 west of Takle
 [[648,-626,627,651,653,654,656],14,190,480,21700] // Fv5582 to Byrknes
]

const {max,min,hypot,atan2,sqrt,sin,cos}=Math
const mix=(a,b,t)=>a+(b-a)*t

// Interpolate each wheel track from the surveyed centres and widths. A
// shared station table lets the two lanes slow for the same bend without
// accumulating integration error or letting a faster car catch a slow one.
function course(roads,[ids,cruise,gap,start,end]){
 const rows=[]
 let distance=0,x0,z0
 for(const id of ids){
  const road=roads.get(Math.abs(id))
  if(!road)return
  const {points,ys,flags}=road
  for(let j=0;j<points.length;j++){
   const i=id>0?j:points.length-1-j,[x,z]=points[i]
   if(x0!==undefined){
    const ds=hypot(x-x0,z-z0)
    if(!ds)continue
    distance+=ds
   }
   x0=x;z0=z
   if(distance<start||distance>end)continue
   const w=road.halfWidths?.[i]??road.w/2
   rows.push({x,z,y:ys[i],w,s:distance-start,t:0,v:cruise,dark:flags?.[i]===1?1:0})
  }
 }
 if(rows.length<3)return
 const last=rows.length-1
 for(let i=0;i<=last;i++){
  const a=rows[max(0,i-1)],p=rows[i],b=rows[min(last,i+1)]
  const dx=b.x-a.x,dz=b.z-a.z,k=.5*p.w/hypot(dx,dz)
  p.nx=-dz*k;p.nz=dx*k
  if(!i||i===last)continue
  // Estimate curvature over a few car lengths, not individual centimetre
  // steps of the survey. Limit side acceleration in bends to about 2 m/s².
  const u=rows[max(0,i-2)],v=rows[min(last,i+2)]
  const turn=(p.x-u.x)*(v.z-p.z)-(p.z-u.z)*(v.x-p.x)
  const curve=2*Math.abs(turn)/((p.s-u.s)*(v.s-p.s)*(v.s-u.s))
  if(curve>0)p.v=min(cruise,max(6,sqrt(2.1/curve)))
 }
 // Envelope in both directions. Use v² = u² + 2as to brake before a
 // corner, then integrate time with constant acceleration on each chord.
 for(let i=last-1;i>=0;i--){
  const a=rows[i],b=rows[i+1]
  a.v=min(a.v,sqrt(b.v*b.v+2.6*(b.s-a.s)))
 }
 for(let i=1;i<=last;i++){
  const a=rows[i-1],b=rows[i]
  b.v=min(b.v,sqrt(a.v*a.v+2.6*(b.s-a.s)))
  b.t=a.t+2*(b.s-a.s)/(a.v+b.v)
 }
 const length=rows[last].s,duration=rows[last].t
 function search(value,key){
  let lo=0,hi=last
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(rows[mid][key]<=value)lo=mid
   else hi=mid
  }
  return lo
 }
 function station(t){
  const i=search(t,'t'),a=rows[i],b=rows[i+1],dt=t-a.t
  return a.s+dt*(a.v+.5*(b.v-a.v)*dt/(b.t-a.t))
 }
 function lane(s,dir,pass){
  const i=search(s,'s'),a=rows[i],b=rows[i+1]
  const f=(s-a.s)/(b.s-a.s)
  let side=dir
  if(pass){
   const u=max(0,min(1,(48-Math.abs(pass.s-s))/40))
   side*=1+pass.shift*u*u*(3-2*u)
  }
  return {x:mix(a.x+side*a.nx,b.x+side*b.nx,f),z:mix(a.z+side*a.nz,b.z+side*b.nz,f),
   y:mix(a.y,b.y,f),speed:mix(a.v,b.v,f),dark:mix(a.dark,b.dark,f)}
 }
 function pose(s,dir,pass){
  // Average across a short wheelbase to round the chord joins; pitch and
  // ride height come from the front and rear tyre contacts, even on decks.
  const p=lane(s,dir,pass),a=lane(s-dir*1.4,dir,pass),b=lane(s+dir*1.4,dir,pass)
  const u=lane(s-dir*4,dir,pass),v=lane(s+dir*4,dir,pass)
  const dx=b.x-a.x+.26*(v.x-u.x),dz=b.z-a.z+.26*(v.z-u.z)
  const turn=(p.z-u.z)*(v.x-p.x)-(p.x-u.x)*(v.z-p.z)
  p.x+=(a.x+b.x-2*p.x)*.26
  p.z+=(a.z+b.z-2*p.z)*.26
  p.y=(a.y+b.y)*.5+.004
  p.yaw=atan2(-dx,-dz)
  p.pitch=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
  p.steer=atan2(2.76*turn,64)
  p.brake=u.speed-v.speed>.35
  p.dark=.25*(u.dark+2*p.dark+v.dark)
  return p
 }
 // Use the tangent *at the rider*. A car coming round the next switchback
 // may have the same compass heading as the motorcycle until the last bend.
 function locate(body){
  let best=250**2,i=-1
  const score=j=>{
   const p=rows[j]
   const d=(p.x-body.x)**2+(p.y-body.y)**2+(p.z-body.z)**2
   if(d<best){best=d;i=j}
  }
  for(let j=0;j<=last;j+=16)score(j)
  if(i===-1)return
  const hi=min(last,i+16)
  for(let j=max(0,i-16);j<=hi;j++)score(j)
  const p=rows[i],right=p.w*.5
  const dx=body.x-p.x,dz=body.z-p.z
  const offset=(p.nx*dx+p.nz*dz)/right
  const along=(p.nz*dx-p.nx*dz)/right
  const s=p.s+along,t=p.t+along/p.v
  const alignment=body.heading==null?0:(p.nz*sin(body.heading)+p.nx*cos(body.heading))/right
  return {s,t,offset,right,alignment,d:sqrt(best),height:body.y-lane(s,0).y}
 }
 return {ids,rows,gap,length,duration,station,lane,pose,locate}
}

export function routes(roads){
 const map=new Map(roads.map(r=>[r.id,r]))
 return runs.map(run=>course(map,run)).filter(Boolean)
}
