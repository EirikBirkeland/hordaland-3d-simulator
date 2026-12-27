// Sample in world XZ metres with the simulation clock in seconds.
export const waveGLSL=`
float weatherHeight(vec2 p,float t,float roughness,out vec2 slope){
 // The long swell travels along the surge (.8, -.6). Two shorter trains
 // cross it, each with angular frequency sqrt(g * length(k)).
 const vec3 kx=vec3(.576,.588,1.768);
 const vec3 kz=vec3(-.432,-.977,-.264);
 vec3 phase=kx*p.x+kz*p.y-t*vec3(2.658,3.345,4.188)+vec3(0.,2.1,4.7);
 vec3 amplitude=vec3(.014,.004,.001)+roughness*vec3(.106,.066,.039);
 vec3 wave=sin(phase);
 // Sharpen crests without raising mean sea level. The analytic gradient
 // keeps reflection and refraction aligned with the displaced surface.
 float sharp=.24*roughness;
 vec3 gradient=amplitude*cos(phase)*(1.+2.*sharp*wave);
 slope=vec2(dot(kx,gradient),dot(kz,gradient));
 return dot(amplitude,wave+sharp*(wave*wave-.5));
}

float weatherHeight(vec2 p,float t,float roughness){
 vec2 slope;
 return weatherHeight(p,t,roughness,slope);
}
`
