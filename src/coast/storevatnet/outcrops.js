import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {strata,rockFaces} from '../terrain/strata.js'

const {sin,cos,hypot,atan2,PI,min,max,floor,abs}=Math
const {smoothstep,clamp}=T.MathUtils
const stone=[0x787978,0x909081,0x78736e,0x666a66,0x83827a,0x8a8078,0x737677]
const vec=(x,y,z)=>new T.Vector3(x,y,z)

// A block is bounded by two bedding planes, steep joints and the broken
// bevels of the upper and lower edges. Intersect the planes in triples so
// a corner belongs to all three faces, even after weathering the rock.
function block(seed,rounded,chip){
 const rand=random(seed),planes=[]
 function cut(x,y,z,d){
  const n=vec(x,y,z)
  planes.push({d:d/n.length(),n:n.normalize(),points:[]})
 }
 const tilt=.34*(rand()-.5),dip=.16+.29*rand()
 cut(tilt,1,dip,1)
 cut(.08,-1,-.12,1.08)
 const count=chip?6:rounded?10:8
 for(let i=0;i<count;i++){
  const t=(i+.32*(rand()-.5))*2*PI/count
  const x=cos(t),z=sin(t),edge=.81+.23*rand()
  cut(x,.31*(rand()-.43),z,edge)
  if(!chip||i%2===0){
   const slope=.52+.69*rand()
   cut(x+tilt*slope,slope,z+dip*slope,edge+slope*(rounded?.28+.24*rand():.5+.38*rand()))
  }
  if(!chip&&i%2===0)cut(x,-.94,z,edge+.28+.22*rand())
 }
 for(let i=2;i<planes.length;i++)for(let j=1;j<i;j++)for(let k=0;k<j;k++){
  const a=planes[i],b=planes[j],c=planes[k]
  const bc=vec().crossVectors(b.n,c.n),det=a.n.dot(bc)
  if(abs(det)<1e-6)continue
  const p=bc.multiplyScalar(a.d).addScaledVector(vec().crossVectors(c.n,a.n),b.d)
   .addScaledVector(vec().crossVectors(a.n,b.n),c.d).divideScalar(det)
  if(planes.some(f=>p.dot(f.n)>f.d+1e-6))continue
  const corner={p,n:a.n.clone().add(b.n).add(c.n).normalize()}
  a.points.push(corner);b.points.push(corner);c.points.push(corner)
 }
 const positions=[],normals=[],colors=[],fine=[],coarse=[]
 function vertex(p,n,shade){
  const i=positions.length/3
  p.toArray(positions,3*i);n.toArray(normals,3*i)
  const value=shade*(.36+.64*smoothstep(p.y,-.56,.52))
  colors.push(value,value,value)
  return i
 }
 // Preserve the silhouette for the simpler mesh. The close mesh has
 // softened arrises and irregular, shallow spalls within each face.
 for(const {points,n} of planes){
  if(points.length<3)continue
  const centre=vec()
  for(const {p} of points)centre.add(p)
  centre.divideScalar(points.length)
  const u=points[0].p.clone().sub(centre).normalize(),v=vec().crossVectors(n,u)
  for(const corner of points){
   const d=corner.p.clone().sub(centre)
   corner.angle=atan2(v.dot(d),u.dot(d))
  }
  points.sort((a,b)=>a.angle-b.angle)
  const tint=.91+.16*rand(),outer=[],inset=[]
  for(const corner of points){
   const m=n.clone().lerp(corner.n,chip?.33:rounded?.79:.58).normalize()
   outer.push(vertex(corner.p,m,tint))
   if(chip)continue
   const p=corner.p.clone().lerp(centre,rounded?.34:.18)
   const wear=min(.04,p.distanceTo(corner.p)*.28)*(.42+.62*rand())
   p.addScaledVector(n,wear)
   inset.push(vertex(p,n,tint*(.92+.17*rand())))
  }
  const N=points.length
  for(let j=1;j<N-1;j++)coarse.push(outer[0],outer[j],outer[j+1])
  if(chip)continue
  const core=vertex(centre.addScaledVector(n,.01+.026*rand()),n,tint)
  for(let j=0;j<N;j++){
   const k=(j+1)%N
   fine.push(outer[j],outer[k],inset[j],outer[k],inset[k],inset[j],inset[j],inset[k],core)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(fine.concat(coarse))
 geometry.setDrawRange(0,fine.length||coarse.length)
 return {geometry,high:fine.length,low:coarse.length,rocks:[],chip}
}

// Work in metres relative to the island. The same pale mineral lenses
// cross adjacent shelves. Two sections through the rock reveal folds and
// joints even when either projection is nearly parallel to a face.
const surface=/* glsl */`
{
 vec3 P=vOutcrop, N=inverseTransformDirection(normal,viewMatrix);
 vec3 W=pow2(pow2(N));
 W/=dot(W,vec3(1.));
 vec2 sweep=vec2(.83*P.x-.558*P.z,.558*P.x+.83*P.z);
 vec2 section=vec2(sweep.x-.23*sweep.y,P.y+.34*sweep.y);
 vec2 face=vec2(sweep.y+.36*sweep.x,P.y-.53*sweep.x);
 vec4 fold=texture2D(gneissFaces,section/7.7)-.5;
 vec4 broken=texture2D(gneissFaces,face/3.81+.046*fold.ar)-.5;
 vec3 q=P/1.91+vec3(fold.r,broken.a,fold.a)*.031;
 vec4 a=texture2D(map,q.zy)-.5;
 vec4 b=texture2D(map,q.xz)-.5;
 vec4 c=texture2D(map,q.xy)-.5;
 vec4 grit=a*W.x+b*W.y+c*W.z;
 vec4 mica=texture2D(map,section*2.35+.11*broken.ra)-.5;
 vec3 slope=vec3(0.,a.b,a.g)*W.x+vec3(b.g,0.,b.b)*W.y+vec3(c.g,c.b,0.)*W.z;
 slope+=vec3(.83*fold.g+.558*broken.g,fold.b+broken.b,.83*broken.g-.558*fold.g)*.71;

 // Quartz pinches out along the fold. Occasional thin cross joints cut
 // the pale seams, with a darker rim on the downhill side of a fracture.
 float band=section.y+.083*sin(section.x*1.64)+.088*fold.a+.052*broken.r+.012*grit.a;
 float seam=abs(fract(band/1.34+.5)-.5)*1.34;
 float width=clamp(.018+.062*broken.a+.023*grit.a,.003,.046);
 float aa=max(.002,fwidth(band)*.63);
 float quartz=(1.-smoothstep(width-aa,width+aa,seam))*smoothstep(-.23,.11,fold.a+.48*broken.a);
 float crosscut=face.y+.32*sweep.y+.07*broken.a+.022*grit.r;
 float gap=abs(fract(crosscut/2.33+.5)-.5)*2.33;
 float crack=(1.-smoothstep(.001,.016+.56*fwidth(crosscut),gap))*smoothstep(-.06,.21,broken.a-fold.r);
 float fineRead=1.-smoothstep(.025,.22,length(fwidth(P)));
 quartz*=fineRead;
 crack*=fineRead;
 float stain=.72*broken.a+.54*grit.a+.44*fold.a;
 vec3 base=diffuseColor.rgb*(1.+vec3(.39,.063,-.32)*stain);
 base*=clamp(1.+1.42*grit.r+.77*mica.r+1.12*fold.r+.76*broken.r,.25,1.96);
 base=mix(base,base*1.24+vec3(.35,.32,.273),.79*quartz);

 // Delineate the wet rim with a second, softer capillary stain. Drier
 // faces support pale crustose lichen and cushions of moss on ledges.
 float level=P.y+.066*broken.a+.061*grit.r+.027*mica.r;
 float wet=max(1.-smoothstep(.053,.16,level),rainfall*clamp(.49+.34*N.y-.27*broken.a,.28,.99));
 float damp=1.-smoothstep(.11,.39,level+.15*fold.a);
 float life=smoothstep(.17,.57,level+.18*stain);
 float patchiness=.78*fold.a-.59*broken.a+.49*grit.a+.28*mica.a;
 float moss=life*smoothstep(.33,.5,patchiness+.22*N.y-.24*fold.r);
 float colony=-patchiness+.31*grit.r+.28*mica.r;
 float lichen=life*smoothstep(.25,.36,colony);
 float rim=1.-smoothstep(.01,.057,abs(colony-.309));
 vec3 crust=mix(vec3(.296,.314,.242),vec3(.377,.284,.098),smoothstep(.08,.27,grit.a+.4*fold.r));
 base=mix(base,crust*(.94+.56*grit.r+.73*mica.a+.66*rim),.73*lichen);
 base=mix(base,vec3(.103,.126,.038)*clamp(.85+1.72*grit.r+1.16*mica.a+.52*fold.a,.29,1.8),.87*moss);
 base*=1.-.75*crack;
 base*=1.-vec3(.47,.43,.39)*wet-vec3(.21,.18,.15)*damp;
 diffuseColor.rgb=base;
 roughnessFactor=clamp(.82-.43*wet-.086*damp-.18*quartz+.10*moss-.21*grit.r,.21,.98);

 // Raised veins and lichen catch grazing light. Derive the surface
 // gradient in metres so the relief is independent of the block size.
 float relief=.0031*(1.-smoothstep(width*.65,width+.006,seam))*smoothstep(-.23,.11,fold.a+.48*broken.a);
 relief-=.006*(1.-smoothstep(.001,.016,gap))*smoothstep(-.06,.21,broken.a-fold.r);
 relief+=.0014*lichen+.004*moss;
 vec3 dx=dFdx(P),dy=dFdy(P),u=cross(dy,N),v=cross(N,dx);
 float area=dot(dx,u);
 vec3 gradient=(dFdx(relief)*u+dFdy(relief)*v)*sign(area)/max(abs(area),1.e-12);
 slope-=fineRead*gradient*inversesqrt(1.+3.8*dot(gradient,gradient));
 slope-=N*dot(slope,N);
 normal=transformDirection(N+slope*(.89-.34*wet+.37*moss),viewMatrix);
}
`

function material(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,map:strata(),roughness:.81})
 mat.name='Storevatnet · folded gneiss'
 mat.gneiss=rockFaces()
 mat.userData.rain={value:0}
 mat.customProgramCacheKey=()=> 'storevatnet-outcrops'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.gneissFaces={value:mat.gneiss}
  shader.uniforms.rainfall=mat.userData.rain
  const varying='varying vec3 vOutcrop;\n'
  shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vOutcrop=(instanceMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader=varying+'uniform sampler2D gneissFaces; uniform float rainfall;\n'+shader.fragmentShader
   .replace('#include <map_fragment>','').replace('#include <normal_fragment_maps>',surface)
 }
 return mat
}

