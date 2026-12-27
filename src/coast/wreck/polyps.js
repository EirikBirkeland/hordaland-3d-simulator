import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

// A mat of short, fleshy columns with scalloped collars. Each crown has a
// small orange mouth and two ranks of tapered, curling tentacles.
export function polyps(seed){
 const rand=random(seed),xyz=[],rgb=[],glow=[],ix=[]
 const {sin,cos,sqrt,PI}=Math,tau=PI*2
 const foot=new T.Color(0x291930),throat=new T.Color(0x57132a),gold=new T.Color(0xffb649)
 const skin=new T.Color(0x9d185b),lip=new T.Color(0xff4274),pale=new T.Color(0xffbaa1)
 function point(x,y,z,c,k,e){
  xyz.push(x,y,z)
  rgb.push(c.r*k,c.g*k,c.b*k)
  return glow.push(e)-1
 }
 for(let i=0;i<16;i++){
  const phi=i*2.4,rad=sqrt(i/16),lean=.12+rand()*.15
  const h=(1-rad*.55)*(.64+rand()*.33),r=.17+rand()*.101
  const x=cos(phi)*rad*.94,z=sin(phi)*rad*.94
  const dx=h*(cos(phi)*lean+.094),dz=h*sin(phi)*lean
  const start=glow.length,light=.42+rand()*.58
  const tint=skin.clone().lerp(lip,rand()*.7)
  const crown=lip.clone().lerp(pale,rand()*.53)
  for(let row=0;row<5;row++){
   const f=[1.25,1,.79,.94,.62][row],y=[-.23,.22,.64,.76,.74][row]
   const c=[foot,skin,tint,crown,throat][row]
   for(let j=0;j<9;j++){
    const t=j*tau/9,w=r*f*(1+.15*sin(3*t+phi))
    const l=light*(.88+.15*cos(3*t+phi))
    point(x+y*dx+cos(t)*w,y*h+.021*cos(2*t+phi),z+y*dz+sin(t)*w,c,l,row===3?.17:0)
    if(row){
     const a=start+(row-1)*9+j,b=start+(row-1)*9+(j+1)%9
     ix.push(a,a+9,b,b,a+9,b+9)
    }
   }
  }
  const mouth=point(x+.75*dx,.81*h,z+.75*dz,gold,.9,.58)
  for(let j=0;j<9;j++)ix.push(mouth,start+36+(j+1)%9,start+36+j)
  for(let j=0;j<17;j++){
   const t=j*tau/17+phi,f=j%2?.92:.59
   const high=.72+(.25+.51*rand())*(j%2?.65:1)
   const ax=x+.74*dx,az=z+.74*dz,shift=.61+rand()*.49
   function bead(a,b,y,c,e){
    return point(ax+r*(a*cos(t)-b*sin(t)),y*h,az+r*(a*sin(t)+b*cos(t)),c,light,e)
   }
   const a=bead(f,-.13,.69,tint,0)
   bead(f,.13,.69,tint,0)
   bead(f*1.44,-.13,.79+(high-.79)*.41,crown,.12)
   bead(f*1.44,.06,.79+(high-.79)*.41,crown,.12)
   bead(f*(1.43+shift*.36),.18,high,j%4?pale:gold,.5)
   ix.push(a,a+1,a+2,a+2,a+1,a+3,a+2,a+3,a+4)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
 g.setIndex(ix)
 g.computeVertexNormals()
 return g
}
