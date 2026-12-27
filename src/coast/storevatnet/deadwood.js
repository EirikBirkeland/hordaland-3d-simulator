import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,PI,min,max,abs,hypot,floor}=Math
const tau=2*PI,V=T.Vector3
const up=new V(0,1,0)
const grey=new T.Color(0xc4b79e),sapwood=new T.Color(0xe2c293),silt=new T.Color(0x665f39)
const ground=(lake,x,z)=>lake.depth(x,z)>0?lake.bed(x,z):lake.height(x,z)

// Long, split fibres and islands of residual bark. Both directions wrap,
// with a different phase around each limb and along each broken end.
function bark(){
 const rand=random(94171),grain=Float32Array.from({length:65536},rand)
 const pixels=new Uint8Array(256*512*4)
 function noise(x,y,w,h){
  const u=x*w/256,v=y*h/512,i=floor(u),j=floor(v),a=u-i,b=v-j
  const l=i&(w-1),r=(i+1)&(w-1),p=(j&(h-1))*256,q=((j+1)&(h-1))*256
  return (1-b)*((1-a)*grain[p+l]+a*grain[p+r])+b*((1-a)*grain[q+l]+a*grain[q+r])
 }
 for(let y=0;y<512;y++)for(let x=0;x<256;x++){
  const k=(y*256+x)*4
  const u=x+12*noise(x,y,8,8)+2*noise(x,y,32,32)+rand()*.63
  const v=y+17*noise(x,y,8,8)
  const flute=noise(u,v,32,8),fibre=noise(u,v,128,32),scale=noise(u,v,8,8)
  const peeling=T.MathUtils.smoothstep(scale+.24*flute+.12*fibre,.71,.78)
  const split=T.MathUtils.smoothstep(.78*flute+.22*fibre,.18,.32)
  const tone=(55+85*flute+67*fibre+25*rand()+47*peeling)*(.42+.58*split)
  pixels[k]=min(255,tone)
  pixels[k+1]=min(255,tone*(.93+.08*peeling))
  pixels[k+2]=min(255,tone*(.85+.19*peeling))
  pixels[k+3]=255
 }
 const map=new T.DataTexture(pixels,256,512)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.004,roughness:.86,vertexColors:true})
}

