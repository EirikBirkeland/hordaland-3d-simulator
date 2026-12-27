import * as T from '../../../vendor/three/three.module.js'
import {rockRange} from '../../fjord/rock-range.js'
import {random} from '../../sites.js'

const {sin,cos,PI,min,max,sqrt}=Math
const tau=PI*2
const rock=[0x565b59,0x59595a,0x70665c,0x686c69,0x68605a,0x685953]

// Each erratic carries its own folded foliation. Keep veins anti-aliased
// as the torch moves across them. Sediment and shell vertices use st.y=0.
function stoneMaterial(ctx,reach){
 const material=ctx.water.material(0)
 if(!material.isShaderMaterial)return material
 material.uniforms.stoneReach=reach
 const light='float net=caustics(distanceM);'
 material.fragmentShader='uniform float stoneReach;\n'+material.fragmentShader.replace(light,/* glsl */`
 {
  float stone=smoothstep(0.,.65,st.y);
  float exposure=stone*(1.-smoothstep(.76,1.,distanceM/stoneReach));
  vec3 p=P-vec3(2048.,-256.,-1408.);
  vec2 uv=p.xy+vec2(.53,-.64)*p.z;
  vec4 granite=texture2D(rockSkin,.79*uv);
  vec4 micaBed=texture2D(rockSkin,1.37*st);
  vec3 plane=cross(dFdx(p),dFdy(p));
  plane*=inversesqrt(max(1.e-20,dot(plane,plane)));
  n=normalize(mix(n,plane,.45*stone*smoothstep(.42,1.2,distanceM)));
  vec3 chip=texture2D(field,st*vec2(2.76,1.71)).rgb-.5;
  float fold=st.x+.024*sin(17.*st.y)+.018*chip.r+.006*chip.b+.023*(granite.r-.43);
  float blur=max(.0007,fwidth(fold));
  float layer=sin(118.*fold+1.7*chip.g);
  float mica=sin(58.*fold+.7*chip.g)*.09+.13*layer;
  float ridge=abs(fold+.015+.07*sin(3.*st.y));
  float vein=1.-smoothstep(.003,.013+blur,ridge);
  vein+=.43*(1.-smoothstep(.003,.011+blur,abs(fold-.044-.06*cos(4.*st.y))));
  float fissure=abs(st.y-3.+.07*st.x+.014*chip.g+.009*sin(37.*fold));
  float joint=1.-smoothstep(.001,.004+blur,fissure);
  float strength=exposure/(1.+61.*blur);
  float worn=smoothstep(.43,.65,micaBed.r+.13*chip.r);
  base*=max(.24,1.+exposure*(2.14*(granite.r-.43)+.94*(micaBed.r-.43))+
           strength*(mica+.44*chip.b));
  base*=1.+exposure*vec3(.51,.14,-.28)*(granite.g-.54);
  base=mix(base,vec3(.51,.46,.40),strength*vein*(.55+.47*worn));
  base*=1.-strength*.87*joint;
  n=normalize(n+exposure*vec3(granite.ba-.5,micaBed.b-.5)+strength*(.21*chip-.14*joint*vec3(.9,.2,.3)));
 }
 `+light)
 return material
}

// Static vertices, one changing index buffer. Only rewrite it when a stone
// crosses a visibility boundary, even while the camera is moving.
function collection(){
 const pos=[],rgb=[],uv=[],idx=[],parts=[]
 function point(x,y,z,c,light=1,across=0,along=0){
  uv.push(across,along)
  rgb.push(c.r*light,c.g*light,c.b*light)
  return pos.push(x,y,z)/3-1
 }
 function section(x,y,z,small){
  const start=parts.at(-1)?.end??0
  if(idx.length>start)parts.push({x,y,z,small,start,end:idx.length,visible:false})
 }
 function finish(ctx){
  if(!idx.length)return {update(){}}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const full=g.index.array.slice()
  g.index.setUsage(T.DynamicDrawUsage)
  g.setDrawRange(0,0)
  const limit={value:rockRange.initial}
  const mesh=new T.Mesh(g,stoneMaterial(ctx,limit))
  mesh.name='Outer basin · Dropstones'
  mesh.visible=false
  ctx.subsea.add(mesh)
  return {update({camera,detailMeters=rockRange.initial,air}){
   const p=camera.position,reach=detailMeters**2
   limit.value=max(1,detailMeters)
   let dirty=false
   for(const s of parts){
    const d2=(p.x-s.x)**2+(p.y-s.y)**2+(p.z-s.z)**2
    const show=!air&&(camera.userData?.fullRange||d2<(s.small?reach:3600))
    if(s.visible!==show){s.visible=show;dirty=true}
   }
   if(!dirty)return
   let count=0
   for(const s of parts)if(s.visible){
    g.index.array.set(full.subarray(s.start,s.end),count)
    count+=s.end-s.start
   }
   if(count){
    g.index.clearUpdateRanges()
    g.index.addUpdateRange(0,count)
    g.index.needsUpdate=true
   }
   g.setDrawRange(0,count)
   mesh.visible=count>0
  }}
 }
 return {pos,idx,point,section,finish}
}

