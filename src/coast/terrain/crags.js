import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {bluffs} from './bluffs.js'

const {abs,cos,sin,hypot,min,max,PI}=Math
const {smoothstep}=T.MathUtils
const ash=new T.Color(0x88837c), brine=new T.Color(0x514c3c)
const mica=new T.Color(0x393b3c), quartz=new T.Color(0xb8b1a0), rust=new T.Color(0x92573c)

// Each section is [relative height, radius, mineral content]. The close
// sections either side of a vein leave a lip over the eroded dark seam.
const foot=[0,.95,0],edge=[.89,.89,0], crown=[.98,.72,0], ridge=[1,.38,0]
const profiles=[
 [foot,[.34,1,0],[.47,.91,-.8],[.53,.99,.55],[.72,1,0],edge,crown,ridge],
 [foot,[.19,1,0],[.3,.96,-.5],[.5,1,0],[.57,.92,-.85],[.61,.985,.82],[.65,.98,0],[.83,.98,0],edge,crown,[1,.51,0],[1,.25,0]],
 [foot,[.14,1,0],[.22,.94,-.7],[.3,1,0],[.4,.98,0],[.45,.92,-.7],[.48,.985,1],[.5,.99,0],[.62,1,0],[.74,.96,-.3],[.8,.975,0],edge,crown,[1,.59,0],ridge,[1,.17,0]]
]

// A stack of slanting sections, drawn in the same dip direction across
// each group. Fractures break the exposed rim and continue onto the crown.
function ledge(field,rand,x,z,yaw,a,b,h,tier,dip){
 const y=field.height(x,z),co=cos(yaw),si=sin(yaw)
 const n=[9,14,20][tier],profile=profiles[tier],rim=[],p=[],colors=[],idx=[]
 const phase=rand()*2*PI,tilt=.34*(rand()-.5),slope=.08+.17*rand()
 const shear=(rand()-.5)*.15,tint=.81+.3*rand(),shade=new T.Color()
 const flute=rand()*n, fracture=rand()*n
 const groove=(i,c)=>1/(1+12*(min(abs(i-c),n-abs(i-c)))**2)
 let bottom=y-.26,top=-Infinity,exposure=0
 for(let i=0;i<n;i++){
  const theta=2*PI*(i+.24*(rand()-.5))/n
  const dx=cos(theta),dz=sin(theta)
  const notch=max(groove(i,flute),groove(i,fracture))
  const radius=(.93+.1*rand()-.15*notch+.05*sin(theta*3+phase))/(dx**4+dz**4)**.25
  const u=(dx+shear*dz)*radius,v=dz*radius
  const X=x+a*u*co+b*v*si,Z=z-a*u*si+b*v*co
  bottom=min(bottom,field.height(X,Z)-.36)
  rim.push({u,v,notch})
 }
 const vertex=(u,v,t,vein,notch,base=false)=>{
  const X=x+a*u*co+b*v*si,Z=z-a*u*si+b*v*co
  const fold=.032*sin(u*4+v*3+phase)+.018*cos(7*v-3*u+phase)
  const rise=(t+slope*u+dip*v+tilt*u*v+fold-.14*notch+.016*(rand()-.5))*h
  // Snap sub-millimetre slivers to the clipping plane. Otherwise the
  // two cut points of a triangle can round to one Float32 position.
  const Y=base?bottom:abs(y+rise)<.0005?0:y+rise,ground=field.height(X,Z)
  if(!base){
   top=max(Y,top)
   exposure=max(exposure,Y-ground)
   bottom=min(bottom,Y-.08)
  }
  const dryness=smoothstep(Y+.04*sin(X*8-Z*2)+.07*cos(X+Z*2),.06,1.35)
  shade.copy(brine).lerp(ash,dryness)
  shade.lerp(rust,.18*smoothstep(sin(X+Z*3)+sin(Y*4+X*2),.5,1.9))
  shade.lerp(vein>0?quartz:mica,abs(vein)*(.2+.31*dryness)*(.75+.25*cos(phase+3*v)))
  const ao=(.61+.39*smoothstep(Y-ground,-.06,.38))*(1-.44*notch)
  shade.multiplyScalar(ao*tint*(.89+.21*rand()))
  p.push(X,Y,Z); colors.push(shade.r,shade.g,shade.b)
 }
 for(let k=0;k<profile.length;k++){
  const [t,r,vein]=profile[k]
  for(let i=0;i<n;i++){
   const {u,v,notch}=rim[i],scale=r*(1+.024*(rand()-.5))
   vertex(u*scale,v*scale,t,vein,notch*scale,k===0)
   if(k){
    const j=(k-1)*n+i,m=(k-1)*n+(i+1)%n
    idx.push(j,j+n,m,m,j+n,m+n)
   }
  }
 }
 const root=p.length/3,last=root-n
 vertex(0,0,0,0,0,true)
 vertex(0,0,1,0,0)
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  idx.push(i,j,root,last+i,root+1,last+j)
 }
 // Sink the first ring below all surrounding ground without stretching
 // the visible mineral bands down the seaward side of a cliff.
 if(abs(bottom)<.0005)bottom=0
 for(let i=0;i<n;i++)p[i*3+1]=bottom
 p[root*3+1]=bottom
 return {p,colors,idx,top,bottom,exposure}
}

