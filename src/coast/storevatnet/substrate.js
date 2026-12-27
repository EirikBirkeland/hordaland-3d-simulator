import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {strata} from '../terrain/strata.js'

const {sin,cos,min,max,floor,PI,hypot}=Math
const tau=2*PI,side=7
const tileKey=(i,j,tier)=>(i*65536+j)*3+tier
const reaches=[33.5,18.5,9.2]
const altitudeScale=h=>1-.52*T.MathUtils.smoothstep(h,1.1,6)
const gneiss=[0x696b67,0x6b6358,0x565960,0x8a8378,0x5f605d,0x767369,0x535551,0x71615a,0x877668]
const up=new T.Vector3(0,1,0)

// Close each outline below the sediment. Split blocks have a truncated
// face and a second, oblique joint. Shingle has a rounded, rolled shoulder.
function stone(sides,split,small=false){
 const vertices=[],triangles=[]
 const profile=small?[[.84,-.38],[1,.19],[.69,.78]]:
   split?[[.78,-.48],[1,.04],[.97,.55],[.91,.74],[.76,.84],[.42,.94]]:
   [[.74,-.52],[.98,.04],[1,.29],[.87,.62],[.62,.82],[.34,.95]]
 const n=profile.length
 for(let i=0;i<sides;i++){
  const a=tau*(i+.11*sin(8.2*i))/sides,x=cos(a),z=sin(a)
  const edge=1+.058*sin(3*a+.5)+.053*cos(5*a-.2)+.034*sin(9*a)
  const radius=split?min(edge,.69/max(.1,x+.21*z),.8/max(.1,-z+.27*x)):edge
  const dip=(split?.19:.095)*x+.056*cos(3*a)
  for(const [r,y] of profile){
   const d=r*radius*(1+.03*sin(5*a+2*y))
   vertices.push(x*d+.086*y,y+r*dip,z*d-.04*y)
  }
 }
 const top=vertices.length/3
 vertices.push(.08,1,-.04,0,-.65,0)
 for(let i=0;i<sides;i++){
  const a=i*n,b=(i+1)%sides*n
  for(let j=0;j<n-1;j++){
   const u=a+j,v=b+j
   triangles.push(u,u+1,v,v,u+1,v+1)
  }
  triangles.push(a+n-1,top,b+n-1,a,b,top+1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setIndex(triangles)
 geometry.computeVertexNormals()
 return geometry
}

// Tilt both the dark contact patch and the stone to the lakebed. Fade
// each instance independently before its tile leaves the camera cache.
function contact(){
 const geometry=new T.CircleGeometry(1.53,10).rotateX(-PI/2)
 const rgba=[.006,.005,.003,.84]
 for(let i=1;i<geometry.attributes.position.count;i++)rgba.push(.006,.005,.003,0)
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 return geometry
}

const fade=`
 uniform float stoneRange;
 float stoneScale(){
  float radius=length(instanceMatrix[0].xyz);
  float reach=stoneRange*(8.5+10.*smoothstep(.045,.14,radius)+15.*smoothstep(.22,.5,radius));
  return 1.-smoothstep(.71*reach,reach,length((modelViewMatrix*instanceMatrix[3]).xyz));
 }
`

function surface(range){
 const material=new T.MeshStandardMaterial({map:strata(),roughness:.51})
 material.customProgramCacheKey=()=> 'storevatnet-submerged-gneiss'
 material.onBeforeCompile=shader=>{
  shader.uniforms.stoneRange=range
  const varying='varying vec3 vStone; varying vec2 vCrown;\n'
  shader.vertexShader=varying+fade+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 centre=instanceMatrix[3].xyz;
   // Vary the bevel and shear along the fracture without opening seams.
   vec2 shear=fract(centre.xz*vec2(.527,.853))-.5;
   transformed.xz+=.25*shear*position.y;
   transformed.xz*=1.+.13*shear.yx*position.xz;
   vec3 offset=mat3(instanceMatrix)*transformed;
   vStone=offset+mod(centre,vec3(7.2));
   vCrown=vec2(position.y,-centre.y-offset.y);
   transformed*=stoneScale();
  `)
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>','')
   .replace('#include <normal_fragment_maps>',`
    vec3 face=inverseTransformDirection(normal,viewMatrix);
    vec3 stonePlane=cross(dFdx(vStone),dFdy(vStone));
    stonePlane*=inversesqrt(max(1.e-20,dot(stonePlane,stonePlane)));
    face=normalize(face+.28*stonePlane);
    vec3 w=pow2(pow2(face));
    w/=dot(w,vec3(1.));
    vec3 p=vStone/1.17;
    vec4 a=texture2D(map,p.zy)-.5;
    vec4 b=texture2D(map,p.xz)-.5;
    vec4 c=texture2D(map,p.xy)-.5;
    vec4 mineral=a*w.x+b*w.y+c*w.z;
    vec4 grit=texture2D(map,p.xz*5.7+p.y*vec2(2.9,-4.7))-.5;
    vec3 slope=vec3(0.,a.b,a.g)*w.x+vec3(b.g,0.,b.b)*w.y+vec3(c.g,c.b,0.)*w.z;
    slope-=face*dot(face,slope);
    // Diatoms collect on illuminated shoulders. A darker, polished rim
    // remains around the foot where sediment scours the exposed rock.
    float sunlit=1.-smoothstep(2.3,15.,vCrown.y);
    float matting=smoothstep(.24,.53,.66*mineral.a+.36*grit.a+.36*face.y+.12*vCrown.x);
    float film=matting*(.18+.68*sunlit)*smoothstep(.02,.64,vCrown.x);
    float occlusion=mix(.19,1.,smoothstep(-.09,.54,vCrown.x+.17*mineral.a));
    vec3 base=diffuseColor.rgb*(1.+vec3(.42,.04,-.31)*mineral.a);
    base=mix(base,vec3(.126,.135,.059)*(.94+.58*mineral.a),film);
    vec3 waterTint=mix(vec3(.82,.91,.95),vec3(1.),sunlit);
    diffuseColor.rgb=base*waterTint*occlusion*clamp(.97+1.87*mineral.r+.86*grit.r,.29,1.98);
    roughnessFactor=clamp(.38+.31*film-.23*mineral.r+.09*grit.a,.26,.89);
    normal=transformDirection(face+slope*(.77-.31*film),viewMatrix);
   `)
 }
 return material
}

function shade(range){
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 material.customProgramCacheKey=()=> 'storevatnet-stone-contact'
 material.onBeforeCompile=shader=>{
  shader.uniforms.stoneRange=range
  shader.vertexShader=fade+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed*=stoneScale();
   transformed.y+=.0018/length(instanceMatrix[1].xyz);
  `)
 }
 return material
}

function batch(root,name,geometry,material,capacity,shadow=false){
 const mesh=new T.InstancedMesh(geometry,material,capacity)
 mesh.name='Storevatnet · '+name
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 if(!shadow){
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=true
 }
 mesh.count=0
 mesh.frustumCulled=false
 mesh.visible=false
 root.add(mesh)
 return mesh
}

function upload(mesh){
 mesh.visible=mesh.count>0
 if(!mesh.visible)return
 for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
  if(!attribute)continue
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
  attribute.needsUpdate=true
 }
}

