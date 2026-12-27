// Optional simulation course on the Risnefjorden terrain. The abscissa s
// increases westward, from the lip (0) to the far shore. Neither deck
// depends on the player's speed or the trajectory of the current run.
const {sin,cos,tan,asin,PI,min,abs}=Math
const rad=PI/180
const launch=26*rad,approach=-.15,upRadius=1300
const descent=-36.4*rad,landingRadius=1240,downRadius=480
const bend=upRadius*(sin(approach)-sin(launch))
const bendY=320+upRadius*(cos(launch)-cos(approach))
export const course={lipX:10070,z:-22880,start:-2100,back:-2120,catchStart:1306,pullout:1406,end:2140,halfWidth:8}
const {lipX,start,catchStart,pullout,end,halfWidth}=course
// A convex landing slope follows the steepening descent for 100 m.
// The concave transition then flattens out into the braking straight.
const edgeY=256.99
const join=asin(sin(descent)-(pullout-catchStart)/landingRadius)
const joinY=edgeY+landingRadius*(cos(join)-cos(descent))

export function deck(s){
 if(s<course.back||s>end)return null
 if(s<=bend)return {y:bendY+(s-bend)*tan(approach),pitch:approach}
 if(s<=0){
  const pitch=asin(sin(launch)+s/upRadius)
  return {y:320+upRadius*(cos(launch)-cos(pitch)),pitch}
 }
 if(s<catchStart)return null
 if(s<=pullout){
  const pitch=asin(sin(descent)-(s-catchStart)/landingRadius)
  return {y:edgeY+landingRadius*(cos(pitch)-cos(descent)),pitch}
 }
 const pitch=asin(min(0,sin(join)+(s-pullout)/downRadius))
 return {y:joinY+downRadius*(cos(join)-cos(pitch)),pitch}
}

// A raised road is support only when approached from above. The same
// query serves both tyres, a falling rider, the paraglider and Observer.
export function rampSurface(x,z,level){
 if(abs(z-course.z)>halfWidth)return null
 const p=deck(lipX-x)
 return p&&level>=p.y-1?p:null
}
export function rampStart(){
 return {x:lipX-start,z:course.z,...deck(start),heading:-PI/2,offset:0,flag:0,merging:false}
}