// Count the triangles produced by clipping against the waterline. A
// triangle with two corners below the surface becomes a quad.
function submergedCount({p,idx}){
 let count=0
 for(let i=0;i<idx.length;i+=3){
  const corners=(p[idx[i]*3+1]<0)+(p[idx[i+1]*3+1]<0)+(p[idx[i+2]*3+1]<0)
  count+=corners===2?2:corners?1:0
 }
 return count
}

// Share the original vertex normals, including across the cut. This
// avoids any change in the silhouette or rock grain as the viewer dives.
export function submerged(geo){
 const {position,normal,color}=geo.attributes,p=position.array
 const idx=geo.index.array,verts=[],normals=[],rgb=[],faces=[],map=new Map()
 const corners=[]
 function point(i,j=i){
  if(j<i)[i,j]=[j,i]
  const key=i*position.count+j
  if(map.has(key))return map.get(key)
  const k=verts.length/3,a=i*3,b=j*3,t=i===j?0:p[a+1]/(p[a+1]-p[b+1])
  const mix=(arr,d)=>arr[a+d]+(arr[b+d]-arr[a+d])*t
  for(let d=0;d<3;d++){
   verts.push(i!==j&&d===1?0:mix(p,d))
   normals.push(mix(normal.array,d));rgb.push(mix(color.array,d))
  }
  map.set(key,k)
  return k
 }
 for(let i=0;i<idx.length;i+=3){
  corners.length=0
  for(let j=0;j<3;j++){
   const a=idx[i+j],b=idx[i+(j+1)%3],ya=p[3*a+1],yb=p[3*b+1]
   if(ya<=0)corners.push(point(a))
   if(ya*yb<0)corners.push(point(a,b))
  }
  if(corners.length>=3)faces.push(corners[0],corners[1],corners[2])
  if(corners.length===4)faces.push(corners[0],corners[2],corners[3])
 }
 if(!faces.length)return
 const g=geometry(verts,rgb,faces)
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.normalizeNormals()
 return g
}

function geometry(p,colors,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx)
 return g
}

