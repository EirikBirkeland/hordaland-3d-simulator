import * as T from '../../../vendor/three/three.module.js'
import {mesh} from '../green/mesh.js'
import {grass} from '../green/grass.js'
import {fern} from '../green/fern.js'
import {coastalShadowReceiver} from '../sky/shadows.js'

const {sin,cos,sqrt,PI,max,min}=Math
const turn=2*PI,angle=2.399963,up=new T.Vector3(0,1,0)
const point=([x,y,z],a,r,h,w=0)=>[x+r*cos(a)-w*sin(a),y+h,z+r*sin(a)+w*cos(a)]

// Each distant stem bends at the same fork as the segmented close-up
// model. Store the silhouette, vein and curl of its leaves in a 128 x 256
// tile. The colour of each shoot is still supplied by the plant itself.
function twigs(){
 const data=new Uint8Array(512*512*4),r=mesh().rng(57604)
 for(let tile=0;tile<8;tile++){
  const x0=128*(tile%4),y0=tile<4?0:256
  function stroke(x,y,u,v,w,light,leaf=true){
   const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)||1
   for(let j=max(1,Math.floor(min(y,v)-w));j<=min(254,max(y,v)+w);j++)
    for(let i=max(2,Math.floor(min(x,u)-w));i<=min(125,max(x,u)+w);i++){
     const t=((i-x)*dx+(j-y)*dy)/(len*len),q=((i-x)*dy-(j-y)*dx)/(w*len)
     if(t<0||t>1)continue
     const span=leaf?sin(PI*t)**.65*(1.11-.26*t):1-.62*t
     if(Math.abs(q)>span)continue
     const k=4*(x0+i+512*(y0+j))
     data[k]=min(255,light*(.77+.37*t+.17*q+(Math.abs(q)<.077?.19:0)))
     data[k+1]=128+86*q*dy/len
     data[k+2]=128-86*q*dx/len
     data[k+3]=255
    }
  }
  stroke(64,0,64,246,3.4,87,false)
  if(tile<3){
   // Alternating oval leaves on short petioles, smaller at the tip.
   for(let i=0;i<13;i++){
    const f=i/13,y=70+166*f+5*r(),side=(i%2?1:-1)*(tile===1?-1:1)
    const u=64+side*(37+22*r())*(1-.45*f*f)
    const v=y+5+27*r()-.15*f
    stroke(64,y,u,v,9+7*r()-3*f,89+67*r()+29*f)
   }
   stroke(64,219,70,253,9,154)
  }else if(tile===3){
   for(let i=0;i<16;i++)for(const side of [-1,1]){
    const f=i/16,y=59+176*f+3*r(),l=(56+5*r())*(1-f**1.7)
    const u=64+side*l,v=y+15+6*r()
    stroke(64,y,u,v,5,103+51*r())
    for(let j=1;j<7;j++){
     const x=64+side*l*j/7,h=y+(v-y)*j/7
     stroke(x,h,x+side*5,h+6,2,120+45*r())
    }
   }
  }else{
   for(let j=0;j<19;j++){
    const y=36+j*6.4,side=j%2?1:-1,u=64+side*(25+29*r()),v=y+23+17*r()
    stroke(64,y,u,v,3.2,88,false)
    for(let i=1;i<7;i++){
     const t=i/7,x=64+(u-64)*t,h=y+(v-y)*t
     stroke(x,h,x+side*(i%2?8:1),h+12,3.6,96+72*r())
    }
   }
   for(let j=0;j<20;j++){
    const y=158+4.15*j,side=j%2?1:-1
    stroke(64,y,64+side*(10+10*r())*(1-.025*j),y+5+r()*5,5+3*r(),106+78*r())
   }
  }
 }
 const map=new T.DataTexture(data,512,512)
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=2
 map.needsUpdate=true
 return map
}

