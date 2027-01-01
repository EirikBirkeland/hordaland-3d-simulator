const clamp=v=>Math.max(0,Math.min(1,v))
const reference=6000

// Pressure in the collector over successive 720° cycles of a twin-pulse V4.
// Both pressure and intake aperture run on the same crank. Pitch follows the
// tachometer continuously, so there is no canned acceleration / shift clip.
function crank(ctx,noise){
 const rate=48000,period=rate*120/reference,n=period*89
 const exhaust=ctx.createBuffer(1,n,rate),intake=ctx.createBuffer(1,n,rate)
 const pressure=exhaust.getChannelData(0),aperture=intake.getChannelData(0)
 const pulse=x=>x*Math.exp(1-x)
 for(let lap=0;lap<n;lap+=period){
  for(const angle of [0,90,290,380]){
   const start=lap+Math.round((angle+2*noise())*period/720)
   const strength=.83+.14*noise(),width=13+2.5*noise()
   for(let i=0;i<period*.44;i++){
    const j=(n+start+i)%n,x=i*720/(width*period)
    // The negative pressure wave following blowdown is broader and weaker.
    pressure[j]+=strength*(pulse(x)-pulse(x/3)/3)
    aperture[(j+period/4)%n]+=strength*pulse(x/3.6)
   }
  }
 }
 return {exhaust,intake}
}

// Two short impacts as the fork takes the load and the rear tyre settles.
// A harder strike excites more high-frequency tyre scrub and frame rattle.
function touchdown(ctx,master,contact,noise){
 const rate=24000,buffer=ctx.createBuffer(1,rate*.48,rate)
 const wave=buffer.getChannelData(0)
 const hard=clamp((.55*contact.incidence+.45*Math.abs(contact.angle))/(Math.PI/6))
 for(const [delay,gain] of [[0,.72],[contact.settle,.48]]){
  let grit=0
  const start=Math.round(delay*rate)
  for(let i=start;i<wave.length;i++){
   const t=(i-start)/rate,hit=1-Math.exp(-1100*t)
   grit+=.45*(noise()-grit)
   const thud=Math.sin(6.283*(61*t+.88*(1-Math.exp(-60*t))))*Math.exp(-29*t)
   const ring=Math.sin(6.283*344*t)*Math.exp(-50*t)
   const scuff=grit*Math.exp(-22*t)
   wave[i]+=gain*hit*((.23+.65*hard)*thud+.17*hard*ring+(.2+hard)*scuff)
  }
 }
 const s=ctx.createBufferSource()
 s.buffer=buffer;s.connect(master);s.start()
}

function voice(ctx,master){
 let seed=570
 const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1
 const {exhaust,intake}=crank(ctx,noise)
 const air=ctx.createBuffer(2,96000,24000)
 for(let channel=0;channel<2;channel++){
  const samples=air.getChannelData(channel)
  for(let i=0;i<samples.length;i++)samples[i]=noise()
 }
 const sources=[],start=ctx.currentTime
 function loop(buffer,to,offset=0){
  const s=ctx.createBufferSource()
  s.buffer=buffer;s.loop=true
  s.connect(to);s.start(start,offset);sources.push(s)
  return s.playbackRate
 }
 function level(to,initial=0){
  const g=ctx.createGain()
  g.gain.value=initial;g.connect(to)
  return g
 }
 function filter(type,hz,q,to){
  const f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to)
  return f
 }
 const mix=level(master,.83)
 const echo=level(master),reflection=ctx.createDelay(.1)
 reflection.delayTime.value=.054
 mix.connect(reflection)
 reflection.connect(filter('lowpass',1300,-3,echo))
 const pipe=level(mix),chamber=filter('peaking',210,.8,pipe)
 chamber.gain.value=4
 const tone=filter('lowpass',500,-2,chamber)
 const rpm=loop(exhaust,filter('highpass',60,-3,tone))
 const breath=level(mix),inlet=filter('bandpass',850,.75,breath)
 const valve=level(inlet),sync=loop(intake,valve.gain)
 loop(air,valve)
 const wind=level(master),road=level(master)
 loop(air,filter('lowpass',520,-4,wind),1.37)
 const contact=filter('bandpass',270,.85,road)
 loop(air,contact,2.43)
 const boost=level(mix),jet=filter('bandpass',1200,1.35,boost)
 loop(air,jet,.75)

 let gear=0,shiftEnd=0,lastContact
 function run(drive,throttle){
  const now=ctx.currentTime,v=drive.speed
  const target=(param,value,time=.05)=>param.setTargetAtTime(value,now,time)
  if(!gear)rpm.value=sync.value=drive.rpm/reference
  else if(drive.gear!==gear)shiftEnd=now+.09
  gear=drive.gear
  // Short torque cut while changing gears, with some slip at launch.
  const open=throttle&&!drive.braking&&!drive.airborne
  if(drive.contact&&drive.contact!==lastContact&&drive.contact.age<.12)
   touchdown(ctx,master,drive.contact,noise)
  lastContact=drive.contact
  const boosted=open&&drive.nitro
  target(boost.gain,boosted?.19:0,boosted?.035:.075)
  target(jet.frequency,880+drive.rpm*.085)
  const load=open?(now<shiftEnd ? .12 : 1):0
  const idle=clamp((3200-drive.rpm)/1900)
  const revs=drive.rpm+idle*(load*1150+32*Math.sin(now*8)+21*Math.sin(now*19))
  const high=clamp(revs/14200)
  target(rpm,revs/reference,.036)
  target(sync,revs/reference,.036)
  target(pipe.gain,.14+.06*high+.19*load+(boosted?.06:0),.025)
  target(tone.frequency,450+360*high+load*(500+430*high))
  target(breath.gain,.06+.05*high+.17*load,.032)
  target(inlet.frequency,490+570*high+370*load)
  target(echo.gain,drive.flag===1 ? .34 : 0,.16)
  // Wind grows rapidly at first and levels out behind the screen.
  target(wind.gain,.28*v/(40+v),.15)
  target(road.gain,drive.airborne?0:(drive.offroad ? .34 : .075)*clamp(v/18))
  target(contact.frequency,drive.offroad?145:270+1.5*v)
 }
 function stop(){
  for(const s of sources)s.stop()
 }
 return {run,stop,reset(){gear=shiftEnd=0}}
}

