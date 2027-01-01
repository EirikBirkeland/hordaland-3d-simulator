import {matreOpen} from './places/matre/flow.js'
import * as T from '../../../vendor/three/three.module.js'
import {getJSON} from '../../sites.js'
import {upland} from '../terrain/horizon.js'
import {terrainTiles} from './terrain-tiles.js'
import {asphalt} from './asphalt.js'
import {houses} from './houses.js'
import {forest} from './forest.js'
import {bridges} from './bridges.js'
import {signs} from './signs.js'
import {landings} from './landings.js'
import {tunnels,tunnelSections} from './tunnels.js'
import {tunnelGround} from './tunnel-ground.js'
import {estuaries} from './places/channels.js'
import {southRoad} from './places/romarheim/route.js'
import {campClear} from './places/romarheim/camp.js'
import {villageClear} from './places/romarheim/village.js'
import {bergenRoad} from './places/bergen/route.js'
import {destinations as bergenDestinations} from './places/bergen/destinations.js'
import {bergenTerrain} from './places/bergen/terrain.js'
import {bergenClear} from './places/bergen/index.js'
import {matreRoad} from './places/matre/route.js'
import {roadside} from './roadside/index.js'
import {traffic} from './traffic/index.js'
import {southLink} from '../bike/ferry.js'
import {southScenery} from './places/masfjordnes/south.js'
import {austfjordRoad,destinations as austfjordDestinations} from './places/austfjord/route.js'
import {loadAustfjord,austfjordTerrain} from './places/austfjord/terrain.js'
import {hamletClear} from './places/austfjord/hamlets.js'
import {southRoads,southDestinations,cleared as southCleared} from './places/masfjordnes/land.js'
import {places} from './places/index.js'
import {landUse} from './places/land.js'
import {roadMap} from './map.js'
import {loadRegions,islandTerrain} from './places/islands/region.js'
import {islandScenery} from './places/islands/index.js'
import {paving} from './places/islands/paving.js'
import {osteroyLakes,lakes as eastLakes} from './places/osteroy/lakes.js'
import {lakes as cityLakes} from './places/bergen/lakes/city.js'
import {lakes as westLakes} from './places/sotra/water-data.js'
import {sotraLakes} from './places/sotra/lakes.js'

async function unpack(encoded,Type,delta){
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded)
 else{
  const raw=atob(encoded)
  bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 }
 const data=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 const values=new Type(await new Response(data).arrayBuffer())
 if(delta)for(let i=3;i<values.length;i++)values[i]+=values[i-3]
 return values
}

// Query the same triangles as the GPU. Keep the original island grid and
// its underwater depth data intact on the southern side of the shared edge.
export function heights(pos,idx,fallback){
 // Two passes build a compact list of triangle references for each cell.
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 const cell=n=>Math.floor(n/64)
 for(let k=0;k<pos.length;k+=3){
  west=Math.min(west,cell(pos[k]));east=Math.max(east,cell(pos[k]))
  north=Math.min(north,cell(pos[k+2]));south=Math.max(south,cell(pos[k+2]))
 }
 const width=east-west+1,offset=new Uint32Array(width*(south-north+1)+1)
 const key=(x,z)=>(z-north)*width+x-west
 function fill(refs){
  for(let k=0;k<idx.length;k+=3){
   const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2]
   if(a===b||b===c||a===c)continue
   const x=pos[a],z=pos[a+2],u=pos[b],v=pos[b+2],p=pos[c],q=pos[c+2]
   const right=cell(Math.max(x,u,p)),bottom=cell(Math.max(z,v,q))
   for(let j=cell(Math.min(z,v,q));j<=bottom;j++)
    for(let i=cell(Math.min(x,u,p));i<=right;i++){
     const id=key(i,j)
     if(refs)refs[--offset[id]]=k
     else offset[id]++
    }
  }
 }
 fill()
 for(let i=1;i<offset.length;i++)offset[i]+=offset[i-1]
 const refs=new Uint32Array(offset[offset.length-1])
 fill(refs)
 return (x,z)=>{
  const col=cell(x),row=cell(z)
  if(col<west||col>east||row<north||row>south)return fallback?.(x,z)??0
  const id=key(col,row)
  for(let j=offset[id];j<offset[id+1];j++){
   const k=refs[j]
   const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2]
   const dx=x-pos[a],dz=z-pos[a+2],u=pos[b]-pos[a],v=pos[b+2]-pos[a+2]
   const p=pos[c]-pos[a],q=pos[c+2]-pos[a+2],det=u*q-p*v
   const f=(dx*q-p*dz)/det,g=(dz*u-dx*v)/det
   if(f>=-1e-6&&g>=-1e-6&&f+g<=1.000001)
    return pos[a+1]+f*(pos[b+1]-pos[a+1])+g*(pos[c+1]-pos[a+1])
  }
  return fallback?.(x,z)??0
 }
}

