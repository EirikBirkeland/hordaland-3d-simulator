import * as T from '../../../vendor/three/three.module.js'

const {abs,cos,sin,max,hypot,atan2,PI}=Math

// Each outline follows the widest part of a stone. The third ordinate
// sets the height of the broken edge, independent of the plan shape.
const stones=[
 // Rolled gneiss
 [0x858175,.54,.14,[[51,-5,42],[36,24,37],[9,38,46],[-25,35,50],[-46,19,44],[-49,-13,49],[-21,-33,55],[18,-32,51],[39,-24,45]]],
 // Long flake with an oxide-stained lip
 [0x866052,.26,.67,[[48,-13,52],[40,15,46],[-15,25,53],[-50,7,62],[-41,-12,59],[4,-24,43]]],
 // Dark, cleaved chip
 [0x4c5151,.48,.72,[[49,-6,38],[24,39,42],[-21,33,53],[-47,-3,62],[-29,-31,53],[33,-27,32]]],
 // Milk quartz
 [0xbcb49f,.60,.35,[[45,5,41],[23,32,55],[-16,41,43],[-37,25,34],[-49,-11,45],[-28,-39,57],[11,-36,53],[38,-23,49]]],
 // Thin bedded plate
 [0x696959,.22,.57,[[48,-4,43],[33,27,54],[-23,32,53],[-51,-4,51],[-34,-20,44],[-5,-34,40],[43,-20,35]]]
]

function pebble([hex,height,rough,outline],variant){
 const base=new T.Color(hex),light=new T.Color(0xc5bca7)
 const verts=[],colors=[],idx=[]
 // Round the worn edge of the outline, with less smoothing on flakes.
 const points=[]
 for(let j=0;j<outline.length;j++){
  const a=outline[j],b=outline[(j+1)%outline.length]
  for(const t of [.21-.14*rough,.79+.14*rough])points.push(a.map((x,i)=>x+(b[i]-x)*t))
 }
 const n=points.length
 let span=0
 for(const [x,z] of outline)for(const [u,v] of outline)span=max(span,hypot(x-u,z-v))
 function point(x,z,h,layer){
  verts.push(x,height*h,z)
  const lens=.5+.5*cos(5*x-3*z+variant)
  const c=base.clone().lerp(light,layer*lens)
  c.multiplyScalar((.52+.59*h)*(.95+.1*cos(11*x+8*z+variant)))
  colors.push(c.r,c.g,c.b)
 }
 // A narrow bevel separates the heel and crown. Keep the lowest
 // edge close to the ground so partial burial leaves a broad contact.
 const rings=[.68,.93,1,.94+rough*.045,.57+.24*rough]
 rings.forEach((scale,row)=>{
  for(const [u,v,rim] of points){
   const x=u/span,z=v/span
   const top=.86+.12*z-.13*x+.06*sin(9*z+variant)*cos(8*x)
   const h=[.047,rim*.005,rim*.01,top-.17+.052*rough,top+.04][row]
   const seam=row===2?(variant===2?.25:.075):0
   point(x*scale+.013*row,z*scale-.009*row,h,seam)
  }
 })
 point(0,0,0,0)
 point(-.07,.06,1,0)
 const end=n*rings.length,last=end-n
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  idx.push(end,i,j,end+1,j+last,i+last)
  for(let a=i,b=j;a<last;a+=n,b+=n)idx.push(a,a+n,b,b,a+n,b+n)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.name=['Rolled gneiss','Oxide flake','Dark chip','Milk quartz','Bedded plate'][variant]
 return g
}

const shellSizes=[[.06,.14],[.028,.07],[.035,.086],[.032,.08],[.014,.045],[.012,.055],[.025,.062]]
const chips=[1,1,4,4,5,5,5,5,6]
const valves=[2,2,2,3,3,3,3,4,5]
const mix=[0,0,0,1,2,2,2,3,4,4]

