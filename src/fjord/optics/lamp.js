// The illuminated patch, the suspended grains and the backscatter share
// one beam. A weak spill surrounds the brighter centre of the reflector.
export const lampGLSL=`
float lampCone(float look){
 return .71*smoothstep(.872,1.,look)+.29*smoothstep(.65,.985,look);
}
float lampAt(float look,float distanceM){
 return beam*lampCone(look)/(1.+distanceM*(.075+.052*distanceM));
}
`
