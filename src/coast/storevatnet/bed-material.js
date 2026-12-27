import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {meadow} from '../terrain/surfaceMaps.js'
import {strata} from '../terrain/strata.js'

const n=512,wrap=(x,y)=>(x&(n-1))+n*(y&(n-1))
const byte=x=>Math.round(Math.max(0,Math.min(1,x))*255)

// Set each chip partway into the sediment. Keep the upper envelope where
// they overlap, so a buried edge leaves no ring across a taller stone.
function shingle(){
 const rand=random(3254701),size=n*n
 const rise=new Float32Array(size),tone=new Float32Array(size),tint=new Float32Array(size)
 for(let i=0;i<size;i++){
  rise[i]=.21*rand()
  tone[i]=.25+.27*rand()
  tint[i]=.5+.38*rand()
 }
 for(let i=0;i<19200;i++){
  const x=n*rand(),y=n*rand(),a=6.283*rand(),c=Math.cos(a),s=Math.sin(a)
  const r=1.17+7.6*rand()**3,width=r*(.43+.56*rand()),h=width*(.33+.46*rand())
  const light=.26+.41*rand()+(rand()<.063?.23:0),iron=.07+.86*rand()
  const cut=.54+.59*rand(),tilt=.25*(rand()-.5),bend=.29*(rand()-.5)
  const vein=rand()<.12?rand()-.5:2
  for(let j=Math.ceil(y-r);j<=y+r;j++)for(let k=Math.ceil(x-r);k<=x+r;k++){
   const u=((k-x)*c+(j-y)*s)/r,v=((j-y)*c-(k-x)*s)/width
   const edge=Math.max(u*u+v*v+bend*u*v,(u+.26*v)/cut,-v-.14*u)
   if(edge>1)continue
   const p=wrap(k,j),crown=Math.sqrt(1-edge)
   const z=h*(crown+tilt*u)+.13*rand()
   if(z<=rise[p])continue
   const seam=Math.max(0,1-r*Math.abs(v-.31*u-vein))
   rise[p]=z
   tone[p]=light*(.63+.52*crown)+.22*seam+.085*(rand()-.5)
   tint[p]=iron+.07*u-.19*seam
  }
 }
 // Bake occlusion in the gaps and two tangent slopes. Mip averaging
 // flattens the slopes once an individual chip is smaller than a pixel.
 const data=new Uint8Array(4*size)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=wrap(x,y),l=rise[wrap(x-1,y)],r=rise[wrap(x+1,y)]
  const b=rise[wrap(x,y-1)],t=rise[wrap(x,y+1)]
  const gap=Math.max(0,.25*(l+r+b+t)-rise[i])
  data[4*i]=byte(tone[i]+.038-.29*gap)
  data[4*i+1]=byte(.5+.24*(l-r))
  data[4*i+2]=byte(.5+.24*(b-t))
  data[4*i+3]=byte(tint[i])
 }
 return data
}

