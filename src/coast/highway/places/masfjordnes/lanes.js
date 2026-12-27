import {concrete} from '../../../village/finishes.js'
import {bus} from '../../roadside/bus.js'
import {southRoad} from './land.js'
import {chainage,station} from './verge.js'
import {paths,laneClearance,flare} from './paths.js'

const mix=(a,b,t)=>a+(b-a)*t
const stone=color=>({layer:concrete,color})
const edge=stone(0x88816d)

// Offset adjacent segments to their intersection at each bend. Sampling
// between those shared rows keeps the inner shoulder around the hairpin.
function section(points,i){
 const [x,z]=points[i]
 function normal(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  return [dz/len,-dx/len]
 }
 const prev=Math.max(i,1),next=Math.min(points.length-2,i)
 const [u,v]=normal(points[prev-1],points[prev])
 const [a,b]=normal(points[next],points[next+1])
 const k=1/(1+u*a+v*b)
 return {x,z,nx:(u+a)*k,nz:(v+b)*k}
}

function track(g,height,{id,r,points}){
 const gate=id===608336277
 const gravel=stone(gate?0xb2aa97:id===608336291?0xa69880:0xa8a092)
 let prev,dist=0
 for(let i=1;i<points.length;i++){
  const a=section(points,i-1),b=section(points,i)
  const len=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.ceil(len/1.55)
  for(let j=prev?1:0;j<=steps;j++){
   const t=j/steps,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),s=dist+t*len
   const gateEnd=gate&&i===points.length-1&&j===steps
   const nx=gateEnd?Math.sin(.493):mix(a.nx,b.nx,t)
   const nz=gateEnd?-Math.cos(.493):mix(a.nz,b.nz,t)
   const w=gate?r:r+flare(s)+.04*Math.sin(1.7*s)
   // Recess the junction and taper each dead end into the grass.
   const recess=gate?.027*Math.max(0,1-s/10):i===points.length-1&&j===steps?.075:0
   const row=[-w-.22,-w,-.74,0,.74,w,w+.22].map((d,k)=>{
    const X=x+nx*d,Z=z+nz*d
    const lift=k===0||k===6?-.025:k===3?.071:k===2||k===4?.05:.056
    return [X,height(X,Z)+lift-recess,Z]
   })
   // Two compressed wheel paths and a pale, gently raised crown.
   const wear=gate?.94:.84+.038*Math.cos(.61*s)
   const shade=[.64,1,wear,1.03,wear,1,.64]
   if(prev)for(let k=0;k<6;k++){
    g.quad(prev.row[k],row[k],row[k+1],prev.row[k+1],k===0||k===5?edge:gravel,
     [prev.shade[k],shade[k],shade[k+1],prev.shade[k+1]])
   }
   prev={row,shade}
  }
  dist+=len
 }
}

function lantern(g){
 const finish=0x373e3c,f=g.near(90)
 g.rod([0,-.14,0],[0,2.49,0],.045,finish)
 g.rod([0,2.47,0],[0,2.76,0],.124,0xe5dfc5,8)
 g.rod([0,2.76,0],[0,2.84,0],.184,finish,8)
 f.rod([0,-.13,0],[0,.21,0],.102,stone(0x827f76))
 f.rod([0,2.42,0],[0,2.48,0],.144,finish,8)
}

// A small boarding kerb on the uphill verge beside the farm turn.
function stop(g,height){
 const road={...southRoad,distances:chainage(southRoad.points)}
 function sample(s){
  const p=station(road,s,-road.w/2)
  return {...p,nx:-Math.cos(p.yaw),nz:Math.sin(p.yaw)}
 }
 const clear=(x,z,r)=>laneClearance(x,z)>r
 const at=road.distances[5]+4.8
 const draw=bus({sample,height,clear},at,1,false)
 if(!draw)return
 draw(g)
 // Continue the low concrete blocks just outside the crushed-stone
 // shoulder. Leave the drive open at the south end of the platform.
 for(const u of [-2.58,-1.58,1.58,2.58,3.58,4.58]){
  const {x,y,z,nx,nz}=sample(at+u)
  const slope=sample(at+u+.5).y-sample(at+u-.5).y
  const b=g.local(x+.57*nx,y,z+.57*nz,Math.atan2(nx,nz))
  b.box(0,-.117,0,.995,.349,.208,stone(0x99988e),0,0,Math.atan(slope))
 }
}

export function lanes({g,height}){
 for(const path of paths)track(g.near(620),height,path)
 const m=g.near(300)
 for(const [x,z] of [[-4,907.8],[-22.25,915.2],[-19.6,935.8],[-12.3,944.4]]){
  lantern(m.local(x,height(x,z),z))
 }
 stop(m,height)
}
