// Fraction of a viewing ray's footprint above water on a 104 mm dome.
// Use the same port when surfacing and submerging, including on pause.
export const crossingGLSL=`
float waterline(vec3 d){
 float y=cameraPosition.y;
 if(abs(y)>.105)return step(0.,y);
 float height=y+.104*d.y;
 if(abs(height)>.012||y==0.)return step(0.,height);

 // A passing swell tilts the contact line. Smaller ripples move with
 // the surge across the window, anchored in world space as we turn.
 vec2 slope;
 float swell=weatherHeight(cameraPosition.xz,clock,weatherWind,slope);
 vec2 p=waveBasis*(cameraPosition.xz+.104*d.xz);
 vec2 drift=clock*vec2(.19,-.037)*(1.+weatherWind);
 float ripple=textureLod(field,p*vec2(1.7,1.1)-drift,1.).r-.5;
 float lift=.052*dot(slope,d.xz)+.026*swell+(.006+.009*weatherWind)*ripple;

 // Both passes meet exactly at the horizon when the eye changes sides.
 // Limit lift so the line always travels down the port as the eye rises.
 float gain=smoothstep(0.,.03,abs(y))*(1.-smoothstep(.067,.104,abs(y)));
 height-=gain*clamp(lift,-.011,.011);
 float rim=min(.5*abs(y),.00009*(1.+length(d.xz)));
 return smoothstep(-rim,rim,height);
}
`
