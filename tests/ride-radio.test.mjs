import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {soundtrack} from '../src/music.js'
import {tracks,stations,radioTracks} from '../src/playlist.js'

function viewer(t,{locked=false,embedded=false}={}){
 const players=[],notices=[],engine=[],ui={}
 const store=new Map([['vestland-soundtrack-v1-level','.27'],['vestland-soundtrack-v1-engine','.42']])
 const node=()=>({setAttribute(k,v){this[k]=v},querySelector(k){return this[k]??=node()}})
 for(const id of ['musicPlay','musicList','musicName','musicNext','musicDock'])ui[id]=node()
 if(embedded)ui['clip-'+stations[0].songs[0][0]]={textContent:'TEST'}
 const globals={
  document:{getElementById:id=>ui[id]},
  window:new EventTarget(),
  localStorage:{getItem:k=>store.get(k)??null},
  Audio:class{
   paused=true
   locked=locked
   constructor(){players.push(this)}
   set src(file){this.file=file;this.currentTime=0;this.ended=false}
   async play(){
    if(this.locked)throw new DOMException('Gesture needed','NotAllowedError')
    this.paused=false;this.onplay()
   }
   pause(){this.paused=true;this.onpause()}
   finish(){this.ended=true;this.paused=true;this.onended()}
  }
 }
 for(const [k,v] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{value:v,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]})
 }
 const music=soundtrack(null,n=>notices.push(n),{setVolume:v=>engine.push(v)})
 return {music,ui,players,notices,engine,gesture:()=>window.dispatchEvent(new Event('keydown'))}
}

test('mounting and parking keep separate playheads and one audible deck',async t=>{
 const {music,ui,players:[sea,bike],engine}=viewer(t)
 assert.equal(sea.file,'public/music/'+tracks[0][0]+'.mp3')
 assert.equal(bike.file,undefined)
 assert.deepEqual(engine,[.42])
 await music.next()
 sea.currentTime=18
 music.ride(true)
 assert.ok(sea.paused&&!bike.paused)
 assert.equal(bike.volume,.27)
 assert.equal(ui.musicNext['aria-label'],'Next station')
 assert.equal(ui.musicName.textContent,stations[0].name+' · '+stations[0].songs[0][1])
 await music.next()
 bike.currentTime=27
 music.ride(false)
 assert.ok(!sea.paused&&bike.paused)
 assert.equal(sea.currentTime,18)
 assert.equal(sea.file,'public/music/'+tracks[1][0]+'.mp3')
 assert.equal(ui.musicNext['aria-label'],'Next track')
 music.ride(true)
 music.ride(true)
 assert.equal(bike.currentTime,27)
 assert.equal(bike.file,'public/music/'+stations[1].songs[0][0]+'.mp3')
})

test('radio advances, wraps and ignores late events from the other deck',t=>{
 const {music,players:[sea,bike]}=viewer(t,{embedded:true})
 music.ride(true)
 sea.finish()
 assert.equal(bike.file,'data:audio/mpeg;base64,TEST')
 for(const [id] of stations[0].songs.slice(1)){
  bike.finish()
  assert.equal(bike.file,'public/music/'+id+'.mp3')
 }
 bike.finish()
 assert.equal(bike.file,'data:audio/mpeg;base64,TEST')
})

test('retuning resumes the selected station at its own song and time',async t=>{
 const {music,players:[,radio]}=viewer(t)
 music.ride(true)
 radio.finish()
 radio.currentTime=17
 for(const station of stations.slice(1)){
  await music.next()
  assert.equal(radio.file,'public/music/'+station.songs[0][0]+'.mp3')
 }
 await music.next()
 assert.equal(radio.file,'public/music/'+stations[0].songs[1][0]+'.mp3')
 assert.equal(radio.currentTime,17)
})

test('first gesture starts blocked radio but never overrides manual pause',async t=>{
 const {music,players:[sea,bike],ui,notices,gesture}=viewer(t,{locked:true})
 music.ride(true)
 await Promise.resolve()
 assert.ok(bike.paused&&sea.paused)
 bike.locked=sea.locked=false
 gesture()
 assert.ok(!bike.paused&&sea.paused)
 ui.musicPlay.onclick()
 music.ride(false)
 gesture()
 music.ride(true)
 gesture()
 assert.ok(bike.paused&&sea.paused)
 ui.musicPlay.onclick()
 assert.ok(!bike.paused&&sea.paused)
 assert.deepEqual(notices,[])
})

test('Ride radio stations have distinct local recordings and independent rating keys',()=>{
 const files=new URL('../public/music/',import.meta.url)
 const titles=[...tracks,...radioTracks].map(slot=>slot.at(-1))
 assert.equal(stations.length,10)
 for(const station of stations)assert.equal(station.songs.length,station.name==='Driv 106.8'?11:12,station.name)
 assert.equal(new Set(titles).size,titles.length)
 assert.equal(new Set(stations.map(s=>s.name)).size,stations.length)
 const recordings=new Set()
 for(const [id] of radioTracks){
  const bytes=readFileSync(new URL(id+'.mp3',files))
  assert.equal(bytes.toString('ascii',0,3),'ID3')
  assert.ok(bytes.length>100000,id)
  // Compare a section of encoded audio past the metadata tags.
  recordings.add(bytes.subarray(8192,12288).toString('base64'))
 }
 assert.equal(recordings.size,radioTracks.length)
 assert.deepEqual(radioTracks.map(([id])=>id+'.mp3').sort(),
  readdirSync(new URL('radio/',files)).filter(name=>name.endsWith('.mp3')).map(name=>'radio/'+name).sort())
})
