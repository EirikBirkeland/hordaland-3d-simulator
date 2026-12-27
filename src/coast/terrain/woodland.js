import * as T from '../../../vendor/three/three.module.js'

// The ground loses diffuse sky under a stand even when the direct sun is
// elsewhere. Keep a single-channel footprint of the actual planted trees.
// One texel is 62.5 cm. Fade before the map edge on the outer ridges.
const size=4096
export const woodlandWidth=2560
const scale=size/woodlandWidth

export function woodland(material){
 const pixels=new Uint8Array(size*size)
 const tex=new T.DataTexture(pixels,size,size,T.RedFormat)
 tex.name='Duesund · canopy cover'
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true

 material.userData.treeShade=(name,x,y,z,radius,height)=>{
  const edge=Math.max(Math.abs(x),Math.abs(z))
  if(y<0 || edge>=woodlandWidth*.5)return
  const u=x*scale+(size-1)*.5,v=z*scale+(size-1)*.5
  const r=Math.max(radius*1.75,1.25+.22*height)*scale
  const x0=Math.max(0,Math.ceil(u-r)),x1=Math.min(size-1,Math.floor(u+r))
  const z0=Math.max(0,Math.ceil(v-r)),z1=Math.min(size-1,Math.floor(v+r))
  const density=(name==='spruce'||name==='oak'?.94:.81)*
   T.MathUtils.smoothstep(woodlandWidth*.5-edge,16,230)
  const inv=1/(r*r)
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const d=((i-u)**2+(j-v)**2)*inv
   if(d>=1)continue
   const root=Math.max(0,1-13*d)
   const weight=density*(1-d)**2*(.65+.35*root*root)
   const k=j*size+i
   pixels[k]+=Math.round((255-pixels[k])*weight)
  }
 }
 material.userData.finishTreeShade=()=>{tex.needsUpdate=true}
 return tex
}
