import * as T from '../../../vendor/three/three.module.js'
import {coastalShadowReceiver} from '../sky/shadows.js'

// Each covering has an independent mip chain. Keep the same material on
// lanes, houses and tiny fittings so they can still share a cell and draw.
export const wood=1, tiles=2, zinc=3, concrete=4
export const glass=color=>({layer:5,color})

function finishes(){
  const size=256, area=size*size, data=new Uint8ClampedArray(4*area*5)
  let seed=1497
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5
  const field=Float32Array.from({length:area},noise)
  const at=(x,y)=>field[(x&255)+256*(y&255)]
  // Periodic value noise from pebble scale to broad patches of staining.
  function patch(x,y,u,v){
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
    const l=i%u,r=(i+1)%u,d=j%v,t=(j+1)%v
    return (at(l,d)*(1-a)+at(r,d)*a)*(1-b)+(at(l,t)*(1-a)+at(r,t)*a)*b
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    // Linear albedo, two signed normal components and a mineral tint.
    const put=(layer,value,x=0,y=0,warm=0)=>{
      const k=4*(layer*area+j*size+i)
      data[k]=170*value
      data[k+1]=128+127*x
      data[k+2]=128+127*y
      data[k+3]=128+127*warm
    }
    const u=(i+.5)/size,v=(j+.5)/size
    const grain=.68*at(i,j)+.08*(at(i-1,j)+at(i+1,j)+at(i,j-1)+at(i,j+1))
    const stain=patch(4*u,4*v,4,4)+.6*patch(13*u,13*v,13,13)
    const wash=patch(74*u,5*v,74,5),grit=noise()
    put(0,1+.13*grain-.1*(grit<-.482))

    // Twenty-four planks with sheltered edges, saw grain and washed paint.
    const board=Math.floor(u*24),f=u*24-board
    const bevel=Math.max(0,1-13*Math.min(f,1-f))
    put(wood,1.01+.099*at(board,7)+.09*grain+.101*wash+.105*stain-.36*bevel,
      .32*bevel*Math.sign(f-.5)+.046*grit,.034*grain,.072*stain)

    // A dozen clay courses. The curved roll and the sheltered tail share
    // one pitch with the overlapping strips of geometry in roof.js.
    const col=Math.floor(u*16),row=Math.floor(v*12)
    const roll=Math.cos(2*Math.PI*16*u),down=12*v-row
    const tail=Math.max(0,1-7*down)
    put(tiles,1.03+.23*at(col,row)+.22*stain+.12*grain+.09*roll-.42*tail,
      .32*Math.sin(2*Math.PI*16*u),-.085*tail+.052*grit,.18*at(col,row)+.14*stain)

    // Eight broad zinc pans. A folded return and shallow ribs catch the sky.
    const pan=Math.floor(8*u),p=u*8-pan
    const seam=Math.max(0,1-16*Math.min(p,1-p))
    const rib=Math.sin(48*Math.PI*u)
    put(zinc,1.01+.106*at(pan,22)+.16*stain+.16*wash+.072*grain-.29*seam,
      .51*seam*Math.sign(.5-p)+.061*rib,.012*grit,.08*stain)

    // Cast concrete with exposed grains and damp streaks.
    put(concrete,1+.28*stain+.25*grain+.14*wash-.28*(grit<-.466),
      .13*grain,.12*grit,.11*stain)
  }
  const map=new T.DataArrayTexture(new Uint8Array(data.buffer),size,size,5)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

const surface=/* glsl */`
  // Glass uses the fine grain layer. Adjacent faces in the batch can have
  // unrelated orientations, including flipped normals on the back face.
  vec4 grain=texture(facings,vec3(vFinish.xy,mod(floor(vFinish.z+.5),5.)));
  vec3 relief=(grain.gba*255.-128.)/127.;
  diffuseColor.rgb*=1.5*grain.r*(1.+vec3(.55,.10,-.62)*relief.z);
  if(vFinish.z>.5 && vFinish.z<4.5){
    vec3 a=cross(-dFdy(vViewPosition),normal);
    vec3 b=cross(normal,-dFdx(vViewPosition));
    vec3 u=a*dFdx(vFinish.x)+b*dFdy(vFinish.x);
    vec3 v=a*dFdx(vFinish.y)+b*dFdy(vFinish.y);
    float scale=inversesqrt(max(1.e-24,max(dot(u,u),dot(v,v))));
    normal=normalize(normal+scale*(u*relief.x+v*relief.y));
  }
`

const sheen=/* glsl */`
  #if NUM_HEMI_LIGHTS > 0
    if(vFinish.z>4.5 || (vFinish.z>1.5 && vFinish.z<3.5)){
      vec3 ray=reflect(-geometryViewDir,normal);
      float altitude=dot(ray,hemisphereLights[0].direction);
      float rim=1.-saturate(dot(normal,geometryViewDir));
      float sky=smoothstep(-.12,.23,altitude);
      vec3 glow=mix(.25*hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,sky);
      // Dark interiors reflect the hillside seen from above and catch
      // bright sky when viewed from the water. Zinc has a softer sheen.
      float strength=vFinish.z>4.5 ? .035+.32*pow4(rim) :
                     (vFinish.z>2.5 ? .011 : .004)*(.5+2.*rim*rim);
      outgoingLight+=glow*strength;
    }
  #endif
`

export function villageMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.facings=finishes()
  mat.customProgramCacheKey=()=>'duesund-finishes'
  mat.onBeforeCompile=shader=>{
    coastalShadowReceiver(shader)
    shader.uniforms.facings={value:mat.facings}
    shader.vertexShader='varying vec3 vFinish; attribute float facing;\n'+shader.vertexShader
      .replace('#include <uv_vertex>', 'vFinish=vec3(uv,facing);')
    shader.fragmentShader='varying vec3 vFinish; uniform highp sampler2DArray facings;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',surface)
      .replace('#include <envmap_fragment>',sheen)
  }
  return mat
}
