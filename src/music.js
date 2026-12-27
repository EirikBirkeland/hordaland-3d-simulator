import {tracks,stations,radioTracks} from './playlist.js'
const $=id=>document.getElementById(id)
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const key='vestland-soundtrack-v1'

function level(suffix,fallback){
 try{
  const v=localStorage.getItem(key+suffix)
  if(v!==null && +v>=0 && +v<=1)return +v
 }catch{}
 return fallback
}
// Each deck keeps its own playhead while parked. Only the active deck
// can advance the playlist. Both follow the listener's Pause and volume.
export function soundtrack(openPanel,notify,engine){
 const explore={player:new Audio(),songs:tracks,index:-1}
 const radio={player:new Audio(),songs:stations[0].songs,index:-1}
 const presets=stations.map(()=>({index:0,position:0}))
 let station=0
 const play=$('musicPlay'),list=$('musicList'),skip=$('musicNext')
 let deck=explore,player=deck.player,ticket=0,scores={},wanted=true,blocked=false
 const title=i=>deck.songs[i].at(-1)
 const dial=i=>deck===radio?stations[station].name:deck.songs[i][0]
 const name=i=>dial(i)+' · '+title(i)
 try{scores=JSON.parse(localStorage.getItem(key))||{}}catch{}
 player.volume=level('-level',.38)
 let motorLevel=level('-engine',.5)
 engine?.setVolume(motorLevel)
 function sync(){
  const {index}=deck
  const label=player.paused?'Play music':'Pause music'
  play.title=label
  play.setAttribute('aria-label',label)
  play.querySelector('use').setAttribute('href',player.paused?'#play':'#pause')
  const current=name(index)
  $('musicName').textContent=current
  list.title=current+(deck===radio?' · Ride radio and volume':' · Soundtrack and volume')
  if(!$('trackRows'))return
  $('playingTitle').textContent=current
  $('panelPlay').setAttribute('aria-label',label)
  $('panelPlay').querySelector('use').setAttribute('href',player.paused?'#play':'#pause')
  for(const row of $('trackRows').children){
   const i=Number(row.dataset.slot)
   row.toggleAttribute('data-now',i===index)
   const toggle=row.querySelector('.song')
   toggle.setAttribute('aria-pressed',String(i===index&&!player.paused))
   toggle.querySelector('use').setAttribute('href',i===index&&!player.paused?'#pause':'#play')
  }
  progress()
 }
 function progress(){
  if(!$('songSeek'))return
  const seconds=Number.isFinite(player.duration)?player.duration:0
  $('songSeek').disabled=!seconds
  $('songSeek').max=seconds||1
  $('songSeek').value=player.currentTime
  $('times').textContent=time(player.currentTime)+' / '+time(seconds)
 }
 // Some browsers gate each audio element separately on the first gesture.
 function unlock(e){
  if(!blocked||!wanted)return
  if(e.target.closest?.('#musicPlay,#musicNext,#panelPlay,#skipSong,#lastSong,.song')||e.code==='KeyN')return
  if(player.paused)start(deck.index,true)
 }
 function cue(i){
  if(deck.index===i)return
  deck.index=i
  const id=deck.songs[i][0],embedded=$('clip-'+id)
  player.src=embedded?'data:audio/mpeg;base64,'+embedded.textContent:'public/music/'+id+'.mp3'
 }
 async function start(i,automatic=false){
  const request=++ticket
  wanted=true;blocked=false
  cue(i)
  try{await player.play()}
  catch(e){
   if(ticket!==request)return
   blocked=e.name==='NotAllowedError'
   if(e.name!=='AbortError'&&!(automatic&&blocked))notify('Cannot play '+name(i))
  }
  if(ticket===request)sync()
 }
 function toggle(i){
  if(deck.index===i&&!player.paused){wanted=false;ticket++;player.pause()}
  else start(i)
 }
 const step=(delta=1)=>start((deck.index+delta+deck.songs.length)%deck.songs.length)
 function tune(i){
  if(i===station)return
  presets[station]={index:radio.index,position:player.ended?0:player.currentTime}
  station=i
  radio.songs=stations[i].songs
  radio.index=-1
  cue(presets[i].index)
  if(presets[i].position>0)player.currentTime=presets[i].position
  if($('trackRows'))list.onclick()
  return start(radio.index)
 }
 const next=()=>deck===radio?tune((station+1)%stations.length):step()
 function ride(enabled){
  const target=enabled?radio:explore
  if(deck===target)return
  ticket++
  player.pause()
  target.player.volume=player.volume
  deck=target;player=deck.player
  cue(Math.max(0,deck.index))
  const label=enabled?'Next station':'Next track'
  skip.querySelector('span').textContent=label
  skip.title=label+' (N)'
  skip.setAttribute('aria-label',label)
  list.setAttribute('aria-label',enabled?'Open ride radio':'Open soundtrack')
  $('musicDock').setAttribute('aria-label',enabled?'Ride radio':'Soundtrack')
  if(wanted)start(deck.index,true)
  if($('trackRows'))list.onclick()
  else sync()
 }
 function rate(row,i,score){
  if(score===scores[title(i)])delete scores[title(i)]
  else scores[title(i)]=score
  try{localStorage.setItem(key,JSON.stringify(scores))}catch{
   $('scoreHint').textContent='Scores are kept for this session only.'
  }
  paint(row,i)
 }
 function paint(row,i){
  const score=scores[title(i)]||0
  row.querySelectorAll('[data-score]').forEach(button=>{
   button.classList.toggle('filled',Number(button.dataset.score)<=score)
   button.setAttribute('aria-pressed',String(Number(button.dataset.score)===score))
  })
 }
 list.onclick=()=>{
  const riding=deck===radio
  const {songs,index}=deck
  const count=riding?stations.length+' stations · '+radioTracks.length:songs.length
  openPanel(`<div class="eyebrow">Hordaland · ${count} tracks</div><h2>${riding?'Ride radio':'Soundtrack'}</h2>
   ${riding?`<label>Station<select id="radioStation">${stations.map(({name},i)=>`<option value="${i}" ${station===i?'selected':''}>${name}</option>`).join('')}</select></label>`:''}
   <div id="playingTitle"></div>
   <div class="transport">
    <button id="panelPlay" aria-label="Play music"><svg><use href="#play"/></svg></button>
    <button id="lastSong" title="Previous track" aria-label="Previous track"><svg style="transform:rotate(180deg)"><use href="#nextSong"/></svg></button>
    <input aria-label="Track position" id="songSeek" type="range" min="0" step=".1">
    <span class="mono" id="times"></span>
    <button id="skipSong" title="Next track${riding?'':' (N)'}" aria-label="Next track"><svg><use href="#nextSong"/></svg></button>
   </div>
   <label>Music volume<input type="range" id="musicVolume" value="${Math.round(player.volume*100)}"></label>
   ${riding&&engine?`<label>Engine volume<input type="range" id="engineVolume" value="${Math.round(motorLevel*100)}"></label>`:''}
   <p id="scoreHint">Stars are saved on this device. Tap the same rating to clear it.</p>
   <div id="trackRows"></div>`)
  const rows=$('trackRows')
  for(const i of songs.keys()){
   const row=document.createElement('div')
   row.dataset.slot=i
   row.innerHTML=`<button class="song"><svg><use href="#play"/></svg><span class="mono">${riding?String(i+1).padStart(2,'0'):dial(i)}</span><span>${title(i)}</span></button><div class="stars"></div>`
   row.querySelector('.song').onclick=()=>toggle(i)
   for(let n=1;n<=5;n++){
    const b=document.createElement('button')
    b.dataset.score=n;b.textContent='★'
    b.setAttribute('aria-label',title(i)+' · '+n+' of 5')
    b.onclick=()=>rate(row,i,n)
    row.querySelector('.stars').append(b)
   }
   rows.append(row);paint(row,i)
  }
  if(riding)$('radioStation').onchange=e=>tune(Number(e.target.value))
  $('lastSong').onclick=()=>step(-1)
  $('panelPlay').onclick=play.onclick
  $('skipSong').onclick=()=>step()
  $('musicVolume').oninput=e=>{
   player.volume=Number(e.target.value)/100
   try{localStorage.setItem(key+'-level',String(player.volume))}catch{}
  }
  if(riding&&engine)$('engineVolume').oninput=e=>{
   motorLevel=Number(e.target.value)/100
   engine.setVolume(motorLevel)
   try{localStorage.setItem(key+'-engine',String(motorLevel))}catch{}
  }
  $('songSeek').oninput=e=>player.currentTime=Number(e.target.value)
  sync()
  if(index>0)rows.scrollTop=Math.max(0,rows.children[index].offsetTop-rows.offsetTop-rows.clientHeight/2)
 }
 play.onclick=()=>toggle(deck.index)
 skip.onclick=next
 for(const {player:audio} of [explore,radio]){
  audio.onended=()=>{if(audio===player&&audio.ended&&wanted)step()}
  audio.onpause=audio.onplay=sync
  audio.ontimeupdate=audio.onloadedmetadata=progress
 }
 for(const event of ['click','keydown','pointerup'])window.addEventListener(event,unlock,true)
 start(0,true)
 return {next,ride}
}
