// Optional bridge. Modifies only a new Float32Array, before terrain tiles build.
// Grid origin, north/south sign and waterLevel are read from the host city's data.
import {heightField,modernOffset} from './sites.js'
export function withVagen(host,meta,grid){
 const {half,cell,gridCount,gridRows=gridCount,waterLevel}=meta
 if(!(host instanceof Float32Array)||host.length!==gridCount*gridRows||!(cell>0))throw Error('Invalid heightmap')
 const shift=modernOffset(grid,meta)
 const {floor}=heightField(grid)
 const out=host.slice()
 let count=0
 for(let j=Math.max(0,Math.ceil((half+shift.z-grid.height/2)/cell));j<gridRows;j++){
  const z=j*cell-half-shift.z
  if(z>grid.height/2)break
  for(let i=Math.max(0,Math.ceil((half+shift.x-grid.width/2)/cell));i<gridCount;i++){
   const x=i*cell-half-shift.x
   if(x>grid.width/2)break
   const k=j*gridCount+i
   if(host[k]>waterLevel)continue
   const w=Math.min(1,(grid.width/2-Math.abs(x))/6,(grid.height/2-Math.abs(z))/6)
   if(w<=0)continue
   out[k]=host[k]+w*(waterLevel+floor(x,z)-host[k])
   count++
  }
 }
 if(!count)throw Error('This city map does not cover the charted water')
 return {heights:out,count,shift,toCity(localVector){return localVector.clone().add(shift)}}
}
