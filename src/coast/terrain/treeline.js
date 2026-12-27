import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {cleared} from '../highway/places/masfjordnes/land.js'
import {forestCover,patch} from './horizon.js'
import {crowns} from './crowns.js'

const {max,min,floor,sqrt,atan2,PI}=Math
const {smoothstep:smooth}=T.MathUtils

// The reflected camera sees the same stand from below. Turn each tree
// about its root, adding a little crown depth for high aerial views.
const billboard=`
 vec3 sight=cameraPosition-stem.xyz;
 vec2 face=normalize(sight.xz);
 vec2 right=vec2(face.y,-face.x);
 float layer=mod(branch.x,24.);
 float flip=branch.x<24.?1.:-1.;
 float side=(position.x-.5)*branch.y*.125;
 float lift=position.y*stem.w;
 // Shrink cards into their roots across the outer fifth of the band.
 // Main and mirror views have the same horizontal camera position.
 if(treeReach>0.){
  float coverage=1.-smoothstep(.78*treeReach,treeReach,length(sight.xz));
  lift*=coverage;
  side*=coverage;
 }
 // Far clumps follow the pitch of the ledge under their outer trunks.
 if(layer>=12.)lift-=side*dot(normal.xz,right)/normal.y*(1.-.36*position.y);
 float depth=min(.46*stem.w,.069*branch.y);
 vec2 tip=face*position.y*depth*smoothstep(.21,.95,normalize(sight).y);
 vec3 transformed=stem.xyz+vec3(right.x*side-tip.x,lift-.24,right.y*side-tip.y);
 vTree=vec3((position.x-.5)*flip+.5,position.y,layer);
 vLateral=mat3(viewMatrix)*vec3(right.x,0.,right.y)*flip;
 vFace=mat3(viewMatrix)*vec3(face.x,0.,face.y);
 vPigment=tone/1024.;
`

