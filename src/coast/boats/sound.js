import {cruise} from './crossing.js'

// Approximate signatures for this fleet. The cable ferry has a midships drive
// and a continuous hull wash. The two screw boats have a blade pulse aft.
const profiles={
 ferry: {cruise,hz:42,blades:0, idle:.76,aft:0,  depth:.85,radius:22},
 netter:{cruise:2.5, hz:52,blades:25,idle:.53,aft:3.4,depth:.96,radius:13},
 launch:{cruise:6,   hz:96,blades:72,idle:.37,aft:3.5,depth:.65,radius:10}
}

// Match the visible three-blade screws to their nominal blade-passage
// frequencies. Integrate once per route for smooth turns and clock seeks.
export function shaftAngle({kind,pose,period}){
 const {blades,cruise}=profiles[kind]
 const steps=4*period,angle=new Float64Array(steps+1)
 for(let i=0;i<steps;i++){
  const load=Math.min(1,pose((i+.5)/4).speed/cruise)
  angle[i+1]=angle[i]+Math.PI*2*blades*(.5+.5*load)/12
 }
 return clock=>{
  const laps=Math.floor(clock/period)
  const t=4*(clock-laps*period),i=Math.min(steps-1,Math.floor(t))
  return laps*angle[steps]+angle[i]+(t-i)*(angle[i+1]-angle[i])
 }
}

// Bake short, repeatable mono loops once per hull type. Uneven firing, a
// decaying knock and coloured noise keep the motor from sounding like a tone.
function loops(ctx,{hz,blades}){
 const rate=12000,length=rate*4,lap=480,tau=2*Math.PI
 const engine=ctx.createBuffer(1,length,rate),wash=ctx.createBuffer(1,length,rate)
 const a=engine.getChannelData(0),b=wash.getChannelData(0)
 let seed=hz,low=0,flow=0,dc=0
 function noise(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
 }
 for(let i=0;i<length+lap;i++){
  const t=i/rate,drift=.14*Math.sin(tau*.75*t)+.035*Math.sin(tau*3.25*t)
  const phase=hz*t+drift,cycle=phase%1
  const air=noise(),water=noise()
  low+=.055*(air-low)
  flow+=.14*(water-flow)
  // The cable ferry has an electric winch. Give the rollers a softer,
  // slowly varying hum and the wire a fine grain as it feeds through.
  const motor=blades
   ? (Math.sin(tau*cycle*1.56)+.19*air)*Math.exp(-3*cycle)*(.8+.14*Math.sin(tau*phase/4))+.82*low
   : .16*Math.sin(tau*phase)+.10*Math.sin(2*tau*phase)+(.85+.25*Math.sin(tau*phase/8))*low+.10*air
  dc+=.009*(motor-dc)
  const pulse=blades ? .24*Math.sin(tau*(blades*t+drift)) : 0
  const rush=(flow+.18*water)*(.76+pulse+.14*Math.sin(tau*1.25*t))
  // Overlap the last 40 ms with the start so even the noise loops smoothly.
  const j=i%length,k=i<length ? 0 : j/lap
  a[j]=k*a[j]+(1-k)*(motor-dc)
  b[j]=k*b[j]+(1-k)*rush
 }
 return {engine,wash}
}

function voice(ctx,master,samples,slot,profile,load){
 const level=ctx.createGain(),filter=ctx.createBiquadFilter(),spray=ctx.createGain()
 const pan=ctx.createStereoPanner?.()
 level.gain.value=0
 spray.gain.value=0
 filter.type='lowpass'
 filter.Q.value=-3
 spray.connect(filter)
 filter.connect(level)
 level.connect(pan??master)
 pan?.connect(master)
 function layer(buffer,destination,rate){
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.playbackRate.value=rate
  source.loop=true
  source.connect(destination)
  source.start(0,(slot*.763)%buffer.duration)
  return source
 }
 const motor=layer(samples.engine,filter,profile.idle+(1-profile.idle)*load)
 const wash=layer(samples.wash,spray,.5+.5*load)
 function stop(){
  motor.stop();wash.stop()
  level.disconnect();pan?.disconnect()
 }
 return {profile,motor,wash,level,filter,spray,pan,stop}
}