// Each group of stranded wood shares one draw. Put the thin branchlets
// last in the index so they can drop out together at a distance.
function timber(origin,rand){
 const positions=[],normals=[],colors=[],uv=[],thick=[],fine=[]
 const tint=new T.Color()
 function vertex(p,n,u,v,color,light){
  positions.push(p.x-origin.x,p.y-origin.y,p.z-origin.z)
  normals.push(n.x,n.y,n.z)
  colors.push(color.r*light,color.g*light,color.b*light)
  uv.push(u,v)
  return positions.length/3-1
 }
 function limb(path,radii,color,standing=false){
  const r=radii[0],last=path.length-1,sides=standing?20:r>.09?14:r>.038?8:r>.012?6:4
  const indices=r<.026?fine:thick
  const tangent=new V(),u=new V(1,0,0),v=new V(),normal=new V(),point=new V()
  const phase=rand(),pitch=.5/max(.24,tau*r),twist=.38*rand()-.19
  let length=rand(),previous
  for(let i=0;i<=last;i++){
   const p=path[i],radius=radii[i],t=i/last
   const a=path[max(0,i-1)],b=path[min(last,i+1)]
   tangent.subVectors(b,a).normalize()
   if(abs(tangent.dot(u))>.98){
    if(abs(tangent.z)>.9)u.copy(up)
    else u.set(0,0,1)
   }
   u.addScaledVector(tangent,-tangent.dot(u)).normalize()
   v.crossVectors(tangent,u)
   if(i)length+=pitch*p.distanceTo(a)
   const start=positions.length/3,cap=i===0||i===last
   const straight=standing&&i>=2&&i<=5
   for(let j=0;j<=sides;j++){
    const f=j/sides,angle=tau*f
    const flute=sin(5*angle+phase*18+.6*t)+.53*sin(8*angle-.7*t)
    const d=radius*(straight?1:1+.066*flute)
    normal.copy(u).multiplyScalar(cos(angle)).addScaledVector(v,sin(angle))
    point.copy(p).addScaledVector(normal,d)
    if(cap){
     const splinter=sin(3*angle+phase*8)+.56*sin(7*angle+phase)
     point.addScaledVector(tangent,radius*splinter*(standing&&i===last?1.57:.43))
    }
    const dry=T.MathUtils.smoothstep(point.y-origin.y,-.03,.22)
    const worn=T.MathUtils.smoothstep(flute+sin(3*angle+4*t+phase*12),.75,1.82)
    tint.copy(color).lerp(grey,worn*.62).lerp(silt,(1-dry)*.29*max(0,normal.y))
    const light=(.73+.29*dry)*(.88+.17*normal.y+.09*flute)*(i===0?.69:1)
    const k=vertex(point,normal,phase+f+t*twist,length,tint,light)
    if(i&&j)indices.push(previous+j-1,previous+j,k-1,previous+j,k,k-1)
   }
   previous=start
   if(!cap)continue
   // Give the snapped heartwood its own normals and a recessed centre.
   normal.copy(tangent).multiplyScalar(i?1:-1)
   point.copy(p).addScaledVector(normal,-.22*radius)
   const centre=vertex(point,normal,phase,length,sapwood,.49)
   for(let j=0;j<=sides;j++){
    const angle=tau*j/sides
    point.fromArray(positions,3*(start+j)).add(origin)
    const k=vertex(point,normal,phase+.1*cos(angle),length+.08*sin(angle),sapwood,
      (j%5===2?.54:1)*(point.y<origin.y?.65:1))
    if(j)indices.push(centre,i?k-1:k,i?k:k-1)
   }
  }
 }

 function fork(base,axis,len,r,color,order){
  const count=order?5:3,points=[base],radii=[r],drift=axis.clone().normalize()
  const broken=rand()<(order?.35:.17)
  for(let i=1;i<=count;i++){
   const t=i/count
   drift.x+=.56*(rand()-.5)
   drift.y+=.48*(rand()-.5)
   drift.z+=.56*(rand()-.5)
   drift.normalize()
   points.push(points[i-1].clone().addScaledVector(drift,len/count))
   radii.push(r*(1-(broken?.55:.93)*t)*(.86+.2*rand()))
  }
  limb(points,radii,color)
  if(!order)return
  for(let j=0;j<(broken?1:2);j++){
   const i=j?4:2,side=j?1:-1
   const out=new V().subVectors(points[i+1],points[i-1]).normalize()
   out.add(new V(side*axis.z,.92*(rand()-.45),-side*axis.x))
   fork(points[i],out,len*(.29+.31*rand()),radii[i]*.62,color,order-1)
  }
 }
 function finish(material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(thick.concat(fine))
  const mesh=new T.Mesh(g,material)
  mesh.position.copy(origin)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name='Storevatnet · weathered timber'
  mesh.userData.trunkCount=thick.length
  return mesh
 }
 return {limb,fork,finish}
}

function standing(lake,wood,snag,rand){
 const {x,y,z,h,r}=snag,base=new V(x,y,z),color=new T.Color(r>.2?0x796653:0x978879)
 const points=[-.22,.21,.55,1.44,2.48,3.34,3.56,h*.87,h].map((height,i)=>
  new V(x+(i>6?(i-6)*.104:0),y+height,z+(i>6?.078:0)))
 wood.limb(points,[1.46,1.17,1,1,1,1,.97,.83,.61].map(s=>s*r),color,true)
 for(let i=0;i<7;i++){
  const a=tau*(i+.32*rand())/7,len=.69+rand()*.74
  const path=[base.clone().addScaledVector(up,.38)]
  for(let j=1;j<=4;j++){
   const q=a+.31*(rand()-.5),p=new V(x+cos(q)*len*j/4,0,z+sin(q)*len*j/4)
   p.y=lake.height(p.x,p.z)+.16-.055*j
   path.push(p)
  }
  wood.limb(path,[.66,.51,.29,.18,.06].map(s=>s*r),color)
  if(i<6){
   const p=points[6+i%2],axis=new V(cos(a),.08+rand()*.64,sin(a))
   wood.fork(p,axis,i%3?.32+.3*rand():1.4+rand()*.47,.28*r,color,i%3?0:2)
  }
 }
}