const surface=`
{
 vec3 p=vBed,up=inverseTransformDirection(normal,viewMatrix);
 vec2 q=p.xz;
 const mat2 turn=mat2(.8,.6,-.6,.8);
 vec4 basin=texture2D(deposits,turn*q/87.)-.5;
 vec4 bar=texture2D(deposits,q/17.4+.041*basin.ar)-.5;
 vec4 fringe=texture2D(deposits,turn*q/3.31+.022*bar.ar)-.5;
 vec4 sand=texture2D(chips,q/.291)-.5;
 vec4 grit=texture2D(chips,turn*q/.854+bar.ar*.013)-.5;
 vec4 coarse=texture2D(chips,q/1.937+fringe.ar*.011)-.5;

 // Wave wash winnows the banks. Only the finer dark sediment settles
 // evenly in sheltered flats. Break up the margins down to pebble size.
 float shallows=1.-smoothstep(3.,21.,-p.y);
 float bank=1.-smoothstep(.75,.98,up.y);
 float wash=.33*shallows+.39*bank+.54*basin.a+.87*bar.a+.47*fringe.a;
 float gravel=smoothstep(-.14,.31,wash+.16*grit.a);
 float patchy=smoothstep(.28,.64,wash+.32*fringe.r+.24*coarse.r);
 vec4 stones=mix(grit,coarse,patchy);
 vec3 pebbles=mix(vec3(.098,.113,.119),vec3(.233,.168,.097),clamp(.52+stones.a+.36*bar.a,0.,1.));
 pebbles*=clamp(1.+1.96*stones.r+.42*sand.r+.34*fringe.a,.17,2.27);

 // Long, interrupted silt furrows run across the scoured patches.
 // Follow the relief with the normals and filter out unresolved ridges.
 vec2 flow=turn*q;
 float phase=24.*flow.y+.84*sin(3.7*flow.x+5.*flow.y)+2.5*basin.a+.93*bar.a;
 float ridges=(1.-smoothstep(.96,3.,fwidth(phase)))*smoothstep(-.23,.16,bar.a-.74*basin.r);
 float wave=sin(phase);
 float lip=wave+.21*sin(2.*phase);
 vec3 silt=mix(vec3(.074,.058,.037),vec3(.221,.176,.112),clamp(.32+.38*shallows+basin.a-.44*bar.r,0.,1.));
 silt*=clamp(1.+.19*lip*ridges+.52*fringe.a+.58*bar.r+.97*sand.r,.33,1.83);
 vec3 bed=mix(silt,pebbles,gravel);
 vec2 furrow=vec2(0.,-.093*ridges*(cos(phase)+.42*cos(2.*phase)))*turn;
 vec2 chipslope=mix(grit.gb*turn,coarse.gb,patchy);
 vec2 grade=mix(furrow+.33*sand.gb,1.27*chipslope+.16*sand.gb,gravel);
 grade+=.24*bar.gb+.19*fringe.gb*turn;

 // Exposed gneiss on steep cut faces, using the same mineral map as
 // the submerged blocks. Project onto all axes to avoid vertical smears.
 vec3 w=pow2(pow2(up));
 w/=dot(w,vec3(1.));
 vec3 rockUV=p/2.76;
 vec4 x=texture2D(gneiss,rockUV.zy)-.5;
 vec4 y=texture2D(gneiss,rockUV.xz)-.5;
 vec4 z=texture2D(gneiss,rockUV.xy)-.5;
 vec4 rock=x*w.x+y*w.y+z*w.z;
 vec3 rockSlope=vec3(0.,x.b,x.g)*w.x+vec3(y.g,0.,y.b)*w.y+vec3(z.gb,0.)*w.z;
 float shelf=1.-smoothstep(.61,.84,up.y+.18*bar.a+.12*rock.a+.07*fringe.r);
 vec3 ledge=mix(vec3(.083,.098,.105),vec3(.193,.167,.134),clamp(.42+rock.a+.41*bar.a,0.,1.));
 bed=mix(bed,ledge*clamp(1.+1.72*rock.r+.55*fringe.a,.27,1.94),shelf);

 // Olive diatom mats soften the surface between bare chips. Small,
 // polished facets catch the direct light only at the right angle.
 float matting=.79*fringe.a-.59*bar.a+.61*basin.a+.31*stones.a+.27*sand.r;
 float film=smoothstep(.03,.39,matting)*shallows*(.44+.48*up.y);
 vec3 olive=mix(vec3(.061,.072,.023),vec3(.153,.155,.055),clamp(.53+fringe.r+bar.a,0.,1.));
 bed=mix(bed,olive*(1.+.81*stones.r+.51*sand.r),.73*film);
 float fleck=smoothstep(.23,.45,stones.r+.33*sand.r)*gravel;
 float glint=mix(fleck,smoothstep(.21,.39,rock.r),shelf)*(1.-film);
 diffuseColor.rgb=bed+vec3(.058,.055,.048)*glint;
 roughnessFactor=clamp(mix(.83,.54,max(gravel,shelf))+.22*film-.27*glint,.27,.94);
 vec3 slope=mix(vec3(grade.x,0.,grade.y),rockSlope,shelf)*(1.-.46*film);
 normal=transformDirection(up+slope-up*dot(up,slope),viewMatrix);
 if(p.y>0.)discard;
}
`

let pixels
function bedMaterial(origin){
 const m=new T.MeshStandardMaterial({name:'Storevatnet · Silt and glacial gravel',depthFunc:T.LessEqualDepth})
 const map=new T.DataTexture(pixels??=shingle(),n,n,T.RGBAFormat)
 map.name='Storevatnet · Washed shingle'
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=4
 map.needsUpdate=true
 m.chips=map
 m.deposits=meadow()
 m.gneiss=strata()
 m.customProgramCacheKey=()=>'storevatnet-lakebed'
 m.onBeforeCompile=shader=>{
  for(const key of ['chips','deposits','gneiss'])shader.uniforms[key]={value:m[key]}
  shader.uniforms.bedOrigin={value:origin}
  shader.vertexShader='varying vec3 vBed; uniform vec3 bedOrigin;\n'+shader.vertexShader
   .replace('#include <project_vertex>','#include <project_vertex>\nvBed=position-bedOrigin;')
  shader.fragmentShader='varying vec3 vBed; uniform sampler2D chips,deposits,gneiss;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_maps>',surface)
 }
 return m
}

export function lakebed({root,level,terrainGeometry,bedFaces}){
 if(bedFaces.length){
  // Share the exact terrain buffers and projection. Only the texture
  // coordinates are relative to the lake, keeping millimetre detail.
  const geometry=new T.BufferGeometry(),{position,normal}=terrainGeometry.attributes
  geometry.setAttribute('position',position)
  geometry.setAttribute('normal',normal)
  const bounds=new T.Box3(),point=new T.Vector3(),idx=terrainGeometry.index.array
  const indices=new Uint32Array(3*bedFaces.length)
  let k=0
  for(const start of bedFaces)for(let j=0;j<3;j++){
   const i=idx[start+j]
   indices[k++]=i
   bounds.expandByPoint(point.fromBufferAttribute(position,i))
  }
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.boundingBox=bounds
  geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const origin=geometry.boundingSphere.center.clone().round()
  origin.y=level
  const material=bedMaterial(origin),mesh=new T.Mesh(geometry,material)
  mesh.name=material.name
  mesh.receiveShadow=true
  mesh.renderOrder=1
  mesh.matrixAutoUpdate=false
  root.add(mesh)
 }
 return {update(){}}
}
