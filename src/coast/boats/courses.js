// Each leg spans the same number of simulation seconds. Shorter spacing
// slows the boat in a bend without introducing a stop at the control point.
// A periodic cubic B-spline keeps position, velocity and acceleration smooth.
function run(kind,seconds,points){
 const count=points.length,period=seconds*count
 function pose(clock){
  const t=((clock%period+period)%period)/seconds
  const i=Math.floor(t),u=t-i,v=1-u
  const a=points[(i+count-1)%count],b=points[i]
  const c=points[(i+1)%count],d=points[(i+2)%count]
  const wa=v*v*v/6,wb=2/3-u*u*(1-u/2),wc=2/3-v*v*(1-v/2),wd=u*u*u/6
  const x=wa*a[0]+wb*b[0]+wc*c[0]+wd*d[0]
  const z=wa*a[1]+wb*b[1]+wc*c[1]+wd*d[1]
  // Use the analytic tangent for heading (-Z forward) and speed in m/s.
  const p=v*v/2,r=u*u/2,q=1-p-r
  const dx=p*(b[0]-a[0])+q*(c[0]-b[0])+r*(d[0]-c[0])
  const dz=p*(b[1]-a[1])+q*(c[1]-b[1])+r*(d[1]-c[1])
  return {x,z,yaw:Math.atan2(-dx,-dz),speed:Math.hypot(dx,dz)/seconds}
 }
 return {kind,pose,period}
}

// Local Duesund chart coordinates [east, south] in metres.
export function courses(ctx){
 return [
  // The launch rounds to starboard west of the cable, then opens up
  // offshore on the way back down the sound.
  run('launch',16,[
   [267,232],[261,262],[234,279],[187,280],[117,266],[44,245],
   [-27,221],[-90,195],[-134,164],[-160,122],[-155,68],[-144,33],
   [-102,32],[-62,87],[12,104],[94,113],[166,137],[217,164],[252,196]
  ]),
  // Separate inbound and outbound tracks in the narrows. Round up by
  // the old pier, keeping the dive buoy and the eider beds well clear.
  run('netter',20,[
   [115,-413],[89,-392],[89,-347],[83,-318],[56,-292],[18,-268],[-17,-235],
   [-48,-197],[-59,-151],[-57,-118],[-28,-107],[-15,-136],
   [-19,-178],[-7,-212],[27,-239],[72,-264],[116,-281],
   [147,-321],[160,-361],[150,-398]
  ])
 ]
}
