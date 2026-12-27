// Two independent tree costs: full meshes near the rider (also rendered in
// shadows), then cards on distant hillsides. Never write back to the sliders.
const tiers=[
 {detail:Infinity,reach:Infinity},
 {detail:165,reach:3300},
 {detail:125,reach:2470},
 {detail:95,reach:1850},
 {detail:72,reach:1350},
 {detail:56,reach:960},
 {detail:40,reach:680}
]
const interval=1000/165
const refresh=[144,120,100,90,75,72,60,50,48,40,30].map(hz=>1000/hz)

export function fpsGuard(){
 let level=0,deadline=0,previous,started,frames,fast,slow,stable
 let monitor=interval
 function reset(){
  level=deadline=stable=0
  previous=started=undefined
  monitor=interval
 }
 function windowStart(ms){
  started=ms
  frames=slow=0
  fast=Infinity
 }
 function render(ms,enabled,adapt){
  if(!enabled){reset();return true}
  const delta=ms-previous
  previous=ms
  if(!(delta>0)||delta>150){
   deadline=ms
   windowStart(ms)
   stable=0
  }else{
   fast=Math.min(fast,delta)
   slow=Math.max(slow,delta)
  }
  // Keep fractional deadlines across refreshes on 180/240 Hz screens.
  // Don't accumulate a backlog after a slow frame or a tab switch.
  if(ms+.28<deadline)return false
  deadline=Math.max(ms,deadline+interval)
  if(!adapt){
   level=stable=0
   windowStart(ms)
   return true
  }
  if(ms===started)return true
  ++frames
  const span=ms-started
  if(span<320)return true
  // A slower, regular display cadence can limit rAF independently of
  // geometry. A single faster tick disproves that ceiling.
  if(fast<monitor-.45)monitor=interval
  if(slow-fast<.75)monitor=refresh.find(t=>Math.abs(t-span/frames)<.32)??interval
  const load=span/frames/monitor
  if(load>1.055){
   level=Math.min(tiers.length-1,level+(load>1.45?2:1))
   stable=0
  }else if(load<=1.025){
   stable+=span
   if(stable>=3500&&level){--level;stable=0}
  }else stable=0
  windowStart(ms)
  return true
 }
 return {render,reset,get trees(){return tiers[level]}}
}

// A steady 60 Hz display gives no evidence of spare GPU time. Hold the
// current size there and require sustained headroom before trying a larger
// buffer. The UI and map remain at the display's CSS resolution.
export function rideBudget(){
 const pixels=[Infinity,3_000_000,2_073_600]
 let level=0,start,frames=0,fast=0,reduced=false
 function update(ms,enabled,limited){
  if(!enabled){
   level=frames=fast=0
   reduced=false
   start=undefined
   return
  }
  // Reallocating MSAA and shadow targets as the trees recover can
  // itself miss a refresh. Require spare time before upgrading both.
  if(limited)reduced=true
  if(start==null){start=ms;return}
  frames++
  const span=ms-start
  if(span<480)return
  const rate=1000*frames/span
  if(rate<56&&frames>=4&&span<1200){
   // Under a severe pixel bottleneck, avoid allocating an intermediate
   // HDR buffer that will only last for half a second.
   if(reduced)level=Math.min(pixels.length-1,level+(rate<42?2:1))
   reduced=true
   fast=0
  }else if(rate>=75){
   fast+=span
   if(fast>=6000){
    if(level)level--
    else reduced=!!limited
    fast=0
   }
  }else fast=0
  start=ms;frames=0
 }
 return {update,get reduced(){return reduced},get pixels(){return pixels[level]}}
}
