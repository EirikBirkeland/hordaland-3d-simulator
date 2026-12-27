import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

// Each layer has its own mip chain so a tree only a few pixels across
// cannot pick up another silhouette. Red holds occlusion, GB the two
// components of the bough normal. Black outside the cutout lets the GPU
// weight these by coverage as it averages the finer sprays.
export function crowns(){
 const size=192,layers=24,data=new Uint8ClampedArray(size*size*4*layers)
 const {sin,cos,max,min,floor,ceil,abs}=Math
 const r=random(418920)
 let layer
 function tuft(x,y,w,h,light,nx,ny,bark=false){
  const left=max(0,ceil(x-w)),right=min(size-1,floor(x+w))
  const low=max(0,ceil(y-h)),high=min(size-1,floor(y+h))
  for(let j=low;j<=high;j++){
   const v=(j-y)/h
   for(let i=left;i<=right;i++){
    const u=(i-x)/w,t=u*u+v*v
    if(t>1||(!bark&&t>.32&&r()<.8*t*t))continue
    const k=((layer*size+j)*size+i)*4
    data[k]=116*light*(.81+.36*r()+.22*v-.1*t)
    data[k+1]=bark?0:max(15,128+104*nx+43*u)
    data[k+2]=128+102*ny+57*v
    data[k+3]=255
   }
  }
 }
 function limb(x,y,X,Y,w,light){
  const steps=ceil(max(abs(X-x),abs(Y-y)))
  for(let i=0;i<steps;i++){
   const t=i/steps,d=max(.74,w*(1-.7*t))
   tuft(x+t*(X-x),y+t*(Y-y),d,d,light,0,.4,true)
  }
 }

 // Successive whorls of descending boughs. Thin, upright ends on the
 // leading shoot become long hanging sprays down by the forest floor.
 function spruce(x,y,w,h){
  const lean=(r()-.5)*w*.13,phase=r()*6.28
  const axis=t=>x+lean*t*t
  limb(x,y,axis(.95),y+.95*h,.021*w,.53)
  limb(axis(.95),y+.95*h,axis(1),y+h,1.1,.63)
  for(let i=0;i<15;i++){
   const t=.22+i*.051
   const span=.49*w*(1-t)**.91
   for(let j=0;j<6;j++){
    const a=phase+i*2.4+(j+r()*.6)*1.047
    const d=span*(.62+.47*r()),reach=cos(a)*d
    const level=y+h*(t+.033*r()),droop=h*(.135-.13*t)*(.55+.72*r())
    const light=(.61+.64*t)*(.74+.47*r())
    limb(axis(t),level,axis(t)+reach,level-droop,.009*w,.45)
    for(let s=0;s<11;s++){
     const f=s*.1
     const X=axis(t)+reach*f,Y=level-droop*f+.024*h*f**5
     const depth=(.42+.72*r())*(1-.6*f)
     const width=w*(.044-.032*t)*(1+r()*.38)
     tuft(X,Y,width,h*.041*depth,light*(.59+.52*f),cos(a)*f,.39)
     tuft(X+(r()-.5)*width*2,Y-h*.034*depth,width*.56,h*.037*depth,
          light*(.48+.34*f),cos(a)*f,.12)
     tuft(X+.008*w*cos(a),Y+h*.028*depth,width*.62,h*.022*depth,
          light*(.95+.45*f),cos(a)*f,.73)
    }
   }
  }
  tuft(axis(1),y+.981*h,1.7,.025*h,1.32,.12,.77)
 }

 // A birch has long pendant clusters on a pale fork. On a Scots pine
 // the open trunk lifts flattened fans of needles clear of the ground.
 function crown(x,y,w,h,pine){
  const drift=(r()-.5)*.19*w,phase=r()*6.28
  const base=pine?.39:.25
  const bark=pine?.72:1.27
  const axis=t=>x+t*drift
  limb(x,y,axis(.89),y+h*.89,w*.019,bark)
  const branches=pine?15:23,clusters=[]
  for(let i=0;i<branches;i++){
   const t=i/(branches-1),a=phase+i*2.4
   const f=base+.074+((pine?.831:.79)-base)*t+.046*r()
   const off=cos(a)*(.61+.39*r())*(1-.86*t**4)
   const X=axis(f)+w*.323*off,Y=y+h*f
   const W=w*(pine?.169:.14)*(.67+.46*r()),H=h*(pine?.081:.112)*(.69+.53*r())
   const light=(.64+.61*t)*(.75+.45*r())
   const knee=axis(f)+.55*(X-axis(f))
   limb(axis(f-.17),Y-.17*h,knee,Y-.072*h,.008*w,bark)
   limb(knee,Y-.072*h,X,Y,.006*w,bark)
   clusters.push({X,Y,W,H,light,off})
  }
  for(const {X,Y,W,H,light,off} of clusters){
   tuft(X,Y,W*.83,H*.81,light*.7,off*.71,.3)
   for(let k=0;k<33;k++){
    const angle=2.4*k,d=.83*r()**.5
    const u=cos(angle)*d,v=sin(angle)*d,s=.67+.58*r()
    const nx=.54*off+.47*u,ny=.39+.62*v
    tuft(X+u*W,Y+v*H,W*.36*s,H*.32*s,light*(1+.49*v+.43*(r()-.5)),nx,ny)
    if(!pine&&k%2)tuft(X+u*W,Y+(v-.32)*H,W*.12,H*.38,light*.71,nx,ny-.42)
   }
  }
 }

 // Twelve individual trees and twelve small clumps. At several
 // kilometres only the staggered tops of neighbouring trees resolve.
 for(layer=0;layer<layers;layer++){
  const group=layer>=12,type=floor(layer/4)%3
  const count=group?5:1
  for(let i=0;i<count;i++){
   const x=group?(i===4?.5:.133+.236*i+.024*r()):.5
   const w=group?.29+.078*r():.873
   const h=group&&i!==4?.49+.39*r():.95
   if(!type)spruce(x*size,0,w*size,h*size)
   else crown(x*size,0,w*size,h*size,type===2)
  }
 }
 const texture=new T.DataArrayTexture(new Uint8Array(data.buffer),size,size,layers)
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true
 texture.needsUpdate=true
 return texture
}