export const highwaySteps=5
export function offshoreHeight(ctx){
 if(!ctx.offshore){
  const rim=ctx.coast.getObjectByName('Duesund · Masfjorden ridges').geometry
  ctx.offshore=heights(rim.attributes.position.array,rim.index.array)
 }
 return ctx.offshore
}

export async function highway(ctx){
 const [source,hills,south,fv,islands]=await Promise.all([
  ...['hosteland','romarheim','bergen'].map(name=>getJSON('public/data/'+name+'.json')),loadAustfjord(),loadRegions(unpack)])
 const pass=southRoad(),bergen=bergenRoad()
 const connector=austfjordRoad(),fvPins=austfjordDestinations(connector)
 const data={...source,roads:source.roads.concat(matreRoad(),pass,bergen,connector)}
 const [xyz,indices,pos661,idx661,pos662,idx662,pos663,idx663]=await Promise.all([data,hills,south,fv].flatMap(region=>[
  unpack(region.xyz,Int32Array,region.delta??true),unpack(region.index,Uint32Array,region.delta??true)]))
 data.hills={pos661,idx661,tiles:hills.tiles,remove:hills.remove,horizon:offshoreHeight(ctx)}
 const {roads,destinations=[]}=data
 const allRoads=roads.concat(islands.roads)
 const newIndices=islands.surveys.reduce((n,t)=>n+t.index.length,0)
 await ctx.loading?.stage('Shaping the hillsides',((indices.length+idx661.length+idx662.length+idx663.length+newIndices)/3).toLocaleString('en')+' terrain triangles')
 const base=new Float32Array(xyz.buffer)
 for(let k=0;k<xyz.length;k++)base[k]=xyz[k]*.01
 const prior=estuaries(base,indices,data)
 const survey=bergenTerrain(prior,{pos662,idx662,tiles:south.tiles,remove:south.remove,
  horizon:data.hills.horizon,offset:prior.offset??prior.idx.length-idx661.length},bergen)
 const rim=ctx.coast.getObjectByName('Duesund · Masfjorden ridges').geometry
 const extended=austfjordTerrain(survey,connector,{pos663,idx663,tiles:fv.tiles,remove:fv.remove,
  offset:survey.idx.length-idx662.length,rim})
 const bores=tunnelSections(allRoads)
 const joined=islandTerrain(extended,islands.surveys,data.hills.horizon,rim)
 islands.surveys=null
 const {pos,idx,tiles}=tunnelGround(joined,bores,allRoads)
 const field=ctx.terrain
 for(let k=0;k<pos.length;k+=3){
  if(pos[k+2]===-800&&pos[k]>=-800&&pos[k]<=768)pos[k+1]=field.height(pos[k],-800)
 }
 const offshore=offshoreHeight(ctx)
 const regional=heights(pos,idx,offshore)
 // Only the detailed island grid has its own height field. The road
 // terrain includes the Nordhordland coast and the old Masfjorden rim.
 ctx.offshore=regional
 const {xmin,zmin,cols,rows,step}=field.grid
 const xmax=xmin+(cols-1)*step,zmax=zmin+(rows-1)*step
 function height(x,z){
  if(x<xmin||x>xmax||z<zmin||z>zmax)return regional(x,z)
  return field.height(x,z)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(pos,3))
 geom.setIndex(new T.BufferAttribute(idx,1))
 geom.computeVertexNormals()
 const normals=geom.attributes.normal.array,color=new T.Color(),rgb=new Float32Array(pos.length)
 const use=landUse(destinations),hay=new T.Color(0x9fa45d)
 const meadow=new T.Color(0x839359),shore=new T.Color(0x968e7f)
 for(let k=0;k<pos.length;k+=3){
  const x=pos[k],y=pos[k+1],z=pos[k+2],up=normals[k+1]
  upland(x,y,z,up,normals[k+2],color)
  color.lerp(meadow,.47*T.MathUtils.smoothstep(up,.91,.996)*(1-T.MathUtils.smoothstep(y,130,380)))
  if(up>.88&&y>2.7&&use(x,y,z)==='field')color.lerp(hay,.64*T.MathUtils.smoothstep(up,.88,.995))
  color.lerp(shore,1-T.MathUtils.smoothstep(y,.25,3)).toArray(rgb,k)
 }
 geom.setAttribute('color',new T.BufferAttribute(rgb,3))
 const mesh=new T.Mesh(geom,field.stone)
 mesh.name='Hordaland · road terrain';mesh.receiveShadow=true
 const terrain=terrainTiles(ctx.coast,mesh,tiles)
 await ctx.loading?.stage('Placing roadside buildings','Farms, shops and settlements')
 const village=await houses(ctx,roads,height)
 const paved=roads.concat(southRoads),allDestinations=destinations.concat(southDestinations,fvPins,
   {name:'Storevatnet',x:15792.38,z:-3279.26},
   {name:'Romarheim',x:pass.points.at(-1)[0],z:pass.points.at(-1)[1]},...bergenDestinations(bergen))
 const pinned=new Set(allDestinations.map(d=>d.name))
 for(const pin of islands.destinations)if(!pinned.has(pin.name)){
  allDestinations.push(pin)
  pinned.add(pin.name)
 }
 await ctx.loading?.stage('Laying roads and bridges',(paved.length+islands.roads.length).toLocaleString('en')+' road sections · '+allDestinations.length+' destinations')
 const parts=[terrain,village,asphalt(ctx,paved,height),paving(ctx,islands.roads,height),
  bridges(ctx,allRoads,height),signs(ctx,roads,height,destinations.concat(fvPins)),
  landings(ctx,roads,height,destinations),
  tunnels(ctx,bores)].filter(Boolean)
 await ctx.loading?.stage('Detailing roadside villages',village.objects.length.toLocaleString('en')+' buildings · '+destinations.length+' local scenes')
 parts.push(places(ctx,destinations,height,village.objects,roads))
 await ctx.loading?.stage('Connecting the ferry terminals','Masfjordnes, southern roads and roadside detail')
 const verges=roadside(ctx,roads,height,destinations,village.objects)
 parts.push(verges,traffic(ctx,roads),southScenery(ctx,height))
 const otherLakes=westLakes.concat(cityLakes,eastLakes)
 const settlements=islandScenery(ctx,allRoads,height,islands.destinations)
 parts.push(settlements,osteroyLakes(ctx,height),sotraLakes(ctx,height))
 const trees=forest(ctx,mesh,allRoads,village.objects,(x,y,z)=>ctx.bergen?.contains(x,z)||use(x,y,z)||verges.cleared(x,z)||
  settlements.cleared(x,z)||
  (x>14930&&x<16020&&z< -6820&&z> -7835&&matreOpen(x,z))||
  (x>1000&&x<2200&&z>3700&&z<6500&&southCleared(x,z))||
  (x>1000&&x<10200&&z>3700&&z<16200&&hamletClear(x,z))||
  (x>16385&&x<16483&&z> -3697&&z< -3498)||
  (x>16370&&x<16398&&(x-16384)**2+(z+3341)**2<144)||
  (x>14500&&z> -3550&&z< -2200&&campClear(x,z))||
  (x>15400&&x<15880&&z> -3330&&z< -3240&&Math.abs(z+3300)<22)||
  (z>6500&&x>17000&&villageClear(x,z))||bergenClear(x,z),otherLakes)
 if(trees)parts.push(trees)
 const network=ctx.village.roads.concat(paved,islands.roads)
 const map=roadMap(network.concat(southLink),allDestinations,ctx,otherLakes)
 return {height,terrainGeometry:geom,destinations:allDestinations,roads:network,map,update(frame){for(const p of parts)p?.update?.(frame)}}
}