const mud=new T.Color(.205,.183,.142)
const profile=[
 // radius, elevation, ambient occlusion
 [.85,-.15,.12],[1,.08,.29],[.94,.4,.81],[.76,.63,1.16],
 [.60,.75,.92],[.32,.93,1.14]
]
const chip=[[.88,-.19,.18],[1,.19,.61],[.61,.74,1.09]]

// Calcareous tests grow from the actual face, with six uneven plates,
// raised sutures, a chipped lip and a recessed, sediment-darkened centre.
function shell(batch,p,u,v,n,r,rand){
 const {point,idx,pos}=batch
 const start=pos.length/3,sides=12,phase=rand()*tau
 const h=r*(.53+.76*rand()),color=new T.Color(.45,.405,.331)
 for(let i=0;i<sides;i++){
  const t=phase+tau*i/sides
  const dx=r*cos(t),dz=.89*r*sin(t)
  const ridge=i%2===0?.92:1.04
  const light=ridge*(.72+.27*rand())
  const tilt=.83+.24*rand()+.08*cos(t)
  for(const [d,l,ao] of [[ridge,-.12,.36],[.67*ridge,tilt,1.15],[.44,tilt-.07,.72]]){
   const q=p.clone().addScaledVector(u,d*dx).addScaledVector(v,d*dz).addScaledVector(n,h*l)
   point(q.x,q.y,q.z,color,light*ao)
  }
 }
 const center=p.clone().addScaledVector(n,.38*h)
 const middle=point(center.x,center.y,center.z,color,.075)
 for(let i=0;i<sides;i++){
  const a=start+i*3,b=start+((i+1)%sides)*3
  for(let j=0;j<2;j++)idx.push(a+j,b+j,a+j+1,b+j,b+j+1,a+j+1)
  idx.push(a+2,b+2,middle)
 }
}

function encrust(batch,first,n,stride,rand){
 if(rand()<.23)return
 const at=i=>new T.Vector3().fromArray(batch.pos,3*i)
 const column=Math.floor(rand()*n)
 for(let k=0;k<2;k++){
  const i=(column+k)%n,j=1+Math.floor(rand()*3)
  const a=at(first+i*stride+j),b=at(first+i*stride+j+1),c=at(first+((i+1)%n)*stride+j)
  const u=b.clone().sub(a),v=c.clone().sub(a)
  const normal=new T.Vector3().crossVectors(u,v)
  const span=normal.length()/max(u.length(),v.length(),b.distanceTo(c))
  if(span<.027)continue
  normal.normalize()
  const tangent=u.clone().normalize(),side=new T.Vector3().crossVectors(normal,tangent)
  for(const [s,t] of [[.21,.22],[.6,.21],[.21,.58]]){
   if(rand()<.17)continue
   const p=a.clone().addScaledVector(u,s).addScaledVector(v,t)
   const r=min(.016,span*.17)*(.67+.33*rand())
   shell(batch,p,tangent,side,normal,r,rand)
   batch.section(p.x,p.y,p.z,true)
  }
 }
}

