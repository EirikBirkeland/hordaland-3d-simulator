// Distances are measured from the eye to each shell, colony or plant root.
export const rockRange={min:1,max:50,initial:16}
export const fadeStart2=.85**2
const key='vestland-small-detail-metres'

export function readRockDistance(){
 try{
  const value=Number(localStorage.getItem(key))
  if(Number.isInteger(value)&&value>=rockRange.min&&value<=rockRange.max)return value
 }catch{}
 return rockRange.initial
}

export function saveRockDistance(value){
 try{localStorage.setItem(key,String(value))}catch{}
}
