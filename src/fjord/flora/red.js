import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'

const {sin,cos,PI}=Math

export function red(seed){
 const rand=random(seed),jitter=()=>rand()-.5
 const positions=[],colors=[],triangles=[],uv=[]
 const base=new T.Color(0x49212b)
 const wine=new T.Color(0x852a46).lerp(new T.Color(0x9b3a31),rand())
 const blush=new T.Color(0xbd5263).lerp(new T.Color(0xc76040),rand())

 // Work in millimetres. A low, lobed disc binds the fans to the rock.
 function vertex(x,y,z,color,u=0,t=0){
  colors.push(color.r,color.g,color.b)
  uv.push(u,t)
  return positions.push(.001*x,.001*y,.001*z)/3-1
 }
 const crown=vertex(0,5,0,base),start=rand()*PI*2
 for(let i=0;i<8;i++){
  const a=start+i*PI/4,r=10+3*jitter()
  vertex(cos(a)*r,0,sin(a)*r,base)
  vertex(cos(a)*6,3.4+jitter(),sin(a)*6,base)
 }
 for(let i=0;i<8;i++){
  const a=1+2*i,b=1+2*((i+1)%8)
  triangles.push(a,a+1,b,b,a+1,b+1,a+1,crown,b+1)
 }

 for(let i=0;i<7;i++){
  const inner=i>=5
  const a=start+(inner?(i-5)*PI+.57:i*2*PI/5)+.24*jitter()
  const height=inner?114+38*jitter():82+48*jitter()
  const reach=inner?25+11*jitter():74+10*jitter()
  const width=.97+.21*jitter(),light=.97+.22*jitter()
  const twist=.66*jitter(),sway=15*jitter(),phase=2*PI*rand()

  // Cup each fan, then ripple its edges more strongly towards the tips.
  function point(u,t){
   const x=width*u+sway*t*t+2*t*sin(6*t+phase)
   const y=2+height*t
   const r=(inner?1:4)+reach*t*(.6+.4*t)+twist*x*t
    +t*(.003*x*x+3.8*sin(phase+.16*x+7*t))
   const c=base.clone().lerp(wine,Math.min(1,1.6*t))
    .lerp(blush,Math.max(0,(t-.72)*3)).multiplyScalar(light*(1+.12*jitter()))
   return vertex(cos(a)*r-sin(a)*x,y,sin(a)*r+cos(a)*x,c,4*(i+1)+u/53,Math.min(t,1))
  }

  // A fork shares a recessed middle vertex between its two daughters.
  function strip(left,x,t,w,fork=false){
   const end=point(x-w,t)
   if(fork)point(x,t-.024)
   const right=point(x+w,t)
   triangles.push(left,end,end+1,left,end+1,left+1)
   if(fork)triangles.push(left+1,end+1,right)
   return end
  }
  const foot=point(-1.8,0)
  point(1.8,0)
  const stem=strip(foot,0,.16,4.4)
  const fork=strip(stem,0,.33+.04*jitter(),10,true)
  for(let side=0;side<2;side++){
   const sign=2*side-1
   const branch=strip(fork+side,sign*12,.47,5.4)
   const x=sign*(21+4*jitter())
   const fork2=strip(branch,x,.64+.07*jitter(),9,true)
   for(let lobe=0;lobe<2;lobe++){
    const dir=2*lobe-1
    const tip=x+dir*(13+5*jitter())+sign*7
    const t=Math.min(1,(sign===dir?.92:.99)+.09*jitter())
    const root=strip(fork2+lobe,x+dir*6+sign*2,.71,4.2+jitter())
    const mid=strip(root,x+dir*10+sign*3,.78,5.5+jitter())
    const end=strip(mid,tip,t-.028,4+jitter())
    triangles.push(end,point(tip+dir,t),end+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(triangles)
 g.computeVertexNormals()
 return g
}
