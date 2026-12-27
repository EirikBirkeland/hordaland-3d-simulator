// E39 south from the Lille Matretunnelen portal. Each row describes the
// pavement, the natural ground above a bore and the *outgoing* span.
import {alignment} from './alignment.js'

export function southRoad(){
 const points=[],ys=[],cover=[],flags=[],halfWidths=[]
 let s=0
 const station=[]
 for(const [x,z,y,ground,flag] of alignment){
  const last=points.at(-1)
  if(last)s+=Math.hypot(x-last[0],z-last[1])
  station.push(s)
  points.push([x,z])
  ys.push(y)
  cover.push(ground??y)
  if(flag!==undefined)flags.push(flag)
 }
 // Masfjordtunnelen has a second climbing lane. Taper onto the approaches.
 const entry=flags.indexOf(1),exit=flags.indexOf(0,entry)
 for(const d of station){
  const distance=Math.max(station[entry]-d,d-station[exit],0)
  halfWidths.push(3.6+1.5*Math.max(0,1-distance/40))
 }
 return {id:661,kind:'trunk',ref:'E39',w:7.2,points,ys,cover,flags,halfWidths,refs:flags.map(()=>'E39')}
}
