import * as T from '../../../vendor/three/three.module.js'
import {reef} from './reef.js'

// Leave the wading flat open. Wrack, scattered eelgrass and the wrasse
// shelter along the darker margins of both mouths of the cove.
function meadow(env){
 const {ctx,rand,height,valid,add}=env
 const up=new T.Vector3(0,1,0),spin=new T.Quaternion(),face=new T.Quaternion()
 const scale=new T.Vector3()
 const patches=[]
 function plant(id,x,z,s,y){
  if(!ctx.green.isClear(x,z,.13)||!valid(x,y+.18,z,.12))return
  const n=ctx.terrain.normal(x,z)
  if(n.y<(id==='eelgrass'?.94:.58))return
  face.setFromUnitVectors(up,n.lerp(up,.7).normalize())
  face.multiply(spin.setFromAxisAngle(up,rand()*Math.PI*2))
  const a=add(id,x,y,z,s)
  a.mat.compose(a.pos,face,scale.setScalar(s))
  a.shade=.16*Math.sin(x*2+z)+rand()*.12-.06
  a.tint=.16*(rand()-.5)
 }
 for(const [cx,cz,r,spread,amount] of [
  [-540,-280,2.6,6,18],[-528,-262,3.2,6,15],[-519,-253,4,5,14],
  [-553,-276,4,4,11],[-407,-253,2.8,5,19],[-396,-249,3.4,6,21],
  [-403,-239,3.8,6,18]
 ]){
  const patch=[]
  for(let i=0;i<amount;i++){
   const t=rand()*Math.PI*2,k=Math.sqrt(rand())
   const z=cz+Math.sin(t)*k*spread,x=cx+Math.cos(t)*k*r+.34*Math.sin(z*1.7)
   const y=height(x,z)
   if(y> -1.45||y< -12||patch.some(([u,v])=>(x-u)**2+(z-v)**2<.10))continue
   patch.push([x,z])
   const id=y> -2.7?(rand()<.6?'knotted-wrack':'bladderwrack'):
    y< -6?(rand()<.7?'sugar-kelp':'oarweed'):rand()<.92?'eelgrass':'dulse'
   plant(id,x,z,.7+.51*rand(),y)
  }
 }
 for(const [x,z,...residents] of [
  [-546,-279,'ballan-wrasse','corkwing','goldsinny'],
  [-533,-263,'goldsinny','corkwing'],[-521,-252,'ballan-wrasse','rock-cook'],
  [-408,-249,'corkwing','rock-cook'],[-397,-244,'goldsinny','corkwing'],
  [-553,-266,'pollack','ballan-wrasse']
 ])patches.push({x,y:height(x,z),z,residents})
 return reef(env,[[patches,patches.length]])
}

export function grunneviken(ctx){
 const x=-442.8,z=-392
 ctx.spots.push(
  {id:'grunneviken',name:'Grunnevika',x,y:ctx.terrain.height(x,z)+1.65,z,heading:183,tilt:-17},
  {id:'grunnevikholmen',name:'Grunnevikholmen',x:-465,y:69,z:-102,heading:8,tilt:-27}
 )
 ctx.wildlife.community(meadow,548013)
}
