import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {outcropSurface} from './outcrop.js'

const {min,max,abs,sin,cos,hypot,ceil,floor}=Math
const {smoothstep:smooth,lerp}=T.MathUtils
const graphite=new T.Color(0x626268),feldspar=new T.Color(0xa6a296)
const quartz=new T.Color(0xd0c8b3),oxide=new T.Color(0x9c694c)

// Use the fall line over several DEM cells. A contour traced along a
// single triangle would align every other bluff with a grid diagonal.
function exposures(field,rand){
 const [west,north,east,south]=field.bounds,h=field.height,sites=[]
 for(let i=north+6;i<south-6;i+=6)for(let j=west+6;j<east-6;j+=6){
  const x=j+rand()*6,z=i+rand()*6,y=h(x,z)
  if(y<5||x< -365&&z> -300)continue
  const a=h(x-3,z)-h(x+3,z),b=h(x,z-3)-h(x,z+3)
  const slope=hypot(a,b)/6
  if(slope<.63||!field.isClear(x,z,1.25))continue
  // Keep the sight lines from the three dry headland stops clear.
  if(hypot(x+22,z+330)<9||hypot(x-82,z+197)<12||hypot(x-88,z+78)<9)continue
  const yaw=Math.atan2(a,b)+.38*(rand()-.5)
  const dx=sin(yaw),dz=cos(yaw)
  const crown=y-h(x+4*dx,z+4*dz)
  if(crown<1.4)continue
  const score=rand()+.51*min(1.52,slope)+.18*smooth(crown,1,6)
  sites.push({x,y,z,dx,dz,slope,score})
 }
 return sites.sort((a,b)=>b.score-a.score)
}

// The stations run along the brow. Closely spaced triplets carry a
// dipping joint over the polished back and down the plucked face.
function stations(span,rand){
 const points=[[-span,0],[-span*(.78+.14*rand()),0]]
 let u=points[1][0]
 const end=span*(.77+.14*rand())
 while(u<end){
  u=min(end,u+.96+1.76*rand())
  if(u<end-.4&&rand()<.48){
   const gap=.045+rand()*.19
   points.push([u-gap,0],[u,.38+.62*rand()],[u+.66*gap,0])
  }else points.push([u,0])
 }
 points.push([span,0])
 return points
}

// The DEM is piecewise linear. Test the three families of grid edges
// crossed by an outer segment so it cannot bridge a narrow depression.
function bury(p,a,b,{grid:{step,xmin,zmin},height}){
 const x=p[a],z=p[a+2],u=p[b]-x,v=p[b+2]-z
 let depth=0
 function cuts(origin,delta){
  const low=min(origin,origin+delta),high=max(origin,origin+delta)
  for(let k=step*ceil(low/step);k<high;k+=step){
   const t=(k-origin)/delta
   depth=max(depth,lerp(p[a+1],p[b+1],t)-height(x+t*u,z+t*v)+.14)
  }
 }
 cuts(x-xmin,u)
 cuts(z-zmin,v)
 cuts(x+z-xmin-zmin,u+v)
 if(depth){
  p[a+1]=max(.52,p[a+1]-depth)
  p[b+1]=max(.52,p[b+1]-depth)
 }
}

