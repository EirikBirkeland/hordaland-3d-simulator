// Save only the resident's learned quantities. Approach timers, current
// hazards and pilot state belong to the active dive.
export function lobsterRecall(m){
 const {caution,encounters,reach}=m??{}
 return {
  caution:Number.isFinite(caution)&&caution>=0&&caution<=1?caution:0,
  encounters:Number.isInteger(encounters)&&encounters>=0&&encounters<=255?encounters:0,
  reach:Number.isFinite(reach)&&reach>=0&&reach<=4?reach:0
 }
}

// Track the peak of each cue separately. After a stationary visitor
// fades into the background, a new predator still warrants a response.
export function approach(c,key,risk){
 if(risk<.04){c[key]=0;return 0}
 if(risk<=c[key])return 0
 c[key]=risk
 return risk
}

// Each close approach counts once. Hold sensitivity steady through the
// encounter so a stationary visitor doesn't renew the alarm as it is learned.
export function lobsterRisk(c,h,risk,alarm=risk){
 const m=c.recall
 if(!m||!(h>0)||c.a.pilot)return alarm
 if(risk<.04){
  m.caution*=Math.exp(-h/145)
  if(c.clearTime!==undefined){
   c.clearTime+=h
   if(c.clearTime>=3)c.clearTime=undefined
  }
  return alarm
 }
 if(c.clearTime===undefined){
  c.sensitivity=m.caution
  if(risk>=.46){
   c.clearTime=0
   m.encounters=Math.min(255,m.encounters+1)
   m.caution+=.34*(1-m.caution)
  }
 }else c.clearTime=0
 return alarm+.85*c.sensitivity*alarm*(1-alarm)
}
