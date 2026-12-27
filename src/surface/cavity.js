import {BufferAttribute} from '../../vendor/three/three.module.js'

const {min,max,sqrt,ceil,cbrt,round}=Math
const coarseRatio=.29

// Deposit triangle area into a small volume in rest coordinates. All
// pieces of the mesh share it, so an overhang can shade a separate piece
// underneath it, even deep inside the mouth or between the claw teeth.
function volume(p,n,t,shade,patch,lo,span,scale,weight){
 const width=ceil(span[0]*scale)+9,slab=width*(ceil(span[1]*scale)+9)
 const grid=new Float32Array(slab*(ceil(span[2]*scale)+9))
 // Put the centre on a grid point, giving both flanks the same kernel.
 const [x0,y0,z0]=span.map((s,i)=>lo[i]+(s*scale/2-round(s*scale/2))/scale)

 // Use the same quadratic B-spline to deposit and read. Its wider support
 // avoids rings where a curved surface crosses successive voxel layers.
 function density(x,y,z,area){
  // Padding makes all coordinates positive, including the normal offset.
  const i=x+.5|0,j=y+.5|0,k=z+.5|0
  x-=i;y-=j;z-=k
  const xL=.5*(.5-x)*(.5-x),xM=.75-x*x,xR=1-xL-xM
  const yL=.5*(.5-y)*(.5-y),yM=.75-y*y,yR=1-yL-yM
  const zL=.5*(.5-z)*(.5-z),zM=.75-z*z,zR=1-zL-zM
  let index=i-1+width*(j-1)+slab*(k-1),sum=0
  for(let layer=0;layer<3;layer++,index+=slab){
   const a=index,b=a+width,c=b+width,depth=layer===0?zL:layer===1?zM:zR
   if(area){
    const amount=depth*area,front=amount*yL,mid=amount*yM,back=amount*yR
    grid[a]+=front*xL;grid[a+1]+=front*xM;grid[a+2]+=front*xR
    grid[b]+=mid*xL;grid[b+1]+=mid*xM;grid[b+2]+=mid*xR
    grid[c]+=back*xL;grid[c+1]+=back*xM;grid[c+2]+=back*xR
   }else{
    const front=grid[a]*xL+grid[a+1]*xM+grid[a+2]*xR
    const mid=grid[b]*xL+grid[b+1]*xM+grid[b+2]*xR
    const back=grid[c]*xL+grid[c+1]*xM+grid[c+2]*xR
    sum+=depth*(front*yL+mid*yM+back*yR)
   }
  }
  return sum
 }

 if(t){
  // Visit each face once. The vectors to the three opposite edge
  // midpoints (doubled) also give us relief below the voxel scale.
  const toArea=.5*scale*scale
  for(let k=0;k<t.length;k+=3){
   const i=t[k]*3,j=t[k+1]*3,l=t[k+2]*3
   const x=p[i],y=p[i+1],z=p[i+2]
   const ux=p[j]-x,uy=p[j+1]-y,uz=p[j+2]-z
   const vx=p[l]-x,vy=p[l+1]-y,vz=p[l+2]-z
   const a=uy*vz-uz*vy,b=uz*vx-ux*vz,c=ux*vy-uy*vx
   const twiceArea=sqrt(a*a+b*b+c*c),area=twiceArea*toArea
   if(!(area>0))continue
   const share=area/3
   patch[t[k]]+=share;patch[t[k+1]]+=share;patch[t[k+2]]+=share
   shade[t[k]]+=fold(n,i,ux+vx,uy+vy,uz+vz,twiceArea)
   shade[t[k+1]]+=fold(n,j,vx-2*ux,vy-2*uy,vz-2*uz,twiceArea)
   shade[t[k+2]]+=fold(n,l,ux-2*vx,uy-2*vy,uz-2*vz,twiceArea)
   const X=4+(x-x0)*scale,Y=4+(y-y0)*scale,Z=4+(z-z0)*scale
   const cx=X+(ux+vx)*scale/3,cy=Y+(uy+vy)*scale/3,cz=Z+(uz+vz)*scale/3
   // Three symmetric quadrature points avoid dark centroid spots on
   // large facets. Cap each sample on unusually coarse or stretched fins.
   if(area>1.25){
    const q=min(1.5,share),r=.5*scale
    const ax=(cx+X)*.5,ay=(cy+Y)*.5,az=(cz+Z)*.5
    density(ax,ay,az,q)
    density(ax+r*ux,ay+r*uy,az+r*uz,q)
    density(ax+r*vx,ay+r*vy,az+r*vz,q)
   }else density(cx,cy,cz,area)
  }
 }else{
  // The broader kernel can combine all incident area at a vertex. This
  // avoids a second pass over the triangles and deposits fewer samples.
  for(let i=0,j=0;i<p.length;i+=3,j++){
   const area=min(1.5,patch[j]*coarseRatio*coarseRatio)
   if(area>0)density(4+(p[i]-x0)*scale,4+(p[i+1]-y0)*scale,4+(p[i+2]-z0)*scale,area)
  }
 }
 const offset=1.56
 for(let i=0,j=0;i<p.length;i+=3,j++){
  const x=4+(p[i]-x0)*scale,y=4+(p[i+1]-y0)*scale,z=4+(p[i+2]-z0)*scale
  const nx=n[i],ny=n[i+1],nz=n[i+2]
  // Discount the surface itself, including flush layers of scales.
  const here=density(x,y,z,0)
  const ahead=density(x+offset*nx,y+offset*ny,z+offset*nz,0)
  shade[j]+=weight*max(0,ahead-.118*here)
 }
}

