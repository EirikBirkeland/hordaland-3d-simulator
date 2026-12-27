import {seaGLSL} from './surface.js'
import {windowGLSL} from './window.js'
import {snellGLSL} from './snell.js'

export const diveFragment=seaGLSL+`
uniform sampler2D shore;
uniform mat4 shoreVP;
uniform vec3 coastZenith;
uniform bool shoreAvailable;
varying vec3 ray;

${windowGLSL}
${snellGLSL}

void main(){
 vec3 d=normalize(ray);
 // The two views overlap only along the wet edge of the dome.
 float dry=d.y>0.&&cameraPosition.y>-.12?waterline(d):0.;
 float dist=d.y>.015&&dry<1.?seaRange(d):116.;
 vec3 c=fromBelow(d,dist);
 if(dry>0.)c=mix(c,shoreDirect(d),dry);
 if(fullPass<.5)c+=vec3(.32,.64,.61)*shafts(d,22.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
