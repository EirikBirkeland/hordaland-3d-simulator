import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {min,max,cos,sin,hypot,PI}=Math
// Search small coves on the west side of the island and either side of the
// ferry apron. Each segment gives the local beach direction, not a waterline.
const coves=[
 [27,-112,63,-115], [72,-82,91,-42], [97,-25,139,-36],
 [166,29,199,51], [245,63,281,93], [301,98,311,142], [380,178,417,162]
]
const pebbles=[0x655e57,0x544f4a,0x504d4a,0x65635c,0x73726b,0x82756a,0x706358,0x686663,0x444444,0x9b9181]

function pocket(field,[x0,z0,x1,z1],rand){
 const d=hypot(x1-x0,z1-z0),tx=(x1-x0)/d,tz=(z1-z0)/d
 let best,score=-Infinity
 for(let i=0;i<d;i+=.85)for(let j=-12;j<=12;j+=.7){
  const x=x0+tx*i-tz*j,z=z0+tz*i+tx*j,y=field.height(x,z)
  if(y<-.24||y>1.2)continue
  const n=field.normal(x,z)
  if(n.y<.76)continue
  const a=field.height(x-tx*1.5,z-tz*1.5),b=field.height(x+tx*1.5,z+tz*1.5)
  // Favour runnels below a bank and shore-parallel flats with a submerged toe.
  const p=field.height(x-tz*3,z+tx*3),q=field.height(x+tz*3,z-tx*3)
  if(min(p,q)>.06||max(p,q)<.35)continue
  const rank=n.y*2.5-.38*Math.abs(y-.32)-.15*(Math.abs(a-y)+Math.abs(b-y))
    +.12*min(1,max(p,q)-y)+.06*rand()
  if(rank<=score||!field.isClear(x,z,.75))continue
  score=rank
  const dir=p>q?1:-1
  best={x,z,tx,tz,dx:-tz*dir,dz:tx*dir}
 }
 return best
}

function batch(alpha=false){
 const position=[],color=[],index=[]
 return {position,color,index,
  add(parent,name,material){
   if(!index.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(position,3))
   g.setAttribute('color',new T.Float32BufferAttribute(color,alpha?4:3))
   g.setIndex(index)
   if(!alpha)g.computeVertexNormals()
   const m=new T.Mesh(g,material)
   m.name=name
   m.receiveShadow=!alpha
   parent.add(m)
   return m
  }}
}

// Flat split stones nest among rounder gravel. The rim is seated on the
// actual ground triangles so the contact shadow cannot drift above a slope.
function pebble(rock,ao,field,rand,x,z,y,r,azimuth,shade){
 const {position,color,index}=rock,base=position.length/3
 const ca=cos(azimuth),sa=sin(azimuth)
 const width=.48+.44*rand(),h=r*(.27+.4*rand())
 const sides=r>.12?9:r>.053?7:5,rings=r>.053?3:2
 const tilt=.12+.16*rand(),chip=.09+.08*rand()
 function vertex(x,y,z,k){
  position.push(x,y,z)
  color.push(shade.r*k,shade.g*k,shade.b*k)
 }
 const crown=base+sides*rings
 for(let i=0;i<sides;i++){
  const a=2*PI*(i+.32*rand())/sides,s=r*(.83+.23*rand())
  const u=cos(a)*s,v=sin(a)*s*width
  const dx=ca*u-sa*v,dz=sa*u+ca*v
  const ground=field.height(x+dx,z+dz)
  const slope=ground-y,bias=cos(a)*tilt+chip*(rand()-.5)
  vertex(x+dx,ground-h*.29,z+dz,.16)
  if(rings===3)vertex(x+dx*.96,ground+h*(.26+.32*bias),z+dz*.96,.52+.17*rand())
  const k=(rings===3?.69:.61)+.12*(rand()-.5)
  vertex(x+dx*k,y+slope*k+h*(.76+bias),z+dz*k,.79+.24*rand())
  let j=base+i*rings,next=base+((i+1)%sides)*rings
  for(let row=1;row<rings;row++,j++,next++)index.push(j,j+1,next,next,j+1,next+1)
  index.push(j,crown,next)
 }
 vertex(x,y+h,z,1+.12*rand())
 if(r>.046&&y>.01){
  // Project a small, feathered penumbra onto the receiving ground.
  // Offset the centre away from the sun, leaving the lit rim exposed.
  const center=ao.position.length/3
  function shadow(dx,dz,a){
   const px=x+dx+h*.28,pz=z+dz-h*.24
   ao.position.push(px,field.height(px,pz)+.001,pz)
   ao.color.push(.006,.004,.003,a)
  }
  shadow(0,0,.78)
  for(let i=0;i<7;i++){
   const a=2*PI*i/7,u=cos(a)*r*1.79,v=sin(a)*r*width*1.82
   shadow(ca*u-sa*v,sa*u+ca*v,0)
   ao.index.push(center,center+1+(i+1)%7,center+1+i)
  }
 }
}

