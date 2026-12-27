import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {min,max,sin,cos,hypot,abs}=Math
const ramp=T.MathUtils.smoothstep
const centres=[[-31,45],[39.2,-45.35]]

// Imagined skerries in shallow corners of the two coastal charts.
// The grid is stitched into the same triangle lookup as the other ledges.
// Heights below the crest form a sheltered saddle and a scoured outer face.
export function skerry(site,ao){
 const [x0,z0]=centres[site.index],fjord=site.index===1
 const g=new T.BufferGeometry(),pos=[],rgb=[],idx=[]
 const cols=88,rows=120
 const light=new T.Color(0xb1aa91),dark=new T.Color(0x363936)
 const pink=new T.Color(0x9f5a61),film=new T.Color(0x777132)
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const a=i/cols*6.2-3.1,b=j/rows*8.4-4.2
  const x=x0+a,z=z0+b
  const u=a+.13*sin(2*b)+.062*cos(4*a+3*b),v=b+.18*sin(2*a-.6*b)
       +(fjord?0:.28*sin(2*a+b))
  const r=fjord?hypot(u/2.65,v/3.74):hypot((u+.17*cos(b))/2.45,v/3.55)
  const seam=u-.39*v+.055*sin(7*v+2*u)+.031*sin(13*u)
  const joint=1/(1+((seam+.34)*9)**2)+.59/(1+((seam-1.17)*13)**2)
  const split=.47*sin(7*seam)+.28*sin(14*seam)+.13*sin(33*seam)
  const noise=.05*sin(5*v+3*a)*cos(7*a-b)+.017*cos(22*v+19*a)+.011*sin(32*a-25*v)
  const crest=(fjord?-.59:-.77)-.44*r*r-.23*ramp(r,.27,.49)-.52*ramp(r,.65,.77)
              -.28*joint+.13*split+noise
  const base=site.floor(x,z)-.36
  const y=T.MathUtils.lerp(min(-.54,crest),base,ramp(r,.69,1.04))
  const c=dark.clone().lerp(light,.35+.22*split+.8*noise)
  c.lerp(pink,.68*ramp(sin(4*u+6*v)+cos(5*v-3*u)+noise*6,.57,1.82))
  c.lerp(film,.47*ramp(y,-3.1,-.54)).multiplyScalar(1-.51*joint)
  pos.push(x,y,z);rgb.push(c.r,c.g,c.b)
  const k=i+j*(cols+1)
  if(i<cols&&j<rows)idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
 }
 for(let j=-2;j<=2;j++)ao.shade(x0,z0+j,3.46,.79)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

// Use the actual upper surface, including fractures, for every holdfast.
// Avoid the steep rim and cap mature size by available water at high tide.
export function tideGarden({animals,bed,site,geometry}){
 const [x0,z0]=centres[site.index],fjord=site.index===1
 const rand=random(158040+site.index*169),up=new T.Vector3(0,1,0),occupied=[]
 function place(x,z,focal=false){
  const y=bed(x,z)
  if(y< -3.6||y>-.5)return
  const h=.046,n=new T.Vector3(bed(x-h,z)-bed(x+h,z),2*h,bed(x,z-h)-bed(x,z+h)).normalize()
  if(!Number.isFinite(n.y)||n.y<.24)return
  const patch=sin(2.7*x+z)+.78*cos(4*z-.8*x)+.24*sin(8*z+3*x)
  const depth=-y
  const id=focal?(fjord?'bladderwrack':'knotted-wrack'):depth>1.53?(fjord&&z<z0?'winged-kelp':rand()<.62?'dulse':'irish-moss'):
    !fjord&&z>z0+.92&&depth<1.35?'bladderwrack':
    depth>(fjord?1.18:1.39)?(patch<-.18?'irish-moss':'toothed-wrack'):
    depth>.68&&patch<(fjord?.1:.68)?'knotted-wrack':depth>1.15&&patch>.86?'toothed-wrack':'bladderwrack'
  const room={'bladderwrack':.51,'knotted-wrack':1.1,'toothed-wrack':.56,'winged-kelp':1.8,dulse:.35,'irish-moss':.18}[id]
  const s=min((depth-.075)/(room*1.07),focal?1.31:.53+.70*rand())
  const r=(id==='winged-kelp'?.32:id==='irish-moss'?.085:.135)*s
  if(occupied.some(a=>(a.x-x)**2+(a.z-z)**2<(a.r+r)**2))return
  // Lift the buoyant straps off the slope. The red understory lies closer.
  n.lerp(up,room<.5?.3:.81).normalize()
  const q=new T.Quaternion().setFromUnitVectors(up,n)
  q.multiply(new T.Quaternion().setFromAxisAngle(up,focal?1.6:rand()*6.283))
  const a=animals.add(id,new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3().setScalar(s)))
  a.tidal=true
  a.shade=focal?.10:rand()*.44-.18
  a.tint=(focal?.06:.14*(rand()-.5))
  occupied.push({x,y,z,r:focal?.206:r})
 }
 place(x0+(fjord?1.49:1.34),z0,true)
 for(let k=0;k<940;k++){
  const x=x0+(rand()-.5)*5.12,z=z0+(rand()-.5)*7.33
  if(x>x0+1.45&&abs(z-z0)<.49)continue
  if(rand()>.7+.26*sin(4*x+2*z))continue
  place(x,z)
 }
 // The ground shadow map is on the chart floor metres below this ledge.
 // Bake soft, overlapping occlusion directly into its vertex colours.
 const {position:p,color:c}=geometry.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
  if(y< -4)continue
  let shade=1
  for(const a of occupied){
   const dx=x-a.x,dz=z-a.z
   if(abs(dx)>.53||abs(dz)>.53)continue
   const d=dx*dx+dz*dz+(y-a.y)**2*.38
   shade*=1-.64*max(0,1-d/(a.r*2.3)**2)**2-.18*max(0,1-d/.17)**2
  }
  shade=max(.21,shade)
  c.setXYZ(i,shade*c.getX(i),shade*c.getY(i),shade*c.getZ(i))
 }
}