// Support the crooked stem on the upper hull of the ground profile.
// The hull segment beneath its centre of mass gives two contact points,
// even on a ledge where joining the two ends would bury the middle.
function fallen(lake,wood,rand,x,z,angle,len,r,uprooted){
 const dx=cos(angle),dz=sin(angle),n=r>.05?12:5
 const phase=tau*rand(),bend=(rand()-.5)*len*.16,points=[],radii=[],floorY=[],hull=[]
 const end=uprooted?.19:.39+.36*rand()
 const slope=(a,b)=>(floorY[b]-floorY[a])/(b-a)
 for(let i=0;i<=n;i++){
  const t=i/n,along=len*t,offset=bend*sin(t*PI)+.57*r*sin(7*t+phase)
  const p=new V(x+dx*along-dz*offset,r*(.48*sin(5*t+phase)+.23*cos(13*t)),z+dz*along+dx*offset)
  const radius=r*(1-(1-end)*t)*(1+.13*(rand()-.5)+(uprooted&&i===0?.47:0))
  floorY.push(ground(lake,p.x,p.z)+.63*radius-p.y)
  while(hull.length>=2&&slope(hull.at(-2),hull.at(-1))<=slope(hull.at(-1),i))hull.pop()
  hull.push(i)
  points.push(p)
  radii.push(radius)
 }
 const k=hull.findIndex(i=>i>=n*.45),a=hull[k-1],b=hull[k],m=slope(a,b)
 for(let i=0;i<=n;i++)points[i].y+=floorY[a]+(i-a)*m
 const color=new T.Color(0x674634).lerp(grey,rand()**1.4)
 wood.limb(points,radii,color)
 if(uprooted)for(let j=0;j<8;j++){
  const q=(j+.28*rand())*tau/8
  const axis=new V(-dz*cos(q)-.46*dx,sin(q),dx*cos(q)-.46*dz)
  wood.fork(points[0],axis,r*(3+3.2*rand()),r*(.29+.27*rand()),color,1)
 }
 const count=uprooted?8:r>.05?3:2
 for(let j=0;j<count;j++){
  const i=floor((.18+.78*(j+rand())/count)*n),side=j%2?1:-1
  const reach=rand()*.97-.08
  const axis=new V(-side*dz+dx*reach,rand()*1.5-.25,side*dx+dz*reach)
  const length=len*(.087+.21*rand())
  wood.fork(points[i],axis,length,radii[i]*(.28+.31*rand()),color,length>.92?2:length>.35?1:0)
 }
}

function perches({island,trees,onIsland,height,level}){
 const snags=[]
 for(const [dx,dz,r,h] of [[-14,-1,.21,5.9],[18,22,.16,4.7]]){
  let best=-Infinity,site
  for(let i=0;i<56;i++){
   const x=island.x+dx+cos(i*2.4)*.53*Math.sqrt(i)
   const z=island.z+dz+sin(i*2.4)*.53*Math.sqrt(i)
   if(!onIsland(x,z))continue
   const y=height(x,z)
   if(y<level+.36)continue
   let clear=4
   for(const tree of trees){
    if(abs(tree.x-x)<5&&abs(tree.z-z)<5)clear=min(clear,hypot(tree.x-x,tree.z-z)-tree.r)
   }
   const grade=hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))
   const score=clear-2*grade-.009*i
   if(score>best){best=score;site={x,y,z,r,h}}
  }
  if(site)snags.push(site)
 }
 return snags
}

