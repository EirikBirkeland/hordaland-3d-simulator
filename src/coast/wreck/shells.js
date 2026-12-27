import * as T from '../../../vendor/three/three.module.js'
import {deck,width,breadth,random} from './common.js'

const {cos,sin,PI}=Math

// Keep the smallest shells flush on the sharply curved counter. Use
// the same straight plate spans as the after bulwark in hull.js.
function skin(x,y){
 if(y<deck(x))return breadth(x,y)
 const start=31.16,span=36.88-start,step=span/Math.ceil(span/.117)
 if(x<start)return width(x)
 const i=(x-start)/step,t=i-Math.floor(i)
 const a=start+step*Math.floor(i)
 return (1-t)*width(a)+t*width(a+step)
}

export function shells(w){
 const rand=random(3657),points=[],colors=[],indices=[]
 const tint=new T.Color()
 function vertex(p,c,light){
  tint.setHex(c).multiplyScalar(light)
  colors.push(tint.r,tint.g,tint.b)
  return points.push(p.x,p.y,p.z)/3-1
 }
 function join(a,b,n){
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   indices.push(a+i,a+j,b+i,a+j,b+j,b+i)
  }
 }
 function shadeMouth(ring,n,center){
  const tip=vertex(center,0x312e25,.5)
  for(let i=0;i<n;i++)indices.push(ring+i,ring+(i+1)%n,tip)
 }
 function frame(x,y,side){
  const dx=(skin(x+.002,y)-skin(x-.002,y))*250
  const dy=(skin(x,y+.002)-skin(x,y-.002))*250
  const normal=new T.Vector3(-dx,-dy,side).normalize()
  const along=new T.Vector3(1,0,dx*side).normalize()
  return {p:new T.Vector3(x,y,side*skin(x,y)),normal,along,up:normal.clone().cross(along)}
 }
 function barnacle(x,y,side,r){
  const {p,normal,along,up}=frame(x,y,side)
  const phase=rand()*2*PI,h=(.82+.56*rand())*r
  const rim=p.clone().addScaledVector(normal,h).addScaledVector(up,r*(rand()-.5)*.38)
  const start=points.length/3,light=.65+.35*rand()
  // Six fluted wall plates with a pale lip around a recessed opening.
  for(const [k,f,c] of [[0,1.11,0x99826a],[1,.71,0xffefd8],[2,.36,0x69584f]]){
   for(let i=0;i<6;i++){
    const a=phase+i*PI/3,scale=f*r*(.92+.16*rand())
    const v=(k?rim:p).clone().addScaledVector(along,scale*cos(a))
     .addScaledVector(up,scale*sin(a)*(k===2?.66:1))
     .addScaledVector(normal,k===0?-.003:k===1?r*(rand()-.5)*.23:-h*.14)
    vertex(v,c,light*(i%2?.72:1))
   }
  }
  join(start,start+6,6)
  join(start+6,start+12,6)
  shadeMouth(start+12,6,rim.addScaledVector(normal,-.42*h))
 }
 function tubeWorm(x,y,side,direction){
  // Encrusting, tapering chalk tube. Only the flared last few mm stand
  // off the plate. Each section is anchored to the hull independently.
  const span=.072+rand()*.065,phase=rand()*PI*2,r=.0036+.003*rand()
  const slope=(rand()-.5)*.26,light=.65+.32*rand()
  const path=[]
  for(let i=0;i<=10;i++){
   const u=i/10,t=span*u*direction
   const f=frame(x+t,y+slope*t+.012*sin(phase+u*7),side)
   f.p.addScaledVector(f.normal,r*(i===0?-.39:i<9?.13:i===9?.93:2.75))
   path.push(f)
  }
  for(let i=0;i<=10;i++){
   const {p,normal}=path[i],base=points.length/3
   const axis=path[Math.min(i+1,10)].p.clone().sub(path[Math.max(i-1,0)].p).normalize()
   const u=normal.clone().cross(axis).normalize(),v=axis.clone().cross(u)
   const radius=r*(i===10?1.24:.32+i*.07)
   for(let j=0;j<5;j++){
    const a=j*PI*2/5
    const q=p.clone().addScaledVector(u,radius*cos(a)).addScaledVector(v,radius*sin(a))
    vertex(q,i===10?0xfff2dc:0xecdcc5,light*(.72+.28*sin(a)))
   }
   if(i)join(base-5,base,5)
   if(i===10){
    for(let j=0;j<5;j++){
     const a=j*PI*2/5
     vertex(p.clone().addScaledVector(u,.72*radius*cos(a)).addScaledVector(v,.72*radius*sin(a)),0x594e3c,.8)
    }
    join(base,base+5,5)
    shadeMouth(base+5,5,p.clone().addScaledVector(axis,-r*.7))
   }
  }
 }

 // Denser, larger adults near the centres. Small outliers and tubes
 // connect the patches, leaving clearances for the leads and name.
 const sites=[[.41,.64,7],[1.11,.39,11],[1.97,.1,8],[3.18,.082,7],
              [4.33,.13,8],[6.14,.094,6],[8.06,.23,10],[16.39,.1,6],
              [24.3,-.236,6],[31.93,-.204,7],[33.14,.149,6],[34.34,.123,10],[35.35,.15,7]]
 for(const side of [-1,1])for(const [station,h,count] of sites){
  const x=station+(rand()-.5)*.1,y=deck(x)+h
  for(let i=0;i<count;i++){
   const a=i*2.4+rand()*.45,f=Math.sqrt(i)
   const r=(.018+.01*rand())*(1-.52*i/count)
   barnacle(x+.044*f*cos(a),y+.023*f*sin(a),side,r)
  }
  const dir=rand()<.5?-1:1
  tubeWorm(x+.075*dir,y+.014,side,dir)
  if(rand()<.59)tubeWorm(x-.073*dir,y-.026,side,-dir)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 w.add(g,null,true)
}
