import * as T from '../../../vendor/three/three.module.js'
import {interactionGLSL} from '../pond/interactive.js'
import {random} from '../../sites.js'

const {sin,cos,PI,min,max}=Math

// Small bedrock hollows on shelves in the DTM. The shelves are mapped,
// but the splash pools and their retained water levels are interpretive.
// Consecutive hollows tend to follow the same joint in the rock.
const shelves=[
 [101,-31,.94],[97,-27,.49],[128,-208,.89],[129,-204,.63],
 [29,-119,.53],[83,-91,.43],[180,-458,.69],[319,-479,.48],
 [331,-525,.74],[458,-584,.84],[462,-585,.43],[462,-609,.51],
 [499,67,.72],[523,18,.57],[540,0,.77],[266,-318,.63]
]
const ash=new T.Color(0x89847b), mica=new T.Color(0x494849)
const stain=new T.Color(0x484538), grit=new T.Color(0x736247)
const salt=new T.Color(0xb3ab99)

function mesh(name,points,indices,material,colors){
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 const m=new T.Mesh(g,material)
 m.name=name
 m.receiveShadow=true
 return m
}

export function tidal(ctx,field,stone=field.stone){
 const pools=[],rock=[],rgb=[],faces=[],water=[],surface=[]
 const n=36, tint=new T.Color()
 for(const [x,z,a] of shelves){
  const r=2.08*a
  if(!field.isClear(x,z,r))continue
  const rand=random(33791+x*1153+z)
  const yaw=1.04+.65*(rand()-.5),c=cos(yaw),s=sin(yaw)
  const b=a*(.43+.27*rand()),phase=rand()*2*PI
  const rim=[]
  let low=field.height(x,z),high=low,foot=low
  for(let i=0;i<n;i++){
   const t=2*PI*(i+.32*(rand()-.5))/n
   const u=a*cos(t),v=b*sin(t)
   const dx=c*u-s*v,dz=s*u+c*v
   // Irregular hollows and a much broader, angular bench on one side.
   const bank=.87+.16*sin(3*t+phase)+.085*cos(5*t)+.046*(rand()-.5)
   const edge=1.54+.18*sin(t+phase)+.19*cos(4*t)+.095*(rand()-.5)
   const crown=.017+.064*(.5+.5*sin(t+phase))+.018*rand()
   const fold=.5+.5*cos(7*t+phase+sin(t*5))
   rim.push({dx,dz,bank,edge,crown,fold})
   const h=field.height(x+bank*dx,z+bank*dz)
   low=min(low,h)
   high=max(high,h)
   foot=min(foot,field.height(x+edge*dx,z+edge*dz))
  }
  // Stay entirely above the dynamic sea. Reject artificial cliffs where
  // an edge of a ledge crosses the coarse land/water boundary.
  if(foot<.19||high>1.51||high-low>.21||high-foot>.32)continue
  const depth=.045+.086*a,y=high+depth+.009
  const origin=rock.length/3,centre=water.length/3
  rock.push(x,y-depth,z)
  rgb.push(grit.r*.76,grit.g*.76,grit.b*.76)
  water.push(x,y,z)
  for(let i=0;i<n;i++){
   const {dx,dz,bank,edge,crown,fold}=rim[i]
   const span=edge-bank
   const next=(i+1)%n
   const col=rock.length/3
   // Shared waterline vertices keep even the shallow lips sealed.
   water.push(x+bank*dx,y,z+bank*dz)
   surface.push(centre,centre+1+next,centre+1+i)
   const profile=[
    [bank*.24,y-depth*(.9+.1*rand()),grit,.79],
    [bank*.53,y-depth*(.78+.17*rand()),grit,.91],
    [bank*.74,y-depth*(.62+.17*fold),stain,.68],
    [bank*.91,y-depth*(.25+.25*fold),mica,.58],
    [bank,y,stain,.63],
    [bank+span*.04,y+crown*.34,stain,.8],
    [bank+span*.095,y+crown*.62,mica,.87],
    [bank+span*.14,y+crown*.69,ash,.66+.25*fold],
    [bank+span*.23,y+crown,ash,.97],
    [bank+span*.56,y+crown*(.45+fold),ash,.85],
    [bank+span*.68,y+crown*fold-.012,mica,.91],
    [bank+span*.84,y-.018+.031*fold,ash,.72],
    [edge,foot-.135,mica,.56]
   ]
   const stride=profile.length
   const adjacent=i+1<n?col+stride:origin+1
   faces.push(origin,adjacent,col)
   for(let j=0;j<stride;j++){
    const [scale,h,color,shade]=profile[j]
    const X=x+scale*dx,Z=z+scale*dz
    const vein=sin(12*(.405*X+.891*h-.204*Z)+phase)
    tint.copy(color).lerp(salt,.27*max(0,16*vein-15)*fold)
    tint.multiplyScalar(shade*(.88+.2*rand()))
    rock.push(X,h,Z)
    rgb.push(tint.r,tint.g,tint.b)
    if(j){
     const p=col+j,q=adjacent+j
     faces.push(p-1,q-1,p,p,q-1,q)
    }
   }
  }
  ctx.water?.wakes?.register((X,Z)=>{
   const u=X-x,v=Z-z
   if(Math.abs(u)<a&&Math.abs(v)<a&&((u*c+v*s)/a)**2+((v*c-u*s)/b)**2<1)return y
  })
  pools.push({x,y,z,r})
  field.reserve(x,z,r)
 }
 if(!pools.length)return {pools}
 const bed=mesh('Tide pools · jointed gneiss',rock,faces,
   stone??new T.MeshStandardMaterial({vertexColors:true,roughness:.66}),rgb)
 const brine=new T.MeshPhongMaterial({color:0x718d92,transparent:true,
   opacity:.27,depthWrite:false,shininess:125,specular:0x929998})
 if(ctx.water?.wakes?.enabled)brine.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,ctx.water.wakes.uniforms)
  shader.vertexShader='varying vec3 poolPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n poolPoint=position;')
  shader.fragmentShader=interactionGLSL+'varying vec3 poolPoint;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   vec3 kick=disturbance(poolPoint.xz,poolPoint.y);
   normal=normalize(normal-mat3(viewMatrix)*vec3(kick.x,0.,kick.y));
   diffuseColor.rgb+=.6*kick.z;
  `)
 }
 const film=mesh('Tide pools · trapped seawater',water,surface,brine)
 ctx.coast.add(bed,film)
 return {pools,update({camera,near}){
  const p=camera.position,d=near==='low'?64:119
  bed.visible=film.visible=camera.userData?.fullRange||p.y<d&&pools.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<d*d)
 }}
}
