import {completionMap} from './completion.js'
import {lobsterGame,resident} from './lobster-game.js'
import {wireframe} from './wireframe.js'
import {autosave} from './autosave.js'
import {northLandingGate,southLandingGate} from './coast/boats/crossing.js'
import {onDeck} from './coast/boats/ride.js'
import {southernRoute} from './coast/highway/map.js'
import {spawnChart} from './coast/highway/spawn.js'
import {landmarks,atMasfjordnes,localName} from './coast/highway/places/views.js'
import {wholeScene,setDrawRange} from './screenshot.js'
import {photoAA} from './photo-aa.js'
import {fpsGuard,rideBudget} from './fps.js'
import {preferences} from './preferences.js'
import {performancePanel} from './performance.js'
import {octopus} from './octopus/patterns.js'
import {animateOctopus,designs} from './octopus/skin.js'
import {editor,quickPattern} from './octopus/editor.js'
import {createCoast,coastSteps} from './coast/index.js'
import {loadingScreen} from './loading.js'
import {tuning,waveWind} from './tuning.js'
import {fleet} from './sub/fleet.js'
import {vehicle} from './sub/vehicle.js'
import {updateBrush} from './fjord/brush.js'
import {imageUrl} from './sites.js'
import {finish} from './fjord/optics/finish.js'
import {updateWeather} from './fjord/optics.js'
import {weatherOptions,drawingScale} from './view.js'
import {minimap} from './minimap.js'
import {loadSurfaces} from './surface/maps.js'
import {fork} from './fjord/fork.js'
import {pilotView} from './fjord/helm/camera.js'
import {guestSites} from './fjord/helm/guests.js'
import {releaseInvertebrate} from './fjord/helm/invertebrates.js'
import {bikeEngine} from './coast/bike/engine.js'
import {flight} from './coast/jet/flight.js'
import {dispatch} from './coast/dispatch.js'
import {soundtrack} from './music.js'
import {breath} from './fjord/breath.js'
import * as T from '../vendor/three/three.module.js'
import {sites,loadSite,records} from './sites.js'
import {waterSystem,plankton} from './water.js'
import {reef} from './reef.js'
import {rockRange,readRockDistance,saveRockDistance} from './fjord/rock-range.js'
import {shoals,populate} from './schools.js'
import {locations} from './locations.js'
import {guide,guideSites} from './guide.js'
const $=id=>document.getElementById(id)
const {min,max,abs,PI,round}=Math,rad=PI/180,clamp=T.MathUtils.clamp
const camera=new T.PerspectiveCamera(61,1,.026,220),scene=new T.Scene()
const wires=wireframe(scene,camera,$('wireframe'),notify)
function toggleWires(){wires.toggle();still=''}
const inputs=new Set(),dir=new T.Vector3(),side=new T.Vector3(),ray=new T.Raycaster()
let renderer,renderDive,entries,site,ground,life,marine,water,uni,clock=0,heading=0,tilt=0,paused=false,locked=false
let still='',hoverTimeout,last=0,onClose,drag,stopNotice,stats
const engine=bikeEngine()
let music,localMap,sub,bike,jet,job,coast,engineCoast,aa,fullRange=false
const recollections=new Map()
let diving=false,air,utensil,player
let detailMeters=readRockDistance()
const params=new URLSearchParams(location.search)
let gameMode=params.get('game')==='1',encounter
function syncGame(){
 encounter?.dispose()
 encounter=null
 if(!gameMode||site.index!==0)return
 const animal=resident(life,ground)
 if(animal)encounter=lobsterGame(scene,animal)
}
const session=autosave(params,sites,snapshot)
const loading=loadingScreen(document)
const siteSteps=s=>4+(s.id==='duesund'?coastSteps:0)
const {initial,save:saveSettings}=preferences(params)
let {light,near,photo,showStats,engines,preserveFPS,recordingFrame}=initial
document.documentElement.classList.toggle('recordingFrame',recordingFrame)
function setRecordingFrame(on){
 recordingFrame=on
 document.documentElement.classList.toggle('recordingFrame',on)
 if($('recordingFrame'))$('recordingFrame').checked=on
 $('hover').hidden=true
 resize()
 saveSettings({recordingFrame})
}
const guard=fpsGuard(),budget=rideBudget()
function setGuard(on){
 preserveFPS=on
 guard.reset()
 still=''
 $('fpsGuard').hidden=!on
 $('fpsGuard').setAttribute('aria-pressed',String(on))
 saveSettings({preserveFPS})
}
let clarity=initial.clarity/100,inspection=null
function toggleScreenshot(){
 fullRange=!fullRange
 still=''
 $('screenshotMode').setAttribute('aria-pressed',String(fullRange))
 notify(fullRange?'Unlimited draw distance · '+tune.photoSamples+'× AA · H hides controls':'Normal draw distance')
}
function performanceMode(on){
 showStats=on;still=''
 saveSettings({showStats})
 stats.enable(on)
 if($('display'))$('display').checked=on
}
const view={weather:initial.weather,focus:initial.focus,cinematic:initial.cinematic,supersample:initial.supersample}
const previous=new T.Vector3()
const controlsLive=tuning(initial),tune=controlsLive.state
const lens={cinematic:false,focus:0,supersample:1}
function reportResolution(){
 const label=$('resolution')
 if(!label)return
 const {width,height}=renderer.domElement
 label.textContent=width+' × '+height+' px'+(lens.supersample+.01<view.supersample?' · Resolution capped':'')
}
// Measure the visible canvas once per layout change. The black borders
// belong to the page and never enter the camera, pixel budget or hit tests.
let viewport,screenRatio=1,drawRatio=1
function pointerNDC(e){
 return {x:2*(e.clientX-viewport.left)/viewport.width-1,y:1-2*(e.clientY-viewport.top)/viewport.height}
}
function applyRideBudget(pixels){
 const {width,height}=viewport
 const ratio=Math.min(screenRatio,Math.sqrt(pixels/(width*height)))
 if(ratio===drawRatio)return
 drawRatio=ratio
 lens.supersample=Math.max(1,drawRatio/Math.min(devicePixelRatio,1.45))
 renderer.setDrawingBufferSize(width,height,drawRatio)
 reportResolution()
}
function resize(){
 still=''
 viewport=renderer.domElement.getBoundingClientRect()
 const {width,height}=viewport
 camera.aspect=width/height;camera.updateProjectionMatrix()
 const {ratio,gain}=drawingScale(width,height,devicePixelRatio,view.supersample,renderer.capabilities.maxTextureSize)
 screenRatio=drawRatio=ratio
 lens.supersample=gain
 renderer.setDrawingBufferSize(width,height,ratio)
 reportResolution()
}
function notify(text){
 clearTimeout(stopNotice);$('toast').textContent=text;$('toast').hidden=false
 stopNotice=setTimeout(()=>$('toast').hidden=true,2200)
}
function equip(active){
 if(active&&!diving)setDiving(true)
 $('ui').classList.toggle('hasFork',active)
 utensil.equip(active,active&&paused?clock-.6:clock)
 $('fork').setAttribute('aria-pressed',String(active))
 $('fork').title=active?'Stow fork (F)':'Equip fork (F)'
 still=''
 if(active)notify('Fork · Click to reach or press E')
}
function prod(x=0,y=0){
 if(paused){notify('Resume motion to use the fork');return}
 ray.setFromCamera({x,y},camera)
 utensil.use(clock,ray,life,ground)
}
function remember(){
 if(!ground?.saveResidents||params.has('seed')||params.has('pause'))return
 const state=ground.saveResidents()
 recollections.set(site.id,state)
 try{localStorage.setItem('vestland-residents-1-'+site.id,JSON.stringify(state))}catch{}
}
function leaveSub(){
 if(!sub)return
 camera.position.copy(sub.pos)
 sub.dispose();sub=null
 inputs.clear();drag=null;still=''
 $('fleet').setAttribute('aria-pressed','false')
 $('observer').setAttribute('aria-pressed','true')
 $('console').hidden=true
 $('ui').classList.remove('aboard','insideCabin')
 for(const b of document.querySelectorAll('#touch [data-key="KeyA"],#touch [data-key="KeyD"]'))b.hidden=true
}
function cabin(){
 if(!sub)return
 sub.cockpit=!sub.cockpit
 $('ui').classList.toggle('insideCabin',sub.cockpit)
 $('cabin').textContent=sub.cockpit?'Outside':'Cockpit'
 $('orbit').hidden=sub.cockpit
 still=''
}
function orbit(){
 if(!sub)return
 if(sub.cockpit)cabin()
 sub.orbit=sub.orbit?0:PI*.79
 $('orbit').textContent=sub.orbit?'Chase view':'Bow view'
 still=''
}
function launch(spec){
 closePanel()
 const start=(sub?.pos??camera.position).clone()
 setDiving(false)
 inspection=null
 sub=vehicle(spec,uni)
 scene.add(sub.group)
 sub.place(start,heading*rad,coast?.subGround??ground)
 tilt=0
 inputs.clear();drag=null;still=''
 $('observer').setAttribute('aria-pressed','false')
 $('fleet').setAttribute('aria-pressed','true')
 $('console').hidden=false
 $('ui').classList.add('aboard')
 $('craftName').textContent=spec.name
 $('cabin').textContent='Cockpit'
 $('orbit').textContent='Bow view';$('orbit').hidden=false
 for(const b of document.querySelectorAll('#touch [data-key]'))b.hidden=false
}
function chooseSub(){
 openPanel(`<div class="eyebrow">One pilot</div><h2>Submersibles</h2>
 <div class="fleetList">${fleet.map((s,i)=>`<button data-vessel="${s.id}" aria-pressed="${s===sub?.spec}">
 <img alt="" src="${imageUrl('public/data/craft-'+s.id+'.png')}"><span><b>${s.name}</b><small>${s.role}</small></span><i>0${i+1}</i></button>`).join('')}</div>
 <p>Choose a vessel to launch nearby. Drag to steer, use WASD to move and Space or C for depth. B switches cameras, O shows the bow and Esc leaves the vessel.</p>`)
 for(const b of document.querySelectorAll('[data-vessel]'))b.onclick=()=>launch(fleet.find(s=>s.id===b.dataset.vessel))
}
function riding(active){
 if(active)engine.unlock()
 else engine.update(null,false,true)
 music.ride(active)
 $('ui').classList.toggle('riding',active)
 $('minimap').querySelector('canvas').hidden=active
 $('rideMap').hidden=!active
 $('minimap').title=active?'Road map (M)':'Dive map (M)'
 $('bikeHUD').hidden=!bike
 $('jetHUD').hidden=!jet
 $('ui').classList.toggle('flying',!!jet)
 $('jet').setAttribute('aria-pressed',String(!!jet))
 $('ride').setAttribute('aria-pressed',String(!!bike))
 $('observer').setAttribute('aria-pressed',String(!active))
 for(const b of document.querySelectorAll('#touch [data-key="KeyA"],#touch [data-key="KeyD"]'))b.hidden=!active
 inputs.clear();drag=null;still=''
 $('hover').hidden=true
}
function quitJob(){
 job?.dispose()
 job=null
 if(bike)updateBikeControls()
 inputs.clear();drag=null;still=''
}
function takeJob(number){
 function ride(start,end){
  spawnBike(start,end)
  return bike?.drive
 }
 function fly(point){
  if(jet)resetJet(point)
  else flyJet(null,point)
  return jet?.state
 }
 job=dispatch(number,scene,coast,ride,fly,quitJob)
 if(bike)updateBikeControls()
}
function leaveJet(){
 if(!jet)return
 quitJob()
 jet.dispose()
 delete camera.userData.flightNear
 jet=null
 riding(false)
}
function jetView(change=false){
 if(change)jet.changeView()
 $('jetCamera').querySelector('span').textContent=jet.view.nose?'Chase view':'Nose view'
 still=''
}
function flyJet(saved,from){
 if(locked||!coast)return
 if(jet)return leaveJet()
 const start=from??(bike?.glider??bike?.drive??camera.position)
 const origin={x:start.x,z:start.z,bearing:start.bearing}
 closePanel();setDiving(false)
 inspection=null
 jet=flight(scene,coast,origin,saved)
 riding(true)
 jetView()
 if(!saved)notify('Jet · W/S speed · Shift afterburner · Right-drag to fly')
}
function resetJet(from){
 if(job&&!from)return job.restart()
 jet.reset(from);inputs.clear();drag=null;jetView()
}
function flyover(name){
 // Final approach from the north, aligned with Flesland runway 17.
 if(name==='flesland')return {x:-5211,z:53597,bearing:170.69}
 return [...coast.highway.destinations,...landmarks].find(p=>
  p.name.toLocaleLowerCase('nb')===name||p.id===name)
}
function flightMap(){
 const {map,destinations}=coast.highway
 openPanel(`<div class="eyebrow">Hordaland · Jet</div><div class="mapTitle"><h2>Flight map</h2>${spawnButton()}</div>
  <label>Fly over<select id="flyover"><option value="">Choose a place…</option></select></label>
  <canvas id="chart" width="720" height="720" aria-label="Flight map"></canvas>
  <p>Pick a place to start in the air. Spawn switches to the motorcycle.</p>`)
 $('panel').classList.add('roads')
 $('openSpawn').onclick=spawnPanel
 const select=$('flyover')
 for(const name of [...new Set([...quays,'Flesland',...destinations.map(p=>p.name)])].sort((a,b)=>a.localeCompare(b,'nb')))
  select.add(new Option(name,name))
 const choose=name=>{
  if(!name)return
  const point=flyover(name.toLocaleLowerCase('nb'))
  if(point){quitJob();closePanel();resetJet(point)}
 }
 select.onchange=()=>choose(select.value)
 onClose=map.expand($('chart'),jet.state)
 $('chart').onclick=e=>choose(map.pick($('chart'),e))
}
function leaveBike(){
 if(!bike)return
 quitJob()
 const pilot=bike.glider
 bike.park()
 if(pilot){
  camera.position.set(pilot.x,pilot.y+1.65,pilot.z)
  heading=pilot.heading/rad;tilt=-10
  camera.rotation.set(tilt*rad,-pilot.heading,0,'YXZ')
  camera.updateMatrixWorld()
 }else{
  const {x,y,z,heading:h,tilt:p}=bike.spot
  camera.position.set(x,y,z)
  heading=h;tilt=p
 }
 bike=null
 riding(false)
}
function rideBike(){
 if(locked||!coast)return
 if(bike)return leaveBike()
 closePanel();setDiving(false)
 inspection=null
 bike=coast.motorcycle
 bike.mount()
 riding(true)
 updateBikeControls()
}
// Derive the rating from the displayed km/h. Do not reward slow stretches
// with credit against a later speed violation.
function updateRating(drive,kmh){
 const limit=drive.airborne||drive.offroad||drive.aboard?null:drive.speedLimit
 const excess=limit?max(0,round(100*(kmh-limit)/limit)):null
 const level=excess===null?'idle':excess>=100?'extreme':excess>=50?'high':excess?'over':'within'
 const sign=$('bikeLimit'),score=$('bikeExcess'),row=$('bikeRating')
 const text=excess===null?'–':excess+'%',zone=String(limit??'–')
 if(sign.textContent!==zone)sign.textContent=zone
 if(score.textContent!==text)score.textContent=text
 if(row.dataset.level!==level)row.dataset.level=level
}
function updateBikeControls(){
 const gliding=!!bike.glider
 $('bikeHUD').classList.toggle('gliding',gliding)
 $('bikeHUD').setAttribute('aria-label',gliding?'Paraglider':'Motorcycle')
 $('bikePower').textContent=gliding?'Dive':'Throttle'
 $('bikeDirection').textContent=gliding?'A D':'RMB / A D'
 $('bikeGlide').hidden=gliding
 const jumping=bike.retry
 $('bikeTurn').hidden=gliding
 $('bikeAssist').hidden=gliding||bike.drive.aboard
 $('destination').hidden=jumping
 const island=bike.drive.isolated
 $('bikeReset').querySelector('span').textContent=jumping||job?'Retry':island?'Reset':'Ferry'
 $('bikePark').querySelector('span').textContent=gliding?'Exit':'Park'
 $('bikeReset').title=job?'Retry job (R)':jumping?'Retry jump (R)':island?'Return to '+bike.drive.homeName+' (R)':'Return to the ferry (R)'
 $('bikePark').title=gliding?'Leave paraglider for Observer (Esc)':'Park and dismount (Esc)'
 $('rideTarget').textContent=bike.drive.direction<0&&!bike.drive.mustTurn?bike.drive.homeName:bike.drive.destination
 $('bikeAssist').setAttribute('aria-pressed',String(bike.drive.assisted))
 $('bikeCamera').querySelector('span').textContent=bike.view.cockpit?'Chase':'Helmet'
 still=''
}
function bikeAction(code){
 if(!bike)return
 if(job&&code==='KeyR')return job.restart()
 if(code==='KeyR'&&bike.drive.isolated&&!bike.retry)return spawnBike(bike.drive.homeName)
 if(job&&code==='KeyX')quitJob()
 if(code==='KeyX'&&!bike.glider){bike.deploy();drag=null}
 if(code==='KeyB'){bike.view.cockpit=!bike.view.cockpit;bike.center()}
 if(code==='KeyR'){bike.reset();inputs.clear();drag=null}
 if(bike.glider&&(code==='KeyQ'||code==='KeyZ'))return
 if(code==='KeyQ'){
  if(bike.drive.turn())bike.center()
  else notify('Brake to a stop before turning around')
 }
 if(code==='KeyZ'&&!bike.drive.aboard){
  if(!bike.drive.toggleAssist())notify('Return to the main road to enable steering assist')
  else notify(bike.drive.assisted?'Following route · A/D steer within the road':'Manual steering · A/D turn')
 }
 updateBikeControls()
}
function startJump(){
 quitJob()
 closePanel()
 if(!bike)rideBike()
 if(!bike)return
 inputs.clear()
 bike.challenge(true)
 updateBikeControls()
}
function chooseRoad(name){
 if(!bike||bike.glider)return
 if(job&&name!==bike.drive.destination)quitJob()
 if(!bike.drive.choose(name))return notify('No road connection · Use Spawn to cross the water')
 bike.challenge(false)
 updateBikeControls()
 notify(bike.drive.mustTurn?'Brake and press Q to head back to the junction':name+' · Route highlighted')
}
function landmarkPicker(){
 return `<label class="landmarkPicker">Viewpoint<select id="landmarkSelect">
  <option value="">Choose a view…</option>
  ${landmarks.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}
 </select></label>`
}
function bindLandmarks(){
 const select=$('landmarkSelect')
 if(select)select.onchange=()=>{
  const point=landmarks.find(p=>p.id===select.value)
  if(!point)return
  closePanel()
  if(diving)setDiving(false)
  jumpCoast(point)
 }
}
function rideSouth(){
 closePanel()
 if(!bike)rideBike()
 if(!bike)return
 bike.southStart()
 inputs.clear()
 updateBikeControls()
}
const quays=['Duesund','Masfjordnes']
function spawnBike(place,destination){
 const name=typeof place==='string'?place:place.name
 const point=typeof place==='string'?coast.highway.destinations.find(p=>p.name===place):place
 if(!point&&!quays.includes(name))return
 if(point&&!coast.motorcycle.spawn(point,destination)){
  if($('spawnHint'))$('spawnHint').textContent='No ground here. Pick dry land or turn on road snapping.'
  else notify('No connected road here')
  return
 }
 closePanel()
 if(!bike)rideBike()
 if(!bike)return
 inputs.clear();drag=null
 if(!point){
  if(name==='Duesund'){bike.challenge(false);bike.reset()}
  else bike.southStart()
  if(destination)bike.drive.choose(destination)
 }
 updateBikeControls()
 session.save?.()
 notify(name??(point.exact?'Spawned here':'Spawned on the nearest road'))
}
function spawnPanel(){
 const {map,destinations}=coast.highway
 openPanel(`<button class="eyebrow flat" id="backToMap">← Map</button><h2>Spawn</h2>
 <label>Motorcycle<select id="spawnSelect" aria-label="Spawn at a location">
  <option value="">Choose a location…</option>
  <optgroup label="Roads and ferry terminals" id="spawnRoads"></optgroup>
  <optgroup label="Roads near landmarks" id="spawnLandmarks"></optgroup>
  <optgroup label="Jump"><option value="jump">Risnefjorden</option></optgroup>
 </select></label>
 <div id="spawnZoom"><label><input type="checkbox" id="spawnSnap" checked>Snap to road</label>
  <button data-zoom="2" aria-label="Zoom out">−</button><button data-zoom=".5" aria-label="Zoom in">+</button>
 </div>
 <p id="spawnHint" role="status"></p>
 <canvas id="chart" width="720" height="720" aria-label="Select a motorcycle starting point"></canvas>
 <p>© OpenStreetMap contributors · © Kartverket</p>`)
 $('panel').classList.add('roads','spawning')
 const names=[...quays,...destinations.map(p=>p.name)].sort((a,b)=>a.localeCompare(b,'nb'))
 for(const name of names)$('spawnRoads').append(new Option(name,name))
 for(const p of landmarks)if(!p.foot)$('spawnLandmarks').append(new Option(p.name,'near-'+p.id))
 $('backToMap').onclick=()=>diveMap()
 $('spawnSelect').onchange=e=>{
  const value=e.target.value
  if(value)quitJob()
  if(value==='jump')return startJump()
  if(value)spawnBike(landmarks.find(p=>'near-'+p.id===value)??value)
 }
 onClose=spawnChart(map,$('chart'),chartPosition(),(...args)=>{quitJob();spawnBike(...args)})
}
function spawnButton(){
 return '<button id="openSpawn"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/></svg>Spawn</button>'
}
function ferryFrame(){
 return {camera,diving,sub,player,motorcycle:bike?.glider?null:bike?.drive}
}
// Waiting advances just the service. Never skip time with someone on the
// ramps or a bike still parked aboard, even if its rider is on shore.
function ferryButton(){
 if(!coast||player||sub||bike?.glider||bike?.drive.aboard||bike?.drive.speed>1)return ''
 const p=bike?.drive??camera.position
 if(p.y<0||p.y>20)return ''
 const dock=[['duesund',northLandingGate],['masfjordnes',southLandingGate]]
  .find(([,q])=>Math.hypot(p.x-q.x,p.z-q.z)<100)?.[0]
 if(!dock)return ''
 return `<button id="waitFerry" data-dock="${dock}" hidden><b>Wait for ferry</b><span></span></button>`
}
function syncWait(){
 const el=$('waitFerry')
 if(!el)return
 const dock=el.dataset.dock
 const fleet=coast.boats
 el.hidden=!fleet.canWaitForFerry(dock,ferryFrame())
 if(el.hidden)return
 const t=Math.ceil(fleet.ferry.waitTime(dock))
 const value=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 if(el.lastElementChild.textContent!==value)el.lastElementChild.textContent=value
}
function bindWait(){
 const el=$('waitFerry')
 if(!el)return
 syncWait()
 el.onclick=()=>{
  if(coast.boats.waitForFerry(el.dataset.dock,ferryFrame())){
   still=''
   closePanel()
  }
 }
}
function chartPosition(){
 if(jet)return jet.state
 if(bike)return bike.glider??bike.drive
 const {x,z}=camera.position,d=coast.motorcycle.drive
 const aboard=onDeck(camera.position,coast.boats.ferry)
 const south=atMasfjordnes(camera.position)||coast.highway.map.nearSouth(x,z)
 const follow=!aboard&&!d.aboard
 return {x,z,heading:heading*rad,aboard,south,
  routePoints:follow?d.routePoints:null,destination:follow?d.destination:null}
}
function roadPanel(){
 const d=coast.motorcycle.drive,p=chartPosition()
 const {map,destinations}=coast.highway
 const {south,aboard}=p
 const gliding=!!bike?.glider
 const routes=[...quays,...destinations.map(pin=>pin.name)]
 const quick=d.isolated?destinations.filter(pin=>pin.isolated===d.isolated).map(pin=>pin.name)
  :south?['Austfjordvegen','Andvikvegen','Matre','Bergen']:['Hosteland','Matre','Masfjordnes','Bergen']
 const title=gliding?'Paraglider':aboard?'Duesund – Masfjordnes':south&&atMasfjordnes(p)?'Masfjordnes':'Road map'
 const tabs=quick.map(name=>`<button data-route="${name}" aria-pressed="${p.destination===name}">${name}</button>`).join('')
 openPanel(`<div class="eyebrow">Hordaland</div><div class="mapTitle"><h2>${title}</h2>${spawnButton()}</div>
 ${ferryButton()}
 ${gliding||aboard?'':`
 <div class="chartTabs">${tabs}</div>
 ${south?`<button id="southRide"><b>${bike?'Return to Duesund':'Ride from Masfjordnes ferjekai'}</b><span>↗</span></button>`
 :`<button id="fjordJump"><b>${bike?.retry?'Restart':'Fjord jump'} · Risnefjorden</b><span>↗</span></button>`}
 <label>Destination<select id="roadSelect"></select></label>
 ${landmarkPicker()}
 ${coast.lake.near(camera.position)?'<p>Storevatnet · Choose a viewpoint to visit the island or dive with trout. In Diving mode, walk into the lake, hold C to descend and Space to surface.</p>':''}`}
 <canvas id="chart" width="720" height="720" aria-label="${title}"></canvas>
 ${gliding?'':aboard?`<p>${bike?'Esc parks the motorcycle on the deck.':'Press E to remount the parked motorcycle.'} Ride off when the barrier opens.</p>`
 :`<p>Scroll to zoom, drag to pan and pick a pin or a name. Use Spawn for separate islands. ${bike?'Steer with A/D or press Z on the road for steering assist.':atMasfjordnes(p)&&!d.south?'Choosing a road starts your ride at the quay.':'Press E to ride the parked bike.'}</p>`}
 <p>© OpenStreetMap contributors · © Kartverket</p>`)
 $('panel').classList.add('roads')
 $('openSpawn').onclick=spawnPanel
 onClose=map.expand($('chart'),p)
 if(gliding||aboard)return
 bindLandmarks()
 bindWait()
 if($('southRide'))$('southRide').onclick=()=>{if(!bike)return rideSouth();closePanel();bikeAction('KeyR')}
 if($('fjordJump'))$('fjordJump').onclick=startJump
 const select=$('roadSelect')
 if(select){
  if(bike?.retry||!p.destination)select.add(new Option('Choose a road…','',true,true))
  for(const name of routes.sort((a,b)=>a.localeCompare(b,'nb'))){
   select.add(new Option(name,name,false,!bike?.retry&&p.destination===name))
  }
  select.onchange=()=>choose(select.value)
 }
 function choose(name){
  if(!name)return
  closePanel()
  if(!bike&&d.aboard)return
  if(!bike&&atMasfjordnes(p)&&!d.south)rideSouth()
  if(bike)chooseRoad(name)
  else if(d.choose(name))notify(name+' · E to ride')
  else notify('No road connection · Use Spawn to cross the water')
 }
 $('chart').onclick=e=>choose(map.pick($('chart'),e))
 for(const el of document.querySelectorAll('[data-route]'))el.onclick=()=>choose(el.dataset.route)
}
function inland(){
 if(!coast||sub||player||camera.position.y<0)return false
 if(diving)return coast.lake.near(camera.position)
 if(onDeck(camera.position,coast.boats.ferry))return true
 const {x,z}=camera.position,[west,north,east,south]=coast.chart.bounds
 return x<west||x>east||z<north||z>south
}
function setDiving(active){
 leaveJet()
 leaveBike()
 leaveSub()
 if(player)release()
 $('fork').hidden=!active
 if(!active&&utensil.equipped)equip(false)
 if(active===diving)return
 diving=active
 $('mask').toggleAttribute('hidden',!diving)
 $('observer').setAttribute('aria-pressed',String(!diving))
 $('diving').setAttribute('aria-pressed',String(diving))
 $('tracking').title=diving?'Stop watching (Esc)':'Stop following (Esc)'
 air.reset(clock)
 still=''
 notify(diving?'Diving · Animals can sense you':'Observer · Invisible to animals')
}
function release(){
 if(!player)return
 if(player.pilot.eyes){
  player.pilot.eyes=false
  delete player.pilot.cameraRig
  pilotView(camera,player,ground,0)
  camera.getWorldDirection(dir)
  heading=Math.atan2(dir.x,-dir.z)/rad;tilt=Math.asin(clamp(dir.y,-1,1))/rad
 }
 life.sim.release()
 if(!player.awake)releaseInvertebrate(player,clock)
 if(player.guest)player.absent=true
 delete player.pilot
 player=null;inspection=null;inputs.clear();drag=null;still=''
 camera.near=.026;camera.updateProjectionMatrix()
 $('helm').hidden=$('release').hidden=true
 $('modes').hidden=false
 $('observer').setAttribute('aria-pressed','true')
 $('ui').classList.remove('inhabiting')
 for(const b of document.querySelectorAll('#touch [data-key="KeyA"],#touch [data-key="KeyD"]'))b.hidden=true
}
function perspective(){
 if(!player)return
 const p=player.pilot
 p.eyes=!p.eyes;p.lookX=p.lookY=0;delete p.cameraRig
 $('perspective').setAttribute('aria-pressed',String(p.eyes))
 $('perspective').querySelector('span').textContent=p.eyes?'Follow':'Eye view'
 still=''
}
async function inhabit(id,siteIndex,specific){
 // Inhabit uses the original reef simulation. The detached chart's
 // drifting population supports observation and tracking only.
 if(id==='helmet-jelly'&&siteIndex===1)siteIndex=locations[id][0]
 const guest=guestSites[id]
 closePanel()
 if(player)release()
 setDiving(false)
 if(guest!=null&&!specific)await dive(guest,0,id)
 else if(siteIndex!=null&&site.index!==siteIndex)await dive(siteIndex)
 const candidates=life.items.filter(a=>a.id===id&&!a.dead&&a.alive!==false)
 const clear=candidates.filter(a=>(a.den?ground.swimBed:ground.bed)(a.pos.x,a.pos.z)<=a.pos.y+min(.02,.12*a.size*a.scale))
 const level=clear.filter(a=>!['flat','angler','ray'].includes(a.profile?.style)||site.normal(a.pos.x,a.pos.z).y>.85)
 const choices=level.length?level:clear.length?clear:candidates
 const a=specific&&candidates.includes(specific)?specific:choices.sort((a,b)=>Number(!!a.absent)-Number(!!b.absent)||camera.position.distanceTo(a.pos)-camera.position.distanceTo(b.pos))[0]
 if(!a){notify('No available individual here');return}
 if(paused)togglePause()
 inspection=null;player=a;inputs.clear();drag=null;still=''
 a.absent=false;a.visibility=1;life.sim.events.reveal(a,clock)
 a.pilot={drive:0,turn:0,rise:0,fast:false,act:false,attack:false,manualAct:false,lookX:0,lookY:0,eyes:false,zoom:1}
 $('ui').classList.add('inhabiting')
 $('modes').hidden=true
 $('observer').setAttribute('aria-pressed','false')
 $('helm').hidden=$('release').hidden=false
 $('host').textContent=commonName(a.id)
 $('challenge').hidden=a.kind==='wrack'||a.kind==='kelp'
 $('perspective').setAttribute('aria-pressed','false')
 $('perspective').querySelector('span').textContent='Eye view'
 for(const b of document.querySelectorAll('#touch [data-key]'))b.hidden=false
 notify(guest!=null?'Practice placement · '+commonName(a.id):'WASD to move · Drag to look · Esc to leave')
}
function steer(dt){
 const a=player,p=a.pilot
 const axis=(right,left)=>+inputs.has(right)-inputs.has(left)
 p.drive=axis('KeyW','KeyS');p.turn=axis('KeyD','KeyA');p.rise=axis('Space','KeyC')
 p.fast=inputs.has('ShiftLeft')||inputs.has('ShiftRight')
 p.manualAct=p.act=inputs.has('KeyE')||clock<(p.specialUntil??0)
 p.attack=inputs.has('KeyX')||clock<(p.challengeUntil??0)
 p.lookX+=dt*axis('ArrowRight','ArrowLeft')*1.4
 p.lookY=clamp(p.lookY+dt*axis('ArrowUp','ArrowDown')*1.2,-1.4,1.4)
 life.sim.update(clock,null,a,false,camera.position)
 pilotView(camera,a,ground,dt)
 camera.getWorldDirection(dir)
 heading=Math.atan2(dir.x,-dir.z)/rad;tilt=Math.asin(clamp(dir.y,-1,1))/rad
 const message=p.encounter?(p.encounterTarget?commonName(p.encounterTarget)+' · ':'')+p.encounter:[a.activity,a.memoryNote].filter(Boolean).join(' · ')
 if($('pilotStatus').textContent!==message)$('pilotStatus').textContent=message
 const special=$('special').querySelector('span')
 if(special.textContent!==p.label)special.textContent=p.label||'Action'
}
function jumpCoast(spot){
 if(!spot||!coast)return
 if(spot.foot)spot=coast.lake.lookout(spot)
 leaveJet()
 leaveBike()
 if(player)release()
 if(sub&&spot.y>=0)leaveSub()
 if(diving&&(spot.id==='island'||spot.id==='grunnevikholmen'||spot.id==='grunneviken'||spot.id==='motorcycle'))setDiving(false)
 if(utensil.equipped)equip(false)
 air.reset(clock)
 heading=spot.heading;tilt=spot.tilt;inspection=null;still=''
 const altitude=spot.aboveGround?coast.highway.height(spot.x,spot.z)+spot.aboveGround:spot.y
 if(spot.id==='storevatnet')tilt=Math.atan2(337-altitude,724)/rad
 camera.position.set(spot.x,altitude,spot.z)
 if(spot.dive)setDiving(true)
 if(sub){sub.place(camera.position,heading*rad,coast.subGround);tilt=0}
}
function goShore(){
 if(!coast)return
 if(coast.lake.under(camera.position))return jumpCoast(landmarks.find(p=>p.id==='storevatnet'))
 if(camera.position.y>=0)jump(0)
 else jumpCoast(coast.arrival)
}
function jump(n){
 leaveJet()
 leaveBike()
 if(player)release()
 if(utensil.equipped)equip(false)
 air.reset(clock)
 const [,x,z,h,p,lift,depth]=site.spots[n]||site.spots[0]
 camera.position.set(x,depth?-depth:site.floor(x,z)+(lift??2.13),z)
 heading=h;tilt=p;inspection=null;still=''
 if(sub){sub.place(camera.position,heading*rad,coast?.subGround??ground);tilt=0}
 // The encounter can have swum away from its initial mark.
 if(!sub&&site.index===2&&site.spots[n]?.[0]==='Kvikksølvmonsteret'&&clock>1)follow('kvikksolvmonsteret')
}
async function dive(i,n=0,guestID){
 if(locked)return
 try{await loadDive((i+sites.length)%sites.length,n,guestID)}
 catch(error){loading.finish(error);throw error}
}
async function loadDive(i,n,guestID){
 wires.reset()
 encounter?.dispose();encounter=null
 leaveJet()
 leaveBike()
 if(player)release()
 if(utensil.equipped)equip(false)
 stats.suspend()
 closePanel();locked=true;still='';inputs.clear();drag=null;$('hover').hidden=true
 if(site)loading.start(sites[i],siteSteps(sites[i]))
 await loading.stage('Reading the depth chart',sites[i].title+' · '+sites[i].region)
 remember()
 coast?.dispose();water.wakes.reset();coast=null;engineCoast=null
 if(ground){scene.remove(ground.group,life.group);ground.dispose();life.dispose()}
 site=await loadSite(i)
 site.extended=site.id==='duesund'
 site.seed=session.saved?.seed??(params.has('seed')?(Number(params.get('seed'))>>>0):params.has('pause')?1580:Math.floor(Math.random()*4294967296))
 if(!params.has('seed')&&!params.has('pause')){
  try{site.memories=recollections.get(site.id)??JSON.parse(localStorage.getItem('vestland-residents-1-'+site.id)||'{}')}catch{site.memories=recollections.get(site.id)}
 }
 uni.fjord.value=site.index===1?1:0
 if(site.index===1)uni.sun.value.set(-.41,.84,.36).normalize()
 else uni.sun.value.set(.41,.69,-.60).normalize()
 await loading.stage('Building the seabed',site.data.depths.length.toLocaleString('en')+' depth samples')
 life=shoals(water);ground=await reef(site,water,life)
 if(ground.caverns)site.spots=[...site.spots,...ground.caverns.spots]
 await loading.stage('Populating the reef',entries.length.toLocaleString('en')+' field guide entries')
 populate(site,ground,life,guestID)
 site.spots=[...site.spots,...(ground.denSpots??[]),...(ground.creviceSpots??[]),...(ground.cleaningSpots??[])]
 scene.add(ground.group,life.group)
 syncGame()
 if(site.extended)coast=await createCoast({renderer,scene,camera,water,renderDive,site,ground,life,marine,loading})
 await loading.stage('Preparing the first view',coast?coast.highway.destinations.length+' road destinations · '+(coast.coastSpots.length+coast.deepSpots.length)+' coastal stops':site.spots.length+' dive stops')
 $('shore').hidden=!coast
 $('ride').hidden=!coast
 $('jet').hidden=!coast
 clock=0;last=performance.now()
 localMap=minimap(site,$('minimap'),camera,coast)
 jump(n);locked=false
 $('region').textContent=site.region
 $('site').textContent=site.title
 $('sites').textContent='0'+(site.index+1)+'  /  04'
 $('coord').textContent=site.data.lat?site.data.lat.toFixed(4)+'° N   '+site.data.lon.toFixed(4)+'° E':'Off Hordaland · imagined site'
 loading.finish()
}
function move(dt){
 previous.copy(camera.position)
 if(inspection){
  const a=inspection,delta=a.pos.clone().sub(a.prev)
  // A diver can approach a fish but must let it swim away.
  if(!diving)camera.position.add(delta)
  a.prev.copy(a.pos)
 }
 const oldX=camera.position.x,oldZ=camera.position.z
 if(inputs.size){
  const axis=(a,b)=>+inputs.has(a)-inputs.has(b)
  heading+=axis('ArrowRight','ArrowLeft')*dt*74
  tilt=clamp(tilt+axis('ArrowUp','ArrowDown')*dt*70,-89.5,89.5)
  const distance=dt*tune.speed*(inputs.has('ShiftLeft')||inputs.has('ShiftRight')?8:1.95)
  camera.getWorldDirection(dir)
  if(coast&&camera.position.y>=0&&!coast.lake.under(camera.position))dir.set(Math.sin(heading*rad),0,-Math.cos(heading*rad))
  side.set(Math.cos(heading*rad),0,Math.sin(heading*rad))
  camera.position.addScaledVector(dir,axis('KeyW','KeyS')*distance)
  camera.position.addScaledVector(side,axis('KeyD','KeyA')*distance)
  camera.position.y+=axis('Space','KeyC')*distance
 }
 const p=camera.position
 if(coast){
  const lake=coast.lake.near(p)
  if(!lake&&diving&&coast.lake.near(previous))setDiving(false)
  const area=lake?coast.lake:coast.nav
  area.constrain(p,previous,dt,{diving,ascend:inputs.has('Space'),descend:inputs.has('KeyC'),inspection:!!inspection,clearance:inspection?.size<.4?.094:.21})
 }else{
  p.x=clamp(p.x,-49.75,49.75);p.z=clamp(p.z,-49.75,49.75)
  const bed=ground.swimBed
  if(!inspection&&bed(p.x,p.z)>p.y+.04){
   if(bed(oldX,p.z)<=p.y+.04)p.x=oldX
   else if(bed(p.x,oldZ)<=p.y+.04)p.z=oldZ
   else {p.x=oldX;p.z=oldZ}
  }
  p.y=clamp(p.y,bed(p.x,p.z)+(inspection?.size<.4?.094:.21),-.28)
  ground.caverns?.constrain(p,previous,inspection?.size<.4?.094:.21,bed)
 }
 camera.rotation.set(tilt*rad,-heading*rad,0,'YXZ');camera.updateMatrixWorld()
}
function drawDial(){
 const c=$('dial').getContext('2d')
 const labels=['N','NE','E','SE','S','SW','W','NW']
 c.clearRect(0,0,560,100)
 c.font='500 22px system-ui';c.textAlign='center'
 for(let i=Math.floor(heading/5)-14;i<=Math.floor(heading/5)+14;i++){
  const x=280+(i*5-heading)*4.2
  c.fillStyle='#e5fffcbd'
  c.fillRect(x,50,2,i%3?7:14)
  if(i%9===0)c.fillText(labels[((i/9)%8+8)%8],x,35)
 }
 c.fillStyle='#9df5d9';c.beginPath();c.moveTo(272,76);c.lineTo(288,76);c.lineTo(280,65);c.fill()
}
function frame(ms){
 requestAnimationFrame(frame)
 const active=preserveFPS&&!document.hidden&&!locked
 if(!guard.render(ms,active,active&&coast&&camera.position.y>=0&&!paused&&$('panel').hidden))return
 const dt=clamp((ms-last)*.001,0,.08);last=ms
 if(locked||!$('panel').hidden&&$('panel').matches('.guide,.atlas'))return stats.suspend()
 if(!paused){
  clock+=dt*tune.time
  if(site.index===0)animateOctopus(dt*tune.time)
 }
 if(coast){
  coast.beforeMove({...ferryFrame(),clock,dt,near,paused,focus:inspection,ascend:inputs.has('Space')})
  if(!$('panel').hidden)syncWait()
 }
 if(inspection&&!inspection.coast&&!diving)life.sim.update(clock,null,inspection,false,camera.position)
 const holding=paused||job?.hold||!$('panel').hidden&&!$('tuner')
 if(jet){
  const pose=jet.step(camera,inputs,holding?0:dt,drag,clock),s=jet.state
  heading=pose.heading;tilt=pose.tilt
  engine.update(s,false,holding)
  $('jetSpeed').textContent=round(s.speed*3.6)
  $('jetHUD').classList.toggle('afterburner',s.afterburner)
  $('jetPower').style.transform='scaleX('+s.throttle+')'
  $('jetHeading').textContent=String((round(s.heading/rad)+360)%360).padStart(3,'0')+'°'
  $('jetAlt').textContent=round(s.y)
  $('jetAGL').textContent=round(s.clearance)+' m AGL'
  $('jetStatus').textContent=s.turningBack?'Map edge · Returning':s.clearance<105?'Terrain':s.y>=3895?'Ceiling':s.afterburner?'AFTERBURNER':''
 }else if(bike){
  const {south,aboard,assisted}=bike.drive
  const pose=bike.step(camera,inputs,holding?0:dt,drag?.steer)
  if(south!==bike.drive.south||aboard!==bike.drive.aboard||assisted!==bike.drive.assisted)updateBikeControls()
  heading=pose.heading;tilt=pose.tilt
  if(bike.glider){
   engine.update(null,false,true)
   $('bikeSpeed').textContent=round(bike.glider.speed*3.6)
   if(bike.glider.landed)leaveBike()
  }else{
   engine.update(bike.drive,inputs.has('KeyW')||inputs.has('ArrowUp'),holding)
   const glide=$('bikeGlide'),tunnel=bike.drive.flag===1
   if(glide.disabled!==tunnel){
    glide.disabled=tunnel
    glide.title=tunnel?'Leave the tunnel to deploy':'Release the bike and open the paraglider (X)'
   }
   const {speed,gear,rpm,braking}=bike.drive
   const kmh=round(speed*3.6)
   $('bikeSpeed').textContent=kmh
   updateRating(bike.drive,kmh)
   $('bikeGear').textContent=gear
   $('bikeRPM').style.transform='scaleX('+(rpm/14200)+')'
   $('bikeBrake').hidden=!braking||speed===0
   const d=bike.drive,km=max(0,d.remaining)/1000
   if(d.aboard){
    const ship=coast.boats.ferry
    const toSouth=ship.open?Math.cos(d.heading)<0:ship.from==='duesund'
    const name=toSouth?'Masfjordnes':'Duesund'
    if($('rideTarget').textContent!==name)$('rideTarget').textContent=name
    if($('rideDistance').textContent)$('rideDistance').textContent=''
   }else if(!bike.retry)$('rideDistance').textContent=d.atEnd?'Q · Turn':d.offroad?'Off road':d.mustTurn?'Turn back':(d.direction<0&&!d.isolated?'Ferry · ':'')+(km<1?round(km*1000)+' m':km.toFixed(1)+' km')
  }
 }else if(sub){
  heading+=(+inputs.has('ArrowRight')-inputs.has('ArrowLeft'))*dt*74
  tilt=clamp(tilt+(+inputs.has('ArrowUp')-inputs.has('ArrowDown'))*dt*70,-80,80)
  sub.step(camera,heading*rad,tilt*rad,inputs,dt,coast?.subGround??ground,tune.speed)
  $('speed').textContent=sub.velocity.length().toFixed(1)+' m/s'
  if(sub.cockpit){
   $('bearing').textContent=String((round(sub.heading/rad)%360+360)%360).padStart(3,'0')+'°'
   $('altitude').textContent=max(0,sub.pos.y-sub.radius-(coast?.subGround??ground).swimBed(sub.pos.x,sub.pos.z)).toFixed(1)+' m'
  }
 }else if(player)steer(dt)
 else move(dt)
 if(job&&!holding)job.step(dt)
 if(paused){
  const pose=[...camera.position.toArray(),heading,tilt,clarity,light,near,detailMeters,photo,showStats,inspection?.id,view.weather,view.cinematic,view.focus,camera.userData.treeRevision].join('/')
  if(still===pose)return
  still=pose
 }else still=''
 // Never let a ride temporarily lowering the render size change saved
 // settings or the resolution of a photograph.
 const racing=active&&(bike||jet)&&!fullRange&&!paused&&$('panel').hidden
 budget.update(ms,racing,guard.trees.reach<=2470)
 applyRideBudget(budget.pixels)
 const constrained=budget.reduced
 const quality=constrained&&near==='high'?'medium':near
 const inLake=!!coast?.lake.under(camera.position)
 const depth=(inLake?coast.lake.level:0)-(sub?.pos??camera.position).y,day=Math.exp(-max(0,depth)*.026)
 water.wakes.update(sub?.pos??camera.position,paused?0:dt)
 uni.day.value=day;uni.clock.value=clock;uni.clarity.value=clarity
 const weather=updateWeather(uni,clock,site.index,view.weather)
 uni.weatherDirect.value*=tune.sun/100
 uni.weatherDiffuse.value*=tune.ambient/100
 uni.weatherWind.value=waveWind(uni.weatherWind.value,tune.waves)
 uni.rippleGain.value=Math.min(1,tune.waves/100)
 // The inland lakes render their own water. Avoid a second, invisible
 // sea-level view on high passes and inside the mountain.
 const inlandRide=constrained&&bike&&!bike.glider&&(bike.drive.flag===1||camera.position.y>210&&bike.drive.y>200)
 uni.mirrorGain.value=inlandRide?0:tune.reflection/100
 weather.roughness=uni.weatherWind.value
 uni.rayGain.value=tune.rays/100
 uni.causticGain.value=tune.caustics/100
 uni.beam.value=light??(1-day*.81)
 uni.beam.value*=tune.lamp/100
 uni.photographic.value=site.index===3&&photo?1:0
 uni.tint.value.set(...[[.016,.286,.326],[.015,.251,.29],[.007,.154,.326],[.011,.164,.25]][site.index])
 uni.tint.value.y*=1-.004*tune.hue
 uni.tint.value.z*=1+.004*tune.hue
 const above=!!coast&&camera.position.y>=0&&!inLake
 setDrawRange(camera,above,fullRange)
 const distance=fullRange?wholeScene:detailMeters
 uni.fullRange.value=fullRange
 camera.getWorldDirection(uni.gaze.value)
 marine.material.uniforms.clock.value=clock
 marine.material.uniforms.density.value=.81*tune.particles/100*(1-clarity**2)
 const body=sub?.pos??(diving&&!above?camera.position:null)
 // The reef is local to Duesund. Its food web substeps are particularly
 // expensive on long rides. Resume on approach, with the usual dt cap.
 const offshoreRide=!!jet||coast?.lake.near(camera.position)||bike&&above&&!fullRange&&(abs(camera.position.x)>1200||abs(camera.position.z)>1200)
 if(coast)ground.group.visible=life.group.visible=!offshoreRide
 if(!offshoreRide){
  ground.update(camera,clock,near,body,distance)
  life.update(camera,clock,near,player||(inspection?.coast?null:inspection),diving&&!above,utensil.equipped,sub)
 }
 encounter?.update(camera,clock,viewport.height)
 utensil.update(clock)
 if(diving){
  if(above||inLake)air.reset(clock)
  else air.update(clock,camera)
 }
 if(coast)coast.update({camera,clock,dt,near:quality,detailMeters:distance,fullRange,air:above||inLake,underwater:inLake,particles:tune.particles/100,diving,sub,weather,paused,focus:inspection,aircraft:jet?.root,motorcycle:bike?.glider?null:bike?.drive,
  haze:tune.haze/100*(jet?1-.42*T.MathUtils.smoothstep(jet.state.y,200,1400):1),sun:tune.sun/100,ambient:tune.ambient/100,treeDistance:Math.min(tune.treeDistance,guard.trees.detail,constrained?95:Infinity),
  treeReach:Math.min(guard.trees.reach,constrained?1850:Infinity),
  shadowRange:tune.shadowRange,cloudShade:tune.cloudShade/100})
 updateBrush(uni,coast?.wildlife.brushItems??life.items,camera,clock,body,sub?.radius??.28,sub)
 // The lens takes axial distance, even when a followed fish leaves centre.
 // A transparent bell does not write depth. Keep its backdrop in focus.
 const bell=inspection?.kind==='jelly'||inspection?.kind==='medusa'
 lens.cinematic=view.cinematic&&(!bell||view.focus>0)
 lens.focus=view.focus||(inspection?max(0,dir.subVectors(inspection.pos,camera.position).dot(uni.gaze.value)):0)
 // Include reflections, refraction and postprocessing in the draw-call count.
 if(showStats){renderer.info.autoReset=false;renderer.info.reset()}
 lens.mirrorScale=constrained?Math.min(.31,tune.mirrorScale/100):tune.mirrorScale/100
 lens.relief=tune.relief/100
 wires.draw(()=>aa.render(camera,lens,fullRange?tune.photoSamples:1,options=>{
  if(coast)coast.render(quality,options)
  else renderDive(scene,camera,near,options)
 }))
 $('depth').textContent=above?'+'+abs(depth).toFixed(1):depth.toFixed(1)
 $('gauge').title=inLake?'Depth below Storevatnet':above?'Height above sea level':'Depth below sea level'
 $('moveHint').textContent=above?(diving?'Walk':'Move'):'Swim'
 if(coast){
  $('shore').textContent=inLake?'Lake shore':above?'Reef':'Shore'
  const pos=sub?.pos??camera.position
  const region=coast.lake.near(pos)?'Storevatnet · Masfjorden':coast.deep.contains(pos.x,pos.z)?'Masfjorden · Outer basin':pos.z>41000?'Bergen':pos.z>32450?'Åsane · Bergen':pos.z>9700?'Nordhordland':inland()?'Gulen · Masfjorden':site.region
  if($('region').textContent!==region)$('region').textContent=region
  $('coord').textContent=(site.data.lat-pos.z/111420).toFixed(4)+'° N   '+(site.data.lon+pos.x/54440).toFixed(4)+'° E'
 }
 $('inkLive').hidden=!watchingOctopus()
 $('tracking').hidden=!inspection
 $('controls').hidden=!!inspection||!!player||!!sub||!!bike||!!jet
 if(inspection){
  const text=[inspection.activity||(diving?'Watching':'Following'),inspection.memoryNote].filter(Boolean).join(' · ')
  if($('action').textContent!==text)$('action').textContent=text
 }
 drawDial()
 const regional=inland()
 const showRoads=!!(bike||jet||regional)
 if($('rideMap').hidden===showRoads){
  $('minimap').querySelector('canvas').hidden=showRoads
  $('rideMap').hidden=!showRoads
  $('minimap').title=showRoads?'Road map (M)':'Dive map (M)'
 }
 if(!bike&&!jet&&coast){
  let name=site.title
  if(regional){
   let nearest=Infinity
   for(const p of coast.highway.destinations){
    const d=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2
    if(d<nearest){nearest=d;name=p.name}
   }
   name=onDeck(camera.position,coast.boats.ferry)?'Sandnesosen':localName(camera.position)??(nearest>1800**2?'Hordaland':name)
  }
  if($('site').textContent!==name)$('site').textContent=name
 }
 if(showRoads)coast.highway.map.update($('rideMap'),chartPosition())
 else localMap.update(sub?.pos??player?.pos??camera.position,sub?.heading??heading*rad)
 if(showStats)renderer.info.autoReset=true
 stats.frame(ms,paused,fullRange?tune.photoSamples:1)
}
function showCoverage(area){
 const city=scene.getObjectByName('Bergen · geometry experiment')
 const here=city?.worldToLocal(camera.position.clone())
 openPanel('<div class="atlas-loading">Loading Årstad…</div>')
 $('panel').className='atlas'
 onClose=completionMap($('panelBody'),here,area)
}
function closePanel(){
 onClose?.();onClose=null
 $('shade').classList.remove('tuning')
 $('shade').hidden=$('panel').hidden=true
 $('panelBody').replaceChildren();$('panel').className=''
}
function openPanel(html){
 closePanel();inputs.clear();drag=null;$('hover').hidden=true
 $('panelBody').innerHTML=html;$('shade').hidden=$('panel').hidden=false
 $('panel').scrollTop=0
}
function locate(id,requested){
 const slots=guideSites[id]
 if(!slots)return null
 const i=slots.includes(requested)?requested:slots.includes(site.index)?site.index:slots[0]
 return {index:i,label:i===site.index?'Find in water':'Find in '+sites[i].title,go:async()=>{
  if(i!==site.index)await dive(i)
  if(id==='helmet-jelly'&&coast){
   closePanel()
   jumpCoast(coast.deepSpots.find(s=>s.id==='kronemanet'))
   return
  }
  follow(id)
 }}
}
function commonName(id){
 return id==='cuckoo-wrasse'?'Blåstål':id==='red-wrasse'?'Rødnebb':entries.find(s=>s.id===id)?.no||id
}
async function withFork(i){
 closePanel()
 if(site.index!==i)await dive(i)
 if(paused)togglePause()
 setDiving(true)
 equip(true)
 follow('lobster')
}
function follow(id,individual){
 const coastal=individual?.coast
 leaveJet()
 leaveBike()
 leaveSub()
 if(player)release()
 const possible=individual?[individual]:life.items.filter(a=>a.id===id&&!a.dead)
 const present=possible.filter(a=>!a.absent)
 const candidates=present.length?present:possible
 const clear=coastal?possible:candidates.filter(a=>(a.den?ground.swimBed:ground.bed)(a.pos.x,a.pos.z)<a.pos.y+.03)
 const a=(clear.length?clear:candidates).sort((a,b)=>a.pos.distanceTo(camera.position)-b.pos.distanceTo(camera.position))[0]
 if(!a){notify('No available individual here');return}
 closePanel();air.reset(clock);inspection=a;a.prev=a.pos.clone()
 if(!a.coast)life.sim.events.reveal(a,clock)
 $('subject').textContent=commonName(id)
 if(a.den?.inside(a.pos)){
  const [,x,z,h,p,lift]=a.den.spot
  camera.position.set(x,site.floor(x,z)+lift,z)
  heading=h;tilt=p;still=''
  return
 }
 // A shell width and a carapace-to-tail measurement leave out the legs
 // and antennae. Frame the whole specimen, including on tall viewports.
 const crab=id==='edible-crab', lobster=id==='lobster', rat=id==='grenadier'
 const arch=(a.kind==='jelly'||a.kind==='medusa')&&ground.caverns
 const bed=coastal?coast.nav.floor:arch?ground.swimBed:ground.bed
 const monster=a.kind==='mercury'
 const distance=monster?.96:crab?1.72:lobster?1.68:rat?1.08:id==='helmet-jelly'?3.48:1.31
 const radius=max(.21,a.size*a.scale*distance)*(crab||lobster||rat?max(1,1.24/camera.aspect):1)
 const reach=radius*(a.kind==='kelp'||a.kind==='wrack'?max(1,1.1/camera.aspect):1)
 const forward=new T.Vector3(1,0,0).transformDirection(a.mat)
 const offset=new T.Vector3(-forward.z,0,forward.x).normalize()
 let p,best=Infinity
 // Try both flanks before raising the camera over a boulder or ledge.
 const bearings=monster?[1.07,.91,.66]:lobster&&utensil.equipped?[1.05,1.9,.86,2.3,0,PI]:crab?[1.25,1.9,.87,2.27,0,PI]:rat?[-.31,.31,PI,0]:[0,PI,.72,-.72,2.4,-2.4]
 for(const yaw of bearings){
  const ray=offset.clone().applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
  const candidate=a.pos.clone().addScaledVector(ray,reach)
  if(!coastal){candidate.x=clamp(candidate.x,-49.7,49.7);candidate.z=clamp(candidate.z,-49.7,49.7)}
  const rise=monster?.11:crab?.76:lobster?.61:id==='helmet-jelly'?.09:(!a.move||a.kind==='jelly'||a.kind==='medusa')?.72:.18
  const preferred=a.pos.y+radius*rise
  candidate.y=max(preferred,bed(candidate.x,candidate.z)+.21)
  for(let j=1;j<10;j++){
   const u=j*.1, x=a.pos.x+u*(candidate.x-a.pos.x),z=a.pos.z+u*(candidate.z-a.pos.z)
   candidate.y=max(candidate.y,a.pos.y+(bed(x,z)-a.pos.y+.012)/u)
  }
  if(arch)arch.constrain(candidate,a.pos,.21,bed)
  const bias=monster||crab||rat||(lobster&&utensil.equipped)
  const angleCost=bias?.09*bearings.indexOf(yaw):abs(ray.dot(forward))*.43
  const cost=candidate.y-preferred+radius*angleCost+abs(candidate.distanceTo(a.pos)-radius)*.15
  if(cost<best){p=candidate;best=cost}
  if(cost<radius*.04)break
 }
 p.y=min(-.3,p.y)
 camera.position.copy(p)
 const target=a.pos.clone()
 if(monster){target.addScaledVector(forward,.81);target.y-=.48}
 if(lobster&&utensil.equipped)target.addScaledVector(forward,.12*a.size*a.scale)
 if(a.kind==='kelp'||a.kind==='wrack')target.y+=radius*.3
 dir.subVectors(target,p).normalize()
 heading=Math.atan2(dir.x,-dir.z)/rad;tilt=Math.asin(dir.y)/rad
 still=''
}
function watchingOctopus(){
 return (player??inspection)?.id===octopus
}
function octopusPanel(){
 if($('inkDive')){closePanel();return}
 if($('inkToggle')&&!$('inkToggle').hidden){$('inkToggle').click();return}
 if(watchingOctopus()){
  openPanel('<div id="inkDive"></div>')
  $('panel').classList.add('tuning','inking')
  $('shade').classList.add('tuning')
  const root=$('inkDive'),control=editor(root,()=>{still=''},true)
  root.addEventListener('patternchange',control.refresh)
  onClose=control.dispose
 }else{
  guidePanel(octopus)
  $('inkToggle').click()
 }
}
function guidePanel(id,individual){
 const find=(key,requested)=>individual?.coast&&key===individual.id&&site.extended&&(requested==null||requested===site.index)
  ?{index:site.index,label:'Find in water',go:()=>follow(key,individual)}:locate(key,requested)
 openPanel('')
 const dispose=guide(entries,id,find,site.index,(species,i)=>inhabit(species,i,individual),withFork)
 onClose=()=>{dispose();still=''}
}
function controls(){
 openPanel(`<div class="eyebrow">Hordaland</div><h2>Explore Hordaland</h2>
 <p>In Duesund, press <kbd>J</kbd> to jump between the ferry landing and the reef. Use <kbd>Space</kbd> to surface and <kbd>C</kbd> to dive. Observer can fly. Diving follows the ground on land.</p>
 <p>Press <kbd>K</kbd> to design the curled octopus. When following or inhabiting it, use [ and ] to change patterns or 5–8 to recall saved designs.</p>
 <p>Right-click a creature or object to toggle its wireframe. Left-click for creature info. The wireframe button or <kbd>F4</kbd> clears a selection or switches the entire scene.</p>
 <p>The camera button or <kbd>F8</kbd> toggles unlimited draw distance and up to 8× supersampling. Lower the sample count in Live controls for faster movement. Press <kbd>H</kbd> to hide the interface and <kbd>P</kbd> to pause.</p>
 <p>Press <kbd>F9</kbd> to switch between a centered 16:9 recording frame and the full window. Use the full screen button to fill the display.</p>
 <p>Press <kbd>T</kbd> for live controls and three saved presets. Press <kbd>F3</kbd> to toggle performance details.</p>
 <p>Choose <b>Ride</b> at Duesund or press <kbd>E</kbd> in Observer to mount the motorcycle. W accelerates, Shift + W adds nitro, S or Space brakes and A/D steer on road or grass. Hold the right mouse button and drag left or right to steer. Small movements give fine control. Drag farther for sharper turns. Return to the starting point or release to straighten. Left-drag to look around. Press M to plan a route or try the Risnefjorden jump. Choose <b>Spawn</b> to start anywhere. Select a location or click the map. Turn off <b>Snap to road</b> for off-road starts. In flight, hold S for backflips or W for frontflips. Tap to adjust pitch. Space brakes on contact. R returns to the jump start until you select a road or park. N changes radio stations. Tap the station name to adjust the music and engine separately. Z turns steering assist on or off. Press Q to turn around when stopped, B to switch cameras, R to return to the ferry or Esc to park.</p>
 <p>For Masfjordnes, press Q at the Duesund start, then W to board on green. If the ferry has left, stop near the ramp and choose Wait for ferry in M. Esc parks on deck and E gets you back on the bike. Ride off through the open gate.</p>
 <p>Choose <b>Jet</b> or press <kbd>Y</kbd> to start airborne. Hold the right mouse button and drag to fly, or bank with A/D and pitch with ↑/↓ or Space/C. W/S changes speed up to 1,200 km/h. Hold <kbd>Shift</kbd> for afterburner up to 3,600 km/h. Release to slow down or press S to brake. Left-drag to look around. B switches cameras, M opens the flight map, R resets and Esc leaves the jet.</p>
 <p><b>Grand Theft Duesund</b> · Choose a timed job. <a href="?gtd=1">Wrong plates</a> · <a href="?gtd=2">Excess baggage</a> · <a href="?gtd=3">Borrowed wings</a>. Press R to retry. Your free-roam save stays separate.</p>
 <p><kbd>X</kbd> Release the bike and open your paraglider. Steer with A/D, dive with W or slow down with S. B switches cameras. Landing or Esc returns you to Observer.</p>
 <p><kbd>U</kbd> Choose a solo submersible. Drag to steer, use WASD and Space/C to pilot, Shift to accelerate, B for the cockpit, O for the bow, and the wheel to zoom. Esc returns to Observer.</p>
 <p>Choose <b>Inhabit</b> in the guide, or press <kbd>I</kbd> while following an animal. Use W/S for movement, A/D to turn, Space/C for depth where possible and Shift for speed. Drag to look and scroll to zoom. Press B for eye view, E for the species action, X to challenge a nearby animal and Esc to leave.</p>
 <p><kbd>F</kbd> Equip or stow a fork. Click within reach of a European lobster, or press E to reach ahead. Choose <b>Dive with fork</b> in the lobster entry to start nearby.</p>
 <p>Press <kbd>V</kbd> to switch modes. In Observer, animals ignore you. In Diving, nearby animals can react to you. Find brings you close in both modes. Only Observer moves with the animal.</p>
 <p>Drag to look around. Swim where you point with <kbd>W</kbd>. Use <kbd>A</kbd> <kbd>D</kbd> to strafe and <kbd>S</kbd> to reverse. Arrow keys turn the camera.</p>
 <p><kbd>Space</kbd> Ascend &nbsp; <kbd>C</kbd> Descend &nbsp; <kbd>Shift</kbd> Fast</p>
 <p>Click an animal to open the field guide. Drag a model to turn it, then scroll or pinch to zoom. Move or press Escape to stop watching.</p>
 <p><kbd>1</kbd> – <kbd>4</kbd> Change site &nbsp; <kbd>R</kbd> Return to start</p>
 <p><kbd>G</kbd> Guide &nbsp; <kbd>P</kbd> Pause motion &nbsp; <kbd>L</kbd> Torch</p>
 <p><kbd>H</kbd> Hide interface &nbsp; <kbd>M</kbd> Dive map &nbsp; <kbd>N</kbd> Next track</p>
 <hr><p>The original dive squares cover 100 × 100 m each. Duesund extends onto the island. Choose an entry point on the dive map to skip long descents. On touch screens use ↑ ↓ to swim and + − to change depth.</p>`)
}
function applyTuning(v,change){
 clarity=v.clarity/100;view.weather=v.weather
 camera.fov=v.fov;camera.updateProjectionMatrix()
 $('world').style.filter=v.brightness===100&&v.contrast===100&&v.saturation===100?'none':
  'brightness('+v.brightness+'%) contrast('+v.contrast+'%) saturate('+v.saturation+'%)'
 still=''
 if(change)saveSettings(change)
}
function livePanel(){
 if($('tuner')){closePanel();return}
 tune.weather=view.weather;tune.clarity=Math.round(clarity*100)
 onClose=controlsLive.show({openPanel,coast,back:settings,onChange:applyTuning})
 $('openInk').onclick=octopusPanel
 $('panel').classList.add('tuning')
 $('shade').classList.add('tuning')
}
function settings(){
 openPanel(`<div class="eyebrow">Hordaland</div><h2>Dive settings</h2>
 <button id="tuneLive" class="pill">Live controls <kbd>T</kbd></button>
 <label>Game mode <input type="checkbox" id="gameMode" ${gameMode?'checked':''}></label>
 <button class="pill" id="visitJordan" ${gameMode?'':'hidden'}>Visit Jordan in Vågen</button>
 <label>Water clarity <input type="range" id="clear" value="${round(clarity*100)}"></label>
 <label>Weather <select id="weather">${Object.entries(weatherOptions).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
 ${coast?'<label>Vessel sounds <input type="checkbox" id="vesselSound" '+(engines?'checked':'')+'></label>':''}
 <label>Light <select id="light"><option value="auto">Automatic</option><option value="1.6">Torch</option><option value="0">Natural</option></select></label>
 <label>Inside 10 m <select id="detailMode"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
 <div id="rockRange">
  <label for="rockDistance">Small detail distance</label>
  <output id="rockValue" for="rockDistance"></output>
  <input type="range" id="rockDistance" min="${rockRange.min}" max="${rockRange.max}" step="1" value="${detailMeters}" aria-describedby="rockNote">
 </div>
 <p id="rockNote">Small plants, shells and colonies on rocks</p>
 <hr><div class="eyebrow">Camera</div>
 <label>Depth of field <input id="cinematic" type="checkbox" ${view.cinematic?'checked':''}></label>
 <div id="focusControls">
  <label>Focus <select id="focalMode"><option value="auto">Automatic</option><option value="manual">Manual</option></select></label>
  <label id="focalDistance">Distance <output id="focusValue" for="distance"></output>
   <input type="range" id="distance" min="-1" max="1.699" step=".001" value="${Math.log10(view.focus||1)}">
  </label>
 </div>
 <p id="lensNote"></p>
 <label>16:9 recording frame · F9 <input id="recordingFrame" type="checkbox" ${recordingFrame?'checked':''}></label>
 <label>Supersampling <select id="sampling"><option value="1">Off</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
 <p id="resolution"></p><hr>
 <label>Minimap <input type="checkbox" id="showMap" ${$('minimap').hidden?'':'checked'}></label>
 <label>FPS preserver · 165 FPS <input type="checkbox" id="preserveFPS" ${preserveFPS?'checked':''}></label>
 <label>Show performance · F3 <input type="checkbox" id="display" ${showStats?'checked':''}></label>
 ${site.index===3?'<label>ROV photographs <input type="checkbox" id="photos" '+(photo?'checked':'')+'></label>':''}
 <hr><p>Most models switch to low detail at 10 m and disappear beyond 50 m. Whales and Kvikksølvmonsteret stay visible farther out.</p>
 <p>FPS preserver shortens tree range first. On rides it can also reduce shadows, reflections and effects, then render at a lower resolution below 56 FPS. F3 shows the live render size.</p>
 <p>The field guide loads one full-resolution master at a time. On High, the animal you follow also uses its master within 10 m.</p>
 <p>High adds light shafts and contact shading. Medium keeps moving shadows. Low skips both extra rendering passes.</p>
 <button class="pill" id="explain">Swim controls</button>`)
 $('tuneLive').onclick=livePanel
 $('gameMode').onchange=e=>{
  gameMode=e.target.checked
  $('visitJordan').hidden=!gameMode
  syncGame()
 }
 $('visitJordan').onclick=async()=>{
  if(!gameMode)return
  closePanel()
  if(site.index!==0)await dive(0)
  const animal=resident(life,ground)
  if(animal&&!animal.dead)follow('lobster',animal)
  else notify('Jordan is away from the den')
 }
 $('clear').oninput=e=>{clarity=e.target.value/100;saveSettings({clarity:e.target.valueAsNumber})}
 $('weather').value=view.weather
 $('weather').onchange=e=>{view.weather=e.target.value;saveSettings({weather:view.weather})}
 const sound=$('vesselSound')
 if(sound)sound.onchange=()=>setVesselSound(coast,sound.checked,true)
 $('light').value=light??'auto'
 $('light').onchange=e=>{light=e.target.value==='auto'?null:Number(e.target.value);saveSettings({light})}
 const distance=$('rockDistance')
 const reportDistance=()=>{
  $('rockValue').value=detailMeters+' m'
  distance.setAttribute('aria-valuetext',detailMeters+' m')
 }
 distance.oninput=()=>{
  detailMeters=distance.valueAsNumber
  reportDistance()
  saveRockDistance(detailMeters)
 }
 reportDistance()
 const refreshLens=()=>{
  const high=near==='high'
  $('cinematic').disabled=!high
  $('focusControls').hidden=!high||!view.cinematic
  $('focalDistance').hidden=!view.focus
  $('focusValue').value=view.focus.toFixed(view.focus<1?2:1)+' m'
  $('lensNote').hidden=high&&(!view.cinematic||!!view.focus)
  $('lensNote').textContent=high?'Focus follows the animal you are watching or the centre of the frame.':'Choose High to enable depth of field.'
  reportResolution()
 }
 $('detailMode').value=near;$('detailMode').onchange=e=>{near=e.target.value;saveSettings({near});refreshLens()}
 $('cinematic').onchange=e=>{view.cinematic=e.target.checked;saveSettings({cinematic:view.cinematic});refreshLens()}
 $('focalMode').value=view.focus?'manual':'auto'
 $('focalMode').onchange=e=>{view.focus=e.target.value==='auto'?0:Math.min(50,10**Number($('distance').value));saveSettings({focus:view.focus});refreshLens()}
 $('distance').oninput=e=>{view.focus=Math.min(50,10**Number(e.target.value));saveSettings({focus:view.focus});refreshLens()}
 $('sampling').value=view.supersample
 $('recordingFrame').onchange=e=>setRecordingFrame(e.target.checked)
 $('sampling').onchange=e=>{view.supersample=Number(e.target.value);saveSettings({supersample:view.supersample});resize();refreshLens()}
 refreshLens()
 $('showMap').onchange=e=>{$('minimap').hidden=!e.target.checked;saveSettings({showMap:e.target.checked});still=''}
 $('preserveFPS').onchange=e=>setGuard(e.target.checked)
 $('display').onchange=e=>performanceMode(e.target.checked)
 if($('photos'))$('photos').onchange=e=>{photo=e.target.checked;saveSettings({photo})}
 $('explain').onclick=controls
}
function diveMap(tab){
 if(jet)return flightMap()
 if(bike||inland())return roadPanel()
 const d=site.data,{lo,hi}=localMap
 const pos=bike?.position??sub?.pos??player?.pos??camera.position
 tab??=coast?(coast.deep.contains(pos.x,pos.z)?'deep':'wide'):'narrow'
 const basin=tab==='deep',wide=tab==='wide'
 const points=coast&&(basin?coast.deepSpots:coast.coastSpots)
 const [x0,z0,x1,z1]=(basin?coast.deep.bounds:coast?.chart.bounds)??[]
 openPanel(`<div class="eyebrow">Norwegian waters</div><div class="mapTitle"><h2>Dive sites</h2>${coast?spawnButton():''}</div>
 <div class="siteGrid">${sites.map((s,i)=>`<button data-site="${i}" class="dest ${i===site.index?'selected':''}" aria-pressed="${i===site.index}"><span>0${i+1} &nbsp; ${s.title}</span><small>${s.kind}</small></button>`).join('')}</div>
 ${coast?`<div class="chartTabs" role="group" aria-label="Duesund maps"><button id="wide" aria-pressed="${wide}">Coast &amp; wreck</button><button id="narrow" aria-pressed="${tab==='narrow'}">Reef detail</button><button id="deep" aria-pressed="${basin}">Deep fjord</button></div>`:''}
 ${wide?ferryButton()+landmarkPicker():''}
 <canvas id="chart" width="720" height="720" aria-label="Depth contours with numbered entry points"></canvas>
 ${wide||basin?`<div class="inline mono chartInfo"><span>${x1-x0} × ${z1-z0} m</span><span>${basin?'2.49 km NE of the reef':'Reef in mint outline'}</span></div>
 <div class="spotGrid">${points.map(({name,id,y},i)=>`<button data-coast="${id}"><b>${i+1}</b><span>${name}</span>${y<=-1&&!name.includes(' m')?`<small>${round(-y)} m</small>`:''}</button>`).join('')}</div>
 ${basin?`<p>The outer basin is a separate dive. A charted sounding here reaches 298 m. The slopes between soundings and the locations of animals are estimates.</p>`:`<p>Press J to switch between the ferry landing and the reef. Choose Diving to walk aboard. Enable vessel sounds in Dive settings.</p>`}
 <p>The wreck location and damage are estimates. Land and depths adapted from © Kartverket under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Unsuitable for navigation.</p>`:`
 <div class="inline mono chartInfo"><span>100 × 100 m</span><span>Depth ${lo.toFixed(1)} – ${hi.toFixed(1)} m</span></div>
 <div class="spotGrid">${site.spots.map(([name],i)=>`<button data-spot="${i}"><b>${i+1}</b>${name}</button>`).join('')}</div>
 <p>${site.caption}</p>
 <hr><a href="${d.url}" target="_blank" rel="noopener">${site.index<2?'© ':''}${d.source} ↗</a>
 <p>${site.index<2?'Adapted under <a href="'+d.license+'" target="_blank" rel="noopener">CC BY 4.0</a>. Depths relative to chart datum. ':''}Visualisation only. Unsuitable for navigation.</p>`}`)
 for(const b of document.querySelectorAll('[data-site]'))b.onclick=async()=>{await dive(Number(b.dataset.site));diveMap()}
 if(coast){
  $('openSpawn').onclick=spawnPanel
  bindLandmarks()
  bindWait()
  for(const id of ['wide','narrow','deep'])$(id).onclick=()=>diveMap(id)
 }
 function visit(i){
  if(wide||basin)jumpCoast(points[i])
  else jump(i)
  closePanel()
 }
 document.querySelectorAll('#panel .spotGrid button').forEach((b,i)=>b.onclick=()=>visit(i))
 onClose=localMap.expand($('chart'),pos,bike?.drive.heading??sub?.heading??heading*rad,visit,basin?'deep':wide)
}
function togglePause(){
 paused=!paused;$('pauseButton').querySelector('use').setAttribute('href',paused?'#play':'#pause')
 $('pauseButton').setAttribute('aria-label',paused?'Resume motion':'Pause motion')
 $('pauseButton').title=paused?'Resume motion (P)':'Pause motion (P)'
}
function actionPress(key){
 inputs.add(key)
 if(!player)return
 if(key==='KeyE')player.pilot.specialUntil=clock+.42
 if(key==='KeyX')player.pilot.challengeUntil=clock+.16
}
async function setVesselSound(current,requested,save){
 engineCoast=current
 const sound=$('vesselSound')
 if(sound)sound.disabled=true
 let active=false
 try{active=await current.engineSound(requested)}catch{}
 if(coast!==current)return
 engines=!!active
 if(save)saveSettings({engines})
 if($('vesselSound')){
  $('vesselSound').checked=engines
  $('vesselSound').disabled=false
 }
 if(requested&&!engines)notify('Vessel sounds unavailable')
}
function events(){
 // A saved audio preference still needs a browser user gesture to resume.
 function resumeEngines(){
  if(bike||jet)engine.unlock()
  if(engines&&coast&&coast!==engineCoast)setVesselSound(coast,true,false)
 }
 addEventListener('pointerdown',resumeEngines)
 addEventListener('keydown',resumeEngines)

 music=soundtrack(openPanel,notify,engine)
 addEventListener('pagehide',e=>{if(!e.persisted)engine.dispose()})
 document.addEventListener('visibilitychange',stats.suspend)
 addEventListener('resize',resize)
 addEventListener('pagehide',remember)
 $('inkLive').onclick=octopusPanel
 addEventListener('pagehide',()=>designs.save())
 $('shore').onclick=goShore
 $('ride').onclick=rideBike
 $('jet').onclick=()=>flyJet()
 $('jetExit').onclick=leaveJet
 $('jetMap').onclick=flightMap
 $('jetReset').onclick=()=>resetJet()
 $('jetCamera').onclick=()=>jetView(true)
 $('destination').onclick=roadPanel
 $('bikePark').onclick=leaveBike
 $('bikeGlide').onclick=()=>bikeAction('KeyX')
 $('bikeCamera').onclick=()=>bikeAction('KeyB')
 $('bikeAssist').onclick=()=>bikeAction('KeyZ')
 $('bikeTurn').onclick=()=>bikeAction('KeyQ')
 $('bikeReset').onclick=()=>bikeAction('KeyR')
 $('fleet').onclick=chooseSub
 $('cabin').onclick=cabin
 $('orbit').onclick=orbit
 $('leaveCraft').onclick=leaveSub
 $('release').onclick=release
 $('perspective').onclick=perspective
 $('fork').onclick=()=>equip(!utensil.equipped)
 $('observer').onclick=()=>setDiving(false)
 $('diving').onclick=()=>setDiving(true)
 $('tracking').onclick=()=>{inspection=null;still=''}
 $('guide').onclick=()=>guidePanel(player?.id||inspection?.id,player||inspection)
 $('fpsGuard').hidden=!preserveFPS
 $('fpsGuard').setAttribute('aria-pressed',String(preserveFPS))
 $('fpsGuard').onclick=()=>setGuard(false)
 $('settings').onclick=settings
 $('wireframe').onclick=toggleWires
 $('coverageMap').hidden=params.get('bergen')!=='1'
 $('coverageMap').onclick=()=>showCoverage()
 $('screenshotMode').onclick=toggleScreenshot
 $('help').onclick=controls
 $('pauseButton').onclick=togglePause
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>notify('Full screen unavailable'))
 $('close').onclick=$('shade').onclick=closePanel
 $('minimap').onclick=$('sites').onclick=$('location').onclick=()=>diveMap()
 document.querySelector('nav .prev').onclick=()=>dive(site.index-1)
 document.querySelector('nav .next').onclick=()=>dive(site.index+1)
 addEventListener('keydown',e=>{
  if(e.code==='Escape'){if($('panel').hidden){leaveJet();leaveBike();leaveSub();if(player)release();inspection=null;still=''}closePanel();$('ui').hidden=false;return}
  if(locked||e.metaKey||e.ctrlKey||e.altKey)return
  const writing=e.target.closest('input[type=search],input[type=text],input:not([type]),textarea,[contenteditable]')
  if(!writing&&e.code==='KeyM'&&e.shiftKey&&!$('coverageMap').hidden){
   e.preventDefault()
   if(!e.repeat)$('panel').classList.contains('atlas')?closePanel():showCoverage()
   return
  }
  const ink=$('inkEditor')??$('inkDive')
  if(!writing&&e.code==='F9'&&!e.shiftKey){
   e.preventDefault();if(!e.repeat)setRecordingFrame(!recordingFrame)
   return
  }
  if(!writing&&e.code==='F4'&&!e.shiftKey){
   e.preventDefault();if(!e.repeat)toggleWires()
   return
  }
  if(!writing&&e.code==='F8'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault();if(!e.repeat)toggleScreenshot()
   return
  }
  if(!writing&&e.code==='F3'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){
   e.preventDefault();if(!e.repeat)performanceMode(!showStats)
   return
  }
  if(!writing&&!e.repeat){
   if(e.code==='KeyK'&&($('panel').hidden||ink||$('tuner')||$('inkToggle')&&!$('inkToggle').hidden)){
    e.preventDefault();octopusPanel();return
   }
   if((ink||$('panel').hidden&&watchingOctopus())&&['[',']','5','6','7','8'].includes(e.key)){
    e.preventDefault()
    const label=quickPattern(e.key)
    still=''
    if(ink){
     ink.dispatchEvent(new Event('patternchange'))
     ink.querySelector('.inkStatus').textContent=label
    }else notify(label)
    return
   }
  }
  if(e.code==='KeyT'&&!e.repeat&&($('panel').hidden||$('tuner')||$('tuneLive'))){livePanel();return}
  if(e.code==='KeyN'&&!e.repeat&&!e.target.closest('input[type=search],input[type=text],input:not([type]),textarea,select,[contenteditable]')){music.next();return}
  if(($('tuner')||$('inkDive'))&&e.target.closest('select,input,button')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))return
  if(!$('panel').hidden&&!$('tuner')&&!$('inkDive')){
   if(e.code==='KeyM'&&!e.repeat&&$('chart')&&e.target.id!=='spawnSelect')closePanel()
   return
  }
  if(player&&(e.code==='KeyE'||e.code==='KeyX')){actionPress(e.code);return}
  if(['Space','KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();inputs.add(e.code);inspection=null;$('hover').hidden=true
  }
  if(e.repeat)return
  if(e.code==='KeyY'&&coast){flyJet();return}
  if(jet&&e.code==='KeyB'){jetView(true);return}
  if(jet&&e.code==='KeyR'){resetJet();return}
  if(e.code==='KeyE'&&coast&&!sub&&!diving&&!player){rideBike();return}
  if(bike&&['KeyX','KeyZ','KeyR','KeyB','KeyQ'].includes(e.code)){bikeAction(e.code);return}
  if(/^Digit[1-4]$/.test(e.code))dive(+e.code.slice(-1)-1)
  if(e.code==='KeyI'){
   if(player)release()
   else if(inspection)inhabit(inspection.id,site.index,inspection)
   else guidePanel()
  }
  if(e.code==='KeyU')chooseSub()
  if(e.code==='KeyB')sub?cabin():perspective()
  if(e.code==='KeyO')orbit()
  if(e.code==='KeyF'&&!player)equip(!utensil.equipped)
  if(e.code==='KeyE'&&utensil.equipped)prod()
  if(e.code==='KeyV')setDiving(!diving)
  if(e.code==='KeyG')guidePanel(player?.id||inspection?.id,player||inspection)
  if(e.code==='KeyM')diveMap()
  if(e.code==='KeyH')$('ui').hidden=!$('ui').hidden
  if(e.code==='KeyR')jump(0)
  if(e.code==='KeyJ')goShore()
  if(e.code==='KeyP')togglePause()
  if(e.code==='KeyL'){light=light?0:1.6;saveSettings({light});notify(light?'Torch on':'Torch off')}
 })
 addEventListener('keyup',e=>inputs.delete(e.code))
 addEventListener('blur',()=>{inputs.clear();drag=null})
 for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);inspection=null;actionPress(b.dataset.key)}
  b.onlostpointercapture=()=>inputs.delete(b.dataset.key)
 }
 const world=$('world')
 const pick=e=>{
  if(bike||jet)return
  ray.setFromCamera(pointerNDC(e),camera)
  if(coast&&!sub&&!player&&camera.position.distanceToSquared(coast.motorcycle.root.position)<144&&ray.intersectObject(coast.motorcycle.root).length)return coast.motorcycle.spot
  const reefHit=life.pick(ray),other=coast?.wildlife.pick(ray)
  const found=other&&(!reefHit||camera.position.distanceToSquared(other.pos)<camera.position.distanceToSquared(reefHit.pos))?other:reefHit
  if(!found)return
  const length=camera.position.distanceTo(found.pos)
  if(!found.coast&&coast?.occluded(ray,length))return
  if(ground.caverns?.limit(ray.ray,length)<length-.07)return
  for(let i=1;i<length*3-1;i++){
   const p=ray.ray.at(i/3,dir);if(p.y<(coast?.nav.floor??ground.swimBed)(p.x,p.z)-.07)return
  }
  return found
 }
 let next=0
 world.onwheel=e=>{
  if(jet){e.preventDefault();jet.view.zoom=clamp(jet.view.zoom*Math.exp(e.deltaY*.001),.72,2.3);still='';return}
  if(bike){e.preventDefault();bike.view.zoom=clamp(bike.view.zoom*Math.exp(e.deltaY*.001),.65,2.2);still='';return}
  if(sub){e.preventDefault();sub.zoom=clamp(sub.zoom*Math.exp(-e.deltaY*.001),.68,1.42);still='';return}
  if(!player)return
  e.preventDefault()
  const p=player.pilot
  p.zoom=clamp(p.zoom*Math.exp(-e.deltaY*.001),.6,3);still=''
 }
 function beginDrag(e){
  if(jet){
   if(e.buttons&2)return {origin:e.clientX,vertical:e.clientY,steer:0,lift:0}
   return [e.clientX,e.clientY,heading,tilt,jet.view.yaw,jet.view.pitch]
  }
  if(bike&&!bike.glider&&(e.buttons&2))return {origin:e.clientX,steer:0}
  return [e.clientX,e.clientY,heading,tilt,bike?.view.yaw??player?.pilot.lookX,bike?.view.pitch??player?.pilot.lookY]
 }
 let rightTap
 world.onpointerdown=e=>{
  rightTap=e.button===2&&e.buttons===2?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  world.setPointerCapture(e.pointerId)
  drag=beginDrag(e)
  $('hover').hidden=true
 }
 world.onpointermove=e=>{
  if(rightTap&&(e.buttons!==2||Math.hypot(e.clientX-rightTap.x,e.clientY-rightTap.y)>=5))rightTap=null
  if(!drag){
   if(utensil.equipped||locked||!$('panel').hidden||e.pointerType==='touch'||performance.now()<next)return
   next=performance.now()+75
   const a=pick(e),el=$('hover')
   el.hidden=!a
   if(a){
    clearTimeout(hoverTimeout);hoverTimeout=setTimeout(()=>el.hidden=true,2000)
    el.textContent=a.id==='motorcycle'?'Ride motorcycle':commonName(a.id)
    el.style.left=max(0,min(viewport.width-el.offsetWidth-8,e.clientX-viewport.left+15))+'px'
    el.style.top=max(20,e.clientY-viewport.top-48)+'px'
   }
   return
  }
  // Chording mouse buttons changes the button mask without a new pointerdown.
  if((jet||bike&&!bike.glider)&&!!(e.buttons&2)!==(drag.steer!==undefined))drag=beginDrag(e)
  if(drag.steer!==undefined){
   // Displacement from the press point holds a turn, independent of event rate.
   const x=clamp((e.clientX-drag.origin)/180,-1,1)
   drag.steer=x*(.12+.88*abs(x))
   if(jet){
    const y=clamp((drag.vertical-e.clientY)/155,-1,1)
    drag.lift=y*(.22+.78*abs(y))
   }
   return
  }
  const sens=e.pointerType==='touch'?.25:.17
  if(jet){
   jet.view.yaw=drag[4]+(e.clientX-drag[0])*sens*rad
   jet.view.pitch=clamp(drag[5]+(e.clientY-drag[1])*sens*rad*(jet.view.nose?-1:1),-.9,1.15)
   still='';return
  }
  if(bike){
   bike.view.yaw=drag[4]+(e.clientX-drag[0])*sens*rad
   bike.view.pitch=clamp(drag[5]+(e.clientY-drag[1])*sens*rad*(bike.view.cockpit?-1:1),-.27,.85)
   still='';return
  }
  if(player){
   const p=player.pilot
   p.lookX=drag[4]+(e.clientX-drag[0])*sens*rad
   p.lookY=clamp(drag[5]-(e.clientY-drag[1])*sens*rad,-1.4,1.4)
   return
  }
  heading=drag[2]+(e.clientX-drag[0])*sens
  tilt=clamp(drag[3]-(e.clientY-drag[1])*sens,-89,89)
 }
 world.onpointerleave=()=>$('hover').hidden=true
 world.onpointercancel=world.onlostpointercapture=()=>{drag=rightTap=null}
 world.onpointerup=e=>{
  if(e.button===2){
   const tap=rightTap
   rightTap=drag=null
   if(!locked&&tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5){
    const a=pick(e)
    wires.inspect(e,a?.id==='motorcycle'?coast.motorcycle.root:a)
    still=''
   }
   return
  }
  if(drag&&e.button===0&&!$('tuner')&&!$('inkDive')&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
   if(utensil.equipped){
    const {x,y}=pointerNDC(e)
    prod(x,y)
   }
   else{
    const a=pick(e)
    if(a?.id==='motorcycle')rideBike()
    else if(a)guidePanel(a.id,a)
   }
  }
  drag=null
 }
}
function snapshot(){
 if(locked||!site)return
 const pilot=player?.pilot
 return {site:site.id,seed:site.seed,position:camera.position.toArray(),heading,tilt,diving,fork:utensil.equipped,
  service:coast?.boats.ferry.service,motorcycle:coast?.motorcycle.snapshot(),jet:jet?.snapshot(),
  craft:sub&&{id:sub.spec.id,pos:sub.pos.toArray(),heading:sub.heading,velocity:sub.velocity.toArray(),
   cockpit:sub.cockpit,orbit:sub.orbit,zoom:sub.zoom},
  host:pilot&&{id:player.id,index:life.items.indexOf(player),pos:player.pos.toArray(),heading:player.heading,
   eyes:pilot.eyes,lookX:pilot.lookX,lookY:pilot.lookY,zoom:pilot.zoom}}
}
async function resume(saved){
 camera.position.fromArray(saved.position)
 heading=saved.heading;tilt=saved.tilt
 camera.rotation.set(tilt*rad,-heading*rad,0,'YXZ')
 camera.updateMatrixWorld()
 if(coast&&saved.motorcycle){
  if(Number.isFinite(saved.service))coast.boats.restoreService(saved.service)
  if(coast.motorcycle.restore(saved.motorcycle)){
   bike=coast.motorcycle
   riding(true)
   updateBikeControls()
   return
  }
 }
 if(coast&&saved.jet){flyJet(saved.jet);return}
 const {craft,host}=saved
 const spec=craft&&fleet.find(s=>s.id===craft.id)
 if(spec){
  camera.position.fromArray(craft.pos)
  launch(spec)
  tilt=saved.tilt
  sub.heading=craft.heading
  sub.velocity.fromArray(craft.velocity)
  sub.zoom=craft.zoom
  if(craft.orbit)orbit()
  if(craft.cockpit)cabin()
 }else if(host){
  const a=life.items[host.index]
  const individual=a?.id===host.id?a:life.items.find(item=>item.id===host.id)
  if(!individual)return
  await inhabit(host.id,site.index,individual)
  if(!player)return
  player.pos.fromArray(host.pos)
  if(Number.isFinite(host.heading))player.heading=host.heading
  if(host.eyes)perspective()
  Object.assign(player.pilot,{lookX:host.lookX,lookY:host.lookY,zoom:host.zoom})
 }else if(saved.diving){
  setDiving(true)
  if(saved.fork)equip(true)
 }
}
async function boot(){
 const {saved}=session
 const first=sites.find(s=>s.id===(saved?.site||params.get('site')||'duesund'))??sites[0]
 loading.start(first,siteSteps(first)+2,first.id==='duesund'?(params.get('spawn')??params.get('ride'))?.trim().toLowerCase()??null:null)
 await loading.stage('Starting the renderer','WebGL 2')
 renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'})
 aa=photoAA(renderer)
 stats=performancePanel(renderer,$('performancePanel'))
 $('minimap').hidden=!initial.showMap
 applyTuning(tune)
 await loading.stage('Loading the field guide and textures')
 const [list]=await Promise.all([records(),loadSurfaces((done,total)=>loading.detail(done+' / '+total+' surface maps decoded'))])
 entries=list
 water=waterSystem(params.get('waterworks')!=='0');uni=water.uniforms;renderDive=finish(renderer,uni)
 marine=plankton(uni);scene.add(water.sky,marine)
 air=breath(scene,uni.day,uni)
 scene.add(camera);utensil=fork(camera,uni)
 resize()
 await dive(sites.indexOf(first),saved?0:Number(params.get('spot')||0),saved?.host?.id)
 session.saved=null
 events();paused=false
 const craft=fleet.find(s=>s.id===params.get('sub'))
 if(!saved&&coast&&params.has('coast')){
  const requested=params.get('coast'),id=requested==='grunnevika'?'grunneviken':requested
  if(id==='sollien'&&params.get('bergen')==='1'){
   const city=scene.getObjectByName('Bergen · geometry experiment')
   const eye=camera.position.clone().set(1442,308,2220).applyMatrix4(city.matrix)
   const dir=eye.clone().set(1612,159,2206).applyMatrix4(city.matrix).sub(eye).normalize()
   jumpCoast({id,x:eye.x,y:eye.y,z:eye.z,heading:Math.atan2(dir.x,-dir.z)*180/Math.PI,tilt:Math.asin(dir.y)*180/Math.PI})
  }else if(id==='finnbergasen'&&params.get('bergen')==='1'){
   // Stationary overview of Finnbergåsen 20A and Inndalsveien 53.
   const city=scene.getObjectByName('Bergen · geometry experiment')
   const eye=camera.position.clone().set(197,85,2132).applyMatrix4(city.matrix)
   const dir=eye.clone().set(240,39,2070).applyMatrix4(city.matrix).sub(eye).normalize()
   jumpCoast({id,x:eye.x,y:eye.y,z:eye.z,heading:Math.atan2(dir.x,-dir.z)*180/Math.PI,tilt:Math.asin(dir.y)*180/Math.PI})
  }else if(id==='ferry-waves'){
   coast.boats.restoreService(53)
   const {x,z}=coast.boats.ferry
   jumpCoast({id,x:x+22,y:16,z:z-38,heading:210,tilt:-19})
  }else jumpCoast(landmarks.find(s=>s.id===id)??coast.spots.find(s=>s.id===id)??coast.arrival)
 }
 if(saved){
  try{await resume(saved)}
  catch{setDiving(false);jump(0)}
 }else if(craft){launch(craft);if(params.has('bow'))orbit();if(params.has('cockpit'))cabin()}
 else if(coast&&params.has('gtd'))takeJob(Number(params.get('gtd')))
 else if(coast&&params.has('jet'))flyJet(null,flyover(params.get('jet').trim().toLocaleLowerCase('nb')))
 else if(coast&&params.has('spawn')){
  const requested=params.get('spawn').trim().toLocaleLowerCase('nb')
  const target=[...quays,...coast.highway.destinations.map(p=>p.name)].find(name=>name.toLocaleLowerCase('nb')===requested)
   ??landmarks.find(p=>!p.foot&&p.id===requested)
  if(requested==='jump')startJump()
  else if(target){
   const route=params.get('ride')?.trim().toLocaleLowerCase('nb')
   const dest=[...quays,...coast.highway.destinations.map(p=>p.name)].find(name=>name.toLocaleLowerCase('nb')===route)
   spawnBike(target,dest)
  }else spawnPanel()
 }
 else if(coast&&params.has('ride')){
  rideBike()
  const requested=params.get('ride').trim().toLocaleLowerCase('nb')
  const target=coast.highway.destinations.find(p=>p.name.toLocaleLowerCase('nb')===requested)
  if(requested==='jump')startJump()
  else if(requested==='masfjordnes')rideSouth()
  else if(requested==='ferry')bikeAction('KeyQ')
  else if(target?.isolated)spawnBike(target)
  else if(target){
   if(southernRoute(target))rideSouth()
   chooseRoad(target.name)
  }
 }
 if(params.has('pause'))togglePause()
 if(showStats)stats.enable(true)
 if(params.has('plain'))$('ui').hidden=true
 if(coast&&params.get('bergen')==='1'){
  const city=scene.getObjectByName('Bergen · geometry experiment')
  if(city?.userData.kronstad)import('/public/bergen-preview/kronstad-progress.js').then(m=>m.watchKronstad(city,camera)).catch(console.warn)
 }
 if(coast&&params.get('bergen')==='1'&&params.get('tour')==='park'){
  const tourURL='/public/bergen-preview/park-tour.js'
  import(tourURL).then(m=>m.startTour({scene,camera,jump:jumpCoast,
   height:(x,z)=>coast.highway.height(x,z),invalidate:()=>{still=''},
   available:()=>coast&&!locked&&!paused&&!jet&&!bike&&!player&&!sub&&!diving&&$('panel').hidden
  })).catch(console.error)
 }else if(coast&&params.get('bergen')==='1'&&params.get('tour')==='vbig'){
  const tourURL='/public/bergen-preview/bergen-tour.js'
  import(tourURL).then(m=>m.startTour({scene,camera,jump:jumpCoast,
   available:()=>coast&&!locked&&!paused&&!jet&&!bike&&!player&&!sub&&!diving&&$('panel').hidden
  })).catch(console.error)
 }else session.start?.()
 frame(performance.now())
 if(params.has('model'))guidePanel(params.get('model'))
 else if(params.get('bergen')==='1'&&params.has('completion'))showCoverage(params.get('completion'))
}
// Suppress the browser menu on right-click without changing pointer controls.
window.addEventListener('contextmenu',e=>{if(e.button===2)e.preventDefault()},true)
boot().catch(e=>{loading.finish(e);console.error(e)})
