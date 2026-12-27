import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,sqrt,PI}=Math
const counts={gallery:5,arch:8,wall:7,rift:8}
const corners=[[4,0],[2,2],[-2,2],[-4,0],[-2,-2],[2,-2]]

// Breadcrumb sponge. A small connected set of cells gives the lobes a
// shared skin at the saddles, even when adjacent chimneys lean apart.
function colony(rand,bulbous,space){
 // Even after stretching, the furthest tips fit within 3.3 cell radii.
 const radius=Math.min(space/3.3,.029+.027*rand())
 const stretch=.75+.37*rand(),turn=2*PI*rand()
 const c=radius*cos(turn),s=radius*sin(turn)
 const body=new T.Color(0xd9a657).lerp(new T.Color(0xe4d6a1),rand())
 const rim=new T.Color(0xffedbf),color=new T.Color()
 const positions=[],colors=[],indices=[]
 function point(x,y,z,cream,light){
  positions.push(c*x-s*z*stretch,radius*y,s*x+c*z*stretch)
  const stain=.82+.1*sin(x*5+sin(z*6))+.3*(rand()-.5)
  color.copy(body).lerp(rim,cream).multiplyScalar(light*stain)
  colors.push(color.r,color.g,color.b)
  return positions.length/3-1
 }
 function join(a,b,d,e){
  indices.push(a,b,d,b,e,d)
 }

 // Keep integer coordinates up to the point where neighbouring cells
 // share their corners and edge midpoints. Only then distort the outline.
 const nodes=new Map(),lobes=[]
 function addCell(u,v){
  const x=u/4,z=-v*sqrt(3)/4,loop=[]
  function attach(i,j){
   const k=i+32*j
   if(!nodes.has(k))nodes.set(k,{x:i/4,z:-j*sqrt(3)/4,uses:0})
   const p=nodes.get(k)
   p.uses++
   loop.push(p)
  }
  for(let i=0;i<6;i++){
   const [a,b]=corners[i],[d,e]=corners[(i+1)%6]
   attach(u+a,v+b)
   attach(u+(a+d)/2,v+(b+e)/2)
  }
  lobes.push({x,z,loop})
 }
 addCell(0,0)
 const sides=[0,1,2,3,4,5],count=2+Math.floor(3*rand())
 for(let j=0;j<count;j++){
  const i=sides.splice(Math.floor(sides.length*rand()),1)[0]
  const [a,b]=corners[i],[d,e]=corners[(i+1)%6]
  addCell(a+d,b+e)
 }
 const loft=bulbous?1.12:.61
 for(const {x,z,loop} of lobes){
  const central=loop===lobes[0].loop
  const growth=central?1:.64+.42*rand()
  const bottom=point(x,-.38,z,0,.16)
  for(const [i,p] of loop.entries()){
   if(p.top!==undefined)continue
   const edge=p.uses<(i%2?2:3)
   const round=p.uses===1 ? growth*(i%2?1.14:1)-1 : 0
   p.x+=(p.x-x)*round+.15*(rand()-.5)
   p.z+=(p.z-z)*round+.15*(rand()-.5)
   p.base=point(p.x,-.32,p.z,0,.21)
   p.top=point(p.x,loft*((edge ? .08 : .43)+.12*rand()),p.z,0,edge ? .59 : .74)
  }
  // The dark buried skirt runs around the outside of the colony only.
  for(let i=0;i<12;i++){
   const p=loop[i],q=loop[(i+1)%12]
   indices.push(q.base,p.base,bottom)
   if(loop[i%2?i:i+1].uses===1)join(p.base,q.base,p.top,q.top)
  }

  let ring=loop.map(p=>p.top)
  const dx=.36*growth*(rand()-.5),dz=.36*growth*(rand()-.5)
  const height=loft*growth*(.78+.57*rand()),tilt=.24*(rand()-.5)
  // The shoulder follows the scalloped footprint. The raised outlets
  // become almost round and the lip folds down into a shadowed recess.
  function band(width,y,shift,cream,light,rough){
   const next=loop.map(p=>{
    const u=p.x-x,v=p.z-z
    const r=width*(1+.72*rough*(rand()-.5))
    const h=height*(y+tilt*u*width+rough*.51*(rand()-.5))
    return point(x+u*r+dx*shift,h,z+v*r+dz*shift,cream,light)
   })
   for(let i=0;i<12;i++){
    const j=(i+1)%12
    join(ring[i],ring[j],next[i],next[j])
   }
   ring=next
  }
  band(bulbous ? .84 : .78,.56,.23,.05,.93,.15)
  band(.62,.69,.44,.1,.92,.22)
  band(.42,.76,.68,.17,1,.19)
  const vent=central||rand()<.7
  if(vent){
   const mouth=.085+.08*rand()
   band(mouth+.07,1,1,.67,1,.09)
   band(mouth,.97,1,.29,.68,.06)
   band(mouth*.83,.72,1,0,.08,.04)
  }
  const tip=point(x+dx,height*(vent ? .64 : .82),z+dz,vent?0:.25,vent ? .04 : .97)
  for(let i=0;i<12;i++)indices.push(ring[i],ring[(i+1)%12],tip)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}

export function sponges({site,rand,select,emit}){
 const count=counts[site.id]
 if(!count)return
 const shaded=({n,shade,inradius})=>inradius>=.1&&n.y<.12&&(shade<.83||n.y<-.27)
 const bulbChance=site.id==='wall' ? .22 : .68
 for(const a of select(count,shaded,.19)){
  emit(a,colony(rand,rand()<bulbChance,a.inradius))
 }
}

export {colony as spongePatch}
