import {random,sites} from '../../sites.js'
import {asset} from '../../library.js'
import {current} from '../current.js'

const {abs,atan2,cos,floor,max,min,PI,sin}=Math

// Each footprint is registered in every two-metre square it touches.
// Only the holdfasts need room. Adjacent crowns can overlap and interlace.
export function footprints(){
 const bins=new Map(),key=(i,j)=>1024*i+j
 function reserve(x,z,r){
  const disc={x,z,r2:r*r}
  for(let i=floor((x-r)/2);i<=floor((x+r)/2);i++)
   for(let j=floor((z-r)/2);j<=floor((z+r)/2);j++){
    const k=key(i,j)
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(disc)
   }
 }
 function occupied(x,z){
  const local=bins.get(key(floor(x/2),floor(z/2)))
  return local?.some(p=>(p.x-x)**2+(p.z-z)**2<p.r2)??false
 }
 return {reserve,occupied}
}

export function kelpPatches({site,rocks,animals},rooted,bed=site.floor){
 if(site.index>1)return
 const fjord=site.index===1,seed=random(fjord?50221:50203)
 const {reserve,occupied}=footprints(),flow={}
 const chart=sites[site.index]
 const [x0,z0,bearing]=site.start??chart.start
 const dx=sin(bearing*PI/180),dz=-cos(bearing*PI/180)
 const along=(x,z)=>dx*(x-x0)+dz*(z-z0)
 const across=(x,z)=>abs(dz*(x-x0)-dx*(z-z0))
 // Open sand in front of the diver and around the shell bed. The two
 // tidal rocks have their own bands of growth on the upper surface.
 for(const [,x,z] of site.spots??chart.spots)reserve(x,z,2.6)
 reserve(x0,z0,5)
 if(!fjord)reserve(-26.7,28.1,3.1)
 function clearing(x,z){
  if(along(x,z)<7.4&&along(x,z)>0&&across(x,z)<1.65)return true
  return fjord?abs(x-39.2)<3.25&&abs(z+45.35)<4.4:abs(x+31)<3.25&&abs(z-45)<4.4
 }
 for(const rock of rocks)reserve(rock.x,rock.z,1.18*rock.r+.065)
 for(const a of animals.items){
  if(a.move)continue
  reserve(a.pos.x,a.pos.z,a.kind==='kelp'&&a.size>1?.44:.21)
 }

 for(const rock of rocks){
  const {x:cx,z:cz,r}=rock
  // Rejection on one ledge should not reshuffle the next stand.
  const rand=random(floor(seed()*1e8))
  const depth=-site.floor(cx,cz)
  if(depth<2||depth>15)continue
  // Taller crowns frame either side of the opening beyond the near reef.
  const distance=along(cx,cz),offset=across(cx,cz)
  const flank=distance>4&&distance<11&&offset>2.4&&offset<distance+1
  // A broad, irregular band of growth leaves whole groups of boulders
  // uncovered. Within it, each stand wraps part of a single rock flank.
  const band=sin(.25*cx+.12*cz+sin(.33*cz))+.78*cos(.28*cz-.13*cx)
  const light=min(1,(15-depth)/5)
  if(!flank&&(r<.42||band<-.36||rand()>light*(fjord?.91:.33)))continue
  const side=rand()*2*PI,arc=.78+rand()*1.26,width=.62+rand()*.86
  const dominant=flank||rand()<.62?'forest-kelp':depth<7?'oarweed':'sugar-kelp'
  current(cx,-depth,cz,0,flow)
  const heading=atan2(flow.x,flow.z)+.54*sin(side)
  const attempts=8+floor(6*r*arc)
  for(let i=0;i<attempts;i++){
   const t=2*rand()-1,angle=side+t*arc
   const rim=rand()**1.5
   const reach=1.18*r+.1+width*rim*(1-.56*t*t)
   const x=cx+sin(angle)*reach,z=cz+cos(angle)*reach
   if(max(abs(x),abs(z))>49.6||clearing(x,z)||occupied(x,z))continue
   if(flank&&(along(x,z)<5||across(x,z)<2.2))continue
   const d=-site.floor(x,z)
   // The rooting callback anchors to the chart. Skip any point where
   // an exposed gneiss ledge has since risen above that surface.
   if(d<2||d>15||bed(x,z)>-d||site.normal(x,z).y<.7)continue
   // Older, taller stipes in the middle, younger ribbons on the edges.
   const edge=.56*rim+.44*t*t
   const id=rand()>.16+.36*edge?dominant:rand()<.58?'sugar-kelp':'oarweed'
   const size=(.75+.61*rand())*(1-.41*edge)*(.82+.18*light)
   const scale=min(size,(d-.24)/(1.12*asset(id,'low').size))
   const yaw=heading+.68*t+(rand()-.5)*2.18
   rooted(id,x,z,scale,yaw)
   reserve(x,z,.30+.16*scale)
  }
 }
}
