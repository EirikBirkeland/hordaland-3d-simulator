// Southbound survey ribbon shared with return traffic. Span metadata lives
// on the outgoing edge. The final point has no speed limit or lane count.
import {alignment,structures} from './alignment.js'

export function bergenRoad(){
 const points=[],ys=[],cover=[],flags=[],refs=[],limits=[],lanes=[]
 for(const [x,z,y,ground,flag,limit,count,waterfront] of alignment){
  points.push([x,z])
  ys.push(y)
  cover.push(ground??y)
  if(flag===undefined)continue
  flags.push(flag)
  refs.push(waterfront?'577':'E39')
  limits.push(limit)
  lanes.push(count)
 }
 return {id:662,kind:'trunk',ref:'E39',w:7.2,points,ys,cover,flags,refs,limits,lanes,structures}
}
