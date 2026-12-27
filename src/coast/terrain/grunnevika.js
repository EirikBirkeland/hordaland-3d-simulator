// Local interpretation of the exposed sand flat from the supplied overhead
// view and wading depths. The surface y=0 represents one tide, not chart datum.
// Blend back into the original height field through both darker channels.
import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,min,max,hypot,exp}=Math
function smooth(t){
 t=min(1,max(0,t))
 return t*t*(3-2*t)
}
function flatEdge(x,z){
 // The western lip runs diagonally from the skerries to Grunnevikholmen.
 // The eastern edge wraps around the deeper water by the small slip.
 const ripple=1.6*sin(.17*x+.09*z)+.76*cos(.23*z-.15*x)
 const west=-539+.88*(z+286)+ripple-x
 const east=26-hypot((x+397)*1.15,z+240)+.45*ripple
 return max(west,east,z+257,-579-x,x+385,-450-z)
}

// Sample the same footprint as the height field, including its two mouths.
// The outer texels are zero so clamped samples beyond the bay stay on rock.
const west=-608,north=-480,size=128,step=2
export function sandFlatMap(){
 const data=new Uint8Array(size*size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const edge=flatEdge(west+(i+.5)*step,north+(j+.5)*step)
  data[i+j*size]=Math.round(255*(1-smooth((edge+3)/21)))
 }
 const map=new T.DataTexture(data,size,size,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export const sandFlatGLSL=`
uniform sampler2D sandFlat;
float grunnevika(vec2 p){
 vec2 uv=(p-vec2(${west}.,${north}.))/${size*step}.;
 return textureLod(sandFlat,uv,0.).r;
}
`

export function flats(x,z,bed){
 if(x<=-600||x>=-365||z<=-470||z>=-222||bed>=0)return bed
 const edge=flatEdge(x,z)
 if(edge>=20)return bed
 const along=smooth((z+445)/162)
 const runnel=x+447-.10*(z+423)-1.55*sin(z*.168)
 const stream=.098*exp(-.23*runnel*runnel)*(1-smooth((z+398)/35))
 const undulation=.018*sin(.136*x+.104*z)+.011*cos(.31*x-.17*z)+.008*sin(.56*x+.39*z)
 const depth=.049+.287*along+stream+undulation+.041*smooth((edge+15)/16)
 // A green margin deepens to roughly two metres before the original bed
 // takes over. Preserve drying banks, skerries and the real shoreline.
 const target=depth+1.67*smooth(edge/11)
 const shaped=max(bed,-target)
 return shaped+(bed-shaped)*smooth((edge-10)/10)
}