// Intersect each wet face with the waterline so the two sides have the
// same outline. A shared cut edge needs only one new vertex.
function immersed(rock,sea,start){
 const {position:p,color:c,index:tri}=rock
 const used=new Map(),polygon=[]
 function vertex(a,b=a){
  const key=min(a,b)*65536+max(a,b)
  if(used.has(key))return used.get(key)
  const k=sea.position.length/3
  used.set(key,k)
  const i=3*a,j=3*b,t=i===j?0:p[i+1]/(p[i+1]-p[j+1])
  for(let n=0;n<3;n++){
   sea.position.push(n===1&&a!==b?0:p[i+n]+(p[j+n]-p[i+n])*t)
   sea.color.push(c[i+n]+(c[j+n]-c[i+n])*t)
  }
  return k
 }
 for(let i=start;i<tri.length;i+=3){
  polygon.length=0
  for(let j=0;j<3;j++){
   const a=tri[i+j],b=tri[i+(j+1)%3],ya=p[a*3+1],yb=p[b*3+1]
   if(ya<=0)polygon.push(vertex(a))
   if(ya*yb<0)polygon.push(vertex(a,b))
  }
  for(let j=2;j<polygon.length;j++)sea.index.push(polygon[0],polygon[j-1],polygon[j])
 }
}

export function cobbles(ctx,field){
 const air=batch(),sea=batch(),ao=batch(true),patches=[],color=new T.Color()
 for(let i=0;i<coves.length;i++){
  const rand=random(23835+1871*i),p=pocket(field,coves[i],rand)
  if(!p)continue
  const from=air.index.length,under=sea.index.length,dark=ao.index.length
  const length=1.7+1.6*rand(),spread=.46+.54*rand(),phase=rand()*PI*2
  const placed=[]
  for(let j=0;j<330;j++){
   // Fines collect in the lee of the larger stones, along a curved swash line.
   const a=rand()*2-1,b=(rand()+rand()-1)*(1-.68*a*a)
   const u=a*length,v=b*spread+.23*sin(4*a+phase)-.24*a*a
   const r=.016+(.17*max(0,1-j/260)**3+.014)*(.35+.65*rand())
   const x=p.x+u*p.tx+v*p.dx,z=p.z+u*p.tz+v*p.dz,y=field.height(x,z)
   if(y<-.38||y>1.22||field.normal(x,z).y<.77||!field.isClear(x,z,r*1.2))continue
   if(placed.some(q=>(x-q.x)**2+(z-q.z)**2<(.78*(r+q.r))**2))continue
   const wet=T.MathUtils.smoothstep(y,.05,.96)
   color.set(rand()<.043?0xbbb09c:pebbles[Math.floor(rand()*pebbles.length)])
   color.multiplyScalar((.61+.36*wet)*(.82+.37*rand()))
   const yaw=Math.atan2(p.tz,p.tx)+(rand()-.5)*(r<.05?PI:1.7)
   const start=air.index.length
   pebble(air,ao,field,rand,x,z,y,r,yaw,color)
   placed.push({x,z,r})
   if(y<1.5*r)immersed(air,sea,start)
   if((air.index.length-from)+(sea.index.length-under)+(ao.index.length-dark)>3*4850)break
  }
  patches.push({...p,from,under,dark,end:air.index.length,deep:sea.index.length,lit:ao.index.length})
 }
 const shore=air.add(ctx.coast,'Shingle fans',field.stone??new T.MeshStandardMaterial({vertexColors:true,roughness:.72}))
 const submerged=sea.add(ctx.subsea,'Tidal pebbles',ctx.water.material(0))
 if(submerged)submerged.userData.submergedOnly=true
 const shade=ao.add(ctx.coast,'Shingle contact shadows',new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 function clip(mesh,eye,distance,begin,end){
  if(!mesh)return
  let first=Infinity,last=0
  for(const p of patches){
   if((eye.x-p.x)**2+(eye.z-p.z)**2+eye.y**2>distance**2)continue
   first=min(first,p[begin])
   last=max(last,p[end])
  }
  mesh.visible=last>first
  if(mesh.visible)mesh.geometry.setDrawRange(first,last-first)
 }
 return {update({camera,near}){
  clip(shore,camera.position,camera.userData?.fullRange?Infinity:near==='low'?55:near==='medium'?90:145,'from','end')
  clip(shade,camera.position,camera.userData?.fullRange?Infinity:near==='low'?20:50,'dark','lit')
  clip(submerged,camera.position,camera.userData?.fullRange?Infinity:46,'under','deep')
 }}
}