// Store one height projection per upward-facing triangle of the detailed
// shape. Walking transforms a point back into the same instance's space.
function projection(shape){
 const g=shape.geometry,p=g.attributes.position,ids=g.index.array
 const triangles=[]
 for(let i=0;i<shape.high;i+=3){
  const a=ids[i],b=ids[i+1],c=ids[i+2]
  const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
  const u=p.getX(b)-x,v=p.getZ(b)-z,s=p.getX(c)-x,t=p.getZ(c)-z
  const det=u*t-v*s
  if(det>=-1e-8)continue
  triangles.push({x,y,z,ax:t/det,az:-s/det,bx:-v/det,bz:u/det,h:p.getY(b)-y,k:p.getY(c)-y})
 }
 return triangles
}

function walking(){
 const grid=new Map(),cell=x=>floor(x/4),key=(i,j)=>i+65536*j
 function add(rock,shape){
  const {x,z}=rock,d=rock.r*1.8
  rock.triangles=shape.triangles??=projection(shape)
  for(let i=cell(x-d);i<=cell(x+d);i++)for(let j=cell(z-d);j<=cell(z+d);j++){
   const id=key(i,j)
   if(!grid.has(id))grid.set(id,[])
   grid.get(id).push(rock)
  }
 }
 function surface(x,z){
  const nearby=grid.get(key(cell(x),cell(z)))
  let y=-Infinity
  if(nearby)for(const rock of nearby){
   const dx=x-rock.x,dz=z-rock.z
   const a=(dx*rock.c+dz*rock.s)/rock.r,b=(dz*rock.c-dx*rock.s)/rock.w
   if(abs(a)>1.38||abs(b)>1.38)continue
   for(const t of rock.triangles){
    const u=a-t.x,v=b-t.z
    const i=u*t.ax+v*t.az,j=u*t.bx+v*t.bz
    if(i>=0&&j>=0&&i+j<=1)y=max(y,rock.y+rock.h*(t.y+i*t.h+j*t.k))
   }
  }
  return y
 }
 return {add,floor:surface}
}

