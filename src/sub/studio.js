import * as T from '../../vendor/three/three.module.js'
import {assemble,vessels} from './assemble.js'
const $=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.04
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.01,350)
const key=new T.DirectionalLight(0xfff2dc,2.02)
key.position.set(-2.3,4,2.4)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
const rim=new T.DirectionalLight(0xe2f5ff,2.23)
rim.position.set(3,4,-3)
scene.add(key,key.target,rim,new T.HemisphereLight(0xd6f3ff,0xffe0b9,.74))
// Broad reflected windows in the acrylic and glass.
const data=new Float32Array(256*128*4)
for(let y=0;y<128;y++)for(let x=0;x<256;x++){
 const t=y/128,h=.12+t*.67+((t>.55&&t<.74&&x%71<16)||(t>.81&&x<60)?2.65:0)
 data.set([h*.87,h*.94,h,1],(y*256+x)*4)
}
const env=new T.DataTexture(data,256,128,T.RGBAFormat,T.FloatType)
env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
scene.environment=env;scene.environmentIntensity=.52
const thumb=params.has('thumb')
if(params.has('plain')||thumb)document.body.classList.add('plain')
const {PI,sin,cos,max,min}=Math
let index,model,box,ship,yaw,pitch,zoom,turn=false,frame=0,last=0
const pan=new T.Vector3(),target=new T.Vector3(),direction=new T.Vector3()
function draw(){
 const aspect=innerWidth/innerHeight,portrait=aspect<.73
 camera.aspect=aspect
 camera.updateProjectionMatrix()
 direction.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 const w=box.max.x-box.min.x,z=box.max.z-box.min.z,scale=Math.max(w,z)
 const span=ship?max(36.8/(aspect*.89),17.6/(portrait?.55:.586)):max(scale/(aspect*.74),scale/(thumb?.82:portrait?.48:.73))
 const distance=span/(2*Math.tan(camera.fov*PI/360))/zoom
 target.set(0,ship?4.05:0,0).add(pan)
 camera.position.copy(target).addScaledVector(direction,distance)
 camera.lookAt(target)
 camera.setViewOffset(innerWidth,innerHeight,0,(thumb||params.has('plain')?0:portrait?.14:.073)*innerHeight,innerWidth,innerHeight)
 renderer.render(scene,camera)
}
function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,2))
 renderer.setSize(innerWidth,innerHeight,false);draw()
}
function reset(){
 turn=false;$('spin').setAttribute('aria-pressed','false')
 zoom=ship?.94:thumb?1:.98
 pan.set(0,0,0)
 yaw=ship?-.43:PI-.72;pitch=ship?.14:.28
 draw()
}
function load(i){
 index=(i+vessels.length)%vessels.length
 if(model){scene.remove(model);for(const part of model.children){part.material.dispose();part.geometry.dispose()}}
 const spec=vessels[index]
 model=assemble(spec);ship=index===0
 scene.add(model)
 box=new T.Box3().setFromObject(model,true)
 const extent=box.getSize(new T.Vector3())
 const s=ship?21:2.84
 key.position.set(-2.3,4,2.4).multiplyScalar(s)
 Object.assign(key.shadow.camera,{top:s,bottom:-s,right:s,left:-s,near:.1,far:10*s})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=ship?.018:.003
 key.shadow.bias=-.00017
 document.body.classList.toggle('ship',ship)
 $('title').textContent=spec.name
 $('role').textContent=spec.role
 $('number').textContent='0'+(index+1)+' of 06'
 $('fact').innerHTML=ship?'<b>36.88 m length &nbsp; · &nbsp; 6.13 m beam</b><br>1907 – 1944 &nbsp; / &nbsp; Exterior reconstruction':
 '<b>'+extent.z.toFixed(2)+' m length &nbsp; · &nbsp; '+extent.x.toFixed(2)+' m beam</b><br>One pilot &nbsp; / &nbsp; '+spec.speed.toFixed(2)+' m/s cruise'
 for(const [j,b] of Array.from($('choose').children).entries())b.setAttribute('aria-pressed',j===index)
 reset();resize()
}
function loop(t){
 if(!turn)return
 yaw+=Math.min(.08,(t-last)*.001)*.22
 last=t;draw();frame=requestAnimationFrame(loop)
}
function stop(){cancelAnimationFrame(frame);turn=false;$('spin').setAttribute('aria-pressed','false')}
for(const [i,s] of vessels.entries()){
 const b=document.createElement('button')
 b.textContent=s.name
 b.onclick=()=>{stop();load(i)}
 $('choose').append(b)
}
$('reset').onclick=reset
$('top').onclick=()=>{stop();pitch=PI/2-.0001;yaw=ship?0:PI/2;pan.set(0,ship?-4.05:0,0);zoom=1;draw()}
$('side').onclick=()=>{stop();pitch=0;yaw=ship?0:PI/2;pan.set(0,0,0);zoom=ship?.96:1;draw()}
$('spin').onclick=()=>{if(turn)return stop();turn=true;$('spin').setAttribute('aria-pressed','true');last=performance.now();frame=requestAnimationFrame(loop)}
const fingers=new Map()
canvas.onpointerdown=e=>{stop();fingers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
 const prev=fingers.get(e.pointerId)
 if(!prev)return
 const other=[...fingers.values()].find(p=>p!==prev)
 const dx=e.clientX-prev[0],dy=e.clientY-prev[1]
 if(other){
  const dist=p=>max(3,Math.hypot(other[0]-p[0],other[1]-p[1]))
  zoom=T.MathUtils.clamp(zoom*dist([e.clientX,e.clientY])/dist(prev),.4,9)
 }else if(e.shiftKey||e.buttons===2){
  const factor=camera.position.distanceTo(target)*.6/innerHeight
  pan.add(new T.Vector3(-dx,dy,0).applyQuaternion(camera.quaternion).multiplyScalar(factor))
 }else{yaw-=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.008,-1.55,1.55)}
 fingers.set(e.pointerId,[e.clientX,e.clientY]);draw()
}
canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.0012*e.deltaY),.4,9);draw()}
addEventListener('keydown',e=>{if(e.code==='ArrowRight'||e.code==='ArrowLeft'){stop();load(index+(e.code==='ArrowRight'?1:-1))}})
addEventListener('resize',resize)
load(max(0,vessels.findIndex(v=>v.id===params.get('model'))))
document.body.dataset.ready='yes'
