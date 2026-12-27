import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const size=512,mask=size-1
const index=(x,y)=>(x&mask)+(y&mask)*size
const byte=v=>Math.max(0,Math.min(255,Math.round(255*v)))

// The two fields share a periodic lattice. Smooth the interpolation for
// turf and keep its angular changes of grade on the cliff faces.
function lattice(grid,width,smooth){
 return function(x,y,offset,w,h=w){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))*width,d=((j+1)&(h-1))*width
  const s=smooth?u*u*(3-2*u):u,t=smooth?v*v*(3-2*v):v
  return (1-t)*((1-s)*grid[(a+c)^offset]+s*grid[(b+c)^offset])+
         t*((1-s)*grid[(a+d)^offset]+s*grid[(b+d)^offset])
 }
}

// Project the same seed heads and low, bowed leaves as the 3D tussocks
// onto the soil between them. Each tuft has a dark centre and fans out
// into lighter tips, with a slight bias in the prevailing wind.
function blades(light,rand){
 for(let i=0;i<10500;i++){
  const u=rand()*size,v=rand()*size
  const length=3+rand()*7,straw=.08+rand()*.19
  for(let j=0;j<7;j++){
   const a=rand()*6.283
   const dx=.44+.76*Math.cos(a),dy=-.15+.75*Math.sin(a)
   const n=length*(.34+.88*rand()),tip=straw*(.4+.91*rand())
   for(let t=0;t<n;t++){
    const k=index(Math.floor(u+t*dx),Math.floor(v+t*dy))
    light[k]=light[k]*.68+(t/n-.38)*tip
   }
  }
 }
}

function pasture(){
 const rand=random(516739)
 const grid=Float32Array.from({length:size*size},()=>rand()*2-1)
 const field=lattice(grid,size,true)
 const light=new Float32Array(grid.length),height=new Float32Array(grid.length)
 const pixels=new Uint8Array(4*grid.length)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=index(x,y)
  const drift=field(u*4,v*4,9124,4)
  const twist=field(u*16,v*16,859,16)+.42*field(u*64,v*64,3217,64)
  const s=u+.033*drift+.014*twist,t=v-.048*drift+.009*twist
  const bank=field(8*s,8*t,1108,8)
  const moss=field(32*s,32*t,4516,32)
  const clump=field(64*u+twist,64*v,836,64)
  const tufts=field(128*u,128*v+.7*moss,7411,128)
  const leaf=field(256*u,256*v,1702,256)
  const soil=.64*bank+.55*moss+.42*clump+.32*tufts+.21*leaf
  // Alpha stays free of individual blades for sampling at hill scale.
  pixels[4*i+3]=byte(.5+.42*soil)
  light[i]=.13*moss+.16*clump+.12*tufts+.11*leaf+.105*grid[i]
  height[i]=3.4*bank+2.1*moss+1.66*clump+.85*tufts+.38*leaf
 }
 blades(light,rand)
 for(let i=0;i<light.length;i++)pixels[4*i]=byte(.49+light[i])
 return gradients(pixels,height,.27)
}

// The more nearly vertical fractures interrupt the tilted rock beds.
// Collect damp streaks and shadow in the V-shaped clefts. Fine chips
// break the edges of the slabs without blurring their larger planes.
function joints(){
 const rand=random(31469)
 const sample=lattice(Float32Array.from({length:65536},()=>rand()*2-1),256,false)
 const pixels=new Uint8Array(4*size*size),height=new Float32Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=index(x,y)
  const bend=sample(8*u,4*v,34,8,4)
  const drift=sample(32*u,16*v,720,32,16)
  const chip=sample(128*u,128*v,4925,128)
  const grit=.68*sample(256*u,256*v,4168,256)+.32*(rand()*2-1)
  const s=u+.036*bend+.008*drift+.0017*chip+.0004*grit,t=v+.05*bend-.021*drift-.009*chip
  const rib=sample(16*s,8*t,3186,16,8)
  const slot=sample(32*s,16*t,5917,32,16)
  const chisel=sample(64*s,32*t,1037,64,32)
  const shaft=Math.abs(rib+.52*slot+.32*chisel)
  const ledge=Math.abs(chisel-.43*chip)
  const cleft=Math.max(0,1-7*shaft)
  pixels[4*i]=byte(.455+.18*shaft+.14*ledge-.18*cleft+.16*chip+.18*grit)
  pixels[4*i+3]=byte(.5+.43*rib+.24*slot+.19*chisel+.23*chip)
  height[i]=11*shaft+2*ledge+.43*chip+.38*grit-1.43*cleft
 }
 return gradients(pixels,height,.19)
}

function gradients(pixels,height,scale){
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=index(x,y)
  pixels[4*i+1]=byte(.5+scale*(height[index(x-1,y)]-height[index(x+1,y)]))
  pixels[4*i+2]=byte(.5+scale*(height[index(x,y-1)]-height[index(x,y+1)]))
 }
 return pixels
}

function texture(name,pixels,anisotropy){
 const tex=new T.DataTexture(pixels,size,size,T.RGBAFormat)
 tex.name='Duesund · '+name
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.anisotropy=anisotropy
 tex.needsUpdate=true
 return tex
}

let grass,rock
export const meadow=()=>texture('meadow turf',grass??=pasture(),4)
export const cliffFace=()=>texture('fracture planes',rock??=joints(),2)
