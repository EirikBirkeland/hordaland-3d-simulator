// The local X and Z axes follow Three's rotation about Y. Dimensions are
// full widths. A cylinder at eye level extends down by below and up by above.
const {sin,cos,sqrt,abs,max,min}=Math
const eps=1e-7

// Allow contact without treating roundoff at a rotated face as overlap.
function inside(dist2,r){
 return r>eps&&dist2<(r-eps)*(r-eps)
}

function overlaps(x,z,b,radius){
 const c=cos(b.yaw||0),s=sin(b.yaw||0)
 x-=b.x
 z-=b.z
 const dx=max(0,abs(x*c-z*s)-b.w*.5)
 const dz=max(0,abs(x*s+z*c)-b.d*.5)
 return inside(dx*dx+dz*dz,radius)
}

export function top(x,z,feet,blocks,radius,step){
 let y=-Infinity
 for(const b of blocks){
  if(b.top>y&&b.top<=feet+step+eps&&overlaps(x,z,b,radius))y=b.top
 }
 return y
}

// Resolve landings and head bumps before horizontal sliding. Only clamp
// while still over the same footprint, so a walker can leave a ledge.
export function clampVertical(p,previous,blocks,radius,below,above){
 const y=p.y
 for(const b of blocks){
  const land=previous.y-below>=b.top-eps&&p.y-below<b.top
  const bump=previous.y+above<=b.bottom+eps&&p.y+above>b.bottom
  if((land||bump)&&overlaps(previous.x,previous.z,b,radius)&&overlaps(p.x,p.z,b,radius))
   p.y=land?b.top+below:b.bottom-above
 }
 return p.y!==y
}

function separate(p,oldX,oldZ,b,r){
 const c=cos(b.yaw||0),s=sin(b.yaw||0)
 const w=b.w*.5,d=b.d*.5
 const x=(p.x-b.x)*c-(p.z-b.z)*s,z=(p.x-b.x)*s+(p.z-b.z)*c
 let nx=x-max(-w,min(w,x)),nz=z-max(-d,min(d,z))
 const dist2=nx*nx+nz*nz
 if(!inside(dist2,r))return false

 // Project onto the supporting plane at the previous closest point.
 // This retains movement along a wall and keeps us on the entry side
 // even if a short step put the centre inside a thin railing.
 const u=(oldX-b.x)*c-(oldZ-b.z)*s,v=(oldX-b.x)*s+(oldZ-b.z)*c
 const ax=u-max(-w,min(w,u)),az=v-max(-d,min(d,v))
 const prior2=ax*ax+az*az
 if(!inside(prior2,r)){
  const scale=((r+eps)*sqrt(prior2)-prior2-(x-u)*ax-(z-v)*az)/prior2
  nx=scale*ax
  nz=scale*az
 }else if(dist2>0){
  // Already overlapping, e.g. a moving vessel. Use the shortest exit.
  const scale=(r+eps)/sqrt(dist2)-1
  nx*=scale
  nz*=scale
 }else if(w-abs(x)<d-abs(z)){
  nx=(x<0?-1:1)*(w+r+eps)-x
 }else{
  nz=(z<0?-1:1)*(d+r+eps)-z
 }
 p.x+=nx*c+nz*s
 p.z+=nz*c-nx*s
 return true
}

// Called on short movement steps and a spatially filtered block list.
export function slide(p,previous,blocks,radius,below,above){
 const oldX=previous.x,oldZ=previous.z,feet=p.y-below,head=p.y+above
 for(let pass=0;pass<4;pass++){
  let hit=false
  for(const b of blocks){
   if(feet>=b.top-eps||head<=b.bottom+eps)continue
   if(separate(p,oldX,oldZ,b,radius))hit=true
  }
  if(!hit)return pass!==0
 }
 // A narrow V can force each projection back into the other wall.
 // Prefer a known good start to jittering or squeezing through it.
 for(const b of blocks){
  if(feet>=b.top-eps||head<=b.bottom+eps)continue
  if(overlaps(oldX,oldZ,b,radius))return true
 }
 p.x=oldX
 p.z=oldZ
 return true
}