function shoot(g,tile,a,width,path){
 const left=(tile%4)/4,bottom=tile<4?0:.5
 const edge=(p,w)=>point(p,a,0,0,w*width)
 const uv=g.uv??=[]
 for(let i=1;i<path.length;i++){
  const [p,t,c]=path[i-1],[q,u,d]=path[i]
  g.quad(edge(p,-1),edge(p,1),edge(q,1),edge(q,-1),c,c,d,d)
  const y=bottom+.5*t,z=bottom+.5*u
  uv.push(left,y,left+.25,y,left+.25,z,left,y,left+.25,z,left,z)
 }
}

function bracken(g,seed,lod){
 if(!lod)return fern(g,seed,0)
 const start=g.rng(seed)()*turn
 for(let i=0;i<5;i++){
  const r=g.rng(seed*31+i),a=start+i*2.4+(r()-.5)*.46,d=i/4
  const reach=.447+d*.2+r()*.085,rise=.68-d*.29+(r()-.5)*.085
  const color=g.mix(0x647c33,0x946b32,.63*d**3)
  const path=[0,.285,.525,.76,1].map(t=>[
   point([0,-.085,0],a,.055+reach*t*(.19+.81*t),(rise+.085)*(1-(1-t/.76)**2)),
   t,g.mix(0x523e23,color,min(1,2*t))
  ])
  shoot(g,3,a,.22,path)
 }
}

// A folded blade with a pale midrib. The paired lobes of Oxalis leave a
// heart-shaped notch in each leaflet. Dry birch leaves curl the other way.
function blade(g,base,a,length,w,rise,color,shape){
 const oxalis=shape==='oxalis',dry=shape==='dry'
 const dot=(u,v,h)=>point(base,a,length*u,rise*u+length*h,v*w)
 const stem=g.tint(color,.71),vein=g.mix(color,dry?0xe8ba6e:0xc4cf67,.33)
 const tip=dot(oxalis?.78:1,0,dry?.09:-.035)
 const ridge=dot(.47,0,.055)
 for(const side of [-1,1]){
  const edge=g.tint(color,side<0?.91:1.06)
  const p=dot(.29,.8*side,oxalis?.07:-.008)
  const q=dot(.61,side,oxalis?.14:dry?.18:-.025)
  const v=dot(oxalis?.99:.83,(oxalis?.57:.55)*side,oxalis?.095:dry?.12:-.043)
  g.tri(base,p,ridge,stem,color,vein)
  g.quad(ridge,p,q,v,vein,color,edge,edge)
  g.tri(ridge,v,tip,vein,edge,color)
 }
}

function bilberry(g,seed,lod){
 const r=g.rng(seed)
 for(let i=0;i<11;i++){
  const a=angle*i+.65*r(),d=(i+.6)/11
  const start=[0,-.058,0],reach=.06+.33*d+.07*r()
  const bend=point(start,a,reach*.64,.155+.055*r())
  const end=point(start,a,reach,.55-.22*d+.1*r(),.115*(r()-.5))
  const leaf=g.mix(0x41622f,0x8f9c3b,r()),tip=g.mix(leaf,0xbece56,.32)
  // Independent leaf stream keeps the silhouette fixed across detail levels.
  const rand=g.rng(seed+127*i+2)
  if(lod){
   shoot(g,i%3,a+.86*(rand()-.5),.079,[
    [start,0,0x503a21],[bend,.26,g.tint(leaf,.85)],[end,1,tip]
   ])
   continue
  }
  g.stick(start,bend,.005,.003,0x493a25,4,0x6b7234)
  g.stick(bend,end,.003,.001,0x6b7234,3,0x92a740)
  for(let j=0;j<10;j++){
   const t=(j+.4)/10,p=bend.map((v,k)=>v+t*(end[k]-v))
   const b=a+(j%2?1.25:-1.25)+1.36*(rand()-.5)
   const l=.044+.025*rand()-.016*t*t
   const c=g.tint(g.mix(leaf,tip,t*t),.78+.3*rand()+.15*t)
   blade(g,p,b,l,.39*l,l*(rand()*.88-.31+t*.36),c)
   if(j===4&&rand()<.48){
    const berry=point(p,b,.015,-.016)
    g.stick(p,berry,.001,.001,0x845b47,3)
    g.blob(berry,[.008,.007,.008],0x354765,.04,7,3)
    g.blob(point(berry,b,.002,-.006),[.003,.002,.003],0x232336,0,5,1)
   }
  }
 }
}

