// The baked roadbed and lake banks share one collision and render mesh.
// Retire the temporary southern coast of Romarheim in place, preserving
// both the old tile ranges and seed indices of existing vegetation.
export function bergenTerrain(mesh,hills,road){
 if(!hills||road?.id!==662)return mesh
 const {pos662,idx662,tiles,remove,offset,horizon}=hills
 const pos=new Float32Array(mesh.pos.length+pos662.length)
 const idx=new Uint32Array(mesh.idx.length+idx662.length)
 pos.set(mesh.pos)
 idx.set(mesh.idx)
 for(const i of remove){
  const k=i+offset
  idx[k+1]=idx[k+2]=idx[k]
 }
 for(let i=0;i<pos662.length;i+=3){
  const x=pos662[i]*.01,z=pos662[i+2]*.01,j=mesh.pos.length+i
  let y=pos662[i+1]*.01
  // Meet both sides of the older offshore survey at its SE corner.
  if(horizon&&x<11900&&z<11580){
   const u=Math.min(x,11298),v=Math.min(z,10978)
   const t=Math.min(1,Math.hypot(x-u,z-v)/602)
   y+=(horizon(u,v)-y)*(1-t*t*(3-2*t))
  }
  pos[j]=x;pos[j+1]=y;pos[j+2]=z
 }
 const vertex=mesh.pos.length/3,start=mesh.idx.length
 for(let i=0;i<idx662.length;i++)idx[start+i]=idx662[i]+vertex
 const ranges=tiles.map(([a,b,x,y,z,r])=>[a+start,b+start,x,y,z,r])
 return {pos,idx,tiles:mesh.tiles.concat(ranges)}
}
