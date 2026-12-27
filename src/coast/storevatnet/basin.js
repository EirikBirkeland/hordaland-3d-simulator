import {lakes} from '../highway/places/romarheim/lakes.js'

const {points,holes,y:level}=lakes[0]
const contours=[points,...holes]
const {floor,max,min,sin,cos,exp}=Math

function contains(ring,x,z){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
export function onIsland(x,z){
 return x>=16387&&x<=16481&&z>=-3695&&z<=-3501&&contains(holes[2],x,z)
}
function inside(x,z){
 return x>=15539&&x<=16968&&z>=-4162&&z<=-3130&&contains(points,x,z)&&
  !onIsland(x,z)&&!contains(holes[0],x,z)&&!contains(holes[1],x,z)
}

// The survey describes the shore, not the bottom. Shape a submerged shelf
// and two deeper hollows in the same triangles used for walking and diving.
export function shapeLake(x,y,z){
 if(y>=level||!inside(x,z))return y
 let d2=Infinity
 for(const ring of contours){
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[j],b=ring[i],u=b[0]-a[0],v=b[1]-a[1]
   const t=min(1,max(0,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)))
   d2=min(d2,(x-a[0]-u*t)**2+(z-a[1]-v*t)**2)
  }
 }
 const d=Math.sqrt(d2)
 if(d<5)return y
 const broad=exp(-(((x-16660)/275)**2+((z+3635)/330)**2))
 const arms=exp(-(((x-16180)/305)**2+((z+3560)/138)**2))
 const relief=1.24*sin(x*.029+z*.047)+.81*cos(z*.069-x*.014)+.41*sin(x*.114+z*.066)
 const depth=(18+15*broad+9*arms+relief)*(1-exp(-d*(.016+.0025*sin(z*.032))))
 const t=min(1,(d-5)/12)
 return y+(level-depth-y)*t*t*(3-2*t)
}

// An 8 m grid keeps the dense shoreline lookup local without duplicating
// the road network's regional elevation cache at this resolution.
export function basin({terrainGeometry,height:fallback}){
 const index=terrainGeometry.index.array,p=terrainGeometry.attributes.position.array
 const w=200,h=148,x0=15456,z0=-4240
 const cells=Array(w*h),islandFaces=[],bedFaces=[]
 for(let k=0;k<index.length;k+=3){
  const a=index[k]*3,ax=p[a],az=p[a+2]
  if(ax<x0-128||ax>x0+w*8+128||az<z0-128||az>z0+h*8+128)continue
  const b=index[k+1]*3,c=index[k+2]*3,bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2]
  const u0=max(0,floor((min(ax,bx,cx)-x0)/8)),u1=min(w-1,floor((max(ax,bx,cx)-x0)/8))
  const v0=max(0,floor((min(az,bz,cz)-z0)/8)),v1=min(h-1,floor((max(az,bz,cz)-z0)/8))
  for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++)(cells[v*w+u]??=[]).push(k)
  const x=(ax+bx+cx)/3,z=(az+bz+cz)/3
  if(onIsland(x,z))islandFaces.push(k)
  if(min(p[a+1],p[b+1],p[c+1])<level&&
   (inside(x,z)||inside(ax,az)||inside(bx,bz)||inside(cx,cz)))bedFaces.push(k)
 }
 function height(x,z){
  const i=floor((x-x0)/8),j=floor((z-z0)/8)
  const faces=i>=0&&j>=0&&i<w&&j<h&&cells[j*w+i]
  if(faces)for(const k of faces){
   const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3
   const dx=x-p[a],dz=z-p[a+2],bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2]
   const det=bx*cz-bz*cx
   if(!det)continue
   const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v
  }
  return fallback(x,z)
 }
 function depth(x,z){return inside(x,z)?max(0,level-height(x,z)):0}
 return {points,holes,level,inside,onIsland,terrainGeometry,islandFaces,bedFaces,height,bed:height,depth}
}
