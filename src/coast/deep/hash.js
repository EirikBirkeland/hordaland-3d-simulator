import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {shells} from '../../fjord/geology/shells.js'
import {rockRange} from '../../fjord/rock-range.js'

const {sin,cos,PI,min}=Math

// Short, discontinuous drifts of shell hash and grit. Mud buries the
// lower edges. A broken valve can remain pale inside while fine sediment
// coats its exposed upper surface.
export function shellHash(ctx,field){
 const rand=random(54142),jitter=()=>rand()-rand()
 const {x:cx,z:cz}=field.center
 const forms=shells(random(4093))
 const mud=new T.Color(.175,.151,.111),tint=new T.Color()
 const p=[],c=[],idx=[],pieces=[]
 function scatter(x,z,d,a,type){
  const y=field.height(x,z)
  if(field.bed(x,z)>y+.002||field.normal(x,z).y<.88)return
  const start=idx.length,base=p.length/3
  const tilt=.24*jitter(),light=.52+.42*rand(),cs=cos(a),sn=sin(a)
  function vertex(u,h,v,color,shade){
   const px=x+d*(cs*u-sn*v),pz=z+d*(sn*u+cs*v)
   p.push(px,field.height(px,pz)+h*d,pz)
   c.push(color.r*shade,color.g*shade,color.b*shade)
  }
  if(type){
   const {attributes:{position:q,color},index}=forms[type]
   const sunk=.015+.044*rand(),dust=.13+.29*rand()
   for(let i=0;i<q.count;i++){
    const u=q.getX(i),v=q.getZ(i),h=q.getY(i)+tilt*u-sunk
    tint.fromBufferAttribute(color,i).lerp(mud,dust)
    vertex(u,h,v,tint,light*(.47+.53*T.MathUtils.smoothstep(h,0,.065)))
   }
   for(const i of index.array)idx.push(base+i)
  }else{
   const w=.18+.32*rand(),peak=.10+.21*rand(),n=6
   const shade=.18+.88*rand()
   tint.copy(mud).multiplyScalar(shade)
   if(rand()<.22)tint.setRGB(.10,.107,.109)
   vertex(.07,peak,-.05,tint,1.24)
   for(let i=0;i<n;i++){
    const a=(i+.18*jitter())*PI*2/n,u=cos(a)*(.44+.11*jitter()),v=sin(a)*w
    vertex(u*.78,peak*(.27+.56*rand()),v*.78,tint,.73+.32*rand())
    vertex(u,-.061,v,tint,.28)
    const j=base+1+i*2,k=base+1+((i+1)%n)*2
    idx.push(base,k,j,j,k,j+1,j+1,k,k+1)
   }
  }
  pieces.push({x,y,z,start,end:idx.length,active:false,range:min(12,3+d*110)})
 }
 const patches=[
  [-.28,.105,.13,.07,14],[.11,.205,.044,.07,7],[.48,-.18,.25,.24,29],
  [-.72,-.36,.46,.12,44],[-.46,.32,.22,.09,17],[.19,-1.05,.66,.24,53],
  [-.4,-1.73,.61,.33,30],[.7,-.93,.22,.31,28],[1.55,-1.2,.35,.42,14],
  [24.34,-11.7,.86,.41,60],[23.79,-12.57,.81,.35,38],[22.86,-11.39,.53,.31,44]
 ]
 scatter(cx-.265,cz+.065,.062,.4,1)
 scatter(cx+.09,cz+.163,.049,-.82,6)
 scatter(cx+.46,cz-.11,.073,.73,2)
 for(const [dx,dz,w,l,n] of patches){
  const a=rand()*PI,b=rand()*.23
  for(let i=0;i<n;i++){
   const u=jitter()*w,v=jitter()*l
   const x=cx+dx+u*cos(a)-v*sin(a),z=cz+dz+u*sin(a)+v*cos(a)
   if((x-cx)**2+(z-cz)**2<.15**2)continue
   const chip=rand()<b,diameter=chip?.013+.046*rand()**2:.004+.041*rand()**3
   scatter(x,z,diameter,rand()*PI*2,chip?[1,2,4,5,6][Math.floor(rand()*5)]:0)
  }
 }
 for(const g of forms)g.dispose()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.index.setUsage(T.DynamicDrawUsage)
 const mesh=new T.Mesh(g,ctx.water.material(0))
 mesh.name='Masfjorden · Shell hash and grit'
 mesh.visible=false
 ctx.subsea.add(mesh)
 const all=g.index.array.slice(),last=new T.Vector3()
 let range
 return {update({camera,detailMeters=rockRange.initial}){
  const eye=camera.position
  if(range===detailMeters&&last.equals(eye))return
  last.copy(eye)
  range=detailMeters
  let changed=false
  for(const q of pieces){
   const active=(eye.x-q.x)**2+(eye.y-q.y)**2+(eye.z-q.z)**2<(range>rockRange.max?range:min(range,q.range))**2
   if(active!==q.active){changed=true;q.active=active}
  }
  if(!changed)return
  let count=0
  for(const q of pieces)if(q.active){
   g.index.array.set(all.subarray(q.start,q.end),count)
   count+=q.end-q.start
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
