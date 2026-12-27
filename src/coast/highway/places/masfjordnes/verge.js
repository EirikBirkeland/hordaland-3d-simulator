// Distance along the surveyed centreline. +Z faces away from the ferry in
// the returned village frame. +X follows the rider's left-hand shoulder.
export function chainage(points){
 const s=[0]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i]
  s.push(s.at(-1)+Math.hypot(X-x,Z-z))
 }
 return s
}

export function station(road,s,offset=0){
 const {points,ys}=road,d=road.distances??chainage(points)
 let i=0,j=points.length-1
 s=Math.max(0,Math.min(d[j],s))
 while(j-i>1){
  const k=(i+j)>>1
  if(d[k]<=s)i=k
  else j=k
 }
 const [x,z]=points[i],[X,Z]=points[j]
 const length=d[j]-d[i],dx=(X-x)/length,dz=(Z-z)/length,t=s-d[i]
 return {x:x+dx*t+dz*offset,z:z+dz*t-dx*offset,
  y:ys[i]+(ys[j]-ys[i])*t/length,yaw:Math.atan2(dx,dz)}
}
