import {retireRim} from '../highway/places/austfjord/terrain.js'
import * as T from '../../../vendor/three/three.module.js'
import {getJSON,random} from '../../sites.js'
import {approachTerrain} from '../highway/places/masfjordnes/land.js'
import {roadTerrain,pasture} from '../highway/places/masfjordnes/corridor.js'
import {pigment} from './palette.js'

const {min,max,sqrt,floor,abs}=Math,{smoothstep:smooth}=T.MathUtils

const rand=random(19712),lattice=Float32Array.from({length:65536},()=>2*rand()-1)
export function patch(x,z){
 const i=floor(x),j=floor(z)
 const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8
 const u=x-i,v=z-j,s=u*u*(3-2*u),t=v*v*(3-2*v)
 return (1-t)*((1-s)*lattice[a+c]+s*lattice[b+c])+
           t*((1-s)*lattice[a+d]+s*lattice[b+d])
}

// Shared with the distant tree stands. Sheltered gullies carry timber
// farther uphill. On the shoulders, the canopy gives way to heath.
export function forestCover(x,y,z,ny){
 if(y<1||y>630||ny<.38)return 0
 const stand=patch(.0052*x+.003*z,.0052*z-.003*x+.004*y)
 const soil=patch(.013*x-.021*z+.55*stand,.021*x+.013*z+.017*y)
 const scrub=patch(.071*x+.024*z,.071*z-.024*x)
 const shelter=.61*stand+.49*soil+.3*scrub
 return smooth(y,1,9)*smooth(ny+.17*shelter,.63,.86)*
        smooth(460-y+88*shelter,-46,80)*smooth(shelter,-.68,-.09)
}

// Estimate the sky cut off by the surrounding banks. Looking at opposing
// slopes cancels out the tilt of a plane. Probe across two baselines to
// darken both local clefts and the bottom of broad glacial valleys.
function skyAccess(field,rings,position,seam){
 const {xmin,zmin,cols,rows,step}=field.grid
 const w=(cols-1)*step*.5,h=(rows-1)*step*.5
 const cx=xmin+w,cz=zmin+h
 const last=rings.at(-1)[0]
 const row=new Uint16Array(last+1),start=[]
 let k=seam
 for(let i=0;i<rings.length;i++){
  start.push(k)
  k+=rings[i][1]*4
  row.fill(i,Math.ceil(rings[i][0]),Math.ceil(rings[i+1]?.[0]??last+1))
 }
 function edge(i,t){
  const n=rings[i][1],u=t*n,j=floor(u)
  if(j===4*n)return position[3*start[i]+1]
  const a=start[i]+j
  const b=j+1===n*4?start[i]:a+1
  const y=position[3*a+1]
  return y+(position[3*b+1]-y)*(u-j)
 }
 function height(x,z){
  const east=abs(x)-w,north=abs(z)-h,d=max(east,north)
  if(d<rings[0][0])return field.height(x+cx,z+cz)
  // Clockwise distance in sides, starting at the NW corner.
  const s=east>north
   ? (x>0?1.5:3.5)+z/(2*x)
   : (z<0?.5:2.5)-x/(2*z)
  let i=row[min(last,floor(d))]
  if(i+1<rings.length&&d>=rings[i+1][0])i++
  const a=edge(i,s)
  if(i===rings.length-1)return a
  const r=rings[i][0],u=(d-r)/(rings[i+1][0]-r)
  return a+(edge(i+1,s)-a)*u
 }
 return function access(x,y,z,d,ny){
  x-=cx;z-=cz
  const r=7+d*.019,R=2.7*r
  const cleft=max(0,height(x-r,z)+height(x+r,z)-2*y)+
              max(0,height(x,z-r)+height(x,z+r)-2*y)
  const valley=max(0,height(x-R,z-R)+height(x+R,z+R)-2*y)+
               max(0,height(x-R,z+R)+height(x+R,z-R)-2*y)
  return 1-min(.57,ny*(.44*cleft/r+.22*valley/R))
 }
}

const fir=new T.Color(0x233c32),pine=new T.Color(0x405534),birch=new T.Color(0x697e41)
const lichen=new T.Color(0x989685),slate=new T.Color(0x56565a)
const bracken=new T.Color(0x675638),moor=new T.Color(0x8a884b)
const grass=new T.Color(0x939d59)
const forest=new T.Color(),outcrop=new T.Color()