// Reserve a windthrow on the nearest bank and a separate drowned crown
// a few metres ahead of a swimmer. Elsewhere leave long stretches bare.
function shoreline(lake){
 const rand=random(89083),sites=[],entry=lake.entry
 const add=p=>sites.push({...p,seed:floor(4294967296*rand())})
 for(const ring of [lake.points,lake.holes[2]]){
  const outer=ring===lake.points,gap=outer?131:71,focus=outer?entry:lake.island
  let next=rand()*gap,nearest=Infinity,bank
  const candidates=[]
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=hypot(u-x,v-z)
   if(!len)continue
   const dx=(u-x)/len,dz=(v-z)/len
   const station=s=>({x:x+s*dx,z:z+s*dz,dx,dz})
   const p=station(max(0,min(len,(focus.x-x)*dx+(focus.z-z)*dz)))
   const distance=hypot(p.x-focus.x,p.z-focus.z)
   if(distance<nearest){nearest=distance;bank=p}
   for(;next<len;next+=gap*(.53+rand()))candidates.push(station(next))
   next-=len
  }
  add({...bank,windthrow:true})
  for(const p of candidates){
   if(hypot(p.x-bank.x,p.z-bank.z)<28)continue
   add({...p,windthrow:rand()<.46,drowned:rand()<.43})
  }
 }
 const angle=Math.atan2(lake.island.z-entry.z,lake.island.x-entry.x)
 for(const d of [6,10,14,19]){
  const x=entry.x+d*cos(angle),z=entry.z+d*sin(angle)
  if(lake.depth(x,z)<.72)continue
  add({x,z,angle:angle+1.16,drowned:true,windthrow:true})
  break
 }
 return sites
}

function stranded(lake,wood,site,rand){
 let {x,z,dx,dz,angle,windthrow,drowned}=site
 const len=windthrow?6.2+2.6*rand():2.4+3.1*rand()
 const r=windthrow?.144+.091*rand():.086+.056*rand()
 if(angle!==undefined){
  x-=.39*len*cos(angle)
  z-=.39*len*sin(angle)
 }else{
  const sign=lake.depth(x-7*dz,z+7*dx)>lake.depth(x+7*dz,z-7*dx)?1:-1
  const nx=-dz*sign,nz=dx*sign
  // Find the actual land-water intersection independent of map winding.
  let lo=-4,hi=7
  if(lake.depth(x+nx*hi,z+nz*hi)<=0)return false
  for(let i=0;i<8;i++){
   const m=(lo+hi)/2
   if(lake.depth(x+m*nx,z+m*nz)>0)hi=m
   else lo=m
  }
  const offset=hi+(drowned?4+rand()*10:windthrow?-.76:-.29)
  x+=nx*offset
  z+=nz*offset
  const sweep=(rand()<.5?-1:1)*(windthrow?.32+.84*rand():1.14+.26*rand())
  angle=Math.atan2(nz,nx)+sweep
 }
 fallen(lake,wood,rand,x,z,angle,len,r,windthrow)
 for(let i=0;i<6;i++){
  const along=len*rand(),across=(rand()-.5)*4
  const a=x+along*cos(angle)-across*sin(angle),b=z+along*sin(angle)+across*cos(angle)
  fallen(lake,wood,rand,a,b,angle+2.6*(rand()-.5),.36+rand()*1.36,.009+.019*rand(),false)
 }
 return true
}

export function deadwood(lake){
 const snags=perches(lake),sites=shoreline(lake)
 for(const snag of snags)sites.push({...snag,snag,seed:floor(snag.z*7381)})
 let material
 function update({camera,near,underwater}){
  const eye=camera.position,range=(underwater?46:118)*(near==='low'?.69:near==='medium'?.86:1)
  for(const site of sites){
   if(site.dry)continue
   const d2=(eye.x-site.x)**2+(eye.z-site.z)**2+(eye.y-(site.y??lake.level))**2
   const visible=d2<(site.snag?range*1.42:range)**2
   if(!visible){
    if(site.mesh)site.mesh.visible=false
    continue
   }
   if(!site.mesh){
    const rand=random(site.seed),wood=timber(new V(site.x,lake.level,site.z),rand)
    if(site.snag)standing(lake,wood,site.snag,rand)
    else if(!stranded(lake,wood,site,rand)){site.dry=true;continue}
    material??=bark()
    site.mesh=wood.finish(material)
    lake.root.add(site.mesh)
   }
   const mesh=site.mesh
   mesh.visible=true
   mesh.geometry.setDrawRange(0,d2<38**2?Infinity:mesh.userData.trunkCount)
  }
 }
 return {update,snags}
}