function populate(lake,shapes,walk){
 const rand=random(704215),ring=lake.holes[2]
 const {level,height,bed,island}=lake
 const pick=list=>list[floor(list.length*rand())]
 const ground=(x,z)=>lake.onIsland(x,z)?height(x,z):bed(x,z)
 function lay(x,z,r,w,h,yaw,slab=false){
  const base=ground(x,z)
  if(!Number.isFinite(base)||base+h<level-.27||hypot(x-16417,z+3524)<r+1.85)return
  const c=cos(yaw),s=sin(yaw),chip=r<.34
  if(!chip&&lake.trees?.some(t=>{
   const dx=t.x-x,dz=t.z-z
   return ((dx*c+dz*s)/(r+t.r))**2+((dz*c-dx*s)/(w+t.r))**2<.91
  }))return
  const shape=slab?shapes[floor(rand()*4)]:chip?
   shapes[7+2*clamp(floor((z-island.z+110)/55),0,3)+floor(rand()*2)]:shapes[4+floor(rand()*3)]
  // Sink the foot into the bank. Thin slabs can bridge a small hollow
  // but even the tallest erratic must touch the surface below its centre.
  const y=base-h*(slab?.08:.05+.23*rand())
  if(chip&&walk.floor(x,z)>y+h)return
  const tint=pick(stone),rock={x,y,z,c,s,r,w,h,tint}
  shape.rocks.push(rock)
  if(!chip)walk.add(rock,shape)
 }

 // Find the waterline on each surveyed reach. The DEM samples are
 // slightly inset from the ring, particularly at the ends of the island.
 function shore(i,d){
  const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length]
  const len=hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len
  const x=ax+d*tx,z=az+d*tz
  let lo=-3.5,hi=3.5
  for(let j=0;j<7;j++){
   const m=(lo+hi)*.5
   if(ground(x+tz*m,z-tx*m)>level)hi=m
   else lo=m
  }
  return {x:x+tz*hi,z:z-tx*hi,tx,tz,yaw:atan2(tz,tx)}
 }
 const patches=[]
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length]
  const length=hypot(a-x,b-z)
  for(let d=1.6+4*rand();d<length;d+=6+10*rand()){
   const p=shore(i,d),sx=p.x-island.x,sz=p.z-island.z
   const exposure=.56*sin(.19*sx+.077*sz)+.45*cos(.11*sz-.04*sx)
   const promontory=exposure>.08||d<3||p.z> -3510
   const r=promontory?2.65+2.65*rand():1.36+1.53*rand()
   const yaw=p.yaw+.51*(rand()-.5)+.17*sin(.082*sz)
   const X=(along,inland)=>p.x+p.tx*along+p.tz*inland
   const Z=(along,inland)=>p.z+p.tz*along-p.tx*inland
   // A thick upper shelf descends to thinner, intermittently submerged
   // leaves. Offset the ends across the strike to open narrow clefts.
   if(promontory||exposure>-.4){
    const rows=promontory?3+floor(rand()*2):2
    const fall=.23+.18*rand()
    for(let j=0;j<rows;j++){
     const u=(rand()-.5)*r*1.1,v=r*(.49-.36*j)
     const length=r*(1-.13*j)*(.79+.39*rand())
     const w=r*(.23+.21*rand()),h=(.29+fall*r)*(1-.16*j)
     lay(X(u,v),Z(u,v),length,w,h,yaw+.16*(rand()-.5),true)
    }
   }
   if(exposure<-.53&&rand()<.69)continue
   for(let j=0;j<4+5*rand();j++){
    const u=(rand()-.5)*r*3.4,v=(rand()-.28)*5.1
    const size=.37+(j===0?1.78:.82)*rand()**1.6
    lay(X(u,v),Z(u,v),size,size*(.48+.44*rand()),size*(.43+.76*rand()),yaw+2.6*(rand()-.5))
   }
   patches.push({...p,r})
  }
 }

 // A few glacial blocks are stranded well above the current shoreline.
 // Keep the south lookout itself clear, with two low flanking ribs.
 for(const [x,z,r,yaw] of [[16410,-3524,3.72,-.46],[16424,-3521,2.81,.81],[16415,-3514,2.48,-.98]]){
  lay(x,z,r,r*.52,r*.33,yaw,true)
  lay(x+r*.38,z+1.38,r*.72,r*.25,r*.21,yaw+.23,true)
 }
 for(let i=0;i<92;i++){
  const x=island.x+(rand()-.5)*89,z=island.z+(rand()-.5)*178
  if(!lake.onIsland(x,z)||height(x,z)<level+1.9)continue
  const r=.49+2.23*rand()**2,yaw=rand()*PI
  lay(x,z,r,r*(.56+.37*rand()),r*(.51+.59*rand()),yaw)
  for(let j=0;j<3;j++){
   const a=yaw+(rand()-.5)*3.2,u=r*(.23+.22*rand())
   lay(x+cos(a)*r,z+sin(a)*r,u,u*.69,u*.74,a)
  }
 }

 // The finer spall accumulates in pockets beside each ledge. These are
 // dry to splash-zone fragments. Deeper shingle belongs to the lake bed.
 for(const {x,z,tx,tz,r,yaw} of patches){
  for(let i=0;i<3;i++){
   const u=(rand()-.5)*r*2.96,v=rand()*3.6-.45
   for(let j=0;j<16;j++){
    const a=u+(rand()+rand()-1)*1.95,b=v+(rand()+rand()-1)*.86
    const size=.054+.278*rand()**2
    lay(x+tx*a+tz*b,z+tz*a-tx*b,size,size*(.37+.5*rand()),size*(.23+.61*rand()),yaw+2.1*(rand()-.5))
   }
  }
 }
}

