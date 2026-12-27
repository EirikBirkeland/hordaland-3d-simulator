import * as T from '../../../../../../vendor/three/three.module.js'
import {isOpen,registerSign,section} from '../../../roadside/registry.js'

const width=2.4,height=1.6,blue='#064980'

// Walk back along the approach, stopping at the first bridge or other bore.
// The panel's local +Z faces the approaching rider and +X points off-road.
function site(g,road,{k,dir,half,height:terrain}){
 const {points,flags,ys,halfWidths}=road
 const stations=section(road)
 let best,score=Infinity,d=0
 for(let i=k;d<26;i-=dir){
  const j=i-dir
  if(!points[j]||flags[Math.min(i,j)])break
  const [x,z]=points[i],[u,v]=points[j]
  const span=Math.hypot(u-x,v-z)
  if(!span)continue
  const t=Math.max(0,Math.min(1,(12-d)/span))
  const distance=d+t*span
  d+=span
  if(distance<6||isOpen(road,j))continue
  const s=stations?.s[k]-dir*distance
  if(stations?.signs.some(a=>a.side===dir&&Math.abs(a.s-s)<5))continue
  const edge=Math.max(halfWidths?.[i]??half,halfWidths?.[j]??half)
  const frame=g.near(850).local(x+t*(u-x),ys[i]+t*(ys[j]-ys[i]),z+t*(v-z),
   Math.atan2(u-x,v-z)).local(edge+width/2+.76,0,0)
  const ground=a=>{
   const p=frame.local(a,0,-.09)
   return terrain(p.x,p.z)-p.y
  }
  const feet=[ground(-.69),ground(.69)]
  const rise=Math.max(0,...feet,ground(width/2)-.6)
  const drop=Math.max(0,-Math.min(...feet))
  if(rise>1.8||drop>3.5)continue
  const cost=Math.abs(distance-12)*.12+rise+drop*.5
  if(cost<score){
   best={frame,feet,level:2.28+rise,s}
   score=cost
  }
 }
 return best
}

function paint(c,name,length){
 const distance=length<1000?Math.round(length/10)*10+' m':
  String(Math.round(length/100)/10).replace('.',',')+' km'
 c.fillStyle=blue
 c.fillRect(0,0,384,256)
 c.fillStyle=c.strokeStyle='#fffef0'
 c.lineWidth=6
 c.lineJoin='round'
 c.strokeRect(12,12,360,232)
 c.textAlign='center'
 c.font='bold 54px Arial,sans-serif'
 const parts=name.match(/^(.+)(tunnelen)$/i)
 if(parts){
  c.fillText(parts[1]+'-',192,76,328)
  c.fillText(parts[2],192,136,328)
 }else c.fillText(name,192,104,328)
 c.font='bold 51px Arial,sans-serif'
 c.fillText(distance,192,212,328)
}

// Both mouths share one tile. Batch every front face into a single draw.
export function signs({ctx,g,road,portals}){
 const tiles=new Map()
 for(const {name} of portals)if(name&&!tiles.has(name))tiles.set(name,tiles.size)
 if(!tiles.size)return
 const cols=Math.ceil(Math.sqrt(tiles.size)),rows=Math.ceil(tiles.size/cols)
 const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(384*cols,256*rows):
  typeof document!=='undefined'?document.createElement('canvas'):null
 if(!canvas)return
 canvas.width=384*cols
 canvas.height=256*rows
 const c=canvas.getContext('2d')
 if(!c)return
 const positions=[],uv=[],indices=[],point=new T.Vector3()
 for(const portal of portals){
  const {name,length,dir}=portal
  if(!name)continue
  const mount=site(g,road,portal)
  if(!mount)continue
  const {frame,feet,level,s}=mount
  registerSign(road,s,dir,width)
  for(const [i,x] of [-.69,.69].entries())
   frame.rod([x,feet[i]-.18,-.09],[x,level+.53,-.09],.05,0x969fa1)
  for(const y of [-.46,.46])frame.box(0,level+y,-.046,2.15,.055,.05,0x687278)
  frame.box(0,level,0,width,height,.044,0x90999b)
  const tile=tiles.get(name),x=tile%cols*384,y=Math.floor(tile/cols)*256
  c.save()
  c.translate(x,y)
  paint(c,name,length)
  c.restore()
  const base=positions.length/3
  for(const [a,b] of [[0,1],[1,1],[1,0],[0,0]]){
   frame.point(point,(a-.5)*width,level+(.5-b)*height,.027)
   positions.push(point.x,point.y,point.z)
   uv.push((x+3+a*378)/canvas.width,1-(y+3+b*250)/canvas.height)
  }
  indices.push(base,base+1,base+2,base,base+2,base+3)
 }
 if(!indices.length)return
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const panels=new T.Mesh(geometry,new T.MeshBasicMaterial({map,polygonOffset:true,
  polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
 panels.name='Bergen · tunnel names and lengths'
 ctx.coast.add(panels)
}