export function engineSound(){
 let ctx,master,enabled=false,disposed=false,last
 const voices=[],samples=new Map(),page=globalThis.document

 function gate(open){
  const now=ctx.currentTime,g=master.gain
  g.cancelScheduledValues(now)
  g.setTargetAtTime(open?1:0,now,open ? .05 : .012)
  // The field guide can stop simulation frames without sending a pause.
  if(open)g.setTargetAtTime(0,now+.8,.06)
 }
 function visibility(){
  if(page.hidden){gate(false);last=null}
 }
 function close(){
  enabled=false
  last=null
  if(!ctx)return
  page?.removeEventListener('visibilitychange',visibility)
  for(const v of voices)v?.stop()
  voices.length=0
  samples.clear()
  master?.disconnect()
  ctx.close?.()?.catch(()=>{})
  ctx=master=null
 }
 async function enable(on){
  if(!on||disposed){close();return false}
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext
  if(!Audio)return false
  let request
  try{
   if(!ctx){
    request=ctx=new Audio()
    master=ctx.createGain()
    master.gain.value=0
    master.connect(ctx.destination)
    page?.addEventListener('visibilitychange',visibility)
   }
   request=ctx
   if(ctx.state!=='running')await ctx.resume()
   if(ctx!==request)return false
   enabled=true
   return true
  }catch{
   if(ctx===request)close()
   return false
  }
 }
 function update({camera,air,paused,dt},vessels){
  if(!enabled)return
  if(paused||page?.hidden){gate(false);last=null;return}
  const {x,y,z}=camera.position,right=camera.matrixWorld?.elements
  air??=y>=0
  const vx=last?x-last.x:0,vy=last?y-last.y:0,vz=last?z-last.z:0
  // Ignore jumps between map spots when estimating the listener's velocity.
  const invDt=dt>0&&Math.hypot(vx,vy,vz)<35*dt?1/dt:0
  last={x,y,z}
  const now=ctx.currentTime,c=air?343:1480
  gate(true)
  while(voices.length>vessels.length)voices.pop()?.stop()
  for(let i=0;i<vessels.length;i++){
   const boat=vessels[i],p=profiles[boat.kind]
   const s=Math.sin(boat.yaw),f=Math.cos(boat.yaw)
   const dx=boat.x+p.aft*s-x,dy=-p.depth-y,dz=boat.z+p.aft*f-z
   const d=Math.max(.1,Math.hypot(dx,dy,dz)),range=air?175:480
   let v=voices[i]
   if(d>=range){
    v?.level.gain.setTargetAtTime(0,now,.06)
    continue
   }
   const load=Math.min(1,Math.abs(boat.speed)/p.cruise)
   if(!v||v.profile!==p){
    v?.stop()
    if(!samples.has(p))samples.set(p,loops(ctx,p))
    v=voices[i]=voice(ctx,master,samples.get(p),i,p,load)
   }
   // Positive speed is local -Z. Closing speeds raise both playback rates.
   const source=boat.speed*(dx*s+dz*f)/d
   const listener=(vx*dx+vy*dy+vz*dz)*invDt/d
   const shift=(c+listener)/(c-source)
   const fade=Math.min(1,(range-d)/(.3*range))
   const gain=(air ? .066 : .21)*(.18+.82*load)*fade*p.radius/Math.hypot(d,p.radius)
   const side=right?dx*right[0]+dy*right[1]+dz*right[2]:dx
   v.pan?.pan.setTargetAtTime(.85*side/Math.hypot(d,2),now,.045)
   v.level.gain.setTargetAtTime(gain*(p.blades?1:load),now,.07)
   v.filter.frequency.setTargetAtTime(180+(air?2250:720)/(1+d/52),now,.08)
   v.motor.playbackRate.setTargetAtTime((p.idle+(1-p.idle)*load)*shift,now,.16)
   v.wash.playbackRate.setTargetAtTime((.5+.5*load)*shift,now,.12)
   v.spray.gain.setTargetAtTime(load*(p.blades?1.1:.68),now,.11)
  }
 }
 function dispose(){disposed=true;close()}
 return {enable,update,dispose}
}
