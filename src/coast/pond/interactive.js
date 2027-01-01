import * as T from '../../../vendor/three/three.module.js'
import {droplets} from './spray.js'
import {createBasinReference} from './basin.js'

// The texture travels in whole cells. Its waves stay at world coordinates.
const n=81,cell=.25,span=(n-1)*cell
export const interactionGLSL=`
uniform sampler2D wakeMap;
uniform vec4 wakeArea;
vec3 disturbance(vec2 point,float level){
 if(wakeArea.w==0.||abs(level-wakeArea.z)>.12)return vec3(0.);
 vec2 delta=point-wakeArea.xy;
 float edge=max(abs(delta.x),abs(delta.y));
 if(edge>=10.)return vec3(0.);
 vec3 w=textureLod(wakeMap,.5+delta/20.25,0.).rgb;
 return vec3((w.xy*255.-128.)/125.,w.z)*(1.-smoothstep(7.,10.,edge));
}
`

export function interactions(enabled){
 const area=new T.Vector4(0,0,0,0)
 const data=new Uint8Array(n*n*4)
 const texture=new T.DataTexture(data,n,n)
 texture.minFilter=texture.magFilter=T.LinearFilter
 const uniforms={wakeMap:{value:texture},wakeArea:{value:area}}
 const waters=[]
 let drops
 function attach(group){
  if(!enabled)return
  drops=droplets()
  group.add(drops.spray)
 }
 let basin,previous,active=0,stride=0,foot=1,wet=false
 function reset(){
  basin?.dispose()
  basin=previous=null
  wet=false
  area.w=active=stride=0
  drops=null
  waters.length=0
 }
 function register(sample){if(enabled)waters.push(sample)}
 function update(p,dt){
  if(!enabled||!dt)return
  if(!previous)previous=p.clone()
  const dx=p.x-previous.x,dz=p.z-previous.z,d=Math.hypot(dx,dz),dy=p.y-previous.y
  previous.copy(p)
  let level=0
  for(const sample of waters){
   const y=sample(p.x,p.z)
   if(y!=null){level=y;break}
  }
  const height=p.y-level
  const contact=height<1.64&&height>-.75
  const moved=d>.001&&d<2.5&&Math.abs(dy)<2.5
  if(d>5||Math.abs(level-area.z)>.12||Math.abs(dy)>5){
   drops?.clear()
   active=area.w=stride=0
   wet=false
  }
  drops?.update(dt)
  if(!active&&!contact)return
  if(active){
   const i=Math.round((p.x-area.x)/cell),j=Math.round((p.z-area.y)/cell)
   if(Math.abs(i)>=8||Math.abs(j)>=8){
    basin.shift(i,j)
    area.x+=i*cell
    area.y+=j*cell
   }
  }
  function splash(x,z,power,radius,spray=false){
   if(!active){
    basin=createBasinReference({width:span,depth:span,columns:n,rows:n,waveSpeed:2.25,damping:1.65})
    area.set(p.x,p.z,level,1)
   }
   if(spray&&drops){
    drops.spray.position.y=level
    drops.emit(x,z,power*2)
   }
   basin.splash(x-area.x,z-area.y,power,radius)
   active=5
  }
  if(contact){
   if(moved)stride+=d
   if(moved&&(!wet||stride>.63)){
    foot=-foot
    splash(p.x+(.32*dx-.14*foot*dz)/d,p.z+(.32*dz+.14*foot*dx)/d,Math.min(1.9,.84+.24*d/dt),.39,true)
    stride=0
   }else if(!wet&&Math.abs(dy)>.01&&Math.abs(dy)<2.5)splash(p.x,p.z,1.65,.48,true)
  }else stride=0
  wet=contact
  if(!active)return
  active=Math.max(0,active-dt)
  if(!active){area.w=0;basin.dispose();basin=null;return}
  basin.step(null,dt)
  const f=basin.field
  for(let k=0;k<f.length;k+=4){
   data[k]=T.MathUtils.clamp(Math.round(f[k+1]*125)+128,0,255)
   data[k+1]=T.MathUtils.clamp(Math.round(f[k+2]*125)+128,0,255)
   data[k+2]=Math.round(f[k+3]*255)
  }
  texture.needsUpdate=true
 }
 return {uniforms,update,reset,register,enabled,attach}
}
