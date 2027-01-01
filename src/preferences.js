import {profile} from './tuning.js'
import {viewOptions} from './view.js'

const key='vestland-settings-v1'
function clean(input){
 const flag=(name,fallback=false)=>typeof input?.[name]==='boolean'?input[name]:fallback
 return {
  ...profile(input),
  near:['low','medium','high'].includes(input?.near)?input.near:'high',
  light:[0,1.6].includes(input?.light)?input.light:null,
  focus:Number.isFinite(input?.focus)&&input.focus>=.1&&input.focus<=50?input.focus:0,
  supersample:[1.5,2].includes(input?.supersample)?input.supersample:1,
  recordingFrame:flag('recordingFrame'),cinematic:flag('cinematic'),showMap:flag('showMap',true),showStats:flag('showStats'),
  preserveFPS:flag('preserveFPS',true),photo:flag('photo',true),engines:flag('engines')
 }
}

// Save individual edits. A link may override the weather or lens for one
// visit, and live Before previews must never replace the edited values.
export function preferences(params,scope=globalThis){
 function read(){
  try{return clean(JSON.parse(scope.localStorage.getItem(key)))}catch{return clean()}
 }
 const initial=read(),link=viewOptions(params)
 for(const [query,name] of Object.entries({ss:'supersample',weather:'weather',focus:'focus',dof:'cinematic'})){
  if(params.has(query))initial[name]=link[name]
 }
 if(params.has('stats'))initial.showStats=params.get('stats')!=='0'
 function save(patch){
  try{
   scope.localStorage.setItem(key,JSON.stringify(clean({...read(),...patch})))
   return true
  }catch{return false}
 }
 return {initial,save}
}
