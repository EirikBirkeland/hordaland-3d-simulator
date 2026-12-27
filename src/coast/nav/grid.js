const {abs,cos,sin,floor}=Math
const cell=4,pad=1.001

function valid(b){
 return b!=null&&Number.isFinite(b.x)&&Number.isFinite(b.z)
  &&Number.isFinite(b.w)&&b.w>0&&Number.isFinite(b.d)&&b.d>0
  &&Number.isFinite(b.yaw??0)
}

// Register the padded world bounds once so a movement substep needs only one
// cell. Blocks and decks use separate indices, both retaining the raw objects.
export function index(items=[]){
 const columns=new Map(),loose=[],empty=[],result=[]
 for(const b of items){
  if(b?.dynamic){loose.push(b);continue}
  if(!valid(b))continue
  const a=b.yaw??0,c=abs(cos(a)),s=abs(sin(a))
  const rx=pad+(c*b.w+s*b.d)/2,rz=pad+(s*b.w+c*b.d)/2
  const x0=floor((b.x-rx)/cell),z0=floor((b.z-rz)/cell)
  const nx=floor((b.x+rx)/cell)-x0+1,nz=floor((b.z+rz)/cell)-z0+1
  // Avoid filling thousands of cells for a single oversized footprint.
  if(nx*nz>4096){loose.push(b);continue}
  for(let i=0;i<nx;i++){
   let column=columns.get(x0+i)
   if(!column)columns.set(x0+i,column=new Map())
   for(let j=0;j<nz;j++){
    let bin=column.get(z0+j)
    if(!bin)column.set(z0+j,bin=[])
    bin.push(b)
   }
  }
 }

 // Results are read-only and valid until the next query on this index.
 return function nearby(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return empty
  const bin=columns.get(floor(x/cell))?.get(floor(z/cell))??empty
  let found=false
  for(const b of loose){
   // Moving hulls can turn or cross cells between frames. The sum of
   // half-extents bounds either projected axis at every heading.
   if(!valid(b))continue
   const r=pad+(b.w+b.d)/2
   if(abs(x-b.x)>r||abs(z-b.z)>r)continue
   if(!found){
    result.length=0
    for(const item of bin)result.push(item)
    found=true
   }
   result.push(b)
  }
  return found?result:bin
 }
}