// Filter broadband air noise into low exhaust rumble and turbine hiss.
// Reuse the vehicle mixer so both modes honour the same master volume.
function turbine(ctx,master){
 const air=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate)
 for(let c=0;c<2;c++){
  const samples=air.getChannelData(c)
  for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1
 }
 const stream=ctx.createBufferSource()
 stream.buffer=air;stream.loop=true
 function band(type,hz,q){
  const f=ctx.createBiquadFilter(),gain=ctx.createGain()
  f.type=type;f.frequency.value=hz;f.Q.value=q;gain.gain.value=0
  stream.connect(f);f.connect(gain);gain.connect(master)
  return {f:f.frequency,g:gain.gain}
 }
 const bass=band('lowpass',200,2),wind=band('bandpass',950,.7),fan=band('bandpass',1800,13)
 stream.start()
 let last=-1
 function run(s){
  const now=ctx.currentTime
  if(now-last<.04)return
  last=now
  const power=s.throttle,speed=Math.min(1,s.speed*.003),boost=s.afterburner?1:0
  bass.f.setTargetAtTime(145+140*power+55*boost,now,.24)
  bass.g.setTargetAtTime(.72+1.1*power+.35*boost,now,.16)
  wind.g.setTargetAtTime(.04+.18*speed+.055*boost,now,.18)
  fan.f.setTargetAtTime(1040+1180*power,now,.31)
  fan.g.setTargetAtTime(.035+.047*power,now,.22)
 }
 return {run,stop(){stream.stop();stream.disconnect()},reset(){}}
}

export function bikeEngine(){
 const page=globalThis.document
 let ctx,master,motor,idleTimer,disposed=false,active=false,volume=.5
 function setVolume(value){
  if(Number.isFinite(value))volume=clamp(value)
 }
 async function unlock(){
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext
  if(disposed||!Audio)return false
  try{
   if(!ctx){
    ctx=new Audio()
    master=ctx.createGain()
    master.gain.value=0;master.connect(ctx.destination)
    page?.addEventListener('visibilitychange',visibility)
   }
   if(ctx.state!=='running')await ctx.resume()
   return !disposed&&ctx.state==='running'
  }catch{return false}
 }
 function silence(){
  if(!active)return
  const now=ctx.currentTime
  master.gain.cancelScheduledValues(now)
  master.gain.setTargetAtTime(0,now,.018)
  active=false;motor.reset()
  // Retire the looping sources after the fade if we stay parked.
  idleTimer=setTimeout(()=>{motor.stop();motor=null},300)
 }
 function visibility(){if(page.hidden)silence()}
 function update(drive,throttle,paused){
  if(!ctx||disposed||ctx.state!=='running')return
  if(!drive||paused||page?.hidden||!volume)return silence()
  if(!active)clearTimeout(idleTimer)
  const create=drive.jet?turbine:voice
  if(motor?.create!==create){
   motor?.stop()
   motor=create(ctx,master)
   motor.create=create
  }
  motor.run(drive,throttle)
  active=true
  // Fade even if the simulator stops sending frames with the throttle open.
  const now=ctx.currentTime
  master.gain.cancelScheduledValues(now)
  master.gain.setTargetAtTime(volume,now,.04)
  master.gain.setTargetAtTime(0,now+.85,.065)
 }
 function dispose(){
  if(disposed)return
  disposed=true
  clearTimeout(idleTimer)
  page?.removeEventListener('visibilitychange',visibility)
  motor?.stop();master?.disconnect()
  ctx?.close()?.catch(()=>{})
  ctx=master=motor=null
 }
 return {unlock,update,setVolume,dispose}
}
