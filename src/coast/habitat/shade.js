import * as T from '../../../vendor/three/three.module.js'

// Rasterise each rock once into vertical columns. A lower face enters
// solid stone and an upper face leaves it. Adding crossings before the
// vertical sweep preserves pockets of water between overlapping ledges.
function crossings(g,grid,ox,oy,oz,scale,nx,ny){
 const position=g.attributes.position.array,ix=g.index.array
 const v=new Float32Array(position.length)
 for(let i=0;i<v.length;i+=3){
  v[i]=(position[i]-ox)*scale
  v[i+1]=(position[i+1]-oy)*scale
  v[i+2]=(position[i+2]-oz)*scale
 }
 for(let i=0;i<ix.length;i+=3){
  const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
  const x=v[a],y=v[a+1],z=v[a+2]
  const bx=v[b]-x,bz=v[b+2]-z,cx=v[c]-x,cz=v[c+2]-z
  const det=bx*cz-bz*cx
  if(det===0)continue
  // Half-open edges assign a shared column to just one triangle.
  const sign=det>0?1:-1
  const edgeB=sign*cz>0||(cz===0&&sign*cx<0)
  const edgeC=sign*bz<0||(bz===0&&sign*bx>0)
  const edgeA=sign*(bz-cz)>0||(bz===cz&&sign*(bx-cx)<0)
  const xmin=Math.ceil(Math.min(x,v[b],v[c])),xmax=Math.max(x,v[b],v[c])
  const zmin=Math.ceil(Math.min(z,v[b+2],v[c+2])),zmax=Math.max(z,v[b+2],v[c+2])
  for(let k=zmin;k<=zmax;k++)for(let j=xmin;j<=xmax;j++){
   const u=(j-x)*cz-(k-z)*cx,w=(k-z)*bx-(j-x)*bz,t=det-u-w
   if(sign*u<0||sign*w<0||sign*t<0||(!u&&!edgeB)||(!w&&!edgeC)||(!t&&!edgeA))continue
   const h=Math.ceil(y+(u*(v[b+1]-y)+w*(v[c+1]-y))/det)
   grid[(k*nx+j)*ny+h]+=sign
  }
 }
}

// Sample the outward hemisphere. Give the water above the diver more
// weight, and let distant occluders return some of the scattered light.
function probes(){
 const rays=[]
 // Opposite pairs on a golden-angle spiral give every normal 12 probes.
 for(let i=0;i<12;i++){
  const y=(i+.5)/12,r=Math.sqrt(1-y*y),theta=i*2.39996323
  const x=r*Math.cos(theta),z=r*Math.sin(theta)
  rays.push({x,y,z,light:1+.72*y},{x:-x,y:-y,z:-z,light:1-.72*y})
 }
 return rays
}

export function shade(geometries,floor){
 if(!geometries.length)return
 const bounds=new T.Box3()
 for(const g of geometries){
  if(!g.boundingBox)g.computeBoundingBox()
  bounds.union(g.boundingBox)
 }
 // Grid centres in world metres. Limit the temporary volume even on a
 // particularly tall cliff. Nothing in this grid is needed at frame time.
 const span=bounds.getSize(new T.Vector3())
 const scale=Math.min(4,144/Math.max(span.x,span.y,span.z))
 const {x:ox,y:oy,z:oz}=bounds.min.addScalar(-1.5)
 const nx=Math.ceil((span.x+3)*scale)+1
 const ny=Math.ceil((span.y+3)*scale)+1
 const nz=Math.ceil((span.z+3)*scale)+1
 const grid=new Int8Array(nx*ny*nz)
 for(const g of geometries)crossings(g,grid,ox,oy,oz,scale,nx,ny)
 for(let k=0;k<nz;k++)for(let j=0;j<nx;j++){
  const bottom=(floor(ox+j/scale,oz+k/scale)-oy)*scale
  const row=(k*nx+j)*ny
  let depth=0
  for(let i=0;i<ny;i++){
   depth+=grid[row+i]
   grid[row+i]=depth>0||i<bottom?1:0
  }
 }

 const rays=probes()
 const ranges=[.22,.45,.82,1.32,2,2.8,3.75,4.9,6.3].map(m=>m*scale)
 const weights=[1,.96,.9,.84,.77,.67,.56,.43,.28]
 function indirect(x,y,z,a,b,c){
  const height=y-floor(x,z)
  if(height<-.25)return .28
  // Bias by just over half a cell diagonal so even a grazing probe
  // cannot round back inside the same planar face.
  x=(x-ox)*scale+.5+.88*a
  y=(y-oy)*scale+.5+.88*b
  z=(z-oz)*scale+.5+.88*c
  // Most buried vertices lie inside a neighbouring block.
  if(grid[(Math.floor(z)*nx+Math.floor(x))*ny+Math.floor(y)])return .28
  let blocked=0,total=0
  for(const r of rays){
   const cosine=a*r.x+b*r.y+c*r.z
   if(cosine<=0)continue
   const w=cosine*r.light
   total+=w
   for(let q=0;q<ranges.length;q++){
    const d=ranges[q]
    const i=Math.floor(x+d*r.x),j=Math.floor(y+d*r.y),k=Math.floor(z+d*r.z)
    if(i<0||i>=nx||j<0||j>=ny||k<0||k>=nz)break
    if(grid[(k*nx+i)*ny+j]){
     blocked+=w*weights[q]
     break
    }
   }
  }
  // Contact with sediment is finer than the grid. Fade continuously
  // into the shadow already present on the seabed between the blocks.
  const contact=Math.min(1,(height+.25)/.66)
  return total ? .28+.72*(1-blocked/total)*contact*(2-contact) : 1
 }

 for(const g of geometries){
  const {position,normal,color}=g.attributes
  const p=position.array,n=normal.array,rgb=color.array
  const ao=g.userData.ao=new Float32Array(position.count)
  for(let i=0;i<ao.length;i++){
   const k=3*i
   const light=indirect(p[k],p[k+1],p[k+2],n[k],n[k+1],n[k+2])
   ao[i]=light
   rgb[k]*=light
   rgb[k+1]*=light
   rgb[k+2]*=light
  }
  color.needsUpdate=true
 }
}