// Approximate the elevation of each incident facet above the tangent plane.
// Only folds facing inward shadow a vertex. Scale by the angle of the wedge
// and square the sine of its elevation for a diffuse cosine response.
function fold(n,i,dx,dy,dz,twiceArea){
 const h=n[i]*dx+n[i+1]*dy+n[i+2]*dz
 if(h<=0)return 0
 const d2=dx*dx+dy*dy+dz*dz
 return .6*twiceArea*h*h/((twiceArea+d2)*d2)
}

// Bake once per geometry. The only retained storage is one byte per vertex.
export function cavity(mesh){
 const g=mesh?.geometry,position=g?.attributes?.position,normal=g?.attributes?.normal
 const p=position?.array,n=normal?.array,t=g?.index?.array,count=position?.count||0
 const out=new Uint8Array(count).fill(255),attr=new BufferAttribute(out,1,true)
 if(!t?.length||t.length%3||count<100||count>1e6||position?.itemSize!==3||
    normal?.itemSize!==3||position.normalized||normal.normalized||
    p?.length!==3*count||n?.length!==3*count)return attr

 let x0=Infinity,y0=x0,z0=x0,x1=-x0,y1=x1,z1=x1
 for(let i=0;i<p.length;i+=3){
  x0=min(x0,p[i]);x1=max(x1,p[i])
  y0=min(y0,p[i+1]);y1=max(y1,p[i+1])
  z0=min(z0,p[i+2]);z1=max(z1,p[i+2])
 }
 const lo=[x0,y0,z0],span=[x1-x0,y1-y0,z1-z0],length=max(...span)
 if(!(length>0&&Number.isFinite(length)))return attr
 const shade=new Float32Array(count)
 // Bound the volume for round bodies. Also limit projected area for
 // thin fins where the volume tends to zero and samples spread apart.
 const cells=min(2.1e6,24*count)
 const [dx,dy,dz]=span,face=max(dx*dy,dy*dz,dz*dx)
 const scale=min(360/length,cbrt(cells/(dx*dy*dz)),sqrt(4*count/face))
 const patch=new Float32Array(count)
 volume(p,n,t,shade,patch,lo,span,scale,.96)
 volume(p,n,null,shade,patch,lo,span,scale*coarseRatio,.78)

 // Leave room for interpolation error along a flat or exposed edge.
 for(let i=0;i<count;i++){
  const j=3*i,amount=shade[i]-.004
  if(amount>0&&n[j]*n[j]+n[j+1]*n[j+1]+n[j+2]*n[j+2]>.5)
   out[i]=round(128+127/(1+1.9*amount))
 }
 return attr
}
