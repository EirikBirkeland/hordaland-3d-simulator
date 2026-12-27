import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const {cos,sin,PI,min,sign}=Math
const slate=[0x505453,0x757670,0x62645a,0x56595c,0x807466,0x46494a]
const wood=[0x816c51,0x726049,0x938261,0x695a47]
const iron=0x594438,rust=0x875034

// Loose material on the slope, in ship stations. Sample at each footprint,
// including the heels of the stones, to account for both list and trim.
export function scour(w){
 const rand=random(3221944),jitter=()=>rand()-rand()
 const pick=palette=>palette[Math.floor(rand()*palette.length)]
 const positions=[],colors=[],indices=[],tint=new T.Color()
 function site(x,z,angle){
  const c=cos(angle),s=sin(angle)
  return (u,v,h)=>{
   const a=x+u*c-v*s,b=z+u*s+v*c
   return [a,w.floor(a,b)+h,b]
  }
 }
 function point(p,color,value=1){
  tint.setHex(color).multiplyScalar(value)
  colors.push(tint.r,tint.g,tint.b)
  return positions.push(...p)/3-1
 }
 function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
 function flush(fine){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  w.add(g,null,fine)
  positions.length=colors.length=indices.length=0
 }

 // Broken deck boards. The fibres run all the way to the irregular ends.
 // The dark sides extend below the bed, even on the high side of a split.
 function plank(at,start,end,v,width){
  const color=pick(wood),shade=.83+.26*rand(),rise=.026+.008*rand()
  let last
  for(let j=0;j<=6;j++){
   const z=v+width*(j/6-.5)
   const a=start-.19*rand()**2,b=end+.26*rand()**2
   const value=shade*(j%2?.81:1.16)
   const row=[point(at(a,z,-.027),color,.24),point(at(a,z,rise+.004*jitter()),color,value),
              point(at(b,z,rise+.004*jitter()),color,value*.87),point(at(b,z,-.027),color,.24)]
   if(last)for(let i=0;i<3;i++)quad(last[i],row[i],row[i+1],last[i+1])
   if(j===0)quad(...row)
   if(j===6)quad(...row.slice().reverse())
   last=row
  }
 }
 const panel=site(16.74,5.13,.37)
 for(const [v,a,b] of [[-.36,-.95,.59],[-.18,-.88,1.02],[0,-.93,.82],[.36,-.82,.33]]){
  plank(panel,a,b,v,.171)
 }
 // A missing board leaves daylight between the two iron straps.
 for(const x of [-.56,.21]){
  const row=u=>[point(panel(u,-.42,.019),iron,.44),point(panel(u,-.42,.048),rust),
                point(panel(u,.42,.048),rust),point(panel(u,.42,.019),iron,.44)]
  const a=row(x-.042),b=row(x+.042)
  for(let i=0;i<4;i++)quad(b[i],a[i],a[(i+1)%4],b[(i+1)%4])
  quad(...a.reverse())
  quad(...b)
  for(const v of [-.36,-.18,0,.36]){
   w.tube(panel(x,v,.039),panel(x,v,.064),.021,0xaa7851,true,6,.014)
  }
 }
 for(const [x,z,angle,length,width] of [
  [18.25,5.96,-.21,.94,.16],[3.08,2.48,.69,1.27,.21],
  [7.22,-4.19,-.28,2.09,.19],[7.74,-4.78,-.49,1.41,.16],
  [27.31,-4.61,.36,1.96,.18],[26.63,-5.38,.57,1.12,.11]
 ])plank(site(x,z,angle),-.5*length,.5*length,0,width)

 // Half a flanged collar in front of the crushed funnel. Both ends
 // disappear into silt. The rolled outer edge stands proud of the web.
 const at=site(23.31,-8.38,.16)
 let last
 for(let i=0;i<=18;i++){
  const t=i/18,angle=-2.96+2.81*t,h=.058*sin(PI*t)-.019
  const radial=(r,y)=>at(cos(angle)*r,sin(angle)*r*.84,y)
  const r=.76+.026*sin(5*angle)+.008*jitter()
  const row=[point(radial(r-.105,-.038),iron,.42),point(radial(r-.105,h),iron),
             point(radial(r+.032,h),rust),point(radial(r+.042,h+.017),0xa76d42),
             point(radial(r+.065,h+.017),rust),point(radial(r+.065,-.038),iron,.44)]
  if(last)for(let j=0;j<5;j++)quad(last[j],row[j],row[j+1],last[j+1])
  if(i%2===0&&h>.001&&i!==10){
   w.tube(radial(r-.036,h-.01),radial(r-.036,h+.021),.023,0x9a714d,true,7,.015)
  }
  last=row
 }

 // A few pockets of broken slate against the turn of the bilge and the
 // fallen spars. Smaller fragments trail down the slope towards the stern.
 function stone(x,z,r,yaw,color){
  const at=site(x,z,yaw),large=r>.17,n=large?7:5
  const h=min(.072,r*(.22+.23*rand())),width=r*(.43+.37*rand())
  const crown=point(at(.16*r*jitter(),.19*width*jitter(),h),color,1.09)
  const rings=[]
  for(let i=0;i<n;i++){
   const angle=(i+.21*jitter())*2*PI/n
   const k=1+.17*jitter(),u=r*cos(angle)*k,v=width*sin(angle)*k
   const shade=.89+.21*jitter(),cut=.65+.21*rand()
   const column=[point(at(u,v,-.008-.34*h),color,.19)]
   if(large)column.push(point(at(u*.97,v*.97,h*.34),color,.53*shade))
   column.push(point(at(u*cut,v*cut,h*(.52+.44*rand())),color,shade))
   rings.push(column)
  }
  for(let i=0;i<n;i++){
   const a=rings[i],b=rings[(i+1)%n]
   for(let j=1;j<a.length;j++)quad(a[j-1],a[j],b[j],b[j-1])
   indices.push(crown,b.at(-1),a.at(-1))
  }
 }
 const chips=[]
 for(const [x,z,r,yaw] of [
  [-.44,1.09,.55,.21],[3.57,-1.12,.49,-.66],[6.74,2.48,.37,.45],
  [9.55,-2.79,.42,-.13],[14.28,-2.81,.56,-.61],[15.19,1.82,.45,.75],
  [19.24,-7.31,.39,-.2],[21.64,-2.88,.53,-.41],[24.83,-8.38,.36,-.52],
  [24.28,2.19,.46,.61],[29.8,-2.83,.48,-.92],[32.64,1.28,.37,.49],
  [35.62,-1.79,.43,-.22]
 ]){
  const host=pick(slate),taken=[[x,z,r]]
  stone(x,z,r,yaw,host)
  for(let i=0;i<21;i++){
   const t=rand(),size=r*(.11+.61*rand()**2*(1-.79*t))
   const a=x+2.45*t+.85*jitter(),b=z+sign(z)*(.97*t+.83*jitter())
   if(taken.some(([u,v,s])=>(a-u)**2+(b-v)**2<(size+s)**2))continue
   taken.push([a,b,size])
   const fragment=[a,b,size,yaw+1.38*jitter(),rand()<.52?host:pick(slate)]
   if(size<.105)chips.push(fragment)
   else stone(...fragment)
  }
 }
 flush(false)
 for(const chip of chips)stone(...chip)
 flush(true)
}
