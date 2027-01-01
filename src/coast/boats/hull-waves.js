import * as T from '../../../vendor/three/three.module.js'
import {createBasinReference} from '../pond/basin.js'

// Three independent water patches follow the cable ferry, launch and netter.
// Movement shifts the grid by integer cells, leaving the wake in world space.
const n=161,half=(n-1)/2,slots=3
const {abs,cos,sin,round,hypot,min,max}=Math
export const hullGLSL=`
uniform sampler2D hullMap;
uniform vec4 hullArea[${slots}];
vec3 hullWave(vec2 point){
 vec3 wave=vec3(0.);
 for(int i=0;i<${slots};i++){
  vec4 area=hullArea[i];
  if(area.w<=0.)continue;
  vec2 q=(point-area.xy)*area.z;
  float edge=max(abs(q.x),abs(q.y));
  if(edge>=.49)continue;
  vec2 uv=vec2(.5+q.x,(float(i)+.5+q.y)/${slots}.);
  vec3 sampleWave=textureLod(hullMap,uv,0.).rgb;
  wave+=(sampleWave*255.-128.)/vec3(212.,172.,172.)*(1.-smoothstep(.38,.49,edge));
 }
 return wave;
}
`

export function hullUniforms(){
 return {hullMap:{value:null},hullArea:{value:Array.from({length:slots},()=>new T.Vector4(0,0,0,0))}}
}

function patch(boat,area,pixels){
 const ferry=boat.kind==='ferry',launch=boat.kind==='launch'
 const cell=ferry?.75:.325,span=(n-1)*cell
 const cruise=ferry?8.8:launch?4.5:2.6
 const power=ferry?1.35:launch?.55:.32
 let basin,last,rest=0
 function reset(){
  basin?.dispose()
  basin=null
  area.w=0
  last=undefined
 }
 function update(clock){
  const {x,z,yaw,speed,length,beam}=boat
  let dt=last==null?0:clock-last
  if(dt===0&&last!=null)return false
  if(dt<0||dt>.5||basin&&hypot(x-area.x,z-area.y)>10){
   reset()
   dt=0
  }
  last=clock
  rest=abs(speed)<.08?rest+dt:0
  if(rest>10){if(basin)reset();return false}
  if(!basin){
   if(abs(speed)<.08)return false
   basin=createBasinReference({columns:n,rows:n,width:span,depth:span,waveSpeed:cruise/3,damping:.48})
   area.set(x,z,1/(cell*n),1)
  }
  const dx=round((x-area.x)/cell),dz=round((z-area.y)/cell)
  if(dx||dz){
   basin.shift(dx,dz)
   area.x+=dx*cell
   area.y+=dz*cell
  }
  // Moving pressure at both shoulders pushes up a bow crest. Release at
  // the trailing end produces the drawdown and a second divergent train.
  const head=power*min(1,(speed/cruise)**2)
  const loads=[],s=sin(yaw),c=cos(yaw)
  function load(along,across,factor,radius){
   const a=along*length*Math.sign(speed),b=across*beam
   loads.push({x:x-area.x+a*s+b*c,z:z-area.y+a*c-b*s,head:factor*head,radius})
  }
  if(head>0){
   for(const side of [-1,1]){
    load(-.42,side*(ferry?.36:.20),1,beam*(ferry?.22:.34))
    load(.42,side*.32,-.54,beam*.27)
   }
   if(!ferry)load(.51,0,.38,.28*beam)
  }
  basin.setPressures(loads)
  const steps=max(1,Math.ceil(dt/.08))
  for(let i=0;i<steps;i++)basin.step(null,dt/steps)
  const field=basin.field
  for(let j=0;j<field.length;j+=4){
   pixels[j]=128+212*field[j]
   pixels[j+1]=128+172*field[j+1]
   pixels[j+2]=128+172*field[j+2]
  }
  return true
 }
 function height(x,z){
  if(!basin)return 0
  const u=(x-area.x)/cell+half,v=(z-area.y)/cell+half
  const edge=max(abs(u-half),abs(v-half))/n
  if(edge>=.49)return 0
  const i=Math.floor(u),j=Math.floor(v),k=4*(i+j*n)
  const row=r=>pixels[r]+(u-i)*(pixels[r+4]-pixels[r])
  return ((1-v+j)*row(k)+(v-j)*row(k+4*n)-128)/212*(1-T.MathUtils.smoothstep(edge,.38,.49))
 }
 return {update,height,reset}
}

export function hullWaves(uniforms,vessels){
 const size=4*n*n,bytes=new Uint8ClampedArray(slots*size)
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n*slots)
 map.minFilter=map.magFilter=T.LinearFilter
 uniforms.hullMap.value=map
 const patches=vessels.map((boat,i)=>patch(boat,uniforms.hullArea.value[i],bytes.subarray(i*size,(i+1)*size)))
 return {
  update(clock){
   let changed=false
   for(const p of patches)if(p.update(clock))changed=true
   if(changed)map.needsUpdate=true
  },
  height(x,z){
   let h=0
   for(const p of patches)h+=p.height(x,z)
   return h
  },
  dispose(){
   for(const p of patches)p.reset()
   uniforms.hullMap.value=null
   map.dispose()
  }
 }
}
