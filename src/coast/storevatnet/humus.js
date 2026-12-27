import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {strata,rockFaces} from '../terrain/strata.js'
import {meadow} from '../terrain/surfaceMaps.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const byte=x=>Math.round(255*clamp(x))

function texture(name,data,width,height,format){
 const map=new T.DataTexture(data,width,height,format)
 map.name='Storevatnet · '+name
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

// 2.7 mm per texel. The moss heads, curled birch leaves and paired needles
// wrap individually. Store the fallen material separately from the green
// cushions so their density can follow the crowns and the wet hollows.
function forestFloor(){
 const n=512,at=(x,y)=>(x&511)+((y&511)<<9),rand=random(9243703)
 const pixels=new Uint8Array(n*n*4),relief=new Float32Array(n*n)
 const tips=new Float32Array(n*n),fall=new Float32Array(n*n)
 for(let i=0;i<tips.length;i++)tips[i]=.34+.23*rand()
 for(let i=0;i<6400;i++){
  const x=rand()*n,y=rand()*n,r=2+4*rand(),shade=.37+.31*rand()
  for(let j=0;j<10;j++){
   const a=2.4*j+i,dx=Math.cos(a),dy=Math.sin(a),h=r*(.45+.55*rand())
   for(let t=0;t<h;t++){
    const k=at(Math.floor(x+t*dx),Math.floor(y+t*dy))
    const light=t/h
    tips[k]=shade-.23+.48*light
    relief[k]=Math.max(relief[k],.36*r*(1-light*light)+.33*light)
   }
  }
 }
 // A dark cast just below each stem makes even the finest lines readable
 // under diffuse sky. The ridge of the midrib catches the low western sun.
 for(let i=0;i<4600;i++){
  const leaf=i<170,angle=rand()*6.283,x=rand()*n,y=rand()*n
  const length=6+rand()*(leaf?16:19),tone=.12+.83*rand()
  const pair=!leaf&&rand()<.41
  for(let j=0;j<=(pair?1:0);j++){
   const a=angle+j*(.08+.41*rand()),dx=Math.cos(a),dy=Math.sin(a)
   const arc=(rand()-.5)*(leaf?4:2.1)
   for(let t=0;t<length;t+=.74){
    const u=t/length,bend=arc*u*(1-u)*4
    const width=leaf?length*.26*Math.sin(Math.PI*Math.pow(u,.71))*(.9+.16*rand()):0
    for(let w=-width;w<=width;w+=.8){
     const X=Math.floor(x+t*dx-(w+bend)*dy),Y=Math.floor(y+t*dy+(w+bend)*dx)
     const k=at(X,Y),under=at(X+1,Y+1)
     const lip=leaf&&Math.abs(w)<.52?.22:0
     fall[under]=Math.min(fall[under],-.3)
     fall[k]=tone*(.72+.23*u+.14*rand())+lip
     relief[k]=Math.max(relief[k],1.1+lip*3+(leaf?.7:0))
    }
   }
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=at(x,y)
  pixels[4*k]=byte(tips[k]+.06*(relief[k]-.7))
  pixels[4*k+1]=byte(.5+.19*(relief[at(x-1,y)]-relief[at(x+1,y)]))
  pixels[4*k+2]=byte(.5+.19*(relief[at(x,y-1)]-relief[at(x,y+1)]))
  pixels[4*k+3]=byte(.25+.75*fall[k])
 }
 return pixels
}

// Two scales of occlusion share one channel. A tight contact at each
// trunk gives way to a softer reduction in skylight under the branches.
function shade({island,trees}){
 const w=1024,h=2048,cover=new Uint8Array(w*h)
 for(const {x,z,r} of trees){
  const a=(x-island.x)*8+(w-1)*.5,b=(z-island.z)*8+(h-1)*.5
  const trunk=8*(.16+2.5*r),crown=8*(1.2+10*r)
  const right=Math.min(w-1,Math.floor(a+crown)),end=Math.min(h-1,Math.floor(b+crown))
  for(let j=Math.max(0,Math.ceil(b-crown));j<=end;j++){
   for(let i=Math.max(0,Math.ceil(a-crown));i<=right;i++){
    const d=(i-a)**2+(j-b)**2
    if(d>=crown*crown)continue
    const root=clamp(1-d/(trunk*trunk))
    const weight=.28*(1-d/(crown*crown))**2+.72*root**2
    const k=j*w+i
    cover[k]+=Math.round((255-cover[k])*weight)
   }
  }
 }
 return texture('Trunk shade',cover,w,h,T.RedFormat)
}

const surface=`
{
 vec3 p=vForest,up=inverseTransformDirection(normal,viewMatrix);
 vec2 q=p.xz;
 const mat2 turn=mat2(.8,.6,-.6,.8);
 float shade=texture2D(stems,q/vec2(128.,256.)+.5).r;
 vec4 grove=texture2D(pasture,turn*q/76.)-.5;
 vec4 matting=texture2D(pasture,q/13.7+grove.ar*.024)-.5;
 vec4 clump=texture2D(pasture,turn*q/2.93+matting.ar*.015)-.5;
 vec4 tips=texture2D(duff,q/1.383+clump.ar*.007)-vec4(.5,.5,.5,.25);
 vec4 loose=texture2D(duff,turn*q/1.89+vec2(.24,.55))-vec4(.5,.5,.5,.25);

 // Keep the fold and quartz vein in phase with the boulders in outcrops.js
 // so the exposed shelves read as the base of the same formation.
 vec3 w=pow2(pow2(up));
 w/=dot(w,vec3(1.));
 vec2 sweep=vec2(.83*p.x-.558*p.z,.558*p.x+.83*p.z);
 vec2 section=vec2(sweep.x-.23*sweep.y,p.y+.34*sweep.y);
 vec2 face=vec2(sweep.y+.36*sweep.x,p.y-.53*sweep.x);
 vec4 ledge=texture2D(folds,section/7.7)-.5;
 vec4 split=texture2D(folds,face/3.81+.046*ledge.ar)-.5;
 vec3 grain=p/1.91+vec3(ledge.r,split.a,ledge.a)*.031;
 vec4 side=texture2D(gneiss,grain.zy)-.5;
 vec4 top=texture2D(gneiss,grain.xz)-.5;
 vec4 cut=texture2D(gneiss,grain.xy)-.5;
 vec4 stone=side*w.x+top*w.y+cut*w.z;
 float minerals=stone.a+.54*ledge.a+.55*split.a;
 vec3 rock=mix(vec3(.119,.138,.141),vec3(.282,.249,.207),clamp(.45+minerals,0.,1.));
 rock*=clamp(1.+1.61*stone.r+1.12*ledge.r+.76*split.r,.25,2.);
 float band=section.y+.083*sin(section.x*1.64)+.088*ledge.a+.052*split.r+.012*stone.a;
 float seam=abs(fract(band/1.34+.5)-.5)*1.34;
 float width=clamp(.018+.062*split.a+.023*stone.a,.003,.046);
 float aa=max(.002,fwidth(band)*.63);
 float quartz=(1.-smoothstep(width-aa,width+aa,seam))*smoothstep(-.23,.11,ledge.a+.48*split.a);
 quartz*=1.-smoothstep(.025,.22,length(fwidth(p)));
 rock=mix(rock,rock*1.24+vec3(.35,.32,.273),.79*quartz);
 float lichen=smoothstep(.25,.43,clump.a-.55*minerals+.27*tips.r);
 rock=mix(rock,vec3(.245,.285,.157)*(1.+tips.r),lichen*.59*smoothstep(.17,.57,p.y));

 // Damp peat collects under the trees. Dry knolls and wind-facing
 // cushions break from cool bottle green into the yellow of old growth.
 float bank=p.y-.31*matting.a-.12*clump.a-.07*stone.r;
 float dry=smoothstep(.08,.91,bank);
 float growth=.83*grove.a+.71*matting.a+.4*clump.a+.22*tips.r;
 float warmth=clamp(.4-.83*grove.a+.71*clump.a+.42*matting.r+.13*up.x,0.,1.);
 vec3 moss=mix(vec3(.042,.086,.029),vec3(.202,.224,.052),warmth);
 moss*=clamp(1.+matting.r+.85*clump.r+1.02*tips.r+.41*loose.r,.25,1.98);
 vec3 earth=mix(vec3(.041,.023,.014),vec3(.118,.069,.033),clamp(.45+matting.a+tips.r,0.,1.));
 earth*=clamp(1.+1.08*clump.r+.83*loose.r+.38*stone.r,.23,1.76);
 float green=smoothstep(-.32,.04,growth+.11-.73*shade);
 vec3 soil=mix(earth,moss,green);
 float needles=mix(tips.a,loose.a,smoothstep(-.15,.26,matting.a-.39*grove.a));
 float litter=clamp(.91-green*.78+.68*shade+.24*clump.a,0.,1.);
 soil*=1.+min(0.,needles)*litter*2.35;
 soil=mix(soil,vec3(.33,.162,.048)*(.57+needles),clamp(needles*1.95*litter,0.,1.));

 float fissure=.29*growth-.26*ledge.r+.087*stone.a+.06*clump.r;
 float cover=smoothstep(.73,.913,up.y+fissure+.2*shade)*dry;
 float rim=p.y+.066*split.a+.061*stone.r;
 float damp=1.-smoothstep(.11,.39,rim+.15*ledge.a);
 float wet=max(1.-smoothstep(.053,.16,rim),rainfall*(.8-.34*matting.a));
 diffuseColor.rgb=mix(rock,soil,cover)*(1.-vec3(.61,.55,.48)*shade);
 diffuseColor.rgb*=1.-vec3(.47,.43,.39)*wet-vec3(.21,.18,.15)*damp;
 roughnessFactor=clamp(mix(.82-.21*stone.r-.18*quartz,.9-.09*needles,cover)-wet*(.43-.20*cover)-.086*damp,.24,1.);

 vec3 grade=vec3(0.,side.b,side.g)*w.x+vec3(top.g,0.,top.b)*w.y+vec3(cut.gb,0.)*w.z;
 grade+=vec3(.83*ledge.g+.558*split.g,ledge.b+split.b,.83*split.g-.558*ledge.g)*.71;
 vec2 cushion=.82*tips.gb+.64*matting.gb+(.74*clump.gb+.42*loose.gb)*turn;
 vec3 slope=mix(grade,vec3(cushion.x,0.,cushion.y),cover);
 slope-=up*dot(up,slope);
 normal=transformDirection(up+slope*(1.2-.29*wet),viewMatrix);
}
`

let pixels
function groundMaterial(lake){
 const material=new T.MeshStandardMaterial({name:'Storevatnet · Forest floor'})
 // Direct properties give the coast disposer ownership of all GPU maps.
 material.duff=texture('Moss and needle fall',pixels??=forestFloor(),512,512,T.RGBAFormat)
 material.duff.wrapS=material.duff.wrapT=T.RepeatWrapping
 material.duff.anisotropy=4
 material.stems=shade(lake)
 material.pasture=meadow()
 material.gneiss=strata()
 material.folds=rockFaces()
 const origin=new T.Vector3(lake.island.x,lake.level,lake.island.z)
 material.userData.rain={value:0}
 material.customProgramCacheKey=()=>'storevatnet-humus'
 material.onBeforeCompile=shader=>{
  for(const key of ['duff','stems','pasture','gneiss','folds'])shader.uniforms[key]={value:material[key]}
  shader.uniforms.rainfall=material.userData.rain
  shader.uniforms.forestOrigin={value:origin}
  shader.vertexShader='varying vec3 vForest; uniform vec3 forestOrigin;\n'+shader.vertexShader
   .replace('#include <project_vertex>','#include <project_vertex>\nvForest=position-forestOrigin;')
  shader.fragmentShader='varying vec3 vForest; uniform float rainfall; uniform sampler2D duff,stems,pasture,gneiss,folds;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_maps>',surface)
 }
 return material
}

export function humus(lake){
 const {terrainGeometry:terrain,islandFaces:faces}=lake
 if(!faces.length)return {update(){}}
 const geometry=new T.BufferGeometry(),idx=terrain.index.array
 const positions=[],normals=[],indices=[],remap=new Map()
 // Keep the survey coordinates bit-identical for depth testing. Only the
 // texture coordinates are made local, before interpolation at 16 km east.
 for(const face of faces)for(let j=0;j<3;j++){
  const i=idx[face+j],k=i*3
  if(!remap.has(i)){
   remap.set(i,remap.size)
   const p=terrain.attributes.position.array,n=terrain.attributes.normal.array
   positions.push(p[k],p[k+1],p[k+2])
   normals.push(n[k],n[k+1],n[k+2])
  }
  indices.push(remap.get(i))
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geometry.setIndex(indices)
 geometry.computeBoundingSphere()
 const material=groundMaterial(lake),mesh=new T.Mesh(geometry,material)
 mesh.name=material.name
 mesh.receiveShadow=true
 // LessEqualDepth and identical projection let this opaque pass replace
 // the original surface without a depth bias that could swallow seedlings.
 mesh.renderOrder=1
 mesh.matrixAutoUpdate=false
 lake.root.add(mesh)
 return {update({weather}){
  material.userData.rain.value=weather?.rain||0
 }}
}
