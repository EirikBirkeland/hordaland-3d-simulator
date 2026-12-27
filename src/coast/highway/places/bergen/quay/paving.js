import {concrete} from '../../../../village/finishes.js'
import {edge,quayY} from './wharf.js'

// Sections at constant x+z keep the two margins aligned even through
// the bends in Bryggen. The inland strip extends under the shop sills.
const fronts=[[1060,45800],[1077,45826],[1121,45860],[1186,45916],[1248,45976]]
const station=([x,z])=>x+z
function across(line,s){
  const i=line.findIndex(p=>station(p)>=s)
  const a=line[Math.max(0,i-1)],b=line[Math.max(1,i)]
  return a[0]+(b[0]-a[0])*(s-station(a))/(station(b)-station(a))
}

const cobbles=[0x99948c,0xaaa295,0xaaa79f,0x908c86,0x9f9b94]
function setts(frame,a,b,c,d){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.29)
  const at=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+.012,t*(q[2]-p[2])+p[2]]
  for(let i=0;i<n;i++){
    const l=(i+.03)/n,r=(i+.97)/n
    frame.quad(at(a,b,l),at(a,b,r),at(d,c,r),at(d,c,l),
      cobbles[(i*3+n)%5],[.84,1,1,.87])
  }
}

function endWall(frame,row,paint){
  const foot=([x,y,z])=>[x,y-1.8,z]
  for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i]
    frame.quad(a,b,foot(b),foot(a),paint,[1,1,.5,.5])
  }
}

export function paving({g,height,road}){
  const field=g.near(800),detail=g.near(90)
  const stone=g.finish(concrete,[2,0,2],[2,0,-2])
  const bands=[0x86837c,0xb8b3a8,0x79776f,0xa59f94,0x89847c,0xaaa296,0xa59d92].map(stone)
  const {points,ys,halfWidths,w}=road
  for(const side of [-1,1]){
    let prev
    for(let i=points.length-1;i>0;i--){
      const [x,z]=points[i],s=x+z
      if(s<station(edge[0]))break
      const [a,b]=points[i-1],[c,d]=points[i+1]??points[i]
      const k=side*Math.hypot(c-a,d-b)/(c-a+d-b)
      const curb=x+k*((halfWidths?.[i]??w/2)+.065),top=ys[i]+.13
      const point=(u,y)=>[u,y,s-u]
      const row=[point(curb,top-.65),point(curb,top),point(curb+k*.24,top),
        point(curb+k*.44,top),point(curb+k*2.75,top),point(curb+k*2.97,top)]
      if(side>0){
        const front=across(fronts,s)+1.6
        row.push(point(front,2.43),point(front+2,height(front+2,s-front-2)-.06))
      }else{
        const lip=across(edge,s),bench=lip+5*Math.SQRT1_2
        const y=quayY
        row.push(point(bench,Math.max(y,height(bench,s-bench)+.1)),point(lip,y))
      }
      const cap=row.slice(1)
      if(!prev)endWall(field,side>0?cap.reverse():cap,bands[0])
      if(station(points[i-1])<station(edge[0]))endWall(field,side>0?cap:cap.reverse(),bands[0])
      if(prev){
        const [start,end]=side>0?[row,prev]:[prev,row]
        for(let j=0;j<bands.length;j++){
          const corners=[start[j],end[j],end[j+1],start[j+1]]
          field.quad(...corners,bands[j])
          if(j===2)setts(detail,...corners)
        }
      }
      prev=row
    }
  }
}
