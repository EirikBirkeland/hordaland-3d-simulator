import {glass} from '../../../village/finishes.js'
import {patch} from '../../../terrain/horizon.js'

// The road descends past the west shore. The flat DTM samples over the
// water lie at 232.26–232.38 m and are otherwise rendered as hillside.
// Set one local water level above the sample noise. Let the terrain clip
// the near shore and feather the outer edge into the surrounding ground.
const water=glass(0x36555a)
const {sin,cos,hypot,max,min}=Math

function sample(x,z,height){
 const r=hypot(x,z)
 const edge=86+4*sin(.134*x-.051*z)+3*cos(.17*z+.08*x)+1.4*cos(.39*x+.27*z)
 const fade=max(0,r-edge)
 // Streaks of wind shear across the fetch. Break the shorter ripples in
 // the lee of the bank and allow the broad swells to run underneath.
 const drift=patch(.13*x,.21*z)
 const gust=patch(.037*x+.06*z,.081*z-.03*x)
 const swell=sin(1.16*z+.23*x+2*drift)
 const ripple=cos(3.56*z-.41*x+4*drift)
 const level=232.55+.011*swell+.007*ripple-.064*fade
 const depth=level-height
 const bright=.69+.47*min(1,max(0,depth*5))
 const crest=max(0,ripple+.52*swell+.48*drift-.78)
 const light=.97+.14*gust+.08*drift+.054*swell+.057*ripple+.62*crest*crest
 return {p:[x,level,z],depth,light:bright*light}
}

export function build({g,x,z,height}){
 const bank=g.local(x,0,z)
 let previous=[]
 for(let j=-130;j<=130;j++){
  const row=[]
  for(let i=-10;i<=61;i++){
   const u=1.72*i+.19*sin(i*5.67+j*2.203),v=.76*j+.09*sin(i*1.83-j*2.31)
   // The western edge follows the E39 bearing. Never extend through the
   // embankment into the ditch on the uphill side.
   if(u+.267*v<7||u*u+v*v>99.9**2)continue
   const d=row[i+10]=sample(u,v,height(x+u,z+v))
   const a=previous[i+10],b=previous[i+9],c=row[i+9]
   if(!a||!b||!c||max(a.depth,b.depth,c.depth,d.depth)<-.02)continue
   bank.quad(a.p,b.p,c.p,d.p,water,[a.light,b.light,c.light,d.light])
  }
  previous=row
 }
}
