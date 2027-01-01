import * as T from '../../../../../vendor/three/three.module.js'
import {interactionGLSL} from '../../../pond/interactive.js'
import {concrete,glass} from '../../../village/finishes.js'

// Fjordselva meets the inner end of the fjord here. Sections follow the
// low points of the terrain mesh. North to south in metres from the pin,
// with west / east waterline X, water level and exposed gravel widths.
// Let the regular fjord surface take over at the mouth of the river.
const channel=[
 [-46,11,29,-.45,3,3],[-41,13,29.7,-.12,4,3],
 [-34,16,30,-.05,5,3],[-30,19,30,.34,5,3],
 [-27,22,31,.88,5,4],[-24,26,37,1.18,6,4],
 [-20,32,44,1.26,7,4],[-15,38,47,1.28,8,5],
 [-10,40,48,1.34,6,6],[-5,42,49,1.46,7,6],
 [1,43,50,1.64,7,7],[9,44,52,1.79,5,9],
 [16,46,56,1.87,7,6],[21,48,61,1.91,7,4],
 [27,51,62,1.98,8,4],[35,52,61,2.14,7,5],
 [41,51,59,2.24,5,6],[47,51,57,2.33,5,5],
 [54,53,57,2.56,5,4],[60,56,58,2.64,2,2]
]
const mix=(a,b,t)=>a+t*(b-a)
const gravel={color:0x918b7d,layer:concrete}
const water=glass(0x326869)
const stones=[0x756f64,0x979284,0x8e8b7d,0x676862,0x686f6e,0x8b8984,0xb2ad9e,0x81786c]

// Low, waterworn gneiss with mismatched top and bottom rings. Embed the
// lower course because the edge of the gravel bar is quite steep in places.
function stone(g,random,x,y,z,r,wet,foot=y){
 const w=r*(.52+.47*random()),tilt=random()-.5,h=r*(.32+.55*random())
 const rock=g.local(x,y,z,6.28*random())
 const top=[tilt*r*.49,h,0],color=stones[Math.floor(random()*stones.length)]
 const ring=[],cap=[],n=r>.29?8:5
 for(let i=0;i<n;i++){
  const a=-i*2*Math.PI/n,k=.84+.24*random()
  const u=Math.cos(a)*r*k,v=Math.sin(a)*w*k
  ring.push([u,Math.min(foot-y,0)-.63*r,v])
  cap.push([u*.75+tilt*r*.22,h*(.36+.4*random()),v*.78])
 }
 const tone=wet ? .52 : .91
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  rock.quad(ring[i],ring[j],cap[j],cap[i],color,[.29,.29,tone,tone])
  rock.tri(cap[i],cap[j],top,color,[tone,tone,tone*1.18])
 }
}