export function talus({site,rand,pebbles,shells,clear,hotspots}){
 const pebbleAt=pebbles(stones.map(pebble))
 const jitter=()=>rand()-rand(),pick=a=>a[Math.floor(rand()*a.length)]
 const inside=(x,z)=>max(abs(x),abs(z))<49.85
 // Keep small shells visible between cobbles. A quarter metre cell
 // covers the widest pair, with a little overlap for irregular edges.
 const bins=new Map()
 function room(x,z,size,slope){
  if(!inside(x,z)||site.normal(x,z).y<slope||!clear(x,z,size*.42))return false
  const cell=Math.floor(x*4)*512+Math.floor(z*4)
  for(let i=-512;i<=512;i+=512)for(let j=-1;j<=1;j++){
   const near=bins.get(cell+i+j)
   if(near)for(const p of near){
    if((p.x-x)**2+(p.z-z)**2<(.42*(p.size+size))**2)return false
   }
  }
  if(!bins.has(cell))bins.set(cell,[])
  bins.get(cell).push({x,z,size})
  return true
 }

 // Follow the fall line from the wall to a resting place. Starting
 // high up concentrates the fans along the foot of the drop.
 function source(slope){
  let x=rand()*99-49.5,z=rand()*99-49.5
  if(hotspots.length&&rand()<.21){
   const [u,v]=pick(hotspots)
   x=u+4*jitter()
   z=v+4*jitter()
  }
  for(let i=0;i<18&&inside(x,z);i++){
   const n=site.normal(x,z)
   if(n.y>=slope){
    if(clear(x,z,.06))return {x,z,n}
    break
   }
   x+=n.x
   z+=n.z
  }
 }

 // A broadening wedge of rubble below each break, with small flakes
 // near the source and heavier cobbles carried further down the fan.
 let gravel=0
 for(let k=0;k<620&&gravel<16200;k++){
  const p=source(.76)
  if(!p)continue
  const angle=atan2(p.n.z,p.n.x)+.62*jitter()
  const dx=cos(angle),dz=sin(angle),length=1.1+rand()*3.9
  const width=.28+rand()*.86,grade=.05+.15*rand(),dominant=pick(mix)
  const count=30+rand()*100
  for(let j=0;j<count;j++){
   const f=rand(),u=f*length,v=(.13+f*width)*jitter()
   const x=p.x+u*dx-v*dz,z=p.z+u*dz+v*dx
   const size=.019+grade*(.62+.48*f)*rand()**2
   if(!room(x,z,size,.73))continue
   const i=rand()<.42?dominant:pick(mix)
   const yaw=rand()<.38?PI*.5-angle+.68*jitter():rand()*2*PI
   pebbleAt(i,x,z,size,yaw,stones[i][1]*(.09+.24*rand()),.69+.54*rand())
   gravel++
  }
 }

 // Broken valves collect in thin, discontinuous bands. Blend the
 // southeast tidal axis into the local contour on steeper ground.
 let remains=0
 for(let k=0;k<410&&remains<8700;k++){
  const p=source(.81)
  if(!p)continue
  const dx=p.n.z,dz=-p.n.x,sign=dx+dz<0?-1:1
  const angle=atan2(.22+sign*dz,.22+sign*dx)+.38*jitter()
  const a=cos(angle),b=sin(angle),phase=2*PI*rand()
  const shallow=site.floor(p.x,p.z)>-22
  const mussels=rand()<(shallow?.55:.1)
  const heap=rand()<.26
  const length=heap?.32+.3*rand():.8+2.4*rand(),width=.078+.35*rand(),count=26+rand()*84
  for(let j=0;j<count;j++){
   const u=length*jitter()
   const v=width*jitter()+(heap?0:.09*sin(3*u+phase)+.05*cos(6*u-phase))
   const x=p.x+a*u-b*v,z=p.z+b*u+a*v
   const i=rand()<.028?0:pick(mussels?valves:chips)
   const [lo,hi]=shellSizes[i],size=lo+(hi-lo)*rand()**1.5
   if(!room(x,z,size,.79))continue
   const yaw=(i===2||i===3)&&rand()<.65?PI*.5-angle+.9*jitter():rand()*2*PI
   shells.place(i,x,z,size,yaw,.01+.03*rand(),.67+.44*rand())
   remains++
  }
 }
}
