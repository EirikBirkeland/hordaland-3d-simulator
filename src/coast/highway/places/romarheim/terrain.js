import {shapeLake} from '../../../storevatnet/basin.js'
// Mesh patch from tools/roads/romarheim_dem.py. Keep the surveyed lake
// banks, and cut only the actual roadway into the mountain survey.
const {floor,max,min,sqrt}=Math
function fade(u){
 const t=max(0,min(u,1))
 return t*t*(3-2*t)
}
function corridor({points,ys,flags=[],halfWidths=[]}){
 const cells=new Map()
 for(let i=0;i<points.length-1;i++){
  const [x,z]=points[i],[xx,zz]=points[i+1]
  for(let a=floor((min(x,xx)-28)/48);a<=floor((max(x,xx)+28)/48);a++)
   for(let b=floor((min(z,zz)-28)/48);b<=floor((max(z,zz)+28)/48);b++){
    const key=a*2048+b
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(i)
   }
 }
 return (x,z)=>{
  const spans=cells.get(floor(x/48)*2048+floor(z/48))
  if(!spans)return
  let best=28**2,k=-1,u
  for(const i of spans){
   const [a,b]=points[i],dx=points[i+1][0]-a,dz=points[i+1][1]-b
   const t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   const d=(x-a-t*dx)**2+(z-b-t*dz)**2
   if(d<best){best=d;k=i;u=t}
  }
  if(k>=0)return {d:sqrt(best),h:ys[k]+u*(ys[k+1]-ys[k]),flag:flags[k],w:halfWidths[k]??3.6}
 }
}
function grade(road){
 const nearest=corridor(road)
 const entrance=nearest(15849,-3261)
 const rest=corridor({
  points:[[15849,-3261],[15850,-3265],[15852,-3271],[15852,-3278],[15850,-3283],
   [15846,-3287],[15840,-3290],[15830,-3291],[15757,-3298],[15705,-3304],[15697,-3304],
   [15687,-3303],[15674,-3300],[15669,-3297],[15664,-3293],[15660,-3287],[15658,-3282],[15656,-3277],[15662,-3228]],
  ys:[(entrance?.h??344.25)-.12,343.8,343.2,342.6,342,341.5,341,340.5,340.5,336,335,334,333,332.5,332,331.4,331,330.5,329.5]
 })
 return (x,y,z)=>{
  if(x>15630&&x<15880&&z> -3340&&z< -3210){
   const d=max(15762-x,x-15826,-3308-z,z+3290)
   y+=(340.5-y)*fade(1-d/14)
   const lane=rest(x,z)
   if(lane)y+=(lane.h-y)*fade((14-lane.d)/10)
  }
  const r=nearest(x,z)
  if(!r)return y
  const {d,h,flag,w}=r
  if(flag===2)return min(y,h-.4+max(0,d-w-1)*2)
  // Preserve the surveyed hills above the tunnel. Only surface roads
  // have an exposed roadbed, including the shoulders at each approach.
  if(flag===1)return y
  return y+(h-.16-y)*fade(1-(d-w-1.8)/15)
 }
}
export function mountains(mesh,hills,road){
 if(!hills||!road)return mesh
 const {pos661,idx661,tiles,horizon}=hills
 const pos=new Float32Array(mesh.pos.length+pos661.length)
 const idx=new Uint32Array(mesh.idx.length+idx661.length)
 pos.set(mesh.pos)
 idx.set(mesh.idx)
 const gradeAt=grade(road)
 // Grade the bridge abutments on both sides of the survey boundary.
 for(let i=0;i<mesh.pos.length;i+=3){
  const x=pos[i],z=pos[i+2]
  if(z>=-7094&&z< -6800&&x>15556&&x<15712)pos[i+1]=gradeAt(x,pos[i+1],z)
 }
 for(let i=0;i<pos661.length;i+=3){
  const x=pos661[i]*.01,z=pos661[i+2]*.01,j=mesh.pos.length+i
  let y=pos661[i+1]*.01
  if(horizon&&x<11900&&z>=-800)y+=(horizon(11298,z)-y)*fade((11900-x)/602)
  pos[j]=x;pos[j+1]=shapeLake(x,gradeAt(x,y,z),z);pos[j+2]=z
 }
 const offset=mesh.idx.length
 for(let i=0;i<idx661.length;i++)idx[offset+i]=idx661[i]+mesh.pos.length/3
 const ranges=tiles.map(([a,b,x,y,z,r])=>[a+offset,b+offset,x,y,z,r+Math.abs(y)])
 return {pos,idx,tiles:mesh.tiles.concat(ranges)}
}