export function addFjordselva(site){
 const g=site.g.local(site.x,0,site.z),mid=g.near(180),fine=g.near(80)
 const terrain=(x,z)=>site.height(site.x+x,site.z+z)
 let seed=961221
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function section(z){
  let i=1
  while(i<channel.length-1&&channel[i][0]<z)i++
  const a=channel[i-1],b=channel[i],t=(z-a[0])/(b[0]-a[0])
  const [,left,right,y,w,e]=a.map((v,k)=>mix(v,b[k],t))
  return {z,y,w,e,left:left+.21*Math.sin(.84*z)+.12*Math.cos(1.6*z),
   right:right+.23*Math.sin(.43*z)+.1*Math.cos(1.08*z)}
 }
 function bank(s,side,t){
  const {z,y}=s
  const x=side===1?s.right+t*s.e:s.left-t*s.w
  const end=Math.min(1,(z+46)/6,(60-z)/6)
  const base=terrain(x,z),lift=.15+.046*Math.sin(x*2.4+z)+.04*Math.sin(3.5*z)
  const height=Math.max(y-.095+.45*Math.min(1,t*3),base+lift)
  return [x,mix(base-.16,mix(Math.max(y-.12,base+.063),height,Math.min(1,t*8)),end*(1-t**4)),z]
 }
 function surface(s,t){
  const x=mix(s.left,s.right,t),z=s.z
  const wave=.016*Math.sin(3.5*x+.68*z)+.013*Math.sin(z*3-.47*x)
  return [x,s.y+wave,z]
 }
 // The coarse height field leaves patches of exposed ground inside the
 // waterline. Carry the wet shingle texture over these shallow bars.
 function riverbed(s,t){
  const x=mix(s.left,s.right,t),z=s.z,end=Math.min(1,(z+46)/6,(60-z)/6)
  const base=terrain(x,z)
  return [x,mix(base-.16,Math.max(s.y-.12,base+.063),end),z]
 }
 // The banks overlap the edge of the channel under the surface. Scatter
 // stones in patches along both waterlines and across the wider bars.
 const wakes=site.ctx?.water?.wakes
 const strip=[]
 if(wakes?.enabled)wakes.register((x,z)=>{
  const dz=z-site.z,dx=x-site.x
  if(dz< -34||dz>60||dx<10||dx>64)return
  const s=section(dz)
  if(dx>=s.left&&dx<=s.right)return Math.max(0,s.y)
 })
 let prev
 for(let i=0;i<=212;i++){
  const s=section(i*.5-46),{z}=s
  if(prev){
   for(let j=0;j<10;j++){
    const a=j/10,b=(j+1)/10
    const tone=(s,t)=>.76+1.28*(t-.45)**2+.09*Math.sin(s.z*1.7+t*9)
    if(wakes?.enabled){
     const A=surface(prev,a),B=surface(s,a),C=surface(s,b),D=surface(prev,b)
     strip.push(...A,...B,...C,...A,...C,...D)
    }
    g.quad(surface(prev,a),surface(s,a),surface(s,b),surface(prev,b),water,
     [tone(prev,a),tone(s,a),tone(s,b),tone(prev,b)])
    const row=[riverbed(prev,a),riverbed(s,a),riverbed(s,b),riverbed(prev,b)]
    if(row.some(p=>p[1]>.5*(prev.y+s.y)-.07)){
     g.quad(...row,gravel,[.51,.53,.6,.54])
     const [x,h,v]=row[1]
     if(h>s.y-.03&&j%2===0)stone(mid,rand,x,h,v,.11+.16*rand(),true)
    }
   }
   for(const side of [-1,1]){
    for(let j=0;j<6;j++){
     const a=j/6,b=(j+1)/6
     const tone=.43+.62*Math.min(j/2,1)
     const p=side===1?prev:s,q=side===1?s:prev
     g.quad(bank(p,side,a),bank(q,side,a),bank(q,side,b),bank(p,side,b),gravel,
      [tone*.95,tone,tone*1.07,tone*1.12])
    }
    if(z<-43||z>56)continue
    for(let k=0;k<5;k++){
     const u=section(z-rand()*.5),t=.035+.83*rand()**2
     const [x,h,v]=bank(u,side,t)
     const cluster=.54+.46*Math.sin(.64*z-.52*x)
     const r=.048+.43*rand()**2*(.39+.67*cluster)
     if(k>1&&rand()>cluster)continue
     stone(r>.26?g:r>.13?mid:fine,rand,x,Math.max(terrain(x,v),h)-.08*r,v,r,t<.21)
    }
   }
   // Broken riffles and the short wakes behind emergent stones.
   if(z>-28&&z<50&&rand()<.42){
    const t=.08+.84*rand(),p=surface(s,t)
    if(terrain(p[0],z)<p[1]-.1){
     const r=.12+rand()*.23
     stone(mid,rand,p[0],p[1]-.14*r,z,r,true,terrain(p[0],z))
     const upstream=section(z-1.35*r)
     for(const side of [-1,1]){
      const q=surface(upstream,t+side*r*.14)
      const x=p[0]+side*.48*r,y=p[1]+.033
      mid.tri([x,y,z],[q[0],q[1]+.034,q[2]],[x+side*.11*r,y,z-.14*r],0x92aea4)
     }
    }
   }
  }
  prev=s
 }
 if(!strip.length)return
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(strip,3))
 const material=new T.ShaderMaterial({
  uniforms:wakes.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec3 river;
   void main(){
    river=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(river,1.);
   }`,
  fragmentShader:`${interactionGLSL}
   varying vec3 river;
   void main(){
    vec3 wave=disturbance(river.xz,river.y);
    float crest=clamp(.3+2.*wave.x+wave.z,0.,1.);
    gl_FragColor=vec4(mix(vec3(.018,.06,.06),vec3(.76,.86,.93),crest),min(.82,2.*length(wave)));
    #include <colorspace_fragment>
   }`
 })
 const ripples=new T.Mesh(geometry,material)
 ripples.position.set(site.x,.012,site.z)
 site.ctx.coast.add(ripples)
}
