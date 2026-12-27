// Approximate guide boards along the two airport routes. OSM way order
// is the direction of travel except for the reversed FV 556 approaches.
import * as T from '../../../../../vendor/three/three.module.js'

const boards=new Map([
 [297621533,[1,.45]], [509438730,[1,.65]], [133854657,[1,.51]],
 [744891159,[1,.65]], [365575387,[1,.54,-1]], [365586450,[1,.53,-1]],
 [4728013,[1,.25]], [299956342,[1,.6]], [737885624,[2,.4]],
 [195841975,[2,.4]], [38075946,[2,.54]], [688058102,[3,.49]],
 [878718811,[4,.58]], [195841974,[4,.54]], [195841972,[4,.3]],
 [365098521,[5,.51]], [26175934,[5,.43]]
])
const labels=[null,'Flesland','Flesland','Avgang','Sentrum','Sentrum']
const silver=0xaeb9bc,galvanised=0x7e8a8f

function guideAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=512
 const c=canvas.getContext('2d')
 for(let i=1;i<labels.length;i++){
  c.save()
  c.translate(0,(i-1)*102.4)
  const dark=i===3,ink=dark?'#f9fcff':'#151a1e'
  c.fillStyle=dark?'#154c7a':'#ffca32'
  c.fillRect(0,0,512,103)
  c.strokeStyle=c.fillStyle=ink;c.lineWidth=4;c.lineJoin='round'
  c.strokeRect(8,7,496,89)
  c.beginPath()
  for(const [x,y] of [[48,20],[73,46],[57,46],[57,82],[39,82],[39,46],[23,46]])c.lineTo(x,y)
  c.closePath();c.fill()
  const route=i===2||i===4?'580':i===5?'E39':null
  let x=96
  if(route){
   c.fillStyle=i===5?'#006546':'#fffdf3'
   c.fillRect(x,19,116,63)
   c.strokeStyle=c.fillStyle=i===5?'#fffdf3':ink
   c.strokeRect(x,19,116,63)
   c.font='bold 48px Arial, sans-serif'
   c.fillText(route,x+10,68,96)
   x+=134
  }else{
   // Aeroplane pictogram.
   c.fillStyle=ink
   c.beginPath()
   for(const [u,v] of [[0,-33],[6,-21],[6,-7],[37,8],[37,15],[6,8],[4,24],[14,30],[14,34],[0,31],
     [-14,34],[-14,30],[-4,24],[-6,8],[-37,15],[-37,8],[-6,-7],[-6,-21]])c.lineTo(x+41+u,49+v)
   c.closePath();c.fill()
   x+=117
  }
  c.fillStyle=ink;c.font='bold 63px Arial, sans-serif'
  c.fillText(labels[i],x,73,481-x)
  c.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function approach(ctx,g,roads,height,clearance){
 const near=g.near(920)
 const vertices=[],indices=[],uv=[],corner=new T.Vector3()
 function sign(p,code){
  const w=5,y=6.3
  p.box(0,y,0,w,1,.12,galvanised)
  p.box(0,y-.4,-.1,w,.055,.07,silver)
  p.box(0,y+.4,-.1,w,.055,.07,silver)
  const n=vertices.length/3
  for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){
   p.point(corner,(u-.5)*w,y+.5-v,.065)
   vertices.push(corner.x,corner.y,corner.z)
   uv.push(u,1-(code-1+.025+.95*v)/5)
  }
  indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(const r of roads){
  if(!r.osm||r.id<200000||r.id>=300000||r.flags[0])continue
  if(!['Fjøsangerveien','Fritz C. Riebers veg','Flyplassvegen','Straumeveien','Ytrebygdsvegen','Flesland · Avgang'].includes(r.name))continue
  if(r.length<42)continue
  const [code,t,side=1]=boards.get(r.osm)??[]
  const distance=r.length*t
  let next=19,placed=false
  for(let i=1;i<r.points.length;i++){
   const d=r.distances[i]
   const board=code&&!placed&&d>=distance&&d<distance+35
   if(!board&&(d<next||d>r.length-12))continue
   const [x,z]=r.points[i],[a,b]=r.points[i-1],yaw=Math.atan2((a-x)*side,(b-z)*side)
   const y=r.ys[i],frame=near.local(x,y,z,yaw)
   const offset=r.w*.5+(board?1.82:1.35)
   const post=frame.local(offset,0,0)
   if(clearance(post.x,post.z)<.85||Math.abs(height(post.x,post.z)-y)>3.5)continue
   if(board){
    placed=true
    post.rod([0,-4,0],[0,6.65,0],.17,galvanised,7)
    post.box(-offset*.5,6.25,-.13,offset+.2,.22,.24,silver)
    post.rod([0,5,0],[-2,6.25,-.13],.08,galvanised,6)
    sign(frame,code)
   }else{
    post.rod([0,-4,0],[0,8.3,0],.082,galvanised,5)
    post.rod([0,8.2,0],[-1.38,8.55,0],.048,silver,5)
    post.box(-1.57,8.53,0,.86,.13,.32,0x515d63)
    post.box(-1.57,8.45,0,.75,.05,.28,0xfff3d8)
   }
   next=d+39
  }
 }
 if(!vertices.length)return
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:guideAtlas(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 mesh.name='Bergen · Flesland route signs'
 ctx.coast.add(mesh)
 return mesh
}