function outcrop(field,rand,site,span,depth,chunk){
 const {x,y,z,dx,dz,slope}=site
 const {p,rgb,index}=chunk,first=p.length
 const h=field.height,tint=new T.Color()
 const jitter=()=>rand()-.5
 const phase=6.28*rand(),shear=.57*jitter(),lean=.34*jitter()
 const worn=.38+.55*rand(),flare=.49+.37*rand()
 const tone=.23+.47*rand(),tilt=.43*jitter()
 const slip=.21+.61*rand(),taper=.33+.42*rand()
 const height=min(2.6,depth*(.21+.46*rand())*(.42+.68*min(1.9,slope)))
 const split=rand()<.62,cols=stations(span,rand)
 const rake=.16+.63*rand()
 const ex=dx+shear*dz,ez=dz-shear*dx
 for(const [u,joint] of cols){
  const a=u/span,edge=abs(a),end=smooth(edge,taper,1)
  const reach=1-.56*end+.13*sin(phase+u*.95)
  const X=x+u*dz,Z=z-u*dx
  const ground=v=>h(X+ex*v,Z+ez*v)
  let nose=depth*(.76-.51*end+lean*a+.28*sin(.49*u+phase)+.17*jitter()-.23*joint)
  while(nose>0&&(ground(nose)<1.65||!field.isClear(X+ex*nose,Z+ez*nose,.57)))nose-=.41
  const front=nose-depth*(rake*(1+.24*sin(u*.95))+.22*joint)
  const root=front-depth*reach*(1.12+flare)
  const foot=ground(nose),back=ground(root)
  if(min(foot,back)<1.65||!field.isClear(X+ex*nose,Z+ez*nose,.57)||
      !field.isClear(X+ex*root,Z+ez*root,.57)){
   p.length=rgb.length=first
   return false
  }
  const fold=.18*sin(u*.85+phase)+.12*sin(u*1.86+phase)
  const lift=height*(1+fold+.15*jitter()-.53*joint)*(1-end)
  const grade=ground(front)
  const brow=lerp(y+tilt*u,grade,.26)+lift-end
  const crest=max(foot+.12,min(grade+lift+.52*slope,brow))
  const lip=front-depth*reach*slip
  const rise=max(.26,crest-foot)
  const vein=.42+.23*sin(.44*u+phase)-.21*a*tilt
  const flint=.5+.48*sin(.8*u+phase)
  const ash=tone+.18*cos(1.63*u+phase)+.13*jitter()
  const point=(v,y,light,streak=0)=>{
   const px=X+ex*v,pz=Z+ez*v,base=h(px,pz)
   // Tuck every outer edge inside the ground. At the two ends the
   // contour may have turned away from this slab's own dip direction.
   const py=max(.52,edge===1?base-.93:y)
   const bed=.405*px+.891*py-.204*pz
   const mineral=.14*sin(2.9*bed+.3*phase)+.09*cos(6.7*bed)+.09*jitter()
   tint.lerpColors(graphite,feldspar,smooth(ash+mineral,-.32,1.28))
    .lerp(oxide,.31*smooth(sin(.52*px-.78*pz)+cos(.82*bed),.86,1.88))
    .lerp(quartz,streak)
   const ao=(.4+.6*smooth(py-base,-.06,.61))*(1-.78*joint)
   tint.multiplyScalar(light*ao*(.93+.14*rand()))
   p.push(px,py,pz)
   rgb.push(tint.r,tint.g,tint.b)
  }
  point(nose,foot-.98,.53)
  const face=(t,cut,light,streak)=>point(lerp(nose,front,t)+cut*depth,foot+rise*t,light,streak)
  face(.08,.03,.71)
  if(split){
   face(vein,.046,.91)
   face(vein+.041,-.03-.08*flint,.59-.31*flint)
   face(vein+.078,.056,1.06,.32*flint)
  }
  face(.764+.05*jitter(),.067+.11*jitter(),.92)
  point(front,crest-rise*(.08+.072*worn),1.01)
  point(lerp(front,lip,.25),crest,1.08,.16*flint)
  // Worn shoulders rise gently towards the uphill side before the
  // turf closes over them. A longer heel follows the local grade.
  const cap=crest+.15*height+.18*(ground(lip)-crest)
  point(lip,cap,1.11)
  const crown=lerp(lip,root,.51+.26*jitter())
  point(crown,lerp(cap,back,.37)+height*(.19+.11*jitter()-.23*joint),1.03)
  point(root,back-.93,.64)
 }
 const rows=(p.length-first)/(3*cols.length),stride=rows*3
 for(const start of [first,p.length-stride]){
  for(let k=start+3;k<start+stride;k+=3)bury(p,k-3,k,field)
 }
 for(let k=first+stride;k<p.length;k+=stride){
  bury(p,k-stride,k,field)
  bury(p,k-3,k+stride-3,field)
 }
 for(let i=first/3+rows;i<p.length/3;i++){
  if((i-first/3)%rows===0)continue
  const j=i-rows
  index.push(j-1,i-1,j,j,i-1,i)
 }
 return true
}

