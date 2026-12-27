// Fold a periodic height field into an irradiance map. Each ray contributes
// the same power. Where the deflected rays converge the sand turns bright.
// Store the result in the unused alpha of the existing ocean noise texture.
export function refract(data,n){
 const mask=n-1,energy=new Float32Array(n*n)
 // Long, nearly aligned waves group the small crossing crests into broken
 // streaks. Integral frequencies let the ray field wrap across tile edges.
 const waves=[
  [4,2,.015],[6,-1,.0086],[-3,6,.011],[2,-8,.007],[8,-3,.009],
  [11,5,.0053],[6,-11,.0049],[-12,7,.003],[14,2,.0036],[11,11,.0026],[19,-4,.0019]
 ]
 // Stagger the three rows of rays in each texel to break up sampling bands.
 // Store two full turns of sine so the hot loop can add prewrapped phases.
 const grid=3*n,period=9*n
 const tab=Float32Array.from({length:period*2},(_,i)=>Math.sin(2*Math.PI*i/period))
 const wrap=i=>(i%period+period)%period
 const dirs=waves.map(([x,y,height],k)=>{
  const scale=n*height/Math.hypot(x,y)
  const phase=Math.round(period*(.31*k+.013*k*k))
  const col=Int32Array.from({length:grid},(_,i)=>wrap(3*x*i))
  const row=Int32Array.from({length:grid},(_,j)=>wrap(3*y*j+x*(j%3)+phase))
  return {col,row,a:scale*x,b:scale*y}
 })
 for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
  let u=i/3+(j%3)/9+n,v=j/3+n
  for(let k=0;k<dirs.length;k++){
   const {col,row,a,b}=dirs[k],d=tab[col[i]+row[j]]
   u+=a*d;v+=b*d
  }
  const x=u|0,y=v|0,p=u-x,q=v-y
  const a=(y&mask)*n,b=((y+1)&mask)*n,l=x&mask,r=(x+1)&mask
  energy[a+l]+=(1-p)*(1-q);energy[a+r]+=p*(1-q)
  energy[b+l]+=(1-p)*q;energy[b+r]+=p*q
 }
 // A smooth shoulder keeps the fine structure of the brightest crossings.
 // Mean alpha stays near .171 on the shared 512 px texture.
 const knee=153,headroom=255-knee
 for(let i=0;i<energy.length;i++){
  const e=energy[i]*5.5,excess=e-knee
  data[4*i+3]=Math.round(excess>0?knee+headroom*excess/(headroom+excess):e)
 }
}
