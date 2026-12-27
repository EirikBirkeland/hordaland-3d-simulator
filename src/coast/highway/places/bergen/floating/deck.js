// The box stays level above the fjord under the climbing viaduct. Its
// orthotropic deck plate forms the road bed only up to the ramp toe.
export function deck({g,point,edge}){
 const steel=g.near(1600)
 const web=[0x50636b,0x788b91,0x8e9ea1,0x53646b,0xabb5b5]
 const colors=[...web,0x778489,...web.reverse(),0x44565e]
 function section(s){
  function corner(side,inset,y){
   const [x,,z]=point(s,edge(s,side)-side*inset)
   return [x,y,z]
  }
  // Narrow projecting plate, bevels above and below the vertical
  // webs, and a 13 m flat soffit bearing on the pontoon saddles.
  const half=side=>[
   corner(side,0,10.88),corner(side,0,10.63),
   corner(side,1.45,10.63),corner(side,.15,9.28),
   corner(side,.15,6.85),corner(side,1.45,5.5)
  ]
  return [...half(-1).reverse(),...half(1)]
 }
 let a=section(0)
 function join(s){
  const b=section(s)
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   steel.quad(a[i],b[i],b[j],a[j],colors[i])
  }
  a=b
 }
 function cap(start){
  for(let i=0;i<5;i++){
   const face=[a[i],a[i+1],a[10-i],a[11-i]]
   if(!start)face.reverse()
   steel.quad(...face,0x62747b)
  }
 }
 cap(true)
 for(let s=8;s<861;s+=8)join(s)
 join(861)
 for(let s=864;s<1226;s+=8)join(s)
 // Match the start of the narrowing at the southern anchorage.
 for(const s of [1226,1232,1240,1246])join(s)
 cap(false)
}
