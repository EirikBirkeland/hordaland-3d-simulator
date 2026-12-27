import {DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,Float32BufferAttribute} from '../../vendor/three/three.module.js'

// A single, non-repeating flank drawing for all four meshes. The collar of
// the lateral canal is the horizontal datum. Its curve is in the UV unwrap,
// so the light stripe follows the fish even on the 10-section distant hull.
const W=2048,H=640
const {min,max,abs,sin,acos,PI,floor}=Math
const clamp=x=>max(0,min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
let atlas

function draw(){
 let seed=170811
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const field=new Float32Array(256*256)
 for(let k=0;k<field.length;k++)field[k]=rand()-.5
 function noise(x,y){
  const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255
  const v=(j&255)<<8,w=((j+1)&255)<<8
  return mix(mix(field[v+a],field[v+b],x-i),mix(field[w+a],field[w+b],x-i),y-j)
 }

 // Pigment islands are rounder at the nape, oblique and elongated
 // below the canal, with fine peppering on the gill plate. Let adjacent
 // islands merge in places, leaving thin paths of unpigmented skin.
 const ink=new Float32Array(W*H)
 function island(cx,cy,rx,ry,shear,opacity){
  const y0=max(0,floor(cy-ry)),y1=min(H,cy+ry)
  for(let y=y0;y<y1;y++){
   const dy=(y-cy)/ry,x0=cx+shear*dy*rx
   for(let x=max(0,floor(x0-rx));x<min(W,x0+rx);x++){
    const dx=(x-x0)/rx,d=dx*dx+dy*dy
    const k=y*W+x
    if(d<1)ink[k]=max(ink[k],opacity*(1-d))
   }
  }
 }
 for(let y=-9;y<H*.81;){
  const v=y/H,elong=ramp(.19,.65,v)
  const pitch=mix(16,30,elong)
  for(let x=-19;x<W*.91;){
   const u=x/W,shoulder=ramp(.123,.315,u),tail=ramp(.56,.885,u)
   const step=(9+17*shoulder-10*tail)*(1.02-.19*elong)
   const cx=x+step*(rand()-.5)*.64,cy=y+pitch*(rand()-.5)*.71
   const rx=step*(.37+.305*rand()),ry=pitch*(.39+.29*rand())*(.71+.29*shoulder)
   const shear=(rand()-.5)*.91+.58*elong-.14
   const density=.61+.57*rand()
   if(rand()>.058){
    island(cx,cy,rx,ry,shear,density)
    if(rand()<.49)island(cx+rx*(rand()-.5),cy+ry*(rand()-.5)*1.6,.75*rx,.68*ry,shear,density*.93)
   }
   x+=step*(.76+.47*rand())
  }
  y+=pitch*(.89+.21*rand())
 }
 const bytes=new Uint8Array(W*H*4).fill(255)
 for(let y=0;y<H;y++){
  const v=(y+.5)/H
  const back=ramp(.46,.055,v)
  const belly=ramp(.465,.77,v)
  const shoulder=ramp(.19,.47,v)
  const flank=1-ramp(.51,.74,v)
  const red=mix(mix(198,62,back),247,belly)
  const green=mix(mix(177,69,back),243,belly)
  const blue=mix(mix(120,65,back),229,belly)
  for(let x=0;x<.929*W;x++){
   const u=(x+.5)/W,k=y*W+x,head=ramp(.263,.139,u)
   const n=noise(x*.049,y*.05),m=noise(y*.136,28+x*.13)
   const fine=rand()-.5,blush=noise(x*.013,19+y*.018)
   const dx=9*n+5*m+fine*1.7,dy=10*noise(37+y*.034,x*.032)+6*noise(x*.12,y*.12)+fine*2
   const d=ink[max(0,min(H-1,floor(y+dy)))*W+max(0,floor(x+dx))]
   const veil=(1-head*.42)*ramp(.002,.084,u)*ramp(.897,.824,u)
   const fleck=ramp(.18,.56,d+.27*m+.19*fine+.12*n+.125*back)
   const cover=ramp(.703,.531,v+.056*n+.118*blush+head*.072)
   const spot=veil*cover*fleck
   const halo=flank*veil*(1-fleck)*ramp(0,.21,d)*.32
   const gold=shoulder*flank*(10*blush+4*m+11*ramp(.43,.18,u))
   const cheek=head*ramp(.27,.55,v)
   const grain=(.38+.62*flank)*(24*fine+21*blush+13*n+9*m)
   const pigment=72-34*back+25*blush+14*n+8*fine
   const fade=ramp(.221,.253,u)*ramp(.874,.834,u)
   const dist=abs(y+.5-H*.40+.35*m+.52*n)
   const width=4.3+1.55*ramp(.282,.687,u)+.49*m
   const line=fade*ramp(width+1.5,width-1.7,dist)
   const lip=fade*ramp(width+5,width+.8,dist)*(1-line)
   const pore=x%15<3&&dist<1.55?27:0
   const glow=grain+halo*53+12*cheek-24*lip-38*head*ramp(.65,.28,v)
   const strength=spot*(.875+.095*blush)
   bytes[k*4]=clamp(mix(mix(red+glow+gold,pigment+grain*.41,strength),253-pore,line)/255)*255
   bytes[k*4+1]=clamp(mix(mix(green+glow,pigment-6+grain*.44,strength),248-pore,line)/255)*255
   bytes[k*4+2]=clamp(mix(mix(blue+glow-gold+cheek*21,pigment-23+grain*.41+12*back,strength),224-pore,line)/255)*255
  }
 }
 return bytes
}

// Both sides meet along the crown and keel. Keep the eye, fin rays,
// mouth and barbel on the neutral white margin of the atlas.
export function codUV(uv,u,t,lineT,side){
 const a=acos(max(-1,min(1,t))),l=acos(max(-.7,min(.7,lineT)))
 const v=a<l ? .4*a/l : .4+.6*(a-l)/(PI-l)
 uv.push(u+side*.013*sin(a)*sin(13*u+3*v)*ramp(.03,.24,u),v)
}
export function codMap(geometry,coords){
 const uv=new Float32Array(geometry.attributes.position.count*2).fill(1)
 uv.set(coords)
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
 // A shared source lets Three reuse one GPU upload while individual
 // guide and dive materials retain independent disposal lifetimes.
 if(!atlas){
  atlas=new DataTexture(draw(),W,H)
  atlas.name='Atlantic cod · flank and lateral canal'
  atlas.colorSpace=SRGBColorSpace
  atlas.magFilter=LinearFilter
  atlas.minFilter=LinearMipmapLinearFilter
  atlas.generateMipmaps=true
  atlas.anisotropy=4
 }
 return atlas.clone()
}
