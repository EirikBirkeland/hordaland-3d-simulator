import {random} from '../../sites.js'

const {sin,abs,min,max,PI}=Math
const ease=x=>x*x*(3-2*x)

// A tear cuts in sharply on one side and trails away on the other.
function notch(x,at,before,after){
 return max(0,1-abs(x-at)/(x<at?before:after))
}

// Sample the same outline at every mesh resolution. The caller supplies
// the species' width profile and the split between neighbouring fingers.
export function bladeOutline(seed,wear=1){
 const rand=random(Math.imul(Math.round(seed*4093),0x9e3779b1))
 const phase=rand()*2*PI,rate=6+5*rand()
 const damage=min(1,max(0,wear))

 function margin(){
  const offset=rand()*2*PI,frequency=17+10*rand()
  const nick=.34+.29*rand(),tear=.72+.15*rand()
  const depth=.13+.16*rand(),run=.027+.034*rand()
  return t=>{
   const swell=.053*sin(frequency*t+offset)+.024*sin(53*t+2*offset+sin(13*t))
   const cut=.105*notch(t,nick,.042,.016)+depth*notch(t,tear,.014,run)
    +.077*notch(t,tear+run,.008,.016)
   return swell-damage*cut
  }
 }
 const left=margin(),right=margin()
 const split=.68*rand()-.34,loss=.012+.018*rand(),skew=2*rand()-1

 // t runs from the attachment to the tip, u from -1 to 1 across the blade.
 // Span multiplies half-width. Retreat is in fractions of blade length.
 return (t,u)=>{
  const x=abs(u),rim=(u<0?left:right)(t)
  // Distribute a nick across the outer tissue so even deep cuts leave
  // transverse vertices in order. The seam at the base stays unchanged.
  const span=1+ease(min(1,5*t))*(.062*sin(rate*t+phase)+x*(2-x)*rim)
  let retreat=0
  if(t>.78){
   const lip=.006*(1+skew*u)+.002*(1+sin(19*u+phase))
   retreat=damage*ease((t-.78)/.22)*(lip+loss*notch(u,split,.21,.145))
  }
  return {span,retreat}
 }
}
