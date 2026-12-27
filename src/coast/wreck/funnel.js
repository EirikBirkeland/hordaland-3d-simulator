import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,min,max,exp}=Math
const V=T.Vector3
const sides=32
const levels=[5.1,5.46,5.73,6.04,6.33,6.62,6.98,7.28,7.63,8,8.28,8.6,8.93,9.21,9.54,9.86,10.1]
const angle=i=>2*PI*i/sides
const wrap=i=>(i+sides)%sides
const rust=new T.Color(0x995433)
const iron=0x6e4c39

// Upper funnel section on its side. Retain the original funnel heights as
// coordinates along the wreckage so the two band edges line up with the refit.
export function funnelFrame(w){
 const a=new V(20,w.floor(20,-6.24),-6.24)
 const b=new V(25,w.floor(25,-7.06),-7.06)
 const axis=b.clone().sub(a).normalize()
 const across=new V().crossVectors(axis,new V(0,1,0)).normalize()
 const up=new V().crossVectors(across,axis)
 const centre=a.lerp(b,.5)
 centre.y+=.49

 // A ragged lower tear, two creases, flattened underside and a crushed lip.
 function point(h,i,offset=0){
  const t=angle(i)
  const torn=max(0,1-(h-5.1)/.36)
  const shift=torn*(.13*sin(11*t)+.08*cos(5*t)-.08*cos(7*t))
  const squash=exp(-((h-6.24)**2)/.41)*(1-.43*sin(t))
  const lip=exp(-((h-9.86)**2)/.29)
  const r=.814-.020*(h-5.1)+.018*cos(3*t+2*h)+.011*sin(5*t-h)
   -.255*squash*exp(11*(cos(t-.39)-1))
   -.29*lip*exp(8*(cos(t+.31)-1))+.077*torn*sin(6*t)+offset
  return centre.clone().addScaledVector(axis,h-7.6+shift+.018*sin(3*t+h))
   .addScaledVector(up,r*cos(t)*.81-.025*squash)
   .addScaledVector(across,r*sin(t)*1.08+.043*sin(h*2))
 }

 return {point,axis,across,up}
}