export function forestMaterial(){
 const mat=new T.MeshLambertMaterial({name:'Masfjorden · woodland',alphaTest:.34})
 mat.userData.treeReach={value:0}
 // The coast disposer visits textures attached to the material.
 mat.crowns=crowns()
 mat.customProgramCacheKey=()=>'masfjorden-woodland'
 mat.onBeforeCompile=shader=>{
  const varyings='varying vec3 vTree, vLateral, vFace, vPigment;\n'
  shader.uniforms.trees={value:mat.crowns}
  shader.uniforms.treeReach=mat.userData.treeReach
  shader.vertexShader=varyings+'uniform float treeReach; attribute vec4 stem; attribute vec2 branch; attribute vec3 tone;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',billboard)
  shader.fragmentShader=varyings+'uniform highp sampler2DArray trees;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec4 leaf=texture(trees,vTree);
    // Narrow trunks need a little extra coverage under minification.
    diffuseColor.a=leaf.a+max(0.,.36*leaf.a-2.*leaf.g);
   `)
   .replace('#include <normal_fragment_maps>',`
    vec3 spray=leaf.rgb/leaf.a;
    float wood=1.-smoothstep(.025,.09,spray.g);
    vec3 albedo=mix(vPigment,vec3(.12,.085,.053),wood);
    float shade=spray.r*2.25;
    diffuseColor.rgb=albedo*shade;
    // Resolve shaded twigs and sky-facing shoots against the actual sun
    // and hemisphere light. Retain broad differences between slope faces.
    vec2 bough=(spray.gb-.5)*2.;
    bough.x*=1.-wood;
    normal=normalize(.48*normal+.46*vFace+.91*bough.x*vLateral+
                     (.06+.95*bough.y)*viewMatrix[1].xyz);
   `)
 }
 return mat
}

// Compact static batches by range and bearing. The renderer can reject
// whole mountainsides in either view without a per-frame tree traversal.
export function addBatch(ctx,mat,{stems,branches,colors,normals,bounds}){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,0,0, 1,0,0, 1,1,0, 0,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 g.setAttribute('stem',new T.InstancedBufferAttribute(new Float32Array(stems),4))
 g.setAttribute('branch',new T.InstancedBufferAttribute(new Uint8Array(branches),2))
 g.setAttribute('normal',new T.InstancedBufferAttribute(new Int8Array(normals),3,true))
 g.setAttribute('tone',new T.InstancedBufferAttribute(new Uint8Array(colors),3))
 g.instanceCount=stems.length/4
 g.boundingBox=bounds.expandByScalar(44)
 g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
 const stand=new T.Mesh(g,mat)
 stand.name='Duesund · hillside forest'
 ctx.coast.add(stand)
 return stand
}

const species=['spruce','birch','pine']
const pigment=[0x394c36,0x526836,0x46563d].map(rgb=>new T.Color(rgb))
const tall=[10.9,7.6,7.9],spread=[.53,.85,.88]

// Keep communities continuous where the last fully modelled groves join
// the cards. Birch takes over near the treeline and pine on the rockier slopes.
export function speciesIndex(x,y,z,ny,choice){
 const high=smooth(y,255,495)
 const grove=patch(.022*x+.012*z,.022*z-.012*x+.014*y)
 const belt=.66*grove+.38*patch(.008*x,.008*z+.003*y)
 const shelter=smooth(ny,.67,.96)*(1-high)
 const spruce=(.045+.77*smooth(-belt,-.23,.46))*shelter
 const pine=.19+.42*(1-shelter)-.24*high
 return choice<spruce?0:choice>1-pine?2:1
}

export function treeType(x,y,z,ny,choice){
 return species[speciesIndex(x,y,z,ny,choice)]
}

export function treeline(ctx,field){
 const ridge=ctx.coast.getObjectByName('Duesund · Masfjorden ridges')
 const g=ridge.geometry,idx=g.index.array,p=g.attributes.position.array,n=g.attributes.normal.array
 const {xmin,zmin,step,cols,rows}=field.grid
 const xmax=xmin+step*(cols-1),zmax=zmin+step*(rows-1)
 const shade=field.stone.userData
 const r=random(718214),batches=new Map(),point=new T.Vector3()
 for(let k=0;k<idx.length;k+=3){
  const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2]
  const X=p[a],Y=p[a+1],Z=p[a+2]
  if(max(Y,p[b+1],p[c+1])<2.7||min(Y,p[b+1],p[c+1])>630)continue
  const bx=p[b]-X,by=p[b+1]-Y,bz=p[b+2]-Z
  const cx=p[c]-X,cy=p[c+1]-Y,cz=p[c+2]-Z
  const mx=X+(bx+cx)/3,mz=Z+(bz+cz)/3
  const d=max(xmin-mx,mx-xmax,zmin-mz,mz-zmax)
  // The Nordhordland survey grows replacement trees beyond this window.
  if(d>5200||mx< -1488||mx>2296||mz>4500)continue
  // Projected area gives a constant stem density across all resolutions
  // of the relief. Omit bare faces and progressively group distant trees.
  const A=by*cz-bz*cy,B=bz*cx-bx*cz,C=bx*cy-by*cx
  const len=sqrt(A*A+B*B+C*C)
  if(B<=.56*len)continue
  const nx=A/len,ny=B/len,nz=C/len
  const density=.048*(1-smooth(d,2700,5200))/(1+(max(0,d-390)/580)**2)
  const count=floor(B*.5*density+r())
  if(!count)continue
  let u=r(),v=r()
  for(let i=0;i<count;i++){
   // A scrambled low-discrepancy sequence folded into the triangle.
   u+=.754877666;u-=floor(u)
   v+=.569840291;v-=floor(v)
   const s=u+v>1?1-u:u,t=u+v>1?1-v:v
   const y=Y+by*s+cy*t
   if(y<2.7||y>630)continue
   const x=X+bx*s+cx*t,z=Z+bz*s+cz*t
   // A single level triangle on the side of a precipice may still be
   // surrounded by bare stone. Also check the terrain's smoothed grade.
   const grade=n[a+1]*(1-s-t)+n[b+1]*s+n[c+1]*t
   const cover=forestCover(x,y,z,min(ny,grade))*smooth(grade,.63,.79)
   if(r()>=cover||cleared(x,z))continue

   const high=smooth(y,255,495)
   const type=speciesIndex(x,y,z,ny,r())
   const group=r()<.96*smooth(d,545,1630)*smooth(ny,.67,.84)
   const scale=(.70+.60*r())*(.84+.16*cover)*(1-.41*high)
   const h=tall[type]*scale*(1.09+.30*smooth(d,0,650))*(group?1.14:1)
   const w=min(31,h*spread[type]*(.86+.29*r())*(group?2.61:1))
   shade.treeShade?.(species[type],x,y,z,w*.39,h*.95)
   const tint=pigment[type]
   const light=(.74+.62*r())*(1+.18*patch(.012*x+.006*y,.012*z))
   const warm=(r()-.5)*.32+.1*high
   const key=floor((atan2(z,x)/PI+1)*6)%12+(d<900?0:d<2300?12:24)
   let batch=batches.get(key)
   if(!batch){
    batch={stems:[],branches:[],colors:[],normals:[],bounds:new T.Box3()}
    batches.set(key,batch)
   }
   batch.bounds.expandByPoint(point.set(x,y,z))
   batch.stems.push(x,y,z,h)
   const layer=4*type+floor(r()*4)+(group?12:0)+(r()<.5?24:0)
   batch.branches.push(layer,w*8)
   batch.normals.push(127*nx,127*ny,127*nz)
   batch.colors.push(min(255,1024*light*tint.r*(1+warm)),
                     min(255,1024*light*tint.g),1024*light*tint.b*(1-warm))
  }
 }
 shade.finishTreeShade?.()
 const mat=forestMaterial()
 const stands=Array.from(batches.values(),b=>addBatch(ctx,mat,b))
 return {update({camera,treeReach=Infinity}){
  mat.userData.treeReach.value=Number.isFinite(treeReach)?treeReach:0
  const p=camera.position
  for(const stand of stands){
   const {min:a,max:b}=stand.geometry.boundingBox
   stand.visible=max(0,a.x-p.x,p.x-b.x)**2+max(0,a.z-p.z,p.z-b.z)**2<=treeReach**2
  }
 }}
}