export function upland(x,y,z,ny,nz,out){
 // Broken gneiss ledges run along the same strike and dip as the near
 // rock. A second, finer cut picks out chips on otherwise shaded faces.
 const along=.45*x+.893*z,across=.405*x+.891*y-.204*z
 const bend=patch(.006*along,.009*across)
 const shelf=patch(.017*along,.053*across+.46*bend)
 const chip=patch(.057*along+.09*across,.08*along-.07*across)
 const stone=.52*shelf+.32*chip+.22*bend
 const high=smooth(y+65*bend,305,565)
 const bare=1-smooth(ny+.16*stone-.17*high,.66,.88)
 outcrop.lerpColors(slate,lichen,smooth(stone,-.57,.43))

 const grove=patch(.022*x+.012*z,.022*z-.012*x+.014*y)
 const canopy=patch(.106*x+.071*z,.106*z-.071*x)
 const leaf=.71*grove+.45*canopy+.26*bend+.17*nz
 forest.lerpColors(fir,pine,smooth(leaf,-.64,.18))
       .lerp(birch,smooth(leaf+.39*high,.04,.83))
 out.lerpColors(bracken,moor,smooth(.64*grove+.36*shelf+.3*bend,-.61,.51))
    .lerp(outcrop,bare).lerp(forest,forestCover(x,y,z,ny))
 return out.multiplyScalar(1+.27*chip+.18*canopy+.12*shelf)
}

// Keep the full indexed surface for terrain queries and full-range
// captures. For ordinary views submit only visible road terrain cells.
// Each draw range shares all four GPU buffers with the main mesh.
function splitRoads(mesh,start,end){
 const g=mesh.geometry,idx=g.index.array,p=g.attributes.position.array
 const cells=new Map(),point=new T.Vector3()
 for(let i=start;i<end;i+=3){
  const a=3*idx[i]
  const key=floor(p[a]/720)+64*floor(p[a+2]/720)
  let cell=cells.get(key)
  if(!cell)cells.set(key,cell={ids:[],bounds:new T.Box3()})
  for(let j=i;j<i+3;j++){
   cell.ids.push(idx[j])
   cell.bounds.expandByPoint(point.fromArray(p,3*idx[j]))
  }
 }
 g.setDrawRange(0,start)
 mesh.onBeforeRender=(_r,_s,camera)=>g.setDrawRange(0,camera.userData.fullRange?Infinity:start)
 let offset=start
 for(const {ids,bounds} of cells.values()){
  idx.set(ids,offset)
  const tile=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(g.attributes))tile.setAttribute(name,attribute)
  const first=offset,count=ids.length
  tile.setIndex(g.index)
  tile.setDrawRange(first,count)
  tile.boundingBox=bounds
  tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const part=new T.Mesh(tile,mesh.material)
  part.name='Masfjordnes · roadway terrain'
  part.receiveShadow=true
  part.onBeforeRender=(_r,_s,camera)=>tile.setDrawRange(first,camera.userData.fullRange?0:count)
  mesh.add(part)
  offset+=count
 }
}

