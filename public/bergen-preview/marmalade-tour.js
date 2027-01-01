import {bergenAsset} from './assets.js'
import * as T from '../../vendor/three/three.module.js'
import {marmalade} from './marmalade.js'

// Start this walk only from the explicit Marmalade tour link.
export async function follow(city,jump,available,scene,camera){
 const path=await (await bergenAsset('marmalade-route.json')).json()
 const {root,pose}=marmalade()
 city.add(root)
 const previousRender=scene.onBeforeRender
 let frameEye=null
 // Normal navigation raises Observer to 1.65 m above ground. Apply the low
 // film lens only to this tour's main pass. Release it on manual input.
 function lowLens(renderer,world,lens,target){
  previousRender.call(this,renderer,world,lens,target)
  if(lens===camera&&frameEye&&available()){
   lens.position.copy(frameEye)
   lens.updateMatrixWorld(true)
  }
 }
 scene.onBeforeRender=lowLens
 const {min,max,PI,sin,cos,atan2}=Math,clip=x=>min(1,max(0,x)),ease=x=>clip(x)**2*(3-2*clip(x))
 const p=(s,y=1)=>{
   const k=min(path.length-1,max(0,s*10)),i=min(Math.floor(k),path.length-2),a=path[i],b=path[i+1],v=k-i
   return new T.Vector3(a[0]+v*(b[0]-a[0]),a[y]+v*(b[y]-a[y]),a[2]+v*(b[2]-a[2]))
 }
 const at=s=>p(s+.37).sub(p(s-.37)).setY(0).normalize()
 const speed=1.32,length=(path.length-1)*.1,t0=4.2,ramp=1.3,span=length/speed+ramp,dur=t0+span+5.4

 function place(t){
  const u=t-t0,v=span-u,rest=1-ease(u/ramp),arrival=ease((u-span)/3.6)
  const s=u<0?0:v<0?length:u<ramp?speed*u*u/(2*ramp):v<ramp?length-speed*v*v/(2*ramp):speed*(u-ramp/2)
  const w=clip(min(u,v)/ramp),base=p(s),forward=at(s)
  const ground=z=>p(s+z,3).y-base.y
  const pitch=Math.atan2(ground(.22)-ground(-.22),.44)
  root.position.copy(base)
  root.rotation.order="YXZ";root.rotation.y=atan2(forward.x,forward.z);root.rotation.x=-pitch
  const start=1-ease((t-.6)/4.2)
  const turning=.62*sin(t*.59)*ease((sin(.71*t)+.4)*.81)
  pose(t,s,w,turning*w+.61*sin(start*PI)+arrival*.17,(z,x)=>ground(z)-z*sin(pitch)+x*path[Math.round(s*10)][4])
  const follow=p(s-.98),dir=at(s-.98)
  const swing=(.32*sin(t*.32)+.12*sin(t*.78))*(.23+.77*ease((p(s,6).y-.29)*1.55))
  const side=new T.Vector3(-dir.z,0,dir.x)
  const d=1.49+.145*sin(t*.37)-.29*(start+arrival)
  const alpha=PI*(start*.975+arrival*.91)
  const angled=1-(1-start)*(1-arrival)
  const centre=p(s),look=p(s+1.1)
  const eye=p(s-d,5)
  if(s<d)eye.addScaledVector(forward,s-d)
  eye.addScaledVector(side,swing*(1-angled))
  const axis=new T.Vector3(-forward.z,0,forward.x)
  const close=centre.clone().addScaledVector(forward,-d*cos(alpha)).addScaledVector(axis,1.07*sin(alpha))
  eye.lerp(close,angled===0?0:ease(angled*4))
  eye.y=p(max(0,s-d*(1-angled)),5).y+.54+.06*sin(t*.62)+.014*cos(t*1.11)-.25*angled

  const to=centre.clone().lerp(look,.42*(1-angled))
  to.y=p(s,5).y+.315+.035*sin(t*.27)-.093*angled
  to.addScaledVector(axis,.15*sin(t*.25)*(1-angled))
  eye.applyMatrix4(city.matrixWorld)
  const aim=to.applyMatrix4(city.matrixWorld).sub(eye).normalize()
  frameEye=eye.clone()
  jump({x:eye.x,y:eye.y,z:eye.z,heading:atan2(aim.x,-aim.z)*180/PI,tilt:Math.asin(aim.y)*180/PI})
 }
 const box=document.createElement('div')
 box.id='marmalade-walk'
 box.innerHTML=`<style>
 #marmalade-walk{position:fixed;left:50%;top:max(11vh,78px);transform:translateX(-50%);z-index:10;display:flex;align-items:center;gap:12px;max-width:94vw;box-sizing:border-box;padding:7px 12px 7px 18px;background:#051e25ee;color:#f9f8f2;font:500 14px/1.2 system-ui;border:1px solid #a4e3de62;border-radius:24px;box-shadow:0 4px 16px #00151829}
 #marmalade-walk button{background:#edfdfa12;color:inherit;border:none;cursor:pointer;min-height:30px;padding:0 10px;border-radius:16px;font:inherit}
 #marmalade-walk button:first-of-type{background:#9bf2d9;color:#042824;min-width:72px}
 #marmalade-walk button:hover{filter:brightness(1.12)}
 #marmalade-walk input{width:clamp(60px,21vw,300px);accent-color:#9bf2d9}
 #marmalade-walk output{font-variant-numeric:tabular-nums;text-align:right;min-width:46px;color:#bde4da}
 @media(max-width:600px){#marmalade-walk{gap:6px}#marmalade-walk strong{display:none}}
 </style><strong>Marmalade</strong><button>Pause</button><input aria-label="Walk position" type="range" min="0" max="${dur}" value="0" step=".05"><output>0 m</output><button aria-label="Leave walk">×</button>`
 document.body.append(box)
 const [play,exit]=box.querySelectorAll('button'),bar=box.querySelector('input'),readout=box.querySelector('output')
 const ctr=new AbortController()
 let live=true,time=0,last=0,frame=0,seek=true
 function draw(){
  play.textContent=time>=dur?'Replay':live?'Pause':'Resume'
  bar.value=time
  readout.textContent=Math.round(max(0,min(length,(time-t0-ramp/2)*speed)))+' m'
 }
 const stop=()=>{live=false;frameEye=null;seek=false;draw()}
 play.onclick=()=>{play.blur();if(time>=dur){time=0;live=true}else live=!live;draw()}
 bar.oninput=()=>{time=Number(bar.value);seek=true;draw()}
 for(const event of ['pointerdown','wheel','keydown'])window.addEventListener(event,e=>{
  if(!box.contains(e.target)||event==='keydown'&&e.target!==bar&&/^(Arrow|Key|Space)/.test(e.code))stop()
 },{capture:true,signal:ctr.signal})
 function close(){
  if(scene.onBeforeRender===lowLens)scene.onBeforeRender=previousRender
  cancelAnimationFrame(frame)
  ctr.abort();box.remove();root.removeFromParent()
  const used=new Set()
  root.traverse(o=>{if(o.geometry)used.add(o.geometry);if(o.material){used.add(o.material);if(o.material.map)used.add(o.material.map)}})
  for(const a of used)a.dispose()
 }
 exit.onclick=close
 function tick(now){
  if(!city.parent)return close()
  const dt=last?min(.12,(now-last)/1000):0
  last=now
  if(!document.hidden&&available()&&(live||seek)){
   if(live)time=min(dur,time+dt)
   place(time);seek=false
   if(time>=dur)live=false
   draw()
  }
  frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