export function funnel(w){
 const frame=funnelFrame(w),{point}=frame
 const xyz=[],rgb=[],index=[]
 // Bounds of plate loss in courses and circumferential steps.
 const holes=[[3,5,3,6],[11,13,29,31],[8,9,21,23]]
 function vertex(p,color){
  rgb.push(color.r,color.g,color.b)
  return xyz.push(p.x,p.y,p.z)/3-1
 }
 function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
 function hole(j,i){
  return holes.find(([lo,hi,a,b])=>j>=lo&&j<hi&&i>=a&&i<b)
 }
 function intact(j,k){
  const i=wrap(k)
  if(j<0||j>=levels.length-1)return false
  if(j===0&&(i===29||i===28||i===5))return false
  return !hole(j,i)
 }
 const shell=new Map()
 function skin(j,k,inside,band=false){
  const i=wrap(k),key=(j*sides+i)*3+Number(inside)+2*Number(band)
  if(shell.has(key))return shell.get(key)
  const t=angle(i),h=levels[j]
  const patina=sin(7*t-h)*.21+cos(3*t+h*5)*.19+.14*cos(11*t+h*9)
  // UBB-KK-N-306-104 and Dykking both show one continuous pale band
  // on a dark stack. Leave patches of enamel between the rusty seams.
  const col=new T.Color(inside?0x514036:band?0xe1d9bf:0x30373a)
  if(inside)col.multiplyScalar(.75-.61*sin(PI*(h-5.1)/5))
  else col.lerp(rust,max(0,min(1,(band?.13:.24)+patina+(j<2?.3:0))))
  col.multiplyScalar(.84+.16*cos(t)+.12*patina)
  const id=vertex(point(h,i,inside?-.029:0),col)
  shell.set(key,id)
  return id
 }
 // Fold each torn plate inward or outward from the undisturbed grid.
 // Adjacent strips sample the same lip at their shared corners.
 function tear([lo,hi,a,b],[j,i],[k,l],A,B,C,D){
  const lip=[]
  for(let s=0;s<=4;s++){
   const h=levels[j]+(levels[k]-levels[j])*s/4,t=i+(l-i)*s/4
   const noise=sin(43*t+29*h)*cos(17*t-38*h)
   const f=.30+.21*noise+.086*cos(8*h-5*t)
   const x=t+((a+b)/2-t)*f,y=h+((levels[lo]+levels[hi])/2-h)*f
   const bend=.082*sin(3*t+6*h)+.041*noise
   const edge=rust.clone().multiplyScalar(1.12+noise*.52)
   lip.push([vertex(point(y,x,bend),edge),vertex(point(y,x,bend-.029),edge.multiplyScalar(.42))])
  }
  for(let n=0;n<4;n++){
   const [p,q]=lip[n],[r,s]=lip[n+1]
   index.push(n<2?A:B,p,r,n<2?D:C,s,q)
   quad(p,q,s,r)
  }
  index.push(A,lip[2][0],B,D,C,lip[2][1])
 }
 for(let j=0;j<levels.length-1;j++)for(let i=0;i<sides;i++){
  if(!intact(j,i))continue
  const corners=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]]
  const band=levels[j]>=6.98&&levels[j]<8.28
  const out=corners.map(([y,x])=>skin(y,x,false,band))
  const bore=corners.map(([y,x])=>skin(y,x,true))
  quad(...out)
  quad(bore[3],bore[2],bore[1],bore[0])
  // Close exposed plate edges, including all the corrosion holes.
  const adjacent=[[j-1,i],[j,i+1],[j+1,i],[j,i-1]]
  for(let k=0;k<4;k++){
   if(intact(...adjacent[k]))continue
   const q=(k+1)%4
   const loss=hole(...adjacent[k])
   if(loss)tear(loss,corners[k],corners[q],out[k],out[q],bore[q],bore[k])
   else{
    const edge=id=>vertex(new V().fromArray(xyz,3*id),rust)
    quad(edge(out[q]),edge(out[k]),edge(bore[k]),edge(bore[q]))
   }
  }
 }

 // Rolled rim and reinforcing bands follow the buckles of the shell.
 for(const h of [6.98,8.28,9.69,10.1]){
  const section=h===9.69?
   [[-.045,-.022],[-.032,-.066],[.034,-.066],[.039,-.022]]:
   h<10?
   [[-.041,-.009],[-.031,.022],[.022,.029],[.038,-.009]]:
   [[-.066,-.009],[-.042,.04],[.01,.05],[.045,.015],[.029,-.063],[-.041,-.06],[-.058,-.021]]
  let previous
  for(const [dh,dr] of section){
   const row=[]
   for(let i=0;i<sides;i++){
    const c=new T.Color(iron).lerp(rust,.43+.33*cos(3*angle(i)+h))
    row.push(vertex(point(h+dh,i,dr),c.multiplyScalar(dr<0?.5:1.2)))
   }
   if(previous)for(let i=0;i<sides;i++){
    const k=wrap(i+1)
    quad(previous[i],previous[k],row[k],row[i])
   }
   previous=row
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 g.computeVertexNormals()
 w.add(g,null)

 whistle(w,frame)
 stays(w,frame)
 footing(w)

 // Bolt heads at the band seams and two longitudinal laps.
 function rivet(h,i,dr){
  w.tube(point(h,i,dr-.014).toArray(),point(h,i,dr+.014).toArray(),.021,0x916549,true,6,.014)
 }
 for(const h of [6.98,8.28,10.1])for(let i=0;i<sides;i++)rivet(h,i,h>10?.047:.026)
 for(const i of [8,24])for(let j=1;j<levels.length-1;j++){
  const h=levels[j]
  w.tube(point(h,i).toArray(),point(levels[j+1],i).toArray(),.017,iron,true,6)
  if(h!==6.98&&h!==8.28)rivet(h,i,.016)
 }
}

// The narrow line on the forward face is interpreted as the whistle pipe,
// as on the afloat reconstruction. The bell, valve and breaks are conjectural.
function whistle(w,{point,axis,up}){
 const bronze=0x97855d,patina=0x647768,dark=0x2c302b
 const stations=[5.21,5.84,6.33,6.98,7.63,8.28,8.93,9.12]
 const path=stations.map(h=>point(h,26,.151+.034*cos(5*h)))
 w.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),19,.052,9),patina)
 const bore=d=>path[0].clone().lerp(path[1],d).toArray()
 w.tube(bore(.021),bore(-.004),.036,dark,true,9)
 for(const i of [2,4,6]){
  const seat=point(stations[i],26,-.01),p=path[i]
  w.tube(seat.toArray(),p.toArray(),.042,iron)
  const along=d=>p.clone().addScaledVector(axis,d).toArray()
  w.tube(along(-.036),along(.036),.069,iron,false,10)
  w.tube(along(-.027),along(.018),.074,bronze,true,10)
 }
 const base=path.at(-1)
 const end=(d,v=0)=>base.clone().addScaledVector(axis,d).addScaledVector(up,v).toArray()
 const turn=(profile,tint,detail=false)=>{
  const g=new T.LatheGeometry(profile.map(([d,r])=>new T.Vector2(r,d)),14)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis))
  w.add(g.translate(...base.toArray()),tint,detail)
 }
 // Valve seat, open annular slot, and the curved shoulder of the bell.
 turn([[-.066,.042],[-.05,.078],[-.028,.078],[-.023,.062],[.048,.062],[.062,.094],[.088,.094],[.088,.026]],bronze)
 w.tube(end(.08),end(.139),.033,dark,false,8)
 turn([[.151,.034],[.121,.084],[.123,.096],[.146,.096],[.154,.088],[.316,.088],[.335,.081],[.352,.052],[.355,.014]],patina)
 w.tube(end(.344),end(.377),.026,bronze,false,6)
 w.tube(end(.292),end(.307),.091,bronze,true,12)
 w.tube(end(.018,.042),end(-.04,.19),.016,bronze,true,6)
 w.tube(end(-.04,.19),end(-.427,.146),.008,iron,true,5)

 // Bottom end, still clamped to the standing shell on the promenade.
 const stub=[new V(21.58,4.06,0),new V(21.62,4.51,0),new V(21.625,4.75,-.03),new V(21.54,4.95,-.18)]
 w.add(new T.TubeGeometry(new T.CatmullRomCurve3(stub),9,.052,9),patina)
 w.tube([21.62,4.51,0],[21.79,4.51,0],.042,iron)
 w.tube([21.617,4.46,0],[21.622,4.56,0],.075,bronze,false,10)
 const cut=d=>stub[3].clone().lerp(stub[2],d).toArray()
 w.tube(cut(.072),cut(-.01),.036,dark,true,9)
}

