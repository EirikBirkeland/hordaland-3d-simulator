// Fv 564 seen west of Nordhordlandsbrua. OSM way 4596706, Flatøy to
// Holsnøy. SNL gives a 175 m cantilever span. Pier stations and grade
// are estimates, with 22 m clearance at the centre of the sound.
const deck=[
 [-2592.4,30967.2],[-2614.3,30986.5],[-2625.9,30995.9],
 [-2634.9,31002],[-2655.6,31015.4],[-2705.1,31045.5],
 [-2827.4,31121],[-2845.2,31133],[-2859.7,31144.8],
 [-2871.8,31156.4],[-2884.1,31170],[-2894.1,31182.4],[-2908,31204.4]
]
const approach=[
 [-2919.7,31226],[-2927.1,31246.6],[-2932.4,31266.3],
 [-2936.1,31288],[-2937.6,31305.7],[-2938.3,31325.3]
]
const concrete=0xaaa99f,web=0x898981,asphalt=0x515556

export function build({g,height}){
 const distances=[0]
 for(let i=1;i<deck.length;i++){
  const [x,z]=deck[i], [u,v]=deck[i-1]
  distances.push(distances[i-1]+Math.hypot(x-u,z-v))
 }
 const length=distances.at(-1),mid=length/2
 const piers=[mid-87.5,mid+87.5]
 const west=Math.min(23,Math.max(16,height(...deck.at(-1))+.25))
 const stations=new Set([...distances,...piers,mid])
 for(let s=16;s<length;s+=16)stations.add(s)
 const rows=Array.from(stations).sort((a,b)=>a-b).map(s=>{
  const i=distances.findIndex(d=>d>=s && d>0)
  const t=(s-distances[i-1])/(distances[i]-distances[i-1])
  const [u,v]=deck[i-1],[x,z]=deck[i]
  const y=25-(s<mid?5:25-west)*((s-mid)/mid)**2
  return {x:u+t*(x-u),z:v+t*(z-v),s,y}
 })
 for(const [i,[x,z]] of approach.entries()){
  const prev=rows.at(-1),ground=height(x,z)
  const step=.08*Math.hypot(x-prev.x,z-prev.z)
  const grade=Math.min(prev.y+step,Math.max(prev.y-step,ground+.18))
  rows.push({x,z,y:i===approach.length-1?ground-1:grade})
 }
 let last
 const detail=g.near(750)
 for(const [i,{x,z,y,s}] of rows.entries()){
  const prev=rows[Math.max(0,i-1)],next=rows[Math.min(i+1,rows.length-1)]
  const yaw=Math.atan2(next.x-prev.x,next.z-prev.z)
  const frame=g.local(x,y,z,yaw)
  const edge=(w,h)=>[x+w*frame.c,y+h,z-w*frame.s]
  const onBridge=s!==undefined
  const root=onBridge?Math.max(0,1-Math.abs(Math.abs(s-mid)-87.5)/87.5):0
  const depth=onBridge?2.8+6.4*root*root:Math.max(1,y-height(x,z)+1)
  const base=onBridge?2.3:6
  const ring=[edge(-4.5,0),edge(4.5,0),edge(4.5,-.65),edge(2.8,-.65),
   edge(base,-depth),edge(-base,-depth),edge(-2.8,-.65),edge(-4.5,-.65)]
  if(last){
   const colors=[asphalt,concrete,web,web,0x646660,web,web,concrete]
   for(let j=0;j<ring.length;j++){
    const k=(j+1)%ring.length
    g.quad(last.ring[j],ring[j],ring[k],last.ring[k],colors[j])
   }
   for(const side of [-1,1]){
    const w=side*4.29
    detail.rod(last.edge(w,.86),edge(w,.86),.11,0xadbbb9,4)
    detail.rod(last.edge(w,.12),edge(w,.12),.2,concrete,4)
    detail.rod(edge(w,0),edge(w,.86),.085,web,4)
   }
  }
  if(piers.includes(s)){
   const h=y-depth+3
   frame.box(0,-depth-h/2+.1,0,5.2,h,4.1,concrete)
   frame.box(0,1-y,0,7.8,2.4,7.6,web)
  }
  if(s===0||s===length){
   frame.box(0,-y/2-.3,0,8.9,y,3.5,web)
  }
  last={ring,edge}
 }
}