// Calluna, with small opposite scales below a slender run of rose bells.
function heather(g,seed,lod){
 const r=g.rng(seed)
 for(let i=0;i<21;i++){
  const a=angle*i+.52*r(),d=sqrt((i+.1)/21)
  const reach=.34*d*(.8+.27*r()),h=.41-.17*d+.113*r()
  const base=point([0,-.06,0],a,.17*reach,0)
  const stem=point(base,a,.72*reach,.74*h)
  const top=point(base,a,.83*reach,h+.06,.032*(r()-.5))
  const leaf=g.mix(0x46502b,0x8d8b42,r())
  const pink=g.mix(0x944569,0xd693b3,r()),flush=r()<.67
  const rand=g.rng(seed+47*i+12)
  if(lod){
   shoot(g,4+i%4,a+.72*(rand()-.5),.067,[
    [base,0,0x534128],[stem,.65,leaf],[top,1,flush?pink:0xa4a255]
   ])
   continue
  }
  g.stick(base,stem,.003,.002,0x514125,3)
  g.stick(stem,top,.002,.001,0x70602d,3)
  for(let j=0;j<10;j++){
   const t=.26+.072*j,p=base.map((b,k)=>b+t*(stem[k]-b))
   const b=a+j*angle,q=point(p,b,.035+.032*rand(),.045+rand()*.033)
   g.tri(p,point(q,b,-.012,-.026,.017),q,0x3b4121,leaf,g.tint(leaf,1.21))
   g.tri(p,point(q,b,-.015,-.019,-.015),q,0x434524,leaf,g.tint(leaf,1.12))
   if(!flush)continue
   const t2=(j+.35)/10
   const bud=stem.map((x,k)=>x+t2*(top[k]-x))
   const length=.014-.006*t2
   const bell=point(bud,b,length,-.004)
   const lip=g.mix(pink,0xffdddf,.19+rand()*.47)
   for(let k=0;k<4;k++){
    const l=point(bell,b+k*PI/2,length*.62,-.003)
    const m=point(bell,b+(k+1)*PI/2,length*.62,-.003)
    g.tri(bud,l,m,g.tint(pink,.64),pink,lip)
    g.tri(l,m,point(bell,b+(k+.5)*PI/2,length*.52,-.009),pink,lip,lip)
   }
  }
 }
}

function sorrel(g,seed){
 const r=g.rng(seed)
 for(let i=0;i<11;i++){
  const a=angle*i+.7*r()
  const stalk=point([0,-.027,0],a,.118*r(),0)
  const crown=point(stalk,a,.026+.045*r(),.103+.061*r())
  g.stick(stalk,crown,.0016,.001,0x7f6032,3,0x939842)
  const c=g.mix(0x4b772e,0x9cb64c,r()),l=.025+.014*r()
  for(let j=0;j<3;j++)blade(g,crown,a+turn*j/3,l,.58*l,.013*r()-.01,c,'oxalis')
 }
}

