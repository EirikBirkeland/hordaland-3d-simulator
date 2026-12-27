import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {gneiss} from '../gneiss.js'
import {growth} from '../geology/growth.js'
import {shells} from '../geology/shells.js'
import {details} from '../geology/details.js'

const {abs,cos,sin,min,max,PI}=Math
const {smoothstep}=T.MathUtils

// Four overlapping fragments share the dip of the bed. The coordinates are
// in body lengths from the resting animal, with +X pointing out to sea.
// Use the actual extremes of each weathered stone to keep a gap beneath
// the roof even when the boulder variant or its aspect ratio changes.
export function stonework(site){
 const models=new Map()
 return function build(d,detail){
  const {L,fx,fz}=d,rand=random(d.seed)
  const points=[],colors=[],index=[]
  const lean=rand()>.5?1:-1
  function block(x,y,z,w,h,r,shear,dip,cap=false){
   const kind=Math.floor(rand()*6),tier=detail?(cap?2:1):0,key=kind+8*tier
   if(!models.has(key)){
    const g=gneiss(kind,tier)
    g.computeBoundingBox()
    models.set(key,g)
   }
   const g=models.get(key),p=g.attributes.position,c=g.attributes.color
   const box=g.boundingBox,mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
   const offset=points.length/3
   for(let i=0;i<p.count;i++){
    const a=2*(p.getX(i)-mid.x)/size.x
    const b=2*(p.getY(i)-mid.y)/size.y
    const q=2*(p.getZ(i)-mid.z)/size.z
    const u=x+w*a+shear*q,v=z+r*q
    // One end of the capstone has slipped down into the scree. The
    // fracture brightens at the lip and the inner faces recede in shade.
    const height=y+h*b+dip*a+(cap?.094*q*lean:0)
    const inner=cap?smoothstep(-b,.08,.68):
     (1-smoothstep(abs(v),.73,1.03))*(1-smoothstep(height,.46,.88))
    const shade=(.26+.74*smoothstep(height,-.04,.28))*
     (1-inner*(.84-.51*smoothstep(u,-.28,.85)))
    const X=d.x+L*(fx*u-fz*v),Z=d.z+L*(fz*u+fx*v)
    points.push(X,site.floor(X,Z)+L*height,Z)
    colors.push(shade*c.getX(i),shade*c.getY(i),shade*c.getZ(i))
   }
   for(const i of g.index.array)index.push(offset+i)
  }
  block(-1.16,.17,-.08*lean,.39,.64,1.17,.055,.05)
  for(const sign of [-1,1]){
   const wide=sign===lean
   const r=(wide?.5:.32)+.09*rand()
   block(wide?-.25:-.07,.16,sign*(.63+r),wide?1.07:.85,
    (wide?.69:.58)+.15*rand(),r,.13*lean,-.19)
  }
  block(-.35,.93,.12*lean,1.04,.39+.08*rand(),1.34+.08*rand(),.12*lean,.17,true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
 }
}

// Stain only the occlusion channel of the static chart. The depth packed
// beside it still describes the sand the animal stands on, below the roof.
export function shadeDen(d,texture){
 const {width:n,data}=texture?.image??{}
 if(!(n>1&&data?.length===4*n*n))return
 const {fx,fz,L}=d,r=2*L*n/100
 const x=(d.x*.01+.5)*n,z=(d.z*.01+.5)*n
 for(let i=max(0,Math.floor(x-r));i<min(n,x+r);i++)
  for(let j=max(0,Math.floor(z-r));j<min(n,z+r);j++){
   const a=(i+.5-x)*100/(L*n),b=(j+.5-z)*100/(L*n)
   const u=a*fx+b*fz,v=b*fx-a*fz
   const f=1-smoothstep(((u+.25)/1.61)**2+(v/1.8)**2,.12,1)
   const k=4*(j*n+i)
   data[k]=max(16,data[k]*(1-.91*f))
  }
 texture.needsUpdate=true
}

// Place growth on exposed facets only. Broken valves settle in a pair
// of uneven middens beside the entrance, leaving the tail lane bare.
export function encrust(site,group,water,den,geometry){
 const rand=random(den.seed+77),material=water.material(0)
 const {layer,finish}=details(group,rand)
 const attach=layer(growth(rand),material)
 const scatter=layer(shells(rand),material)
 const {fx,fz,L}=den
 const tri=new T.Triangle(),p=geometry.attributes.position,idx=geometry.index.array
 const point=new T.Vector3(),n=new T.Vector3()
 for(let i=0;i<idx.length;i+=3){
  tri.setFromAttributeAndIndices(p,idx[i],idx[i+1],idx[i+2])
  if(rand()>tri.getArea()*97)continue
  tri.getMidpoint(point)
  tri.getNormal(n)
  const a=point.x-den.x,b=point.z-den.z
  const v=(b*fx-a*fz)/L,u=(a*fx+b*fz)/L
  const height=(point.y-site.floor(point.x,point.z))/L
  if(u<.13||height<.12||n.y<-.23||abs(v)<.67&&height<.72)continue
  const patch=cos(14*v+u)+sin(8*height-u)
  const kind=patch>.66?3:patch<-.85?2:rand()<.52?0:1
  attach(kind,point,n,L*(.09+.15*rand()),rand()*2*PI,.033,.95)
 }
 for(let j=0;j<31;j++){
  const u=.94+.74*rand(),v=(j<19?1:-1)*(.65+.54*rand())
  const x=den.x+L*(fx*u-fz*v),z=den.z+L*(fz*u+fx*v)
  point.set(x,site.floor(x,z),z)
  scatter(1+Math.floor(rand()*5),point,site.normal(x,z),
   L*(.05+.117*rand()),rand()*2*PI,.035,.87+.28*rand())
 }
 return finish()
}
