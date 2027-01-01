import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {addBatch,forestMaterial,speciesIndex} from '../terrain/treeline.js'
import {forestCover,patch} from '../terrain/horizon.js'
import {lakes as bergenLakes} from './places/bergen/lakes/data.js'
import {lakes} from './places/romarheim/lakes.js'

const {floor,min,max,sqrt,ceil}=Math
const {smoothstep:smooth}=T.MathUtils
const pigment=[0x394c36,0x526836,0x46563d].map(rgb=>new T.Color(rgb))
const tall=[10.9,7.6,7.9],spread=[.53,.85,.88]
const cell=32
const key=(x,z)=>x+65536*z

// Index shore segments by northing once. The outer ring also encloses
// islands, where the terrain rises above the same local water level.
function bankIndex(waters){
 const basins=new Map()
 for(const {points,y} of waters){
  const rows=new Map()
  let west=Infinity,east=-Infinity
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [x,z]=points[j],[X,Z]=points[i]
   west=min(west,x);east=max(east,x)
   const dx=X-x,dz=Z-z
   const edge={x,z,dx,dz,lo:min(z,Z),hi:max(z,Z),inv:1/(dx*dx+dz*dz||1)}
   for(let k=floor((edge.lo-12)/cell);k<=floor((edge.hi+12)/cell);k++){
    if(!rows.has(k))rows.set(k,[])
    rows.get(k).push(edge)
   }
  }
  for(const [row,edges] of rows){
   if(!basins.has(row))basins.set(row,[])
   basins.get(row).push({west,east,y,edges})
  }
 }
 return basins
}
function bankDistanceSquared(basins,x,y,z){
 let distance=Infinity
 const local=basins.get(floor(z/cell))
 if(!local)return distance
 for(const basin of local){
  if(x<basin.west-12||x>basin.east+12||y>basin.y+10)continue
  let inside=false
  for(const e of basin.edges){
   const u=x-e.x,v=z-e.z
   if(z>=e.lo&&z<e.hi&&u<v*e.dx/e.dz)inside=!inside
   const t=min(1,max(0,(u*e.dx+v*e.dz)*e.inv))
   distance=min(distance,(u-t*e.dx)**2+(v-t*e.dz)**2)
  }
  if(inside&&y<=basin.y+.9)return 0
  if(inside)distance=min(distance,(y-basin.y)**2)
 }
 return distance
}