export function substrate(lake){
 const {level,depth,entry}=lake
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 for(const [x,z] of lake.points){
  west=min(west,x);east=max(east,x);north=min(north,z);south=max(south,z)
 }
 const root=new T.Group()
 root.name='Storevatnet · submerged talus and shingle'
 root.position.set(Math.round(entry.x),level,Math.round(entry.z))
 lake.root.add(root)
 const range={value:1},material=surface(range)
 const meshes=[
  batch(root,'Jointed blocks',stone(16,true),material,370),
  batch(root,'Glacial boulders',stone(15,false),material,370),
  batch(root,'Slate chips',stone(8,true,true),material,890),
  batch(root,'Rolled cobbles',stone(9,false,true),material,1100),
  batch(root,'Gravel lenses',stone(6,false,true),material,3200)
 ]
 const shadows=batch(root,'Stone contact shadows',contact(),shade(range),5400,true)
 shadows.renderOrder=-1
 const groups=[...meshes,shadows],cache=new Map(),last=new T.Vector3(Infinity,0,0)
 const axis=new T.Vector3(),spin=new T.Quaternion(),object=new T.Object3D(),tint=new T.Color()

 // The fish use a conservative envelope around just the large blocks.
 // Only the neighbouring tiles can put a crown over this point.
 lake.rockTop=(x,z)=>{
  const a=floor(x/side),b=floor(z/side)
  let y=-Infinity
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const blocks=cache.get(tileKey(i,j,0))
   if(!blocks)continue
   for(const q of blocks){
    const dx=x-q.x,dz=z-q.z
    if(dx*dx+dz*dz>q.radius2)continue
    y=max(y,q.bed+min(q.clearance,q.rise+dx*q.sx+dz*q.sz))
   }
  }
  return y
 }

 // Each scale has its own stream, so unloading gravel never moves a
 // boulder. Reuse fan centres across scales to collect chips at the toe.
 function tile(i,j,tier){
  const seed=Math.imul(i,73856093)^Math.imul(j,19349663)^0x4ec42b39
  const anchor=random(seed),rand=random(seed+17027*(tier+1)),items=[]
  const cx=(i+.5)*side,cz=(j+.5)*side
  const d=depth(cx,cz)
  const gx=depth(cx+3,cz)-depth(cx-3,cz),gz=depth(cx,cz+3)-depth(cx,cz-3)
  const shallows=1-T.MathUtils.smoothstep(d,4,23)
  const slope=T.MathUtils.smoothstep(hypot(gx,gz),.4,3.8)
  if(!d&&!gx&&!gz&&!depth(cx-4,cz-4)&&!depth(cx+4,cz-4)&&
     !depth(cx-4,cz+4)&&!depth(cx+4,cz+4))return items
  const entryBank=hypot(cx-entry.x,cz-entry.z)<22
  const abundance=.5+.25*sin(.155*cx+.28*cz)+.25*cos(.24*cx-.09*cz)
  const richness=(.1+.9*shallows)*(.28+.72*abundance)+(entryBank?.26:0)+.27*slope
  function place(x,z,r,yaw){
   const d=depth(x,z)
   if(d<.065+r*.28)return
   const s=max(.08,r*.56)
   axis.set(depth(x+s,z)-depth(x-s,z),2*s,depth(x,z+s)-depth(x,z-s)).normalize()
   if(axis.y<.46)return
   const split=rand()<(tier===0?.62:.41)
   const width=r*(.52+.45*rand()),h=r*((split?.26:.4)+.42*rand())
   const clearance=1.12*h+1.23*r*Math.sqrt(1-axis.y*axis.y)
   if(d<clearance+.037)return
   const id=tier===2?4:tier*2+(split?0:1)
   object.position.set(x-root.position.x,-d,z-root.position.z)
   object.quaternion.setFromUnitVectors(up,axis).multiply(spin.setFromAxisAngle(up,-yaw))
   object.scale.set(r,h,width)
   object.updateMatrix()
   tint.set(rand()<.036?0xbeb4a1:gneiss[floor(rand()*gneiss.length)])
   tint.multiplyScalar((.74+.51*rand())*(.74+.26*shallows))
   const item={id,matrix:object.matrix.clone(),color:tint.clone()}
   if(tier===0)Object.assign(item,{x,z,radius2:(1.3*r)**2,bed:level-d,clearance,
    rise:1.12*h/axis.y,sx:-axis.x/axis.y,sz:-axis.z/axis.y})
   items.push(item)
  }
  for(let fan=0;fan<4;fan++){
   const x=cx+side*(anchor()-.5),z=cz+side*(anchor()-.5)
   // On steep banks the stones run downhill. Flat shallows collect
   // isolated patches in a broader range of directions.
   const angle=Math.atan2(gz,gx)+tau*(anchor()-.5)*(1-.83*slope)
   const size=anchor(),chance=anchor()
   if(chance>richness+(tier===0?-.13:.12))continue
   const dx=cos(angle),dz=sin(angle),r=.27+.94*size**3
   if(tier===0){
    place(x,z,r,angle)
    if(size>.48)place(x+dx*r*1.43,z+dz*r*1.43,r*.44,angle+.53)
    continue
   }
   const count=tier===1?9+floor(12*size):55+floor(102*size)
   const placed=[]
   for(let n=0;n<count;n++){
    const along=(rand()+rand()-1)*(1.6+size)+r*.82
    const across=(rand()+rand()-1)*(.54+.71*size)+.16*sin(along*2)
    const radius=tier===1?.068+.147*rand()**2:.012+.047*rand()**2
    const u=x+dx*along-dz*across,v=z+dz*along+dx*across
    if(placed.some(p=>(p.x-u)**2+(p.z-v)**2<(.82*(p.r+radius))**2))continue
    placed.push({x:u,z:v,r:radius})
    place(u,v,radius,angle+2.3*(rand()-.5))
   }
  }
  return items
 }

 function append({id,matrix,color}){
  const target=meshes[id]
  if(target.count>=target.instanceMatrix.count)return
  target.setMatrixAt(target.count,matrix)
  target.setColorAt(target.count++,color)
  if(shadows.count<shadows.instanceMatrix.count)shadows.setMatrixAt(shadows.count++,matrix)
 }

 let lastQuality=0
 return {update({camera,near}){
  const p=camera.position,quality=near==='low'?.63:near==='medium'?.82:1
  if(p.y>level+34||p.x<west-34||p.x>east+34||p.z<north-34||p.z>south+34){
   root.visible=false
   return
  }
  root.visible=true
  // At road elevation retain only large silhouettes under the surface.
  range.value=quality*altitudeScale(p.y-level)
  if(quality===lastQuality&&last.distanceToSquared(p)<1.44)return
  last.copy(p)
  lastQuality=quality
  const scale=quality*altitudeScale(p.y-level-1.2)
  const tiles=[],used=new Set(),radius=Math.ceil(35*scale/side)+1
  for(let i=floor(p.x/side)-radius;i<=floor(p.x/side)+radius;i++)
   for(let j=floor(p.z/side)-radius;j<=floor(p.z/side)+radius;j++){
    const distance=hypot((i+.5)*side-p.x,(j+.5)*side-p.z)
    if(distance<33.5*scale+10)tiles.push({i,j,distance})
   }
  tiles.sort((a,b)=>a.distance-b.distance)
  for(const mesh of groups)mesh.count=0
  for(const {i,j,distance} of tiles){
   for(let tier=0;tier<3;tier++){
    const reach=reaches[tier]*scale+1.3
    if(distance>reach+8.5||p.y-level>reach)continue
    const key=tileKey(i,j,tier)
    used.add(key)
    if(!cache.has(key))cache.set(key,tile(i,j,tier))
    for(const item of cache.get(key)){
     const e=item.matrix.elements
     const dx=e[12]+root.position.x-p.x,dy=e[13]+level-p.y,dz=e[14]+root.position.z-p.z
     if(dx*dx+dy*dy+dz*dz<reach*reach)append(item)
    }
   }
  }
  for(const key of cache.keys())if(!used.has(key))cache.delete(key)
  for(const mesh of groups)upload(mesh)
 }}
}
