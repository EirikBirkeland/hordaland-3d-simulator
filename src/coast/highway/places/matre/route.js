// Sognevegen from the Fv5444 turn to the south mouth of Lille Matretunnelen.
// OpenStreetMap contributors, ODbL, tools/roads/region.json, 2026-12-26.
// Ways 368033866–868 and 368033870. X and Z in the regional grid, flag
// on the outgoing span. Survey nodes at the bridge and portals stay fixed.
const path=[
 [15565.87,-7315.97],[15570.58,-7312.98],[15589.23,-7301.79],
 [15605.84,-7293.53],[15629.24,-7282.11],[15641.91,-7275.17],
 [15653.26,-7267.75],[15661.77,-7261.31],[15669.76,-7253.83],
 [15676.62,-7245.60],[15683.23,-7236.12],[15688.67,-7226.95],
 [15692.65,-7218.87],[15696.03,-7210.62,2],[15698.31,-7202.80,2],
 [15700.06,-7195.36],[15701.52,-7186.61],[15702.65,-7178.58],
 [15703.53,-7167.53],[15703.85,-7154.29,1],[15703.60,-7145.92,1],
 [15701.92,-7131.88,1],[15699.44,-7119.38,1],[15695.86,-7106.07,1],
 [15691.26,-7093.99]
]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function tangent(i){
 const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
 return [(b[0]-a[0])/distance(a,b),(b[1]-a[1])/distance(a,b)]
}

// Estimated grade eases onto a level bridge and climbs into the bore.
// Shared 3D samples feed traffic, tyre contacts, markings and the road cut.
export function matreRoad(){
 const points=[path[0].slice()],flags=[]
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],len=distance(a,b),n=Math.ceil(len/2)
  const u=tangent(i-1),v=tangent(i)
  for(let j=1;j<=n;j++){
   const t=j/n,f=1-t
   points.push([0,1].map(k=>a[k]+(b[k]-a[k])*t*t*(3-2*t)+len*t*f*(f*u[k]-t*v[k])))
   flags.push(a[2]??0)
  }
 }
 const ys=points.map(([,z])=>{
  if(z< -7210.62){
   const t=(-7210.62-z)/105.35
   return 5.9+.612*t*t*(2.35-1.35*t)
  }
  if(z<=-7195.36)return 5.9
  const t=(z+7195.36)/41.07
  return t<1?5.9+.5*t*t*(2-t):6.4+.01*(z+7154.29)
 })
 const cover=ys.map((y,i)=>flags[i]===1||flags[i-1]===1?25:y)
 return {id:660,kind:'trunk',ref:'E39',w:7.2,points,ys,cover,flags,refs:flags.map(()=>'E39')}
}
