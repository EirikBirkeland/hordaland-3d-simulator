import {MathUtils,Vector3} from '../../../vendor/three/three.module.js'

const {smoothstep}=MathUtils

// Signed value noise in metres. Rotate the sampling axes away from the
// survey grid so the small ridges don't follow the mesh diagonals.
function sample(i,j){
 let h=Math.imul(i,0x1f123bb5)^Math.imul(j,0x5f356495)
 h=Math.imul(h^h>>>16,0x7feb352d)
 h=Math.imul(h^h>>>15,0x846ca68b)
 return (h^h>>>16)/2147483648
}
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z)
 const u=smoothstep(x-i,0,1),v=smoothstep(z-j,0,1)
 return (1-v)*((1-u)*sample(i,j)+u*sample(i+1,j))+
             v*((1-u)*sample(i,j+1)+u*sample(i+1,j+1))
}

function relief({xmin,zmin,cols,rows,step,dm}){
 const raw=atob(dm)
 if(raw.length!==2*cols*rows)throw Error('Invalid deep bathymetry length')
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 const packed=new DataView(bytes.buffer)
 const survey=k=>packed.getInt16(2*k,true)/10
 const values=new Float32Array(cols*rows)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,y=survey(k)
  values[k]=y
  if(!i||!j||i===cols-1||j===rows-1||y>=-2)continue

  // Artistic relief, measured against the unmodified slope. Soft sediment
  // gets at most 7 cm of undulation. Rock follows the shader's gneiss
  // strike and dip, with up to 35 cm more relief on exposed faces.
  const slope=Math.hypot(survey(k+1)-survey(k-1),survey(k+cols)-survey(k-cols))/(2*step)
  const rock=smoothstep(slope,.18,.85)
  const x=xmin+i*step,z=zmin+j*step
  const wash=noise(.09*x-.06*z,.08*x+.12*z)
  const chip=noise(.29*x+.14*z,.29*z-.14*x)
  const along=.45*x+.893*z,across=.405*x+.891*y-.204*z
  const fold=noise(.067*along,.2*across+.36*wash)
  values[k]=y+smoothstep(-y,2,8)*(.045*wash+.025*chip+rock*(.26*fold+.09*chip))
 }
 return values
}

export function deepField(data){
 const {xmin,zmin,step,cols,rows}=data
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<2||rows<2||
    !Number.isFinite(xmin)||!Number.isFinite(zmin)||!Number.isFinite(step)||step<=0)
  throw Error('Invalid deep bathymetry grid')
 const values=relief(data),maxI=cols-1,maxJ=rows-1
 const bounds=[xmin,zmin,xmin+maxI*step,zmin+maxJ*step]

 // Use the same SW–NE diagonal as the rendered bed on both sides of a cell.
 function height(x,z){
  const u=MathUtils.clamp((x-xmin)/step,0,maxI),v=MathUtils.clamp((z-zmin)/step,0,maxJ)
  const i=Math.min(maxI-1,Math.floor(u)),j=Math.min(maxJ-1,Math.floor(v)),k=j*cols+i
  const a=u-i,b=v-j
  return a+b<=1 ? values[k]*(1-a-b)+a*values[k+1]+b*values[k+cols] :
   values[k+cols+1]*(a+b-1)+(1-b)*values[k+1]+(1-a)*values[k+cols]
 }
 function normal(x,z){
  return new Vector3(height(x-.24,z)-height(x+.24,z),.48,height(x,z-.24)-height(x,z+.24)).normalize()
 }
 return {bounds,height,normal,grid:{xmin,zmin,cols,rows,step,values}}
}
