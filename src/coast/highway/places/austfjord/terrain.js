import {getJSON} from '../../../../sites.js'

let source
export function loadAustfjord(){
 return source??=getJSON('public/data/fv570.json')
}

// Both the distant relief and its visible children use this index. Retire
// the old faces in place before the woodland is scattered on the slopes.
function retire(index,starts,offset=0){
 for(const i of starts){
  const k=i+offset
  index[k+1]=index[k+2]=index[k]
 }
}
export async function retireRim(g){
 const {remove}=await loadAustfjord()
 retire(g.index.array,remove.rim)
}

// The new relief straddles the seam between Masfjorden and the E39 survey.
// Copy exact float coordinates on the rim to avoid cracks after quantization.
export function austfjordTerrain(mesh,road,hills){
 if(road?.id!==663||!hills)return mesh
 const {pos663,idx663,tiles,remove,offset,rim}=hills
 const pos=new Float32Array(mesh.pos.length+pos663.length)
 const idx=new Uint32Array(mesh.idx.length+idx663.length)
 const vertex=mesh.pos.length/3,start=mesh.idx.length
 pos.set(mesh.pos);idx.set(mesh.idx)
 retire(idx,remove.bergen,offset)
 for(let i=0;i<pos663.length;i++)pos[mesh.pos.length+i]=pos663[i]*.01
 for(let i=0;i<idx663.length;i++)idx[start+i]=idx663[i]+vertex
 for(const [i,j] of remove.seam){
  const old=j<0?mesh.pos:rim.attributes.position.array
  const k=j<0?old.length+3*j:3*j
  pos.set(old.subarray(k,k+3),mesh.pos.length+i*3)
 }
 const ranges=tiles.map(([a,b,x,y,z,r])=>[a+start,b+start,x,y,z,r])
 return {pos,idx,tiles:mesh.tiles.concat(ranges)}
}
