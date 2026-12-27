import * as T from '../../../vendor/three/three.module.js'

// An orthographic coverage atlas for the seabed underneath the new rocks.
// Only rasterize parts standing proud of the actual local bed. Each tile
// has a 4 m empty border so the soft penumbra never reaches the next one.
const pixels=160,width=40,scale=pixels/width
const {min,max,floor,ceil,abs}=Math
function project(site,bed,data,offset){
 const {position:p}=site.outcrop.geometry.attributes
 const ix=site.outcrop.geometry.index.array
 const x0=site.x-width*.5+.5/scale,z0=site.z-width*.5+.5/scale
 const base=new Float32Array(pixels*pixels)
 for(let z=0,i=0;z<pixels;z++)for(let x=0;x<pixels;x++)base[i++]=bed(x0+x/scale,z0+z/scale)
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const ax=(p.getX(a)-x0)*scale,az=(p.getZ(a)-z0)*scale
  const bx=(p.getX(b)-x0)*scale,bz=(p.getZ(b)-z0)*scale
  const cx=(p.getX(c)-x0)*scale,cz=(p.getZ(c)-z0)*scale
  const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az
  const det=ux*vz-uz*vx
  if(abs(det)<1e-6)continue
  const left=ceil(min(ax,bx,cx)),right=floor(max(ax,bx,cx))
  const north=ceil(min(az,bz,cz)),south=floor(max(az,bz,cz))
  for(let z=north;z<=south;z++)for(let x=left;x<=right;x++){
   const j=x+z*pixels
   if(data[offset+j])continue
   const u=((x-ax)*vz-(z-az)*vx)/det,v=((z-az)*ux-(x-ax)*uz)/det
   if(u<0||v<0||u+v>1)continue
   const h=(1-u-v)*p.getY(a)+u*p.getY(b)+v*p.getY(c)
   if(h>=base[j])data[offset+j]=255
  }
 }
}

export function footprints(terrain,sites){
 const m=terrain.seabedMaterial
 if(!m?.isShaderMaterial)return
 const data=new Uint8Array(pixels*pixels*sites.length)
 const centers=sites.map((site,i)=>{
  project(site,terrain.height,data,i*pixels*pixels)
  return new T.Vector2(site.x,site.z)
 })
 const atlas=new T.DataTexture(data,pixels,pixels*sites.length,T.RedFormat)
 atlas.name='Duesund · overhang shadows'
 atlas.generateMipmaps=true
 atlas.magFilter=T.LinearFilter
 atlas.minFilter=T.LinearMipmapLinearFilter
 atlas.needsUpdate=true
 m.uniforms.overhangs={value:atlas}
 m.uniforms.outcropCentres={value:centers}
 m.fragmentShader=m.fragmentShader
  .replace('void main(){',`
   uniform sampler2D overhangs;
   uniform vec2 outcropCentres[${sites.length}];
   void main(){`)
  .replace('vec2 patchUV=',`
   for(int i=0;i<${sites.length};i++){
    vec2 tile=(P.xz-outcropCentres[i])/${width}.;
    if(max(abs(tile.x),abs(tile.y))<.5){
     vec2 where=(tile+vec2(.5,float(i)+.5))/vec2(1.,${sites.length}.);
     float shade=.48*textureLod(overhangs,where,1.1).r+.52*textureLod(overhangs,where,3.).r;
     // Preserve the diver's torch as a local source beneath the vault.
     ao*=1.-shade*(.79-.32*min(1.,lampAt(dot(d,gaze),distanceM)));
     break;
    }
   }
   vec2 patchUV=`)
 return ()=>atlas.dispose()
}