// The flared uptake and its broken shell live in hull.js. This seating
// follows their slight rake and leaves the interior of the uptake visible.
function footing(w){
 const section=[[1.12,3.726],[1.21,3.743],[1.207,3.788],[1.113,3.791]]
 const g=new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),40)
 w.add(g.translate(22.5,0,0),iron)
 for(let i=0;i<24;i++){
  const a=(i+.5)*PI/12
  const bolt=(x,y,r,missing)=>{
   const p=d=>[x+r*cos(a),y+d,r*sin(a)]
   if(missing)w.tube(p(-.008),p(.003),.017,0x2b2924,true,6)
   else w.tube(p(-.009),p(.025),.024,i%4?0x956849:0x756657,true,6,.021)
  }
  bolt(22.5,3.79,1.167,i===7||i===19)
  bolt(22.55,4.425,.875,i===9||i===13||i===14)
 }
}

// Two stays remain on the exposed side of the upper band. The forward
// one bends over the steam pipe. Both disappear into sediment at the ends.
function stays(w,{point,axis,up,across}){
 const bed=(x,z,h=.012)=>new V(x,w.floor(x,z)+h,z)
 for(const s of [-1,1]){
  const i=2+s,eye=point(8.28,i,.087)
  const tangent=across.clone().multiplyScalar(cos(angle(i))).addScaledVector(up,-sin(angle(i)))
  const plate=d=>point(8.28+d,i,.041).toArray()
  w.tube(plate(-.113),plate(.113),.04,iron,false,7)
  const q=new T.Quaternion().setFromUnitVectors(new V(0,0,1),tangent)
  w.add(new T.TorusGeometry(.067,.017,5,12).applyQuaternion(q).translate(...eye.toArray()),0x9a6b44)
  const start=eye.clone().addScaledVector(axis,s*.06)
  const line=s<0?
   [start,point(8.05,0,.028),point(7.86,-2,.025),point(7.71,-4,.106),point(7.57,-6,.255),
    bed(22.17,-7.93,.176),bed(22.04,-8.13,.041),bed(21.67,-8.31),bed(21.06,-8.23),
    bed(20.79,-8.49),bed(20.86,-8.92),bed(21.36,-9.08,-.038)]:
   [start,point(8.51,4,.027),point(8.7,6,.024),point(8.96,8,.045),
    bed(24.57,-5.52,.091),bed(24.83,-5.34),bed(25.54,-5.18),bed(26.13,-5.38,-.046)]
  const curve=new T.CatmullRomCurve3(line)
  w.add(new T.TubeGeometry(curve,3*line.length,.017,6),0x554238)
  w.tube(curve.getPoint(.032).toArray(),curve.getPoint(.061).toArray(),.028,0x876d4e,true,8)
 }
}