// Reuse the island's animated meshes and cutout materials. Only the nearby
// trees need a transformation matrix. If a pool fills up, the remaining
// crowns keep their ordinary hillside silhouettes.
export function nearTrees(ctx){
 const models=[]
 for(const [name,height] of [['spruce',10],['birch',7.24],['pine',7.14]]){
  for(let variant=0;variant<2;variant++){
   const src=ctx.coast.getObjectByName('Duesund · '+name+' '+variant+'/0')
   if(!src)return
   models.push({src,height})
  }
 }
 const capacity=2048
 for(const entry of models){
  const {src}=entry
  const node=entry.node=new T.InstancedMesh(src.geometry,src.material,capacity)
  node.name='Masfjorden · '+src.name.split(' · ')[1]
  node.castShadow=node.receiveShadow=true
  node.frustumCulled=node.visible=false
  node.count=0
  node.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ctx.coast.add(node)
 }
 const tiles=new Set(),last=new T.Vector3(Infinity,0,0)
 let range=0
 function add(mesh,candidates){
  if(!candidates.length)return
  const {stem,branch}=mesh.geometry.attributes
  // Rotation, scale and the transition distance are fixed for each stem.
  // Cache just those values while the highest-detail stand is resident.
  const widths=new Uint8Array(candidates.length),shape=new Float32Array(4*candidates.length)
  for(let j=0;j<candidates.length;j++){
   const i=candidates[j],layer=branch.getX(i)%24
   const h=stem.getW(i)/models[(layer>>2)*2+(layer&1)].height
   const phase=stem.getX(i)*.773+stem.getZ(i)*.301
   widths[j]=branch.getY(i)
   shape[4*j]=1+.21*(phase-floor(phase))
   shape[4*j+1]=h
   shape[4*j+2]=h*Math.cos(phase*6.28)
   shape[4*j+3]=h*Math.sin(phase*6.28)
  }
  branch.setUsage(T.DynamicDrawUsage)
  const tile={stem,branch,widths,shape,candidates:Uint32Array.from(candidates),sphere:mesh.geometry.boundingSphere,active:false}
  tiles.add(tile)
  last.x=Infinity
  return tile
 }
 function update({camera,treeDistance=200,air=true,near='high'}){
  const p=camera.position
  const radius=air?min(500,max(40,treeDistance))*(near==='high'?1:near==='medium'?.8:.6):0
  if(last.distanceToSquared(p)<.36&&radius===range)return
  last.copy(p);range=radius
  for(const {node} of models)node.count=0
  for(const tile of tiles){
   const {stem,branch,widths,shape,candidates,sphere}=tile
   const close=radius>0&&sphere.center.distanceToSquared(p)<(radius*1.11+sphere.radius)**2
   if(!close&&!tile.active)continue
   tile.active=close
   let dirty=false
   for(let j=0;j<candidates.length;j++){
    const i=candidates[j],x=stem.getX(i),y=stem.getY(i),z=stem.getZ(i)
    let width=widths[j]
    if(close&&(p.x-x)**2+(p.y-y)**2+(p.z-z)**2<radius*radius*shape[j*4]){
     const layer=branch.getX(i)%24
     const {node}=models[(layer>>2)*2+(layer&1)]
     if(node.count<capacity){
      // InstancedMesh starts with identity matrices. A uniform scale
      // and rotation about Y only touch five entries plus translation.
      const h=shape[4*j+1],c=shape[4*j+2],s=shape[4*j+3]
      const m=node.instanceMatrix.array,k=node.count++*16
      m[k]=m[k+10]=c;m[k+2]=-s;m[k+8]=s;m[k+5]=h
      m[k+12]=x;m[k+13]=y-.07*h;m[k+14]=z
      // Collapse the billboard to its root axis while the mesh is live.
      width=0
     }
    }
    if(branch.getY(i)!==width){branch.setY(i,width);dirty=true}
   }
   if(dirty)branch.needsUpdate=true
  }
  for(const {node} of models){
   node.visible=node.count>0
   if(!node.visible)continue
   node.instanceMatrix.clearUpdateRanges()
   node.instanceMatrix.addUpdateRange(0,node.count*16)
   node.instanceMatrix.needsUpdate=true
  }
 }
 return {add,update,remove(tile){if(tiles.delete(tile)&&tile.active)last.x=Infinity}}
}

