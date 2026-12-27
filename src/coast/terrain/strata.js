import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const size=512, mask=size-1
const sat=x=>Math.max(0,Math.min(1,x))
const byte=x=>Math.round(255*sat(x))

// Broken joints of varying length. Wrap each stamp, so a split reaching
// an edge continues on the opposite side with the same width and depth.
function fractures(rand){
 const cut=new Float32Array(size*size)
 for(let i=0;i<43;i++){
  const angle=(i%3===0?.23:1.92)+.7*(rand()-.5)
  const length=17+145*rand()**2
  const depth=.29+.71*rand()
  let x=size*rand(),y=size*rand(),slope=0
  for(let d=0;d<length;d+=.7){
   if(d%7<.7)slope=.67*slope+.47*(rand()-.5)
   x+=.7*Math.cos(angle+slope)+.39*(rand()-.5)
   y+=.7*Math.sin(angle+slope)+.39*(rand()-.5)
   const fade=Math.min(1,d*.085,(length-d)*.072)
   const width=1.1+depth*fade*(.8+.91*rand())
   const ix=Math.floor(x+.5),iy=Math.floor(y+.5)
   for(let v=iy-2;v<=iy+2;v++)for(let u=ix-2;u<=ix+2;u++){
    const f=1-((x-u)**2+(y-v)**2)/(width*width)
    if(f>0){
     const k=(v&mask)*size+(u&mask)
     cut[k]=Math.max(cut[k],depth*fade*f*f*f)
    }
   }
  }
 }
 return cut
}

function lattice(rand){
 const grid=new Float32Array(256*256)
 for(let i=0;i<grid.length;i++)grid[i]=2*rand()-1
 // Periodic lattice with independent, power-of-two spacing along each axis.
 return function noise(x,y,w,h,seed){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  const a=(i&(w-1)),b=(i+1)&(w-1)
  const c=(j&(h-1))<<8,d=((j+1)&(h-1))<<8
  const s=u*u*(3-2*u),t=v*v*(3-2*v)
  return (1-t)*((1-s)*grid[(a+c)^seed]+s*grid[(b+c)^seed])+
           t*((1-s)*grid[(a+d)^seed]+s*grid[(b+d)^seed])
 }
}

function bake(){
 const rand=random(40603),noise=lattice(rand)
 const cut=fractures(rand),relief=new Float32Array(size*size)
 const data=new Uint8Array(4*size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,u=x/size,v=y/size
  const grain=rand()*2-1, grit=noise(u*256,v*256,256,256,991)
  const chip=noise(u*64,v*64,64,64,2764)
  const fold=noise(u*4,v*4,4,4,342)+.21*noise(u*16,v*8,16,8,7439)
  // Stretch dark mica wisps around pale, harder lenses. The layers thin
  // on a tight bend and split into flecks where the rock is weathered.
  const t=v+.039*fold+.0018*chip+.0009*grit
  const lens=noise(u*8,t*32,8,32,6157)
  const thread=noise(u*16,t*128,16,128,4253)
  const wisps=noise(u*64,t*256,64,256,9518)
  const bands=.84*lens+.72*thread+.58*wisps
  const quartz=sat((bands+.43*grit-.73)*1.9)
  const pit=sat((-grit-.61*grain-.8)*1.8)
  const stain=.74*noise(u*8,v*8,8,8,1558)+.43*noise(u*32,v*32,32,32,1201)
  const mineral=stain+.27*chip+.15*grit+.1*grain+.12*bands
  const rim=sat(1-12*Math.abs(mineral+.52))
  const joint=cut[i]
  data[i*4]=byte(.489+.114*bands+.169*quartz+.086*grain+.057*grit+.062*chip
                  -.36*joint-.122*pit+.081*rim)
  data[i*4+3]=byte(.52+.44*mineral-.19*joint)
  relief[i]=2.7*fold+1.15*chip+.62*bands+.31*quartz+.26*grain
           +.24*grit-.3*pit-1.24*joint+.14*rim
 }
 return slopes(data,relief)
}

// Metre-scale split faces above the tide. A dark parting trails each
// resistant lip. Cutting across the fold exposes short, steeper joints.
function weathering(){
 const rand=random(191402),noise=lattice(rand),cut=fractures(rand)
 const data=new Uint8Array(4*size*size),relief=new Float32Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,u=x/size,v=y/size
  const chip=noise(u*64,v*64,64,64,1023),grit=noise(u*256,v*256,256,256,647)
  const bend=noise(u*4,v*4,4,4,9371)+.22*noise(u*16,v*8,16,8,2311)
  const t=v+.026*bend+.0023*chip+.0007*grit
  const slab=noise(u*8,t*32,8,32,5537)
  const vein=noise(u*16,t*64,16,64,1315)
  const seam=slab+.32*vein+.06*grit
  const lip=sat((seam-.34)*2.7),split=sat((-seam-.43)*3.6)
  const joint=cut[i]*(.7+.3*chip)
  const blotch=.68*noise(u*8,v*8,8,8,8183)+.5*noise(u*16,v*16,16,16,2774)
             +.32*noise(u*32,v*32,32,32,906)+.21*chip+.11*grit
  data[i*4]=byte(.5+.13*slab+.08*vein+.08*lip-.17*split-.42*joint+.07*chip+.05*grit)
  data[i*4+3]=byte(.5+.46*blotch+.08*split)
  relief[i]=3.6*bend+1.28*slab+.87*lip-1.1*split+.44*vein+.46*chip-1.85*joint
 }
 return slopes(data,relief)
}

function slopes(data,relief){
 // Negative central differences are the two tangent normal components.
 // Mip filtering then averages physical slopes even at grazing incidence.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=4*(y*size+x)
  data[k+1]=byte(.5+.25*(relief[y*size+((x-1)&mask)]-relief[y*size+((x+1)&mask)]))
  data[k+2]=byte(.5+.25*(relief[((y-1)&mask)*size+x]-relief[((y+1)&mask)*size+x]))
 }
 return data
}

// At a 3.6 m period each pixel spans about 7 mm. R is luminance, GB the
// two slopes and A the green to ochre tint. All four use .5 as neutral.
// Reuse the CPU tile on return visits. The material owns the GPU object.
let pixels,weathered
export function strata(){
 return texture(pixels??=bake(),'Duesund · coastal gneiss')
}
export function rockFaces(){
 return texture(weathered??=weathering(),'Duesund · weathered faces')
}
function texture(data,name){
 const map=new T.DataTexture(data,size,size,T.RGBAFormat)
 map.name=name
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=2
 map.needsUpdate=true
 return map
}
