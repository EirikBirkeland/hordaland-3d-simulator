const {sin,cos,atan,max}=Math

// Sample a 1.436 m wheelbase. A single missing triangle under the centre
// must not drop the bike onto the lower level. Only span a dip when both
// tyres agree on a plausible grade. Probe the tyre edges on narrow cracks.
export function tyreHeight(height,x,z,heading,level){
 const y=height(x,z,level)
 if(y==null||heading==null)return y
 const u=sin(heading),v=-cos(heading)
 function tyre(d){
  const a=x+d*u,b=z+d*v
  const h=height(a,b,level)
  if(h!=null&&h>.04&&(level==null||h>=level-.18))return h
  return max(h??-Infinity,height(a+.075*v,b-.075*u,level)??-Infinity,
   height(a-.075*v,b+.075*u,level)??-Infinity)
 }
 const rear=tyre(-.718),front=tyre(.718)
 if(rear>.04&&front>.04&&Math.abs(rear-front)<.9)return max(y,(rear+front)/2)
 return y
}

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
