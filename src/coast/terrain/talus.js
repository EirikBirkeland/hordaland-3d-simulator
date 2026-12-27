import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

// Selected shelves beside the channel. The individual falls are illustrative.
// Keep the deep basin clear, concentrating fragments below the narrow ledges.
const shelves=[
 [[36,-59],[22,-64],[-4,-57],[37,-77],[49,-84],[58,-96],[28,-94],
  [7,-80],[-16,-100],[-35,-107],[-28,-128],[-11,-147],[-76,-155]],
 [[-16,-167],[-51,-179],[-8,-184],[-54,-196],[-30,-204],[5,-210],
  [-49,-224],[22,-231],[53,-241],[87,-239],[-19,-248],[14,-252],[66,-265]],
 [[-4,-278],[38,-278],[103,-283],[9,-298],[135,-307],[36,-318],[95,-321],
  [16,-335],[153,-345],[48,-355],[117,-367],[62,-380],[161,-392]]
]
const chips=[[.69,-.52,.34],[1,.3,.65],[.69,.84,.97]]
const cobbles=[[.65,-.5,.29],[1,.19,.6],[.94,.63,.81],[.64,.94,1]]
const slabs=[[.7,-.53,.3],[1,.14,.56],[.98,.44,.69],[.975,.54,.9],[.9,.76,.94],[.66,.93,1]]
const stone=[0x645d55,0x515355,0x897661,0x746f66,0x68514a,0x888680]
const quartz=new T.Color(0xc9bda6)
const {sin,cos,PI,min,max,abs,sign,pow}=Math

function sector(sites,field,rand){
 const positions=[],colors=[],indices=[]
 const tint=new T.Color(),base=new T.Color()
 const pick=a=>a[Math.floor(rand()*a.length)]
 const jitter=()=>rand()-rand()
 function fragment(x,z,r,heading,profile,rock){
  const span=r*1.38
  if(max(abs(x),abs(z))<55+span||!field.isClear(x,z,span))return false
  const y=field.height(x,z)
  if(y> -2.5||field.normal(x,z).y<(profile===slabs?.53:.73))return false
  const length=cos(heading)*r,width=sin(heading)*r
  const thickness=min(.31,r*(.24+.36*rand()))
  const n=profile===slabs?12:profile===cobbles?8:6
  const phase=rand()*2*PI,aspect=.41+.44*rand(),squareness=.64+.29*rand()
  const chipped=t=>sign(t)*pow(abs(t),squareness)
  const first=positions.length/3
  base.setHex(rock).multiplyScalar(.79+.36*rand())
  function point(u,v,h,shade,vein=0){
   const a=x+u*length-v*width,b=z+u*width+v*length
   // Conform the heel to the actual chart triangles, even across a diagonal.
   const bed=field.height(a,b)
   positions.push(a,bed+thickness*h,b)
   tint.copy(base).lerp(quartz,vein).multiplyScalar(shade)
   colors.push(tint.r,tint.g,tint.b)
   return bed< -2.4
  }
  // Columns run upwards from a buried, shadowed heel to the bevel. A
  // broken pale vein traces only part of the ledge around the larger slabs.
  const start=positions.length,rows=profile.length
  for(let i=0;i<n;i++){
   const angle=(i+.16*jitter())*2*PI/n
   const edge=.91+.09*jitter()
   const u=chipped(cos(angle))*edge,v=chipped(sin(angle))*edge*aspect
   const lip=.12*u+.085*sin(3*angle+phase),light=.93+.11*jitter()
   const vein=.48*max(0,cos(2*angle+phase))**2
   for(let j=0;j<rows;j++){
    const [scale,h,shade]=profile[j]
    if(!point(u*scale,v*scale,h+lip,shade*light,profile===slabs&&j===3?vein:0)){
     positions.length=colors.length=start
     return false
    }
   }
  }
  const bottom=first+n*rows,top=bottom+1
  point(0,0,-.58,.25)
  point(0,0,1,1.06)
  for(let i=0;i<n;i++){
   const a=first+i*rows,b=first+(i+1)%n*rows
   indices.push(bottom,a,b,top,b+rows-1,a+rows-1)
   for(let j=0;j<rows-1;j++)indices.push(a+j,a+j+1,b+j,b+j,a+j+1,b+j+1)
  }
  return true
 }
 for(const [sx,sz] of sites){
  const normal=field.normal(sx,sz)
  const angle=Math.atan2(normal.z,normal.x)+.26*jitter()
  const dx=cos(angle),dz=sin(angle),strike=angle+PI*.5+.44*jitter()
  const host=pick(stone),radius=.54+.59*rand()
  const length=radius*(3.8+4.8*rand()),spread=.64+1.8*rand()
  const taken=[]
  function place(u,v,r,yaw,profile,rock){
   const x=sx+u*dx-v*dz,z=sz+u*dz+v*dx
   if(taken.some(p=>(p.x-x)**2+(p.z-z)**2<.49*(p.r+r)**2))return false
   if(!fragment(x,z,r,yaw,profile,rock))return false
   taken.push({x,z,r})
   return true
  }
  place(0,0,radius,strike,slabs,host)
  // Fissile flakes follow the strike. Smaller pieces spread into a fan
  // down the fall line, with occasional quartz chips among the dark gravel.
  for(let i=0,k=0;i<14&&k<4;i++){
   const r=radius*(.25+.43*rand())
   if(place(radius*(.26+1.25*rand()),radius*2.2*jitter(),r,strike+.53*jitter(),cobbles,
    rand()<.7?host:pick(stone)))k++
  }
  for(let i=0,k=0;i<40&&k<20;i++){
   const t=rand(),r=.041+radius*(.095+.14*t)*rand()**1.7
   const color=rand()<.07?0xbaa98e:rand()<.5?host:pick(stone)
   if(place(radius*.59+t*length,(.8+t*spread)*jitter(),r,strike+1.8*jitter(),chips,color))k++
  }
 }
 if(!indices.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.computeBoundingBox()
 return g
}

export function talus(ctx,field){
 const batches=[]
 let material
 shelves.forEach((sites,i)=>{
  const geometry=sector(sites,field,random(46302+i))
  if(!geometry)return
  const mesh=new T.Mesh(geometry,material??=ctx.water.material(0))
  mesh.name='Duesund · submerged scree '+(i+1)
  ctx.subsea.add(mesh)
  batches.push(mesh)
 })
 // From above these are visible through the refracted image of the seabed.
 // Both passes have a finite scattering horizon even at maximum clarity.
 return {update({camera,air}){
  for(const mesh of batches)
   mesh.visible=camera.userData?.fullRange||mesh.geometry.boundingBox.distanceToPoint(camera.position)<(air?105:115)
 }}
}
