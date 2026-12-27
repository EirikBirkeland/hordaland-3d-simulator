// Small moving contact mask for the seafloor. The patch is snapped to the
// world texel grid so shifting the camera cannot move a resting shadow.
import * as T from '../../vendor/three/three.module.js'
const {abs,ceil,floor,hypot,max,min,round}=Math
const n=512,ppm=51.2,half=n*.5
const width={flat:.30,ray:.43,angler:.34,eel:.11}
export function presenceAt(a,t){
 return (a.visibility??1)*(a.arrivedAt==null?1:T.MathUtils.smoothstep(t-a.arrivedAt,0,2))
}
export function contactMap(site,items,u){
 const data=new Uint8Array(n*n),map=new T.DataTexture(data,n,n,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 u.contacts.value=map
 const centre=u.contactCentre.value
 const movers=items.filter(a=>a.awake&&a.length&&a.length<2.7&&a.kind!=='jelly'&&a.kind!=='medusa')
 let stained=false
 function update(eye,t=u.clock?.value??0){
  const ox=round(eye.x*ppm),oz=round(eye.z*ppm)
  centre.set(ox/ppm,oz/ppm)
  const clear=stained
  if(clear)data.fill(0)
  stained=false
  for(const a of movers){
   if(a.absent||a.dead||abs(eye.y-a.pos.y)>8)continue
   const {x,y,z}=a.pos,L=a.length
   if(abs(x-eye.x)>6||abs(z-eye.z)>6)continue
   const altitude=max(0,y-site.floor(x,z))
   const style=a.profile?.style,flat=width[style]!==undefined
   const crab=style==null
   const gap=max(0,altitude-(flat?.046:crab?.14:.11)*L)
   const range=.16+.77*L
   if(gap>=range)continue
   const m=a.mat.elements,d=hypot(m[0],m[2])||1,dx=m[0]/d,dz=m[2]/d
   const long=crab&&(a.id==='lobster'||a.id==='langoustine')
   const lead=style==='ray'?.21:style==='angler'?.12:long?.085:.035
   const sun=u.sun.value,sunlight=u.day.value
   const cx=(x+dx*L*lead-sun.x*gap*sunlight)*ppm-ox+half-.5
   const cz=(z+dz*L*lead-sun.z*gap*sunlight)*ppm-oz+half-.5
   const blur=.015+gap*.54
   const rx=(L*(style==='ray'?.41:long?.73:.62)+blur)*ppm
   const rz=(L*(width[style]??(crab?(long?.38:.72):.165))+blur)*ppm
   const attenuation=(1-gap/range)**2
   const exposed=style==='flat'?1-.75*(a.sandCover??Number(!!a.buried)):1
   const density=228*attenuation*presenceAt(a,t)*exposed
   const ex=hypot(dx*rx,dz*rz),ez=hypot(dx*rz,dz*rx)
   const left=max(0,ceil(cx-ex)),right=min(n-1,floor(cx+ex))
   const top=max(0,ceil(cz-ez)),bottom=min(n-1,floor(cz+ez))
   if(left>right||top>bottom)continue
   stained=true
   for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const q=1-(((i-cx)*dx+(j-cz)*dz)/rx)**2-(((j-cz)*dx-(i-cx)*dz)/rz)**2
    if(q>0)data[j*n+i]=max(data[j*n+i],density*q*q)
   }
  }
  if(stained||clear)map.needsUpdate=true
 }
 return {update,dispose(){if(u.contacts.value===map)u.contacts.value=null;map.dispose()}}
}