// The coarse distance field controls density only. Road and building
// exclusions use exact distances to segments in the current cell.
function corridor(roads,objects){
 // Store each segment once. Most of the regional chart is open country
 // or water, so allocate cell offsets in 16 × 16 pages only along roads.
 const count=roads.reduce((n,r)=>n+max(0,r.points.length-1),objects.length)
 if(!count)return {clear:()=>true,distance:()=>5000}
 const segments=new Float64Array(7*count),pages=new Map()
 let end=0
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 function insert(x,z,X,Z,r,roof=Infinity){
  const dx=X-x,dz=Z-z
  segments[end++]=x;segments[end++]=z
  segments[end++]=dx;segments[end++]=dz
  segments[end++]=1/(dx*dx+dz*dz||1)
  segments[end++]=r;segments[end++]=roof
 }
 for(const {points,w,halfWidths,flags,ys} of roads)for(let i=1;i<points.length;i++){
  const half=max(halfWidths?.[i-1]??w*.5,halfWidths?.[i]??w*.5)
  // Don't cut a visible strip through the hills above a buried bore.
  const roof=flags?.[i-1]===1?max(ys[i-1],ys[i])+8:Infinity
  const a=points[i-1],b=points[i]
  insert(a[0],a[1],b[0],b[1],half+1.6,roof)
 }
 for(const {x,z,r} of objects)insert(x,z,x,z,r+3)
 // Count references first, then fill backward from each cell's end offset.
 // The resulting starts let a clearance query scan a contiguous range.
 function index(refs){
  for(let s=0;s<end;s+=7){
   const x=segments[s],z=segments[s+1],X=x+segments[s+2],Z=z+segments[s+3],r=segments[s+5]
   const l=floor((min(x,X)-r-8)/cell),u=floor((max(x,X)+r+8)/cell)
   const a=floor((min(z,Z)-r-8)/cell),b=floor((max(z,Z)+r+8)/cell)
   if(!refs){x0=min(x0,l);x1=max(x1,u);z0=min(z0,a);z1=max(z1,b)}
   for(let j=a;j<=b;j++)for(let i=l;i<=u;i++){
    const id=key(i>>4,j>>4),slot=(i&15)+16*(j&15)
    let page=pages.get(id)
    if(!page)pages.set(id,page=new Uint32Array(257))
    if(refs)refs[--page[slot]]=s
    else page[slot]++
   }
  }
 }
 index()
 const margin=ceil(1650/cell)
 x0-=margin;z0-=margin;x1+=margin;z1+=margin
 const cols=x1-x0+1,rows=z1-z0+1
 const reach=new Float32Array(cols*rows).fill(5000)
 let total=0
 for(const [id,page] of pages){
  const z=Math.round(id/65536),x=id-z*65536
  const base=16*x-x0+(16*z-z0)*cols
  for(let k=0;k<256;k++){
   if(page[k])reach[base+(k&15)+(k>>4)*cols]=0
   total+=page[k]
   page[k]=total
  }
  page[256]=total
 }
 const refs=new Uint32Array(total)
 index(refs)
 function clear(x,y,z,width){
  const i=floor(x/cell),j=floor(z/cell)
  const page=pages.get(key(i>>4,j>>4))
  if(!page)return true
  const slot=(i&15)+16*(j&15),margin=min(8,.44*width)
  for(let k=page[slot];k<page[slot+1];k++){
   const s=refs[k]
   if(y>segments[s+6])continue
   const dx=x-segments[s],dz=z-segments[s+1],u=segments[s+2],v=segments[s+3]
   const t=min(1,max(0,(dx*u+dz*v)*segments[s+4]))
   if((dx-t*u)**2+(dz-t*v)**2<(segments[s+5]+margin)**2)return false
  }
  return true
 }
 for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
  const k=i+j*cols
  reach[k]=min(reach[k],reach[k-1]+cell,reach[k-cols]+cell,
   reach[k-cols-1]+cell*Math.SQRT2,reach[k-cols+1]+cell*Math.SQRT2)
 }
 for(let j=rows-2;j>0;j--)for(let i=cols-2;i>0;i--){
  const k=i+j*cols
  reach[k]=min(reach[k],reach[k+1]+cell,reach[k+cols]+cell,
   reach[k+cols-1]+cell*Math.SQRT2,reach[k+cols+1]+cell*Math.SQRT2)
 }
 function distance(x,z){
  const i=floor(x/cell)-x0,j=floor(z/cell)-z0
  return i<0||j<0||i>=cols||j>=rows?5000:reach[i+j*cols]
 }
 return {distance,clear}
}

// Index terrain faces once. Storing a link per face lets us regenerate a
// stand exactly, without keeping millions of distant tree records in RAM.
const size=512
function woodlandIndex(idx,p){
 const next=new Int32Array(idx.length/3),tiles=new Map()
 let tile
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
  if(a===b||a===c||b===c)continue
  if(max(p[a+1],p[b+1],p[c+1])<2.7||min(p[a+1],p[b+1],p[c+1])>630)continue
  const i=floor((p[a]+p[b]+p[c])/(3*size)),j=floor((p[a+2]+p[b+2]+p[c+2])/(3*size))
  const id=key(i,j)
  if(tile?.id!==id)tile=tiles.get(id)
  if(!tile){
   tile={id,head:-1,x:(i+.5)*size,z:(j+.5)*size,lod:-1,stand:null,near:null}
   tiles.set(id,tile)
  }
  next[k/3]=tile.head
  tile.head=k/3
 }
 return {tiles,next}
}

