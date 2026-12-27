import * as T from '../../../vendor/three/three.module.js'
import {random,width,rail} from './common.js'
import {half} from './hull.js'
import {funnelFrame} from './funnel.js'
import {seaFan} from './fan.js'
import {thicket} from './ivory.js'
import {sponges} from './cups.js'
import {plumes} from './plumes.js'
import {polyps} from './polyps.js'
import {glowField,spores,tissue} from './bloom-light.js'

const V=T.Vector3
const {sin,cos,PI,min,max}=Math
const paleFan=seed=>seaFan(seed,true).scale(.76,1,1.25)
const species=[
 // generator, bend at the tip in metres per metre, reflected RGB
 [seaFan,.031,[63,17,3]], [thicket,.003,[39,30,23]],
 [sponges,.007,[73,28,3]], [plumes,.084,[2,89,133]], [polyps,.025,[20,3,3]],
 [paleFan,.043,[24,33,47]]
]
const fan=0,ivory=1,cup=2,pen=3,mat=4,pale=5

// A deliberately fictional bloom, as if a seep had opened under the keel.
// Grow outward from fracture lines and sediment banks. Use the simulator's
// own ship and terrain coordinates so the colonies travel with their hosts.
export function garden(uniforms,ship,inverse,floor,gravity){
 const rand=random(0x1944beef),range=(a,b)=>a+rand()*(b-a)
 const group=new T.Group(),surface=tissue(uniforms),field=glowField(uniforms,inverse)
 group.name='Masfjord · bloom'
 ship.add(group)
 const lists=species.map(()=>[[],[]]),batches=[],dust=[]
 const up=gravity.clone().negate()
 function plant(kind,p,h,dir,angle){
  const y=dir.clone().normalize()
  const tangent=new V(1,0,0).projectOnPlane(y).normalize()
  const x=tangent.applyAxisAngle(y,angle??range(-PI,PI)),z=new V().crossVectors(x,y)
  const foot=p.clone().addScaledVector(y,-min(.05,h*.047))
  const transform=new T.Matrix4().makeBasis(x,y,z)
   .scale(new V(h*range(.79,1.19),h,h*range(.86,1.08))).setPosition(foot)
  const color=new T.Color(range(.86,1.1),range(.72,1.09),range(.77,1.12))
  if(kind===pen)color.setRGB(.75,range(.6,1.1),range(.8,1.19))
  if(kind===mat)color.setRGB(range(.63,1.17),range(.3,1.11),range(.25,1.51))
  lists[kind][rand()<.5?0:1].push({transform,color,h})
  field.paint(p,.24+h*(kind===mat?2:.69),[0,0,0,kind===mat?83:175])
  if(kind===mat)return
  const tip=p.clone().addScaledVector(y,h*.78)
  field.paint(tip,.43+h*(kind===pen?2.55:1.73),[...species[kind][2],0])
  if((kind!==pen&&kind!==pale)||h<.28)return
  if(kind===pen)dust.push(...tip.toArray(),-1.74*h)
  for(let i=0;i<h*11;i++)
   dust.push(tip.x+range(-h,h),tip.y+range(-.22,.82),tip.z+range(-h,h),range(.014,.056))
 }

 // Broad fan crowns rise above separate knolls of low polyps. The broken
 // funnel and eel galleries have their own lanes of open sand.
 function bed(kind,x,z,h,angle){
  const p=new V(x,floor(x,z),z)
  const normal=new V(floor(x-.19,z)-floor(x+.19,z),.38,floor(x,z-.19)-floor(x,z+.19)).normalize()
  const dir=normal.lerp(up,kind===mat?0:.68).add(new V(range(-.2,.2),0,range(-.18,.18)))
  plant(kind,p,h,dir,angle)
 }
 function bank(x,z,h,a,kind){
  bed(kind,x,z,h,a)
  for(let i=0;i<15;i++){
   const t=i*2.4+range(-.45,.45),r=h*(.17+i*.057)
   const u=cos(t)*r,v=sin(t)*r*.57
   const k=i<2?kind:i<6?(kind===pen?ivory:pen):i<8?cup:mat
   const s=(i<2?range(.48,.78):i<6?range(.24,.55):i<8?range(.18,.29):range(.116,.255))
   bed(k,x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v,s*h,k===fan?a+range(-.93,.93):undefined)
  }
 }
 const banks=[
  [-1.2,1.3,3.9,-.27,fan],[.7,2.15,2.7,.51,pen],[1.9,3.9,1.65,.16,ivory],
  [3.35,3.12,2.31,.84,pen],[5.3,3.85,1.9,-.48,ivory],[6.2,7.97,3.26,.41,fan],
  [9.64,4.82,4.38,.15,fan],[11.65,6.18,2.9,-.35,pen],[13,9.6,2.74,.82,ivory],
  [16.98,5.07,3.6,-.68,pen],[21.1,5.9,4.2,.11,fan],[22.7,8.2,2.3,-.64,ivory],
  [24.65,4.63,2.98,.8,pen],[29,5.49,3.8,.16,fan],[33.56,4.46,3.2,.88,ivory],
  [37.6,3.88,2.6,1.16,pen],[39,-2.1,3.6,1.54,fan],[35.89,-3.36,1.8,-.28,cup],
  [31.84,-6.41,3.76,-.88,fan],[29.18,-4.55,3.04,.39,pen],
  [27.79,-5.6,2.19,-.9,ivory],[25.34,-4.12,2.38,-.49,fan],[23.27,-4.29,1.53,.3,pen],
  [21.23,-4.42,2.6,.25,ivory],[19.29,-5.48,3.36,-.48,fan],[19.41,-8.7,2.3,-.24,pen],
  [21.47,-9.83,1.7,-.41,fan],[22.9,-10.95,1.24,.11,ivory],[26.95,-7.9,1.28,-.87,pen],
  [16.32,-5.34,3.6,-.12,pen],[13,-6.3,2.8,.77,cup],[10.12,-4.8,3.51,-.38,fan],
  [6.7,-6.27,2.45,.47,ivory],[3.27,-3.74,3.63,-.8,pen],[-1.52,-2.79,2.8,.62,fan]
 ]
 for(const args of banks)bank(...args)

 // Follow plate curvature. Keep the port name and hawse, the conger dens
 // and the fish patrol above the window line open.
 function wall(kind,x,y,side,h,angle){
  const z=half(x,y)*side
  const dir=new V((half(x-.1,y)-half(x+.1,y))*5,0,side).normalize()
  dir.y=kind===fan?1.15:kind===mat?.04:range(.06,.91)
  plant(kind,new V(x,y,z),h,dir,angle)
 }
 function vein(x,y,side,h,kind){
  wall(kind,x,y,side,h,kind===fan?range(-.23,.23):undefined)
  for(let i=0;i<20;i++){
   const dx=range(-.92,.92),dy=dx*.4+range(-.37,.37)
   const u=x+dx*h,v=y+dy*h
   if(u<.21||u>33.3||v< -1.58||v>rail(u)-.1||u<5.3&&v>2.6&&side>0)continue
   const k=i<3?kind:i<6?cup:i<9?(kind===pale?ivory:pale):mat
   const s=i<3?range(.35,.68):i<9?range(.17,.42):range(.114,.284)
   wall(k,u,v,side,h*s,k===fan?range(-.67,.67):undefined)
  }
 }
 for(const [x,y,h,k] of [
  [.59,.52,.87,ivory],[1.48,.26,.86,pale],[3.12,.04,.76,cup],[5.89,.73,.8,ivory],
  [6.84,2.59,1.06,pale],[8.36,1.12,1.77,fan],[10.38,-.12,1.27,cup],[12.32,1.79,1.76,ivory],
  [15.52,1.16,1.48,fan],[18.26,2.25,1.2,pale],[21.73,.38,1.92,fan],[24.05,1.07,1.24,ivory],
  [27.49,1.4,1.66,pale],[30.13,.12,1.69,cup],[32,1.7,1.05,fan]
 ])vein(x,y,1,h,k)
 for(const [x,y,h,k] of [
  [1.84,1.92,1.67,fan],[4.69,.38,1.31,ivory],[8.15,1.87,1.68,pale],[11.6,.63,2.21,fan],
  [14.12,1.54,1.18,ivory],[17.22,1.77,1.33,pale],[19.12,.73,1.5,fan],[21,.22,1.3,cup],
  [22.62,1.26,1.58,pale],[24.62,.74,1.84,fan],[26.85,-.05,1.13,ivory],
  [28.01,1.32,1.71,pale],[31.37,.65,1.88,fan]
 ])vein(x,y,-1,h,k)

 for(const [x,side,h,k] of [[.32,1,.78,pale],[5.9,1,1.28,fan],[8.5,1,.83,ivory],
  [10.9,1,1.57,pale],[2,-1,1.08,ivory],[7.33,-1,1.74,pale],[11.36,-1,2.25,fan],
  [29,-1,1.33,fan],[31.8,1,1.46,ivory],[34.8,-1,1.29,pale]]){
  for(let i=0;i<8;i++){
   const u=max(.19,x+(i===0?0:range(-.94,.94)*h))
   const y=u>18&&u<31.25?3.69:rail(u)-.02
   const scale=i?range(.15,.56):1
   plant(i<3?k:i<5?cup:mat,new V(u,y,side*width(u)),h*(i<5?scale:scale*.43),
    new V(range(-.26,.26),1,side*range(.05,.78)),range(-.61,.61))
  }
 }

 // Growth creeps up the broken frame, never across the wheel and dial.
 for(const [x,z,h,k] of [[15.75,1.25,1.2,fan],[16.42,1.29,.78,ivory],[17.19,.79,.74,pale],
  [17.8,.42,.55,cup],[15.57,-.47,.59,pale],[16.28,-1.63,.73,ivory],[17.16,-1.51,.62,pale],
  [16.74,.4,.29,cup],[16.09,-.67,.28,ivory],[17.4,-.98,.25,cup]]){
  for(let i=0;i<12;i++){
   const p=new V(x,4.43,z)
   if(i)p.add(new V(range(-.45,.45)*h,0,range(-.41,.41)*h))
   plant(i<2?k:i<5?cup:mat,p,h*(i?range(.14,.49):1),new V(range(-.23,.22),1,range(-.28,.33)),range(.94,1.96))
  }
 }
 for(const [x,y,z,k,h] of [[15.62,6.25,1.42,pale,.51],[15.59,6.22,.93,ivory,.38],
  [15.46,5.42,-2.04,fan,1.07],[16.36,6.14,1.48,cup,.37],[17.1,5.73,1.23,ivory,.34]]){
  plant(k,new V(x,y,z),h,up,1.38)
 }

 // Broken banks low down along the bow. Bare stretches still reveal the
 // plating. Taller crowns frame the approach from outside the patrol lane.
 bed(fan,-2.17,.44,4.73,-.33)
 bed(pen,1.28,2.22,3.16,.23)
 bed(pen,3.79,6.8,2.87,-.15)
 bed(fan,7.43,6.72,4.84,.45)
 bed(fan,9.14,7.61,3.45,.94)
 bed(pen,9.65,6.94,3.27,1.42)
 for(let i=0;i<58;i++){
  const u=range(1.6,11.3),v=-.61+.6*sin(u*.74)+range(-.55,.47)
  wall(i%7===0?cup:mat,u,v,1,range(.12,.43))
 }
 for(let i=0;i<25;i++){
  const t=range(.19,.95),x=16.36+.76*t,z=1.48-.25*t
  plant(i%6?mat:cup,new V(x,6.14-.41*t,z),range(.05,.185),new V(.4,range(.1,1),-.54))
 }
 // Small clusters just inside the upper lip. Use the deformed funnel
 // surface itself so the roots follow the crushed section of the rim.
 const frame=funnelFrame({floor})
 for(let i=0;i<19;i++){
  const t=range(-.09,1.47)
  const dir=frame.up.clone().multiplyScalar(cos(t)).addScaledVector(frame.across,sin(t))
  plant(i%6?mat:cup,frame.point(range(9.87,10.08),t*16/PI),range(.052,.159),dir)
 }
 // Instance by form, then use a size-sorted prefix for reduced detail.
 for(let i=0;i<lists.length;i++)for(let v=0;v<2;v++){
  const list=lists[i][v].sort((a,b)=>b.h-a.h)
  const [make,flex]=species[i],g=make(19441+27*i+v)
  g.setAttribute('flex',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(flex),1))
  const mesh=new T.InstancedMesh(g,surface,list.length)
  mesh.name='Bloom · '+make.name+' '+(v+1)
  list.forEach(({transform,color},j)=>{
   mesh.setMatrixAt(j,transform)
   mesh.setColorAt(j,color)
  })
  mesh.computeBoundingSphere()
  group.add(mesh)
  const count=h=>list.filter(item=>item.h>=h).length
  batches.push({mesh,full:list.length,mid:count(.36),low:count(.79)})
 }
 const drift=spores(uniforms,dust)
 group.add(drift)
 function update(distance2,near,full){
  group.visible=full||distance2<80**2
  if(!group.visible)return
  drift.visible=full||distance2<31**2
  const d=Math.sqrt(distance2),fade=T.MathUtils.smoothstep
  const fine=near==='low'?0:1-fade(d,16,26)
  const mid=1-fade(d,26,43),large=1-fade(d,53,80)
  for(const b of batches){
   b.mesh.count=full?b.full:Math.round(fine*(b.full-b.mid)+mid*(b.mid-b.low)+large*b.low)
  }
 }
 return {update,dispose:field.dispose}
}
