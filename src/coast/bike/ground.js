const {sin,cos,atan,max}=Math

// Fit the contact line to the terrain under the two tyres. Check the
// midpoint as well so the chassis clears the crest of a sharp ridge.
export function groundPose(height,x,z,heading){
 const y=height(x,z)
 if(!(y>.04&&Number.isFinite(y)))return null
 const u=sin(heading),v=-cos(heading)
 const probe=d=>height(x+d*u,z+d*v)
 let a=probe(-.718),b=probe(.718)
 if(!(a>.04&&b>.04))return {y,pitch:0}
 const half=.718*cos(atan((b-a)/1.436))
 a=probe(-half);b=probe(half)
 if(!(a>.04&&b>.04))return {y,pitch:0}
 const pitch=atan((b-a)/(2*half))
 return {y:max(y,(a+b)/2),pitch}
}
