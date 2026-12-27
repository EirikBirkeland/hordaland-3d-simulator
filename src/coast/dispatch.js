import * as T from '../../vendor/three/three.module.js'

// Opt-in side trips with their own start screen, stopwatch and reset.
const jobs=[
 {title:'Wrong plates',goal:'Hosteland',brief:'Someone wants their V4 back. Get it off the quay and park it in Hosteland before they catch up.',hint:'Follow the mint line. Stop inside the gold marker.'},
 {title:'Excess baggage',goal:'Flesland',brief:'A missing suitcase, a passenger at Flesland and one bike on Bryggen. Deliver the case before the gate closes.',hint:'Speeding raises heat. Stay under the limit to cool off. Stop at the terminal.'},
 {title:'Borrowed wings',brief:'The airport has misplaced a fighter. Take it north through four gates and buzz the Duesund ferry landing.',hint:'A/D bank · ↑/↓ pitch · W/S speed. Aim through each ring in order.'}
]
const gates=[
 [-3920,1150,52600,'Flesland'],[1100,905,45900,'Bergen'],
 [620,790,27400,'Nordhordland'],[338,440,150,'Duesund']
]
const format=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const $=id=>document.getElementById(id)
export function dispatch(number,scene,coast,startRide,startFlight,quit){
 const job=jobs[number-1],flying=number===3,hot=number===2
 if(!job)return
 const hud=document.createElement('section')
 hud.id='dispatch'
 $('ui').append(hud)
 const target=coast.highway.destinations.find(p=>p.name===job.goal)
 const marker=new T.Mesh(flying?new T.TorusGeometry(345,10,8,72):new T.CylinderGeometry(65,65,85,48,1,true),
  new T.MeshBasicMaterial({color:0xffc459,transparent:true,opacity:flying?.84:.24,side:T.DoubleSide,
   fog:false,depthWrite:false,toneMapped:false}))
 scene.add(marker)
 let stage,remaining,elapsed,heat,vehicle,index,progress,seconds,arrow
 function card(message,text,action,label){
  hud.className='briefing'
  hud.innerHTML=`<small>Grand Theft Duesund · 0${number} / 03</small><h2>${message}</h2>
   <p>${text}</p><p>${job.hint}</p><div><button class="pill selected" id="jobGo">${label}</button><button class="pill" id="jobExit">Free roam</button></div>`
  $('jobGo').onclick=action
  $('jobExit').onclick=quit
 }
 function positionGate(){
  const [x,y,z]=gates[index]
  marker.position.set(x,y,z)
  marker.lookAt(vehicle.x,y,vehicle.z)
 }
 function begin(){
  stage='live'
  hud.className='live'
  hud.innerHTML=`<div><b>${job.title}</b><time></time><button title="Leave job" aria-label="Leave job">×</button></div>
   <div><i>↑</i><span></span></div>`
  hud.querySelector('button').onclick=quit
  progress=hud.querySelector('span')
  seconds=hud.querySelector('time')
  arrow=hud.querySelector('i')
 }
 function restart(){
  stage='intro'
  elapsed=heat=index=0
  vehicle=flying?startFlight({x:-4580,z:57445,bearing:7.75}):startRide(hot?'Bergen':'Duesund',job.goal)
  if(!vehicle||!flying&&(!target||vehicle.destination!==job.goal)){
   stage='failed'
   card('No connection','The route is unavailable.',restart,'Retry')
   return
  }
  if(flying)positionGate()
  else marker.position.set(target.x,coast.highway.height(target.x,target.z)+32,target.z)
  remaining=flying?315:Math.ceil(vehicle.remaining/(hot?19:23)+50)
  card(job.title,job.brief+' You have '+format(remaining)+'.',begin,'Start job')
 }
 function finish(won,why){
  stage=won?'won':'failed'
  card(won?'Delivered':'Job failed',why+' · '+format(elapsed)+' elapsed',restart,won?'Play again':'Retry')
 }
 function step(dt){
  if(stage!=='live')return
  const v=vehicle
  elapsed+=dt;remaining-=dt
  const dx=marker.position.x-v.x,dz=marker.position.z-v.z
  const distance=Math.hypot(dx,dz)
  seconds.textContent=format(Math.max(0,Math.ceil(remaining)))
  arrow.style.transform='rotate('+(Math.atan2(dx,-dz)-v.heading)+'rad)'
  if(remaining<=0)return finish(false,'Time ran out')
  const range=distance<1000?Math.round(distance)+' m':(distance/1000).toFixed(1)+' km'
  if(flying){
   const dy=marker.position.y-v.y
   progress.textContent=(index+1)+'/4 · '+gates[index][3]+' · '+range+' · ALT '+marker.position.y+' m'
   if(Math.hypot(dx,dz,dy)<345){
    if(++index===gates.length)return finish(true,'Four gates cleared over Hordaland')
    positionGate()
   }
  }else{
   if(hot){
    const excess=v.speed*3.6-(v.speedLimit||80)
    heat=Math.max(0,heat+dt*(excess>0?excess*.035:-2.5))
    if(heat>=100)return finish(false,'The bike was spotted')
   }
   progress.textContent=(distance<65?'Brake to deliver':job.goal+' · '+range)+(hot?' · Heat '+Math.floor(heat)+'%':'')
   if(distance<65&&v.speed<1.4&&!v.airborne)return finish(true,'Drop complete in '+job.goal)
  }
 }
 restart()
 return {step,restart,get hold(){return stage!=='live'},dispose(){
  marker.removeFromParent();marker.geometry.dispose();marker.material.dispose();hud.remove()
 }}
}
