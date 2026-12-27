import {flats} from './grunnevika.js'
import {landingHeight} from '../village/fensfjord.js'
import * as T from '../../../vendor/three/three.module.js'

// Signed centimetres in the local east/south tangent plane. Both field and
// visible geometry use the SW–NE cell diagonal of the original dive square.
function bytes(text,length){
 const raw=atob(text)
 if(raw.length!==length)throw Error('Invalid Duesund terrain data')
 const values=new Uint8Array(length)
 for(let i=0;i<length;i++)values[i]=raw.charCodeAt(i)
 return values
}

export function createField(data,site){
 const {xmin,zmin,step,cols,rows}=data, count=cols*rows
 const packed=new DataView(bytes(data.cm,count*2).buffer)
 const clearance=bytes(data.clearance,count)
 const values=new Float32Array(count)
 for(let k=0;k<count;k++){
  const x=xmin+k%cols*step,z=zmin+Math.floor(k/cols)*step
  const y=.01*packed.getInt16(2*k,true)
  values[k]=landingHeight(x,z,flats(x,z,y))
 }
 const bounds=data.bounds??[-180,-640,600,300]
 const maxI=cols-1,maxJ=rows-1
 const {floor,max,min,abs}=Math
 function height(x,z){
  if(abs(x)<=50&&abs(z)<=50&&site?.floor)return site.floor(x,z)
  const u=max(0,min(maxI,(x-xmin)/step)),v=max(0,min(maxJ,(z-zmin)/step))
  const i=min(maxI-1,floor(u)),j=min(maxJ-1,floor(v)),k=i+j*cols
  const a=u-i,b=v-j
  return a+b<=1 ? values[k]*(1-a-b)+a*values[k+1]+b*values[k+cols] :
   values[k+cols+1]*(a+b-1)+values[k+1]*(1-b)+values[k+cols]*(1-a)
 }
 function normal(x,z){
  return new T.Vector3(height(x-.24,z)-height(x+.24,z),.48,height(x,z-.24)-height(x,z+.24)).normalize()
 }
 const reserved=new Map()
 function reserve(x,z,r){
  for(let i=floor((x-r)/16);i<=floor((x+r)/16);i++)
   for(let j=floor((z-r)/16);j<=floor((z+r)/16);j++){
    const k=i+j*128
    if(!reserved.has(k))reserved.set(k,[])
    reserved.get(k).push({x,z,r})
   }
 }
 function isClear(x,z,r=1){
  if(x-r<bounds[0]||x+r>bounds[2]||z-r<bounds[1]||z+r>bounds[3]||
    max(abs(x),abs(z))<55+r||clearance[Math.round((x-xmin)/step)+cols*Math.round((z-zmin)/step)]<=1+r)return false
  for(let i=floor((x-r)/16);i<=floor((x+r)/16);i++)
   for(let j=floor((z-r)/16);j<=floor((z+r)/16);j++){
    const hits=reserved.get(i+j*128)
    if(hits)for(const a of hits)if((x-a.x)**2+(z-a.z)**2<(r+a.r)**2)return false
   }
  return true
 }
 for(const p of [[415,-512,14],[-80,-76,32],[86,-439,31],[56,-445,19],[337,153,47],[-27,-268,15],[146,-236,16]])reserve(...p)
 return {height,normal,bounds,isClear,reserve,grid:{values,xmin,zmin,step,cols,rows}}
}
