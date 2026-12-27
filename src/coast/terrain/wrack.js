import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'

const {sin,cos,PI,abs}=Math

// Broken lengths of wrack collect on gentle shelves. Use the local contour
// for the direction of the strand, then drape each piece on the actual mesh.
function strandSites(field,rand){
 const [west,north,east,south]=field.bounds,sites=[]
 for(let z=north+3;z<south-3;z+=3){
  for(let x=west+3;x<east-3;x+=3){
   const y=field.height(x,z)
   if(y<.28||y>1.06||!field.isClear(x,z,2.25))continue
   const n=field.normal(x,z)
   if(n.y<.8)continue
   const angle=Math.atan2(n.z,n.x)
   if(field.height(x+cos(angle)*5,z+sin(angle)*5)>0)continue
   const rank=rand()+n.y-.6*abs(y-.67)
   sites.push({x,y,z,angle:angle+PI/2,rank})
  }
 }
 return sites.sort((a,b)=>b.rank-a.rank)
}

export function wrack(ctx,field){
 const rand=random(719621),pick=a=>a[Math.floor(rand()*a.length)]
 const pos=[],rgb=[],indices=[],patches=[],color=new T.Color()
 const limit=22000*3
 let invalid=false

 function vertex(x,z,lift,tint,shade){
  const y=field.height(x,z)
  if(y<.13||y>1.23)invalid=true
  pos.push(x,y+lift,z)
  color.setHex(tint).multiplyScalar(shade).toArray(rgb,rgb.length)
  return pos.length/3-1
 }
 // Two folded halves and an ochre midrib. The tip is often torn off.
 function blade(x,z,a,length){
  const dx=cos(a),dz=sin(a),phase=rand()*6.28,width=length*(.04+rand()*.042)
  const tint=pick([0x543921,0x63482c,0x493925,0x604522,0x423320])
  const torn=rand()<.36
  for(let i=0;i<=8;i++){
   const t=i/8,s=(t-.5)*length,b=width*sin(phase+5*t)
   const w=width*(.14+.95*sin(PI*t)+(torn ? .44*t : 0))*(.7+.45*rand())
   const lift=.002+width*.28*(1+cos(phase+t*12))
   for(let j=-1;j<=1;j++){
    const d=b+w*j
    const h=j ? lift+rand()*.005 : lift+width*.25
    const touch=(i===0&&j===-1)||(i===5&&j===1)
    const p=vertex(x+s*dx-d*dz,z+s*dz+d*dx,touch ? -.001 : h,
     tint,j ? .43+.2*rand()+h*5 : 1.28)
    if(i&&j>-1)indices.push(p-4,p-3,p-1,p-1,p-3,p)
   }
  }
 }

 // A tapered, slightly bent length of barkless wood, or a short dried
 // air bladder. Place the low side just into the rock for a contact line.
 function spindle(x,z,a,length,r,pod){
  const dx=cos(a),dz=sin(a),steps=pod?3:4,sides=pod?5:6
  const tint=pod?0x886336:pick([0xa3957a,0x8a7254,0x79644d,0xb1a387])
  const phase=rand()*PI*2,bend=r*(rand()-.5)*2.5
  for(let i=0;i<=steps;i++){
   const t=i/steps,s=(t-.5)*length
   const width=r*(pod ? .15+.94*sin(PI*t) : 1-.55*t+rand()*.1)
   const offset=sin(PI*t)*bend
   for(let j=0;j<sides;j++){
    const angle=2*PI*j/sides+phase
    const d=offset+width*cos(angle)
    const v=vertex(x+s*dx-d*dz,z+s*dz+d*dx,
     width*(.78+sin(angle)),tint,(.7+.36*sin(angle))*(.86+.25*rand()))
    if(i){
     const w=j===0?v+sides-1:v-1
     indices.push(w-sides,w,v,v,v-sides,w-sides)
    }
   }
   if(i===0||i===steps){
    const last=pos.length/3-1
    for(let j=1;j<sides-1;j++){
     if(i)indices.push(last,last-j,last-j-1)
     else indices.push(last,last-j-1,last-j)
    }
   }
  }
 }

 // Irregular partial valves, pearl side or weathered blue-grey side up.
 function shell(x,z,a,length){
  const tint=pick([0xb7ae95,0x787b80,0xc8c1ae,0x444653,0x9a9691])
  const pale=rand()<.44,dx=cos(a),dz=sin(a)
  const apex=vertex(x,z,pale ? -.0004 : length*.21,tint,pale ? .56 : 1.13)
  const arc=PI*(.67+rand()*.98)
  for(let i=0;i<=7;i++){
   const theta=(i/7-.5)*arc,r=length*(.7+.34*rand())
   const u=cos(theta)*r,v=sin(theta)*r*.51
   const p=vertex(x+u*dx-v*dz,z+u*dz+v*dx,pale ? r*.18 : -.0004,
    tint,(pale?1:.53)*(.78+.38*rand()))
   if(i)indices.push(apex,p,p-1)
  }
 }

 for(const site of strandSites(field,rand)){
  if(indices.length>=limit-240||patches.length>=50)break
  const {x,y,z,angle}=site,dx=cos(angle),dz=sin(angle)
  if(patches.some(p=>(p.x-x)**2+(p.z-z)**2<18**2))continue
  const first=indices.length,from=pos.length
  const span=.6+rand()*.94
  const count=10+Math.floor(rand()*14)
  for(let i=0;i<count;i++){
   const s=(rand()*2-1)*span,b=(rand()-.5)*.51+.11*sin(s*4)
   const px=x+dx*s-dz*b,pz=z+dz*s+dx*b
   const h=field.height(px,pz)
   if(h<.2||h>1.1||field.normal(px,pz).y<.74)continue
   const a=angle+pick([0,PI])+(rand()-.5)*1.46
   const p=pos.length,start=indices.length,kind=rand()
   invalid=false
   if(kind<.28)blade(px,pz,a,.22+rand()*.58)
   else if(kind<.42){
    const l=.12+rand()**2*.73
    spindle(px,pz,a,l,l*(.016+rand()*.028),false)
   }else if(kind<.55)spindle(px,pz,a,.033+rand()*.029,.008,true)
   else shell(px,pz,a+rand()*PI,.012+rand()*.046)
   if(invalid||indices.length>limit){
    pos.length=rgb.length=p
    indices.length=start
   }
  }
  if(indices.length>first)patches.push({x,y,z,first,end:indices.length,
   from,to:pos.length,visible:false,sink:0})
 }
 if(!indices.length)return

 // Only change the index buffer when a nearby strand enters or leaves range.
 // Retain one draw for all fragments and avoid per-frame geometry allocation.
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 const original=g.index.array.slice()
 g.index.setUsage(T.DynamicDrawUsage)
 const position=g.attributes.position.setUsage(T.DynamicDrawUsage)
 const rest=position.array.slice()
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({
  vertexColors:true,roughness:.84,side:T.DoubleSide
 }))
 mesh.name='Strandline · bleached wood and shell fragments'
 mesh.receiveShadow=true
 mesh.visible=false
 ctx.coast.add(mesh)
 return {update({camera,detailMeters=rockRange.initial}){
  const eye=camera.position,r2=detailMeters**2
  let dirty=false
  for(const p of patches){
   const d2=(p.x-eye.x)**2+(p.y-eye.y)**2+(p.z-eye.z)**2
   const show=d2<r2
   if(show!==p.visible){p.visible=show;dirty=true}
   if(!show)continue
   // Subside into the shelf over the last 15% of the detail range.
   const sink=.105*T.MathUtils.smoothstep(d2/r2,fadeStart2,1)
   if(sink!==p.sink){
    for(let j=p.from+1;j<p.to;j+=3)position.array[j]=rest[j]-sink
    // The air pass can be skipped for many frames during a dive.
    // Keep at most one pending upload per patch in that case.
    if(!position.updateRanges.some(range=>range.start===p.from))
     position.addUpdateRange(p.from,p.to-p.from)
    position.needsUpdate=true
    p.sink=sink
   }
  }
  if(!dirty)return
  let count=0
  for(const p of patches)if(p.visible){
   g.index.array.set(original.subarray(p.first,p.end),count)
   count+=p.end-p.first
  }
  mesh.visible=count>0
  g.setDrawRange(0,count)
  if(count){
   g.index.clearUpdateRanges()
   g.index.addUpdateRange(0,count)
   g.index.needsUpdate=true
  }
 }}
}