export function dropstones(ctx,field){
 const {height,center,normal}=field
 const rand=random(394662),jitter=()=>rand()-rand(),shellRand=random(73392)
 const batch=collection()
 const {point,pos,idx,section}=batch
 function place(x,z,r,a,small){
  if(!field.clear(x,z,r)||normal(x,z).y<.962)return false
  const y=height(x,z),h=r*(small?.32+.37*rand():.37+.56*rand())
  const c=cos(a),s=sin(a),oval=.58+.39*rand(),wear=.02+.095*rand()
  const n=small?8:18,rows=small?chip:profile,phase=tau*rand()
  const color=new T.Color(rock[Math.floor(rock.length*rand())])
  const split=Math.floor(rand()*n),size=.1+.18*rand(),pitch=.12*jitter()
  const seam=h*(.44+.21*sin(phase)),dip=.22+.28*cos(phase)
  const focal=!small&&Math.hypot(x-center.x-.65,z-center.z+3.22)<.5
  const shear=focal?.31:.22+.19*cos(phase*4.2)
  const cut=.71+.11*sin(phase*3.4)
  const start=pos.length/3
  for(let i=0;i<n;i++){
   const angle=tau*(i+.19*jitter())/n,u=cos(angle),v=sin(angle)*oval
   const dx=u*c-v*s,dz=v*c+u*s
   const radial=.89+.093*sin(3*angle+phase)+.09*jitter()-(i===split?size:0)
   // Intersect a weathered outline with two sets of planar joints.
   const edge=min(.947,radial,cut/max(.1,Math.abs(.9*u+.36*v)),.75/max(.1,Math.abs(v-.31*u)))
   const slope=pitch*u+.073*jitter()
   const breakage=shear*max(0,focal?dx:.76*u-.62*v)
   const stain=.93+.31*sin(3*angle+phase)+.11*sin(9*angle)
   for(const [radius,t,ao] of rows){
    const d=edge*radius*r*(1+wear*.38*jitter())
    const X=x+d*dx,Z=z+d*dz
    const cap=sqrt(max(0,1-(d/r)**2*(u*u+v*v)))
    const raw=t<0?t:t+(slope+.09*jitter())*radius-breakage*min(1,t*2)*radius
    const lift=t<0?t:min(.997*cap,raw)
    const base=height(X,Z)
    const Y=t<0?base+h*t:max(base+.015*h,min(y+cap*h,base*(1-lift)+y*lift+h*lift))
    const coat=color.clone().lerp(mud,t>.72?.17+.32*rand():.09)
    const across=Y-y-seam+d*(dip*v+.24*u)
    point(X,Y,Z,coat,ao*stain*(.98+.26*jitter())*(i===split?.34:1),across,3+pitch+d*u)
   }
   // A shallow irregular apron grades from dark contact to undisturbed
   // sediment. Sample each point on the actual survey triangle.
   for(const [d,lift,shade] of [[.82,.01,.12],[1.05,.024,.24],[1.21,.013,.72],[1.45,-.008,1]]){
    const distance=r*edge*d*(1+.04*jitter())
    const X=x+distance*dx,Z=z+distance*dz
    point(X,height(X,Z)+r*lift,Z,mud,shade*(1+.14*jitter()))
   }
  }
  const top=point(x,y+h,z,color.clone().lerp(mud,.43),1.07,h-seam,3+pitch)
  const stride=rows.length+4
  for(let i=0;i<n;i++){
   const b=start+i*stride,d=start+((i+1)%n)*stride
   for(let j=0;j<stride-1;j++){
    if(j===rows.length-1){idx.push(b+j,top,d+j);continue}
    const p=b+j,q=d+j
    if(j<rows.length)idx.push(p,p+1,q,q,p+1,q+1)
    else idx.push(p,q,p+1,q,q+1,p+1)
   }
  }
  section(x,y,z,small)
  if(!small)encrust(batch,start,n,stride,shellRand)
  field.reserve(x,z,r,h)
  return true
 }
 let count=0,pieces=0
 for(let k=0;k<260&&count<56;k++){
  const angle=rand()*tau,d=3+68*rand()**1.4
  const x=center.x+d*cos(angle),z=center.z+d*sin(angle)
  const r=.30+1.05*rand()**2,a=rand()*tau
  if(!place(x,z,r,a,false))continue
  count++
  const neighbours=Math.floor(rand()*5)
  for(let i=0;i<neighbours&&pieces<134;i++){
   const radius=.06+.16*rand()**2,az=a+1.56*jitter()
   const reach=r+radius+.09+.91*rand()**2
   if(place(x+cos(az)*reach,z+sin(az)*reach,radius,a+.83*jitter(),true))pieces++
  }
 }
 // Slivers released along the main block's joint plane.
 for(const [dx,dz,r] of [[-.51,-3.12,.14],[-.45,-2.83,.079],[-.68,-2.98,.06],
  [1.74,-2.81,.19],[1.93,-2.61,.072],[1.45,-2.53,.078],[1.71,-2.43,.094]]){
  if(pieces<134&&place(center.x+dx,center.z+dz,r,.41+.14*jitter(),true))pieces++
 }
 return batch.finish(ctx)
}