// Bake contact shadows into the land grid as well. This keeps the
// recesses dark when the camera's shadow map has moved away.
function contact(ctx,field,chunks){
 const {xmin,zmin,step,cols,rows}=field.grid
 const shade=new Float32Array(cols*rows)
 for(const {p} of chunks.values())for(let k=0;k<p.length;k+=3){
  const x=p[k],z=p[k+2],rise=p[k+1]-field.height(x,z)
  if(rise<.14)continue
  const u=(x-xmin)/step,v=(z-zmin)/step,amount=.57*smooth(rise,.06,1.62)
  for(let i=floor(u);i<=ceil(u);i++)for(let j=floor(v);j<=ceil(v);j++){
   const q=i+j*cols
   shade[q]=max(shade[q],amount*(1-.85*((u-i)**2+(v-j)**2)))
  }
 }
 for(const mesh of ctx.coast.children){
  if(!mesh.userData.coastTerrain)continue
  const {position:p,color:c}=mesh.geometry.attributes
  for(let i=0;i<p.count;i++){
   if(p.getY(i)<1)continue
   const k=(p.getX(i)-xmin)/step+cols*((p.getZ(i)-zmin)/step)
   if(!shade[k])continue
   const light=1-shade[k]
   c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light)
  }
 }
}

function addBluff(ctx,field,material,{p,rgb,index}){
 if(!index.length)return
 // Leave the crowns smooth but break the normals at a freshly split
 // edge. Each original vertex starts a short chain of smoothing groups.
 const next=[],faces=[],a=new T.Vector3(),b=a.clone(),c=a.clone()
 for(let i=0;i<index.length;i+=3){
  a.fromArray(p,index[i]*3)
  b.fromArray(p,index[i+1]*3)
  c.fromArray(p,index[i+2]*3)
  const n=b.sub(a).cross(c.sub(a)).normalize()
  for(let j=i;j<i+3;j++){
   let v=index[j]
   while(faces[v]&&faces[v].dot(n)<.8){
    if(!next[v]){
     next[v]=p.length/3
     const k=v*3
     p.push(p[k],p[k+1],p[k+2])
     rgb.push(rgb[k],rgb[k+1],rgb[k+2])
    }
    v=next[v]
   }
   faces[v]??=n.clone()
   index[j]=v
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 g.computeVertexNormals()
 outcropSurface(field,g)
 const mesh=new T.Mesh(g,material)
 mesh.name='Duesund · inland gneiss'
 mesh.castShadow=mesh.receiveShadow=true
 ctx.coast.add(mesh)
}

export function bluffs(ctx,field,material){
 const rand=random(52683)
 const occupied=[],chunks=new Map()
 let triangles=0
 for(const site of exposures(field,rand)){
  const {x,z,dx,dz}=site
  const span=3.3+rand()*7.6,depth=min(span*.78,1.72+rand()*2.56)
  if(occupied.some(o=>{
   const a=o.x-x,b=o.z-z
   return abs(a*dz-b*dx)<(span+o.span)*.54&&abs(a*dx+b*dz)<(depth+o.depth)*.59
  }))continue
  const key=floor((x+650)/390)+4*floor((z+640)/350)
  if(!chunks.has(key))chunks.set(key,{p:[],rgb:[],index:[]})
  const group=chunks.get(key),start=group.index.length
  if(!outcrop(field,rand,site,span,depth,group))continue
  occupied.push({x,z,span,depth})
  triangles+=(group.index.length-start)/3
  if(triangles>119000)break
 }
 contact(ctx,field,chunks)
 for(const group of chunks.values())addBluff(ctx,field,material,group)
}