// Kartverket NHM DTM. Extra rows and columns come from the same 1/8/32 m
// rasters as the original 45,136 samples. The blend retains finer erosion
// detail between those fixed points. The first ring shares the 2 m tile edge.
export async function horizon(ctx,field){
 const {rings,dm}=await getJSON('public/data/masland-horizon.json')
 const raw=atob(dm)
 const {xmin,zmin,step,cols,rows,values}=field.grid
 const xmax=xmin+step*(cols-1),zmax=zmin+step*(rows-1)
 const seam=2*(cols+rows-2)
 let position=new Float32Array(3*(seam+raw.length/2))
 // One triangle per edge of both rings bounding each strip.
 const outerEdges=4*rings.at(-1)[1]
 let triangles=new Uint32Array(2*position.length-3*(seam+outerEdges))
 let cursor=0,index=0,deep=triangles.length,prev,prevDistance=0
 for(const [d,count] of [[0,0],...rings]){
  const corners=[[xmin-d,zmin-d],[xmax+d,zmin-d],[xmax+d,zmax+d],[xmin-d,zmax+d]]
  const ring=[cursor]
  for(let side=0;side<4;side++){
   const a=corners[side],b=corners[(side+1)%4]
   const n=count||(side%2?rows-1:cols-1)
   for(let j=0;j<n;j++){
    const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n
    const k=2*(cursor-seam)
    let y=k<0?field.height(x,z):((raw.charCodeAt(k)|(raw.charCodeAt(k+1)<<8))<<16>>16)*.1
    if(y<0&&d>0&&d<72){
     const edge=field.height(x,z)
     if(edge<0)y=T.MathUtils.lerp(edge,y,T.MathUtils.smoothstep(d,0,72))
    }
    position[3*cursor]=x;position[3*cursor+1]=y;position[3*cursor+2]=z
    cursor++
   }
   ring.push(cursor)
  }
  // Compare edge midpoints in metres. Correcting for each side's length
  // avoids long, skew triangles as rings spread apart near the corners.
  if(prev)for(let s=0;s<4;s++){
   const p=prev[s],q=ring[s],m=prev[s+1]-p,n=ring[s+1]-q
   const span=s%2?zmax-zmin:xmax-xmin
   const inner=(span+2*prevDistance)/m,outer=(span+2*d)/n
   for(let i=0,j=0;i<m||j<n;){
    const a=s===3&&i===m?prev[0]:p+i
    const b=s===3&&j===n?ring[0]:q+j
    let c
    if(j===n||i<m&&(2*i+1-m)*inner<(2*j+1-n)*outer){
     i++
     c=s===3&&i===m?prev[0]:p+i
    }else{
     j++
     c=s===3&&j===n?ring[0]:q+j
    }
    // Keep submerged faces at the end of the same index for full-range
    // captures. In normal views these are past the water's optical range.
    const wet=max(position[a*3+1],position[b*3+1],position[c*3+1])< -6
    const k=wet?(deep-=3):index
    triangles[k]=a;triangles[k+1]=c;triangles[k+2]=b
    if(!wet)index+=3
   }
  }
  prev=ring;prevDistance=d
 }
 if(cursor*3!==position.length||index!==deep)throw Error('Unexpected fjord relief size')
 const landing=roadTerrain(approachTerrain(position,triangles,index))
 position=landing.position;triangles=landing.triangles;index=landing.air
 const rgb=new Float32Array(position.length)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(position,3))
 g.setIndex(new T.BufferAttribute(triangles,1))
 g.computeVertexNormals()
 const normals=g.attributes.normal.array
 const tint=new T.Color(),hill=new T.Color(),access=skyAccess(field,rings,position,seam)
 for(let i=0;i<position.length;i+=3){
  const x=position[i],y=position[i+1],z=position[i+2]
  const d=max(x-xmax,xmin-x,z-zmax,zmin-z)
  let shade=1
  if(d===0){
   // Use the same finite differences and occlusion as the detailed tiles.
   const u=(x-xmin)/step,v=(z-zmin)/step,k=v*cols+u,h=values
   const l=u?h[k-1]:y,r=u<cols-1?h[k+1]:y
   const a=v?h[k-cols]:y,b=v<rows-1?h[k+cols]:y
   const dx=l-r,dz=a-b,up=step*2,inv=1/sqrt(dx*dx+up*up+dz*dz)
   normals[i]=dx*inv;normals[i+1]=up*inv;normals[i+2]=dz*inv
   const wide=h[k-min(5,u)]+h[k+min(5,cols-u-1)]+h[k-cols*min(5,v)]+h[k+cols*min(5,rows-v-1)]
   shade-=min(.44,max(0,l+r+a+b-4*y)*.055+max(0,wide-4*y)*.009)
  }
  const nx=normals[i],ny=normals[i+1],nz=normals[i+2]
  // Merge the detailed 2 m tiles into the wooded slopes over a broken
  // margin. The sky supplies all atmospheric extinction, including rain.
  const fringe=smooth(d,0,93+39*patch(.031*x,.031*z))*smooth(y,.8,7)
  if(fringe<1)pigment(x,y,z,nx,ny,nz,shade,tint)
  if(fringe>0){
   upland(x,y,z,ny,nz,hill).multiplyScalar(access(x,y,z,d,ny))
   if(y>2&&ny>.82&&pasture(x,z)){
    hill.lerp(grass,(.50+.13*patch(.05*x,.05*z))*smooth(ny,.82,.98))
   }
   if(fringe===1)tint.copy(hill)
   else tint.lerp(hill,fringe)
  }
  tint.toArray(rgb,i)
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 // The regional road mesh continues the north side of the island grid.
 // Leave the original water, island seam and all other horizon faces intact.
 let keep=0,air=0,start=0
 for(let i=0;i<triangles.length;i+=3){
  if(i===landing.roadStart)start=keep
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
  if(Math.max(position[3*a+2],position[3*b+2],position[3*c+2])<=zmin)continue
  triangles[keep++]=a;triangles[keep++]=b;triangles[keep++]=c
  if(i<index)air=keep
 }
 index=air
 g.setIndex(new T.BufferAttribute(triangles.subarray(0,keep),1))
 const mesh=new T.Mesh(g,field.stone)
 mesh.name='Duesund · Masfjorden ridges'
 mesh.receiveShadow=true
 splitRoads(mesh,start,index)
 await retireRim(g)
 ctx.coast.add(mesh)
}