export function crags(ctx,field,material){
 const rand=random(573104),p=[],colors=[],idx=[]
 const clear=(x,z,r)=>field.isClear?.(x,z,r)??true
 const sites=[],placed=[],[west,north,east,south]=field.bounds
 let underwater=0
 // Sample a narrow altitude band rather than projecting boulders into
 // open water. Leave the ferry apron and both bridge channels clear.
 for(let z=north+8;z<south-8;z+=4)for(let x=west+8;x<east-8;x+=4){
  const X=x+rand()*3,Z=z+rand()*3,y=field.height(X,Z)
  if(y<-.63||y>1.18||X>288&&X<415&&Z>94||hypot(X-212,Z+330)<28||hypot(X-148,Z+466)<34)continue
  const n=field.normal(X,Z)
  if(n.y<.45||n.y>.995)continue
  if(field.height(X+4*n.x,Z+4*n.z)>.04)continue
  sites.push({x:X,z:Z,score:rand()+.1*abs(y-.2)})
 }
 sites.sort((a,b)=>a.score-b.score)
 for(const {x,z} of sites){
  if(idx.length/3>43800||placed.length>=35)break
  if(placed.some(v=>hypot(x-v.x,z-v.z)<29)||!clear(x,z,3.8))continue
  const yaw=.36+.4*sin(.026*z+.01*x)+.42*(rand()-.5)
  const dip=.13+.21*rand(),size=1.35+rand()*1.25
  const reservations=[]
  const count=4+Math.floor(rand()*4)
  for(let i=0;i<count;i++){
   const tier=i===0?2:i<=2?1:0
   const a=size*(i===0?1:tier===1?.48+.35*rand():.15+.27*rand()),b=a*(.34+.35*rand())
   const h=a*(.32+.41*rand()),angle=yaw+.27*(rand()-.5)
   const along=i===0?0:size*(i===1?.55:i===2?-.73:rand()*3.6-1.8)
   const across=i===0?0:size*(i===1?.63:i===2?-.61:(rand()-.5)*2.4)
   const X=x+along*cos(yaw)+across*sin(yaw),Z=z-along*sin(yaw)+across*cos(yaw)
   const y=field.height(X,Z),r=a*1.42
   if(y<max(-1.1,-h-.18)||y>2.9||!clear(X,Z,r))continue
   const rock=ledge(field,rand,X,Z,angle,a,b,h,tier,dip)
   const wet=submergedCount(rock)
   if(rock.top<-.2||underwater+wet>19980||(idx.length+rock.idx.length)/3>45000)continue
   underwater+=wet
   const offset=p.length/3
   p.push(...rock.p);colors.push(...rock.colors)
   for(const k of rock.idx)idx.push(offset+k)
   reservations.push([X,Z,r])
   if(rock.exposure>.5)ctx.blocks.push({x:X,z:Z,w:1.85*a,d:1.81*b,yaw:angle,bottom:rock.bottom,top:rock.top})
  }
  if(reservations.length){
   placed.push({x,z})
   for(const v of reservations)field.reserve?.(...v)
  }
 }
 // Partly buried stones interrupt the sand. Keep the upper shallows
 // sparse and cluster most of the larger rocks toward the outer shoal.
 const scatter=random(80531)
 const clumps=[[-443,-387,4,4],[-451,-396,6,4],[-434,-379,8,6],
  [-466,-369,8,7],[-479,-354,12,13],[-445,-351,13,6],[-427,-365,8,4],
  [-463,-331,11,17],[-486,-317,10,15],[-504,-305,11,14],[-442,-314,16,14],
  [-420,-310,11,13],[-409,-283,8,6],[-473,-289,10,8],[-441,-291,13,8],[-522,-293,8,7]]
 const occupied=[]
 for(const [cx,cz,r,n] of clumps){
  if(cx<west||cx>east||cz<north||cz>south)continue
  for(let i=0;i<n;i++){
   const t=scatter()*2*PI,k=r*Math.sqrt(scatter())
   const x=cx+cos(t)*k,z=cz+sin(t)*k*.78
   const y=field.height(x,z),a=.17+.61*scatter()**1.6
   if(y>-.055||y<-.49||occupied.some(p=>hypot(p.x-x,p.z-z)<a+p.a))continue
   const b=a*(.48+.44*scatter()),yaw=.31+scatter()*1.3
   const h=a*(.29+.42*scatter())
   const stone=ledge(field,scatter,x,z,yaw,a,b,h,1,.07)
   const offset=p.length/3
   p.push(...stone.p);colors.push(...stone.colors)
   for(const index of stone.idx)idx.push(offset+index)
   occupied.push({x,z,a})
   if(stone.exposure>.2)ctx.blocks.push({x,z,yaw,w:1.61*a,d:1.55*b,bottom:stone.bottom,top:stone.top})
  }
 }
 material??=new T.MeshLambertMaterial({vertexColors:true})
 if(field.grid)bluffs(ctx,field,material)
 if(!idx.length)return
 const g=geometry(p,colors,idx)
 g.computeVertexNormals()
 const air=new T.Mesh(g,material)
 air.name='Duesund · tidal gneiss'
 air.castShadow=true;air.receiveShadow=true
 ctx.coast.add(air)
 const clipped=submerged(g)
 if(clipped){
  const sea=new T.Mesh(clipped,ctx.water.material(0))
  sea.name='Duesund · submerged ledges'
  sea.userData.submergedOnly=true
  ctx.subsea.add(sea)
 }
}
