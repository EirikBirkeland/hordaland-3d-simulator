// The chart and its original triangles keep their own sampler. Walking,
// shadows and vegetation can also query the exact tops of the outcrops.
// All the indexed meshes share a single sparse metre grid per site.
const surfaces=new WeakMap()
const {floor,min,max}=Math

function sampler(ground,cells){
 return function height(x,z){
  let h=ground(x,z)
  let cell=cells.get(floor(x)+4096*floor(z))
  while(cell){
   const {p,idx,faces}=cell
   for(let j=0;j<faces.length;j++){
    const i=faces[j],a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
    const X=x-p[a],Z=z-p[a+2]
    const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2]
    const f=Z*s-X*t,k=X*v-Z*u,det=v*s-u*t
    if(f<0||k<0||f+k>det)continue
    h=max(h,p[a+1]+(f*(p[b+1]-p[a+1])+k*(p[c+1]-p[a+1]))/det)
   }
   cell=cell.next
  }
  return h
 }
}

export function outcropSurface(field,geometry){
 let cells=surfaces.get(field)
 if(!cells){
  cells=new Map()
  surfaces.set(field,cells)
  field.outcropHeight=sampler(field.height,cells)
 }
 const p=geometry.attributes.position.array,idx=geometry.index.array
 for(let i=0;i<idx.length;i+=3){
  const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
  // The underside of a ledge cannot support feet or roots.
  const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2]
  if(v*s-u*t<=1e-8)continue
  const x1=floor(min(p[a],p[b],p[c])),x2=max(p[a],p[b],p[c])
  const z1=floor(min(p[a+2],p[b+2],p[c+2])),z2=max(p[a+2],p[b+2],p[c+2])
  for(let z=z1;z<=z2;z++)for(let x=x1;x<=x2;x++){
   const key=x+4096*z
   let cell=cells.get(key)
   if(!cell||cell.p!==p||cell.idx!==idx){
    cell={p,idx,faces:[],next:cell}
    cells.set(key,cell)
   }
   cell.faces.push(i)
  }
 }
}
