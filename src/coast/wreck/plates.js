import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'

const {sin,cos,PI}=Math,V=T.Vector3
const iron=0x564c43,rust=0x80533d,scale=0x986743,oxide=0x433a34

// Detached shell, angle frames and a crushed boat davit. The scatter is
// interpretive. Heights are relative to the bed in the listing ship's frame.
export function plates(w){
 const rand=random(238703)
 function bed(x,z,h){
  return new V(x,w.floor(x,z)+h,z)
 }
 function axis(x,z,yaw){
  const c=cos(yaw),s=sin(yaw)
  return (u,v,h)=>bed(x+u*c-v*s,z+u*s+v*c,h)
 }
 function link(a,b,r,color,detail=false,n=10,r2=r){
  w.tube(a.toArray(),b.toArray(),r,color,detail,n,r2)
 }
 const pos=[],rgb=[],idx=[],tint=new T.Color()
 function point(p,col,light=1){
  pos.push(p.x,p.y,p.z)
  tint.setHex(col).multiplyScalar(light)
  rgb.push(tint.r,tint.g,tint.b)
  return pos.length/3-1
 }
 function quad(a,b,c,d){
  idx.push(a,b,c,a,c,d)
 }
 // Mesh both faces and the torn edges, including the inside of the breach.
 // Fold the inboard end into the silt. The other end peels up at the tear.
 function sheet(x,z,angle,length,width,lift,hole){
  const at=axis(x,z,angle),cols=10,rows=5,grid=[]
  const solid=(i,j)=>i>=0&&i<cols&&j>=0&&j<rows&&
   !(i===cols-1&&j===0)&&!(i===0&&j===rows-1)&&
   !(hole&&((i===6&&(j===1||j===2))||(i===7&&j===2)))
  for(let i=0;i<=cols;i++){
   grid[i]=[]
   for(let j=0;j<=rows;j++){
    if((i===0&&j===rows)||(i===cols&&j===0))continue
    const u=i/cols,v=j/rows
    const torn=i===cols||i===0||hole&&i>=6&&i<=8&&j>=1&&j<=3
    const h=-.081+.147*u+.043*sin(4*u+v)+lift*(u**4)*(.24+.84*v)
      +.076*sin(PI*v)*sin(PI*u)+.07*(rand()-.5)*(torn?1:.28)
    const p=at(length*(u-.5+(rand()-.5)*(torn ? .098 : .022)),
               width*(v-.5+(rand()-.5)*(torn ? .14 : .036)),h)
    const q=p.clone()
    q.y-=.017
    const color=h<.019?0x756959:torn?rust:rand()<.45?0x77523c:iron
    grid[i][j]=[point(p,color,.65+rand()*.61),point(q,oxide,.83)]
    // Two lines of heads remain along seams. Some fasteners have pulled out.
    if((j===1||j===4)&&i>0&&i<cols&&!torn&&h>.004&&rand()>.18){
     const foot=p.clone(),tip=p.clone()
     foot.y-=.012
     tip.y+=.016
     link(foot,tip,.021,rand()<.75?scale:oxide,true,7,.013)
    }
   }
  }
  function edge([a,b],[c,d]){
   const rim=[a,b,d,c].map(i=>point(new V().fromArray(pos,3*i),scale))
   quad(...rim)
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   if(!solid(i,j))continue
   const a=grid[i][j],b=grid[i][j+1],c=grid[i+1][j+1],d=grid[i+1][j]
   quad(a[0],b[0],c[0],d[0])
   quad(a[1],d[1],c[1],b[1])
   if(!solid(i-1,j))edge(a,b)
   if(!solid(i,j+1))edge(b,c)
   if(!solid(i+1,j))edge(c,d)
   if(!solid(i,j-1))edge(d,a)
  }
 }
 sheet(31.11,-5.88,-.42,2.37,1.27,.22,true)
 sheet(34.41,-7.42,.19,1.72,1.06,.095,false)
 sheet(34.36,5.79,.28,2.61,1.32,.38,true)
 sheet(37.55,7.62,-.61,1.49,.74,.14,false)

 // The rolled frames have a thin upright web and a broad return flange.
 function frame(x,z,angle,length,camber){
  const at=axis(x,z,angle)
  let prev
  for(let i=0;i<=8;i++){
   const f=i/8,run=length*(f-.5),bend=sin(PI*f)
   const rise=camber*bend-.049-.062*f,side=.11*bend,lean=.054*sin(4*f)
   const section=[[0,0],[.122,0],[.122,.015],[.018,.015],[.018+lean,.146],[lean,.146]]
   const ring=section.map(([v,h],j)=>{
    const tear=(i===8 ? .137 : i===0 ? -.093 : 0)*rand()
    return point(at(run+tear,side+v,rise+h),j===5?scale:rust,.75+.33*rand())
   })
   if(prev)for(let j=0;j<6;j++){
    const k=(j+1)%6
    quad(prev[j],ring[j],ring[k],prev[k])
   }
   if(i===0||i===8){
    const [a,b,c,d,e,f]=ring
    if(i===0){
     quad(a,b,c,d)
     quad(a,d,e,f)
    }else{
     quad(a,d,c,b)
     quad(a,f,e,d)
    }
   }
   if(i>0&&i<8&&rise>-.025&&rand()>.18){
    link(at(run,side+.083,rise+.006),at(run,side+.083,rise+.036),.018,iron,true,7,.012)
   }
   prev=ring
  }
 }
 frame(31.12,-7.78,-.36,2.38,.122)
 frame(34.77,-5.21,.43,1.63,.19)
 frame(37.15,-6.04,-.65,2.22,.218)
 frame(32.04,7.91,.33,1.76,.163)
 frame(36.79,5.84,-1.12,1.46,.135)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 w.add(g,null)

 // Collapsed davit. The heel is bedded in sediment, the arm flattened
 // against the slope. Only the lower dogleg and socket remain.
 const heel=bed(29.46,5.31,.068)
 const knee=bed(31.37,5.81,.099)
 const shaft=new T.CatmullRomCurve3([
  heel,bed(30.45,5.56,.105),knee,bed(31.63,5.97,.081),
  bed(31.79,6.22,.047),bed(31.91,6.57,-.021)
 ])
 w.add(new T.TubeGeometry(shaft,21,.066,12),iron)
 const along=knee.clone().sub(heel).normalize()
 const across=along.clone().cross(new V(0,1,0)).normalize()
 const up=across.clone().cross(along)
 const base=(u,v=0,h=0)=>heel.clone().addScaledVector(along,u)
  .addScaledVector(across,v).addScaledVector(up,h)
 link(base(-.044),base(.022),.192,rust,false,20)
 link(base(.013),base(.35),.127,oxide,false,16,.094)
 link(base(.314),base(.384),.105,rust,false,16)
 link(base(.367),base(.392),.119,scale,false,16)
 link(base(1.69),base(1.79),.079,rust,false,14)
 for(let i=0;i<8;i++){
  const v=.155*cos(i*PI/4),h=.155*sin(i*PI/4)
  link(base(-.065,v,h),base(.043,v,h),.019,iron,true,6)
 }
 // Small groups of separated through-bolts, half buried near torn seams.
 for(const [x,z] of [[32.77,-6.25],[35.62,-7.5],[33.17,6.79],[30.18,4.98]]){
  for(let i=0;i<4;i++){
   const a=axis(x+.56*(rand()-.5),z+.46*(rand()-.5),rand()*PI*2)
   const end=a(.012,0,.014)
   link(a(-.07-.11*rand(),0,-.004),end,.013,oxide,true,6)
   link(a(0,0,.014),a(.026,0,.014),.025,rust,true,6)
  }
 }
}