export function forest(ctx,mesh,roads,objects=ctx.highwayBuildings??[],use,extraLakes=[]){
 const basins=bankIndex(lakes.concat(bergenLakes,extraLakes))
 if(!roads.length)return
 const {distance,clear}=corridor(roads,objects)
 const grid=ctx.terrain?.grid
 const east=grid&&grid.xmin+grid.step*(grid.cols-1)
 const south=grid&&grid.zmin+grid.step*(grid.rows-1)
 const g=mesh.geometry,idx=g.index.array,p=g.attributes.position.array,n=g.attributes.normal
 const {tiles,next}=woodlandIndex(idx,p)
 const point=new T.Vector3(),local=nearTrees(ctx)
 const mat=ctx.coast.getObjectByName('Duesund · hillside forest')?.material??forestMaterial()
 function grow(job,deadline){
  const {tile,lod}=job
  const batch=job.batch??={stems:[],branches:[],colors:[],normals:[],bounds:new T.Box3(),candidates:[],face:tile.head}
  // On dense banks a single tile can exceed the whole frame allowance.
  // Resume at a face boundary so the seeded placement is identical.
  let work=0
  for(let face=batch.face;face!==-1;face=next[face]){
   if(++work>=384&&deadline!==Infinity){
    if(performance.now()>=deadline){
     batch.face=face
     return false
    }
    work=0
   }
   const k=face*3,a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
   const X=p[a],Y=p[a+1],Z=p[a+2]
   const bx=p[b]-X,by=p[b+1]-Y,bz=p[b+2]-Z
   const cx=p[c]-X,cy=p[c+1]-Y,cz=p[c+2]-Z
   const mx=X+(bx+cx)/3,mz=Z+(bz+cz)/3
   // Match canopy density around Duesund on all four sides. The southern
   // edge now faces the mainland along the Bergen leg of the highway.
   const coast=grid?max(0,max(grid.xmin-mx,mx-east,grid.zmin-mz,mz-south)-390)*.35:Infinity
   const mountain=mx>=12000&&mx<=24500&&mz>=-7094&&mz<=12000
   // Keep individual crowns on the small Storevatnet islands even
   // though the road distance field places them in the far canopy.
   const island=mx>16325&&mx<16500&&mz> -3760&&mz< -3480
   const d=max(lod===0?0:lod===1?470:1100,min(island?110:1600,distance(mx,mz),coast))
   const A=by*cz-bz*cy,B=bz*cx-bx*cz,C=bx*cy-by*cx
   const len=sqrt(A*A+B*B+C*C)
   if(B<=.56*len)continue
   // A face's roots stay put when neighbouring faces switch detail.
   const r=random(Math.imul(face,1597334677)^139721)
   // Count by horizontal area. A three-tree silhouette replaces an
   // individual crown on the hillsides farther away from the road.
   const density=.043/(1+(d/204)**2)
   const count=floor(B*.5*density+r())
   if(!count)continue
   work+=count
   const nx=A/len,ny=B/len,nz=C/len
   let u=r(),v=r()
   for(let j=0;j<count;j++){
    u+=.754877666;u-=floor(u)
    v+=.569840291;v-=floor(v)
    const s=u+v>1?1-u:u,t=u+v>1?1-v:v
    const y=Y+by*s+cy*t
    if(y<2.7||y>630)continue
    const x=X+bx*s+cx*t,z=Z+bz*s+cz*t
    const bank=bankDistanceSquared(basins,x,y,z)
    if(bank<1)continue
    const grade=n.getY(idx[k])*(1-s-t)+n.getY(idx[k+1])*s+n.getY(idx[k+2])*t
    let cover=forestCover(x,y,z,min(ny,grade))*smooth(grade,.63,.79)
    if(mountain){
     // Birch fills sheltered hollows above the conifers, breaking into
     // scattered scrub on exposed rock near the upper timberline.
     const grove=patch(.016*x+.007*z,.016*z-.007*x)
     const shelter=smooth(min(grade,ny)+.09*grove,.65,.93)
     const fringe=smooth(490+58*grove-y,-30,105)*smooth(y,120,260)
     cover=max(cover,shelter*fringe*(island?.95:.59+.33*grove))
    }
    if(r()>=cover)continue
    const type=speciesIndex(x,mountain?y+85:y,z,ny,r())
    const high=smooth(y,255,495)
    // Keep the outer trunks of grouped crowns off the water.
    const group=r()<smooth(d,120,570)*smooth(ny,.65,.83)&&bank>=12**2
    const h=tall[type]*(.73+.63*r())*(.86+.16*cover)*(1-.41*high)*(group?1.42:1.07)
    const w=min(31,h*spread[type]*(.86+.29*r())*(group?2.61:1))
    if(!clear(x,y,z,w))continue
    // Keep the random sequence identical for all other trees on the face.
    const branch=4*type+floor(r()*4)+(group?12:0)+(r()<.5?24:0)
    const sunlight=.74+.62*r(),warm=(r()-.5)*.32+.1*high
    if(use?.(x,y,z))continue
    // Keep the forecourt, hotel wings and the footpath down to the water open.
    if((x+2158.35)**2+(z+2784.37)**2<10000&&z+2774.82<.688*(x+2144.53))continue
    if(x>7741&&x<7852&&z> -24147&&z< -24034-.105*(x-7780))continue
    batch.bounds.expandByPoint(point.set(x,y,z))
    if(local&&d<=192&&!group)batch.candidates.push(batch.stems.length/4)
    batch.stems.push(x,y,z,h)
    batch.branches.push(branch,8*w)
    batch.normals.push(nx*127,ny*127,nz*127)
    const light=sunlight*(1+.18*patch(.012*x+.006*y,.012*z))
    const tint=pigment[type]
    batch.colors.push(min(255,1024*light*tint.r*(1+warm)),
     min(255,1024*light*tint.g),1024*light*tint.b*(1-warm))
   }
  }
  // Keep the previous level visible until the replacement is ready.
  if(tile.lod!==-1)unload(tile)
  tile.lod=lod
  active.add(tile)
  if(!batch.stems.length)return true
  tile.stand=addBatch(ctx,mat,batch)
  tile.stand.name='Masfjorden · roadside woodland'
  tile.near=local?.add(tile.stand,batch.candidates)
  return true
 }

 const active=new Set(),last=new T.Vector3(Infinity,0,0)
 let range=0,pending=[]
 function unload(tile){
  if(tile.stand){
   tile.stand.removeFromParent()
   tile.stand.geometry.dispose()
   local?.remove(tile.near)
   tile.near=tile.stand=null
  }
  tile.lod=-1
  active.delete(tile)
 }
 // A generous overlap between loading and eviction thresholds prevents
 // repeated rebuilding on bends and when the view moves back and forth.
 function schedule(p,reach){
  const partial=pending.at(-1)
  pending=[]
  for(const tile of active){
   if((tile.x-p.x)**2+(tile.z-p.z)**2>(reach+300)**2)unload(tile)
  }
  const i0=floor((p.x-reach)/size),i1=floor((p.x+reach)/size)
  const j0=floor((p.z-reach)/size),j1=floor((p.z+reach)/size)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
   const tile=tiles.get(key(i,j))
   if(!tile)continue
   const d=(tile.x-p.x)**2+(tile.z-p.z)**2
   if(d>reach*reach)continue
   const lod=d<(tile.lod===0?2250:1950)**2?0:d<(tile.lod===1?4750:4450)**2?1:2
   if(tile.lod!==lod){
    const batch=partial?.tile===tile&&partial.lod===lod?partial.batch:null
    pending.push({tile,lod,d,batch})
   }
  }
  pending.sort((a,b)=>b.d-a.d)
  last.copy(p)
  range=reach
 }
 return {update(frame){
  const {camera,fullRange,treeReach=Infinity,paused}=frame
  // Include partial tiles in the shader fade band. Stream returning
  // stands incrementally instead of rebuilding a whole ring in one frame.
  const p=camera.position,reach=min(fullRange?camera.far+460:4250,treeReach+size*.8)
  const moved=last.distanceToSquared(p)
  // A jet launch can cross several forest tiles in one jump. Keep the
  // incremental work budget there too, except during full-range captures.
  const jump=moved>700**2&&!(frame.aircraft&&!fullRange)||paused||fullRange&&!Number.isFinite(treeReach)&&range!==reach
  if(moved>48**2||range!==reach)schedule(p,reach)
  // On ordinary rides spread the next ridge's work over several frames.
  // Jumps and still captures must have a complete view immediately.
  if(pending.length){
   const deadline=jump?Infinity:performance.now()+1.5
   do{
    if(!grow(pending.at(-1),deadline))break
    pending.pop()
   }while(pending.length&&performance.now()<deadline)
  }
  local?.update(frame)
 }}
}
