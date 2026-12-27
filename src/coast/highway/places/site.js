// Only build against the local strip of each approach. The full polyline
// remains available for reading its flags, bearings and survey heights.
export function localSite(pin,g,height,objects,network){
 const {x,z}=pin,segments=[]
 const buildings=objects.filter(b=>Math.hypot(x-b.x,z-b.z)<=110+b.r)
 const roads=network.filter(({points,halfWidths,w})=>{
  const before=segments.length
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i]
   if(Math.max(a,u)<x-150||Math.min(a,u)>x+150||
      Math.max(b,v)<z-150||Math.min(b,v)>z+150)continue
   const dx=u-a,dz=v-b,r=halfWidths?.[i-1]??w/2
   segments.push({a,b,dx,dz,r,dr:(halfWidths?.[i]??w/2)-r,inv:1/(dx*dx+dz*dz||1)})
  }
  return segments.length>before
 })
 function clearance(X,Z){
  let best=Infinity
  for(const {a,b,dx,dz,r,dr,inv} of segments){
   const u=X-a,v=Z-b,t=Math.min(1,Math.max(0,(dx*u+dz*v)*inv))
   best=Math.min(best,Math.sqrt((u-t*dx)**2+(v-t*dz)**2)-r-t*dr)
  }
  return best
 }
 return {...pin,g:g.near(520),height,buildings,roads,clearance}
}