export function outcrops(lake){
 const walk=walking(),mat=material(),shapes=[]
 for(let i=0;i<15;i++)shapes.push(block(7081+i*1787,i>=4&&i<7,i>=7))
 populate(lake,shapes,walk)
 const {x,z}=lake.island,y=lake.level
 const matrix=new T.Matrix4(),color=new T.Color(),batches=[]
 for(const shape of shapes){
  const {geometry,rocks,chip}=shape
  if(!rocks.length){geometry.dispose();continue}
  rocks.sort((a,b)=>b.r-a.r)
  const mesh=new T.InstancedMesh(geometry,mat,rocks.length)
  mesh.name=chip?'Storevatnet · rock fragments':'Storevatnet · gneiss ledges and erratics'
  mesh.position.set(x,y,z)
  for(let i=0;i<rocks.length;i++){
   const p=rocks[i]
   matrix.set(p.c*p.r,0,-p.s*p.w,p.x-x,0,p.h,0,p.y-y,p.s*p.r,0,p.c*p.w,p.z-z,0,0,0,1)
   mesh.setMatrixAt(i,matrix)
   mesh.setColorAt(i,color.setHex(p.tint))
  }
  mesh.receiveShadow=true
  mesh.castShadow=!chip
  mesh.computeBoundingSphere()
  lake.root.add(mesh)
  batches.push({shape,mesh})
 }
 function update({camera,near,fullRange,weather}){
  mat.userData.rain.value=weather?.rain||0
  const eye=camera.position
  const quality=fullRange||camera.userData?.fullRange?1.55:near==='low'?.65:near==='medium'?.86:1
  for(const {mesh,shape} of batches){
   const {geometry,rocks,chip,high,low}=shape
   const centre=mesh.boundingSphere.center
   const range=hypot(eye.x-x-centre.x,eye.y-y-centre.y,eye.z-z-centre.z)/quality
   const detail=range<172&&!chip
   geometry.setDrawRange(detail?0:high,detail?high:low)
   // Each batch is sorted by radius so small pieces retire first. Use
   // the outer edge of each batch to keep all foreground pieces intact.
   const limit=max(0,range-mesh.boundingSphere.radius)/(chip?245:429)
   let n=0,end=rocks.length
   while(n<end){
    const mid=(n+end)>>1
    if(rocks[mid].r<limit)end=mid
    else n=mid+1
   }
   mesh.count=n
   mesh.visible=n>0
   mesh.castShadow=!chip&&range<248
  }
 }
 return {update,floor:walk.floor}
}
