// Restrict a horizontal substep. The caller handles eye height and decks.
export function slope(p,previous,height,maxRise=.008,grade=1){
 const {x,z}=previous,dx=p.x-x,dz=p.z-z
 const start=height(x,z)
 if(!dx&&!dz)return start
 const end=height(p.x,p.z),run=Math.hypot(dx,dz)
 if(end-start<=Math.max(maxRise,grade*run)+1e-8)return end

 // Sample across the rejected step so an abrupt bank has a normal even
 // when both the old and proposed positions lie on flat ground.
 const mx=x+dx*.5,mz=z+dz*.5
 const nx=height(mx+run,mz)-height(mx-run,mz)
 const nz=height(mx,mz+run)-height(mx,mz-run)
 if(nx*dx+nz*dz>0){
  const along=(nz*dx-nx*dz)/(nx*nx+nz*nz)
  const sx=nz*along,sz=-nx*along,slide=Math.hypot(sx,sz)
  if(slide>1e-8){
   // A second face at a ridge can block even the projected step.
   const y=height(x+sx,z+sz)
   if(y-start<=Math.max(maxRise,grade*slide)+1e-8){
    p.x=x+sx
    p.z=z+sz
    return y
   }
  }
 }
 p.x=x
 p.z=z
 return start
}
