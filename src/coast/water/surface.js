import {hullGLSL} from '../boats/hull-waves.js'
import {interactionGLSL} from '../pond/interactive.js'
import {shared} from '../../fjord/optics.js'
import {waveGLSL} from '../../fjord/weather/waves.js'
import {chopGLSL} from '../../fjord/weather/chop.js'
import {rippleGLSL} from '../../fjord/weather/ripples.js'
import {foamGLSL} from '../../fjord/weather/foam.js'
import {splashGLSL} from '../../fjord/weather/splash.js'
import {wavesGLSL} from './waves.js'
import {crossingGLSL} from './crossing.js'

export const seaGLSL=shared+`
uniform vec3 coastHaze;
uniform float coastDensity;
uniform vec2 metres,texel;
${waveGLSL}
${chopGLSL}
${rippleGLSL}
${foamGLSL}
${splashGLSL}
${interactionGLSL}
${hullGLSL}
${wavesGLSL}
${crossingGLSL}

// Start at the mean plane. A slope-limited correction follows the long
// swell near the camera, with the same phase above and below. As the lens
// intersects the sea, allow the wet edge itself to carry the displacement.
float seaRange(vec3 d){
 float eye=max(.001,abs(cameraPosition.y));
 float dist=eye/max(.000001,abs(d.y));
 float swell=1.-smoothstep(55.,155.,dist);
 if(swell>0.){
  float offset=seaHeight(cameraPosition.xz+d.xz*dist);
  float stepM=offset*swell/max(.16,abs(d.y));
  dist+=sign(d.y)*clamp(stepM,-.82*dist,.82*dist);
 }
 return dist;
}

float seaWidth(vec3 d,float dist){
 float pixel=2.*metres.y*texel.y*dist;
 return pixel*inversesqrt(max(.005,abs(d.y)));
}
`
