import * as T from '../../../vendor/three/three.module.js'

export function droplets(){
 // A small, reusable spray. Keep each drop on a ballistic arc until re-entry.
 const drops=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(48*3),3).setUsage(T.DynamicDrawUsage)
 const velocity=new Float32Array(xyz.array.length)
 for(let i=0;i<xyz.count;i++)xyz.setY(i,-2)
 drops.setAttribute('position',xyz)
 const spray=new T.Points(drops,new T.PointsMaterial({color:0xd6eeef,size:.018,transparent:true,opacity:.68,depthWrite:false}))
 spray.frustumCulled=false
 spray.visible=false
 let cursor=0
 function emit(a,b,speed){
  for(let j=0;j<16;j++){
   const angle=j*2.4,v=.4+Math.random()*.8,i=cursor
   cursor=(cursor+1)%xyz.count
   velocity[i*3]=Math.cos(angle)*v
   velocity[i*3+1]=1+Math.random()*Math.min(2.6,.7+.34*speed)
   velocity[i*3+2]=Math.sin(angle)*v
   xyz.setXYZ(i,a,.02,b)
  }
 }
 function update(dt){
  spray.visible=false
  for(let i=0;i<xyz.count;i++){
   if(xyz.getY(i)<=0)continue
   velocity[i*3+1]-=9.81*dt
   xyz.setXYZ(i,xyz.getX(i)+dt*velocity[i*3],xyz.getY(i)+dt*velocity[i*3+1],xyz.getZ(i)+dt*velocity[i*3+2])
   if(xyz.getY(i)<=0)xyz.setY(i,-2)
   else spray.visible=true
  }
  if(spray.visible)xyz.needsUpdate=true
 }
 function clear(){
  spray.visible=false
  for(let i=0;i<xyz.count;i++)xyz.setY(i,-2)
 }
 return {spray,emit,update,clear}
}
