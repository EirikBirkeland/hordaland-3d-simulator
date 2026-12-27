import * as T from '../../vendor/three/three.module.js'
import {skinTiles} from './recipes.js'

// Four independent linear channels. Using deflated bytes keeps pigment below
// a zero alpha intact, and avoids browser colour-management conversions.
const data=new Map()
const textures=new Map()
async function load(tile){
 const path='public/skin/'+tile+'.bin'
 const element=globalThis.document?.getElementById('skin-'+tile)
 let input
 if(element){
  const encoded=element.textContent
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
  else {
   const s=atob(encoded)
   bytes=new Uint8Array(s.length)
   for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
  }
  input=new Blob([bytes]).stream()
  element.remove() // Release the encoded copy, keeping decoded pixels for both renderers.
 }else{
  const response=await fetch(path)
  if(!response.ok)throw Error('Missing '+path)
  input=response.body
 }
 const bytes=new Uint8Array(await new Response(input.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
 const side=Math.sqrt(bytes.length/4)
 if(![512,1024].includes(side))throw Error('Invalid '+path)
 data.set(tile,bytes)
}
let pending
export function loadSurfaces(progress){
 if(!pending){
  const queue=['bed_sand','bed_rock',...skinTiles()]
  const total=queue.length
  pending=Promise.all(Array.from({length:4},async()=>{
   while(queue.length){
    await load(queue.shift())
    progress?.(data.size,total)
   }
  }))
 }
 return pending
}
function linear(pixels,n,format){
 const map=new T.DataTexture(pixels,n,n,format)
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.anisotropy=4
 map.needsUpdate=true
 return map
}
export function maps(tile){
 if(textures.has(tile))return textures.get(tile)
 const raw=data.get(tile)
 if(!raw)return null
 const n=Math.sqrt(raw.length/4)
 const map=linear(raw,n,T.RGBAFormat)
 map.name=tile
 let normal
 if(!tile.startsWith('bed_')){
  // Tangential slopes stored separately, so the GPU can average them
  // across an anisotropic footprint without differentiating mip transitions.
  const gradient=new Uint8Array(2*n*n),mask=n-1
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x
   const ds=raw[4*(y*n+((x+1)&mask))+1]-raw[4*(y*n+((x-1)&mask))+1]
   const dt=raw[4*(((y+1)&mask)*n+x)+1]-raw[4*(((y-1)&mask)*n+x)+1]
   gradient[2*i]=Math.max(0,Math.min(255,128+2*ds))
   gradient[2*i+1]=Math.max(0,Math.min(255,128+2*dt))
  }
  normal=linear(gradient,n,T.RGFormat)
  normal.name=tile+' slope'
 }
 const pair={map,normal}
 textures.set(tile,pair)
 return pair
}