function litter(g,seed){
 const r=g.rng(seed)
 for(let i=0;i<4;i++){
  const a=angle*i+.8*r(),l=.04+r()*.05
  const p=point([0,.006,0],a,.057*r(),.003*r())
  const c=g.mix(0x553725,0xca8937,r()**1.27)
  blade(g,p,a,l,.38*l,.007*r(),c,'dry')
  g.stick(p,point(p,a,-.018,.002),.001,.0006,0x80542f,3)
 }
 for(let i=0;i<16;i++){
  const a=turn*r(),p=point([0,.004,0],a,.134*r(),.003*r()),b=turn*r()
  g.tri(p,point(p,b,0,0,.0028),point(p,b,.046+.038*r(),.003),0x4a2f1f,0x946432,0xc49653)
 }
}

function foliage(){
 const time={value:0},wind={value:0}
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'Storevatnet field layer'
 mat.onBeforeCompile=shader=>{
  coastalShadowReceiver(shader)
  shader.uniforms.uClock=time
  shader.uniforms.uWind=wind
  shader.vertexShader='uniform float uClock,uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 foot=instanceMatrix[3].xz;
   float phase=dot(foot,vec2(.43,-.28));
   float gust=sin(1.52*uClock-phase)+.41*sin(3.32*uClock-.82*phase+2.7*position.x);
   float rise=max(0.,position.y);
   vec2 drift=vec2(.93,-.38)*gust*uWind*rise*rise;
   transformed.xz+=vec2(dot(instanceMatrix[0].xz,drift),dot(instanceMatrix[2].xz,drift));
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec4 spray=texture2D(map,vMapUv,-.46);
    vec2 edge=abs(fract(vMapUv*vec2(4.,2.))*2.-1.);
    diffuseColor.a*=spray.a*(1.-smoothstep(.9,1.,edge.x));
    spray.rgb/=max(.01,spray.a);
    diffuseColor.rgb*=2.08*spray.r;
   #endif
  `).replace('#include <normal_fragment_maps>',`
   // Soft wrap from the sky and a little light through the leaf blade.
   normal=normalize(normal+.34*viewMatrix[1].xyz);
   #ifdef USE_MAP
    vec2 curl=spray.gb-.5;
    normal=normalize(.49*normal+(.82+curl.y)*viewMatrix[1].xyz+curl.x*viewMatrix[0].xyz);
   #endif
   #if NUM_DIR_LIGHTS > 0
    float back=max(0.,-dot(normal,directionalLights[0].direction));
    totalEmissiveRadiance+=.032*back*directionalLights[0].color*diffuseColor.rgb;
   #endif
  `)
 }
 const cutout=mat.clone()
 cutout.map=twigs()
 cutout.alphaTest=.26
 cutout.customProgramCacheKey=()=>'Storevatnet field layer · shoots'
 cutout.onBeforeCompile=mat.onBeforeCompile
 return {mat,cutout,time,wind}
}

const species=[
 // builder, detailed range, outer range, contact radius, instance budgets
 [bilberry,7,47,.46,390,6800],
 [bracken,10,43,.53,450,4200],
 [heather,6,44,.42,310,4600],
 [grass,8,28,.26,1800,12800],
 [sorrel,0,6,.16,950],
 [litter,0,7,0,1300]
]

function prototype(build,seed,lod){
 const model=mesh()
 build(model,seed,lod)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(model.positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(model.colors,3))
 if(model.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(model.uv,2))
 geometry.computeVertexNormals()
 return geometry
}

function contact(){
 const g=new T.CircleGeometry(1,9).rotateX(-PI/2)
 const rgba=[.009,.007,.003,.58]
 for(let i=1;i<g.attributes.position.count;i++)rgba.push(.009,.007,.003,0)
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 return g
}

const size=8
function populate(lake,c,layer){
 const {onIsland,height,level}=lake
 const r=mesh().rng(Math.imul(c.x,630551)^Math.imul(c.z,481471)^Math.imul(layer+1,728733))
 const plants=[],n=[160,550,920][layer]
 const trees=lake.trees.filter(t=>Math.abs(t.x-c.x)<9&&Math.abs(t.z-c.z)<9)
 for(let i=0;i<n;i++){
  const x=c.x+size*(r()-.5),z=c.z+size*(r()-.5)
  // The grazed centre stays low. Heather and bracken take over at the edge.
  const fringe=c.meadow?Math.hypot((x-16384)/1.35,z+3346):0
  if(c.meadow){
   if(fringe>20+r()*3||layer===0&&fringe<6+5*r())continue
  }else if(!onIsland(x,z))continue
  // Overlapping patches of open heath, damp shade and bare moss. Adjacent
  // cells share the same fields, even when built in a different order.
  const growth=.46+.23*sin(.48*x+.22*z)+.21*cos(.96*z-.61*x)+.14*sin(2.1*x+1.67*z)
  const heath=.44+.29*cos(.55*x+.62*z)+.21*sin(.34*z-.31*x)+.15*sin(2.5*z-.84*x)
  let gap=5
  for(const t of trees){
   const d=(x-t.x)**2+(z-t.z)**2
   if(d<25)gap=min(gap,sqrt(d)-t.r)
  }
  if(gap<.06)continue
  const shade=1-T.MathUtils.smoothstep(gap,.35,4.6)
  let id
  if(layer===0){
   if(r()>.16+.82*growth||gap<.21)continue
   const v=heath-.39*shade+.27*(r()-.5)
   id=v>.64?2:v<.01?1:0
  }else if(layer===1){
   if(r()>.62+.25*heath-.5*growth)continue
   id=3
  }else{
   if(r()>.2+.54*shade+.13*sin(3*x-z))continue
   id=r()<.18+.39*shade+.24*cos(1.48*x+1.14*z)?4:5
  }
  const y=height(x,z)
  if(y<level+(id===3?.052:.27))continue
  const dx=(height(x+.12,z)-y)/.12,dz=(height(x,z+.12)-y)/.12
  const slope=dx*dx+dz*dz
  if(slope>.88||slope>r()*.94+.07)continue
  const s=(.59+.65*r())*(.87+.25*growth)*(id===1?.82:id===3?.88:1)*
    (c.meadow?.52+.46*T.MathUtils.smoothstep(fringe,5,14):1)
  const hue=r()-.5,k=(.77+.43*r())*(1-.26*shade)
  plants.push({id,x,y,z,dx,dz,s,scale:.77+.49*r(),yaw:r()*turn,
   tint:new T.Color().setRGB(k*(1+.44*hue),k,k*(1-.34*hue)),distance:.81+.19*r()})
 }
 return plants
}

export function understory(lake){
 const {island,level}=lake
 const group=new T.Group()
 group.name='Storevatnet · Woodland floor'
 lake.root.add(group)
 group.position.set(island.x,level,island.z)
 group.visible=false
 const {mat,cutout,time,wind}=foliage(),batches=[]
 function batch(name,g,material,capacity,cast=false){
  const m=new T.InstancedMesh(g,material,capacity)
  m.name='Storevatnet · '+name
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  if(material===mat||material===cutout){
   m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
   m.receiveShadow=true
  }
  m.frustumCulled=false
  m.castShadow=cast
  m.visible=false
  m.count=0
  group.add(m)
  batches.push(m)
  return m
 }
 const models=species.map(([build,range,limit,radius,near,far],i)=>{
  const seed=1034+872*i
  const close=batch(build.name,prototype(build,seed,0),mat,near,i<3)
  const distant=far?batch(build.name+' · distant',prototype(build,seed,1),i<3?cutout:mat,far):close
  return {range,limit,radius,close,distant}
 })
 const shade=batch('Soft ground shadows',contact(),new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,
  polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }),6200)

 const tiles=[]
 const ring=lake.holes[2],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 for(let x=min(...xs)+size*.5;x<max(...xs)+size*.5;x+=size)
  for(let z=min(...zs)+size*.5;z<max(...zs)+size*.5;z+=size){
   const y=max(level,lake.height(x,z))
   tiles.push({x,z,bounds:new T.Sphere(new T.Vector3(x,y,z),10),layers:[]})
  }
 for(let x=16352;x<=16416;x+=size)for(let z=-3370;z<=-3322;z+=size){
  const y=max(level,lake.height(x,z))
  tiles.push({x,z,meadow:true,bounds:new T.Sphere(new T.Vector3(x,y,z),10),layers:[]})
 }
 const axis=new T.Vector3(),spin=new T.Quaternion(),object=new T.Object3D()
 const previous=new T.Vector3(Infinity,0,0),heading=new T.Quaternion(),projection=new T.Matrix4()
 const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere()
 let lastQuality
 function append(item,p,q){
  const {id,x,y,z,dx,dz,s,scale,yaw,tint,distance}=item
  const {range,limit,radius,close,distant}=models[id]
  const dist2=((p.x-x)**2+(p.z-z)**2+(p.y-y)**2)/(q*distance)**2
  if(dist2>=limit*limit)return
  // Keep a small margin for sway, light cast across the view edge and
  // camera rotation between instance uploads.
  bounds.center.set(x,y+.18,z)
  bounds.radius=(id<3?1.85:.85)+.047*sqrt(dist2)
  if(!frustum.intersectsSphere(bounds))return
  const m=dist2<range*range?close:distant
  if(m.count===m.instanceMatrix.count)return
  const span=s*(1-T.MathUtils.smoothstep(dist2/(limit*limit),.59,1))
  const tilt=id>=4?1:id===3?.68:.36
  spin.setFromAxisAngle(up,yaw)
  object.position.set(x-island.x,y-level,z-island.z)
  object.scale.set(span,span*scale,span)
  object.quaternion.setFromUnitVectors(up,axis.set(-dx*tilt,1,-dz*tilt).normalize()).multiply(spin)
  object.updateMatrix()
  m.setMatrixAt(m.count,object.matrix)
  m.setColorAt(m.count++,tint)
  if(!radius||dist2>18**2||shade.count===shade.instanceMatrix.count)return
  object.position.y+=.005
  object.quaternion.setFromUnitVectors(up,axis.set(-dx,1,-dz).normalize()).multiply(spin)
  object.scale.setScalar(radius*span*(1-T.MathUtils.smoothstep(dist2,12**2,18**2)))
  object.updateMatrix()
  shade.setMatrixAt(shade.count++,object.matrix)
 }

 return {update({camera,clock,near,weather}){
  const p=camera.position
  const meadow=(p.x-16384)**2+(p.z+3346)**2<86**2
  if(!meadow&&(p.x-island.x)**2+(p.z-island.z)**2>168**2||p.y>level+90||p.y<level-5){
   group.visible=false
   return
  }
  time.value=clock??0
  wind.value=.064+.14*(weather?.roughness??.23)
  const q=near==='low'?.59:near==='medium'?.8:1
  if(group.visible&&q===lastQuality&&previous.distanceToSquared(p)<.09&&
    Math.abs(camera.quaternion.dot(heading))>.9998&&projection.equals(camera.projectionMatrix))return
  previous.copy(p)
  heading.copy(camera.quaternion)
  projection.copy(camera.projectionMatrix)
  lastQuality=q
  group.visible=true
  for(const m of batches)m.count=0
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(projection,camera.matrixWorldInverse))
  for(const c of tiles){
   const d2=(c.x-p.x)**2+(c.z-p.z)**2
   if(d2>(47*q+6)**2||!frustum.intersectsSphere(c.bounds))continue
   for(let layer=0;layer<3;layer++){
    const range=layer===0?47:layer===1?28:8
    if(d2>(range*q+6)**2)break
    const list=c.layers[layer]??=populate(lake,c,layer)
    for(const item of list)append(item,p,q)
   }
  }
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   for(const attr of [m.instanceMatrix,m.instanceColor]){
    if(!attr)continue
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,m.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }}
}
