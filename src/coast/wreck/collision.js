import * as T from '../../../vendor/three/three.module.js'
import {breadth,deck,keel,rail,width} from './common.js'

const V=T.Vector3
const {max,min}=Math

// Clip against convex sections of the loft, in world space. The same
// planes describe the swimmer's clearance, fish avoidance and sub probes.
export function collision(matrix,floor){
 const solids=[],extent=new T.Box3()
 function section(a,b,faces,join=false){
  const planes=[]
  function plane(x,y,z,d,seam=false){
   const face=new T.Plane(new V(x,y,z),-d).normalize().applyMatrix4(matrix)
   planes.push({...face.normal,d:face.constant,seam})
  }
  plane(-1,0,0,-a,join&&a>0)
  plane(1,0,0,b,join&&b<36.88)
  // First four supports are the top, bottom, port and starboard.
  for(const [y,z,left,right=left] of faces){
   const k=(left-right)/(b-a)
   plane(k,y,z,left+k*a)
  }
  const support=i=>max(faces[i][2],faces[i][3]??faces[i][2])
  const box=new T.Box3(new V(a,-support(1),-support(3)),new V(b,support(0),support(2))).applyMatrix4(matrix)
  extent.union(box)
  solids.push({planes,low:box.min,high:box.max})
 }
 function block(a,b,lo,hi,half,z=0){
  section(a,b,[[1,0,hi],[-1,0,-lo],[0,1,z+half],[0,-1,half-z]])
 }

 // Tangents to the turn of the bilge. Consecutive stations share the
 // same supports, including under the sharply rising stern counter.
 function profile(x){
  const top=deck(x),lo=keel(x)
  const sample=[]
  for(let j=0;j<=32;j++){
   const y=lo+(top-lo)*j/32
   sample.push([y,breadth(x,y)])
  }
  const hull=[[1,0,top+.05],[-1,0,-lo+.05],[0,1,width(x)+.061],[0,-1,width(x)+.061]]
  for(const slope of [.1,.35,.75,1.5,3]){
   const d=max(...sample.map(([y,z])=>z-slope*y))+.065
   for(const sign of [-1,1])hull.push([-slope,sign,d])
  }
  return hull
 }
 const stations=[0,.22,.44,.55,1.1,1.8,3,4,6,7.5,9,10,12,13.47,15.1,18.2,26,29,31.17,32,32.7,33,33.3,33.65,34.2,34.8,35.4,36,36.4,36.68,36.82,36.88]
 let left=profile(0)
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],right=profile(b)
  section(a,b,left.map(([y,z,d],j)=>[y,z,d,right[j][2]]),true)
  left=right
  // Leave the gangway open and make the two side rails independent so
  // the swimmer can approach the hatch covers and deck machinery.
  if(a===13.47)continue
  const height=x=>a>=18.2&&b<=31.17?4.56:a>=15.1&&b<=18.2?5.4:rail(x)+.8
  for(const s of [-1,1]){
   const side=(x,k)=>s*k===1?width(x)+.07:-width(x)+.15
   section(a,b,[[1,0,height(a),height(b)],[-1,0,.03-deck(a),.03-deck(b)],
    [0,1,side(a,1),side(b,1)],[0,-1,side(a,-1),side(b,-1)]],true)
  }
 }

 // Rudder and screw, cargo openings, steam winches and mast stump.
 section(.7,1.74,[[1,0,3.17],[-1,0,-2.09],[0,1,.86,1.33],[0,-1,0]]) // Port anchor
 block(33.25,35.73,-3,.7,.17)
 block(34.24,34.87,-2.98,-1.1,.91)
 for(const x of [4.58,10.73])block(x-1.49,x+1.49,deck(x)-.18,deck(x)+.54,1.26)
 for(const x of [2.24,8.1,33.85])block(x-.56,x+.7,deck(x)-.1,deck(x)+.94,.98)
 block(7.35,7.85,deck(7.6),5.45,.26,.07)
 // Wheelhouse, bridge wings, raised salon deck and broken funnel.
 block(14.84,18.3,2.41,4.46,3.04)
 block(15.25,18.26,4.44,5.75,1.99,-.17)
 block(15.28,17.22,5.72,6.37,.98,.83)
 block(18.15,31.25,2.3,3.79,3.08)
 block(18.57,21.46,3.72,4.05,1.93)
 block(24.21,24.94,3.74,4.68,.45,1.42) // Port intake
 block(28.22,28.85,3.74,5.38,.47,2.54) // Curved davit
 block(21.32,23.71,3.74,4.4,1.17)
 block(21.68,23.47,4.4,5.2,.9)
 block(24.32,27.88,3.74,4.64,.99)
 block(25.24,26.11,4.62,5.12,.92,.08)
 block(26.92,27.82,4.62,4.81,.48,-.49)
 for(const sign of [-1,1])block(24.44,24.88,3.74,sign>0?4.66:4.26,.24,1.21*sign)
 block(27.9,29.36,3.74,4.72,.42)
 block(27.91,29.43,3.74,4.82,.585,1.06)

 // Detached spars and funnel lie at different heights on the sloping bed.
 if(floor){
  function fallen(a,z,b,w,h,ry,rz){
   const y=floor(a,z)+h,v=floor(b,w)+h
   const faces=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
   section(a,b,faces.map(([i,j])=>{
    const r=Math.hypot(i*ry,j*rz)
    return [i,j,i*y+j*z+r,i*v+j*w+r]
   }))
  }
  fallen(19.7,-6.23,25.1,-7.15,.495,.72,.99)
  fallen(4.62,6.44,10.12,6.21,.061,.13,.13)
  fallen(5.97,4.69,9.58,5.31,.06,.126,.126)
  fallen(9.58,5.31,13.72,5.82,.05,.106,.12)
 }

 const {min:lo,max:hi}=extent
 function roof(x,z){
  if(x<lo.x||x>hi.x||z<lo.z||z>hi.z)return -Infinity
  let y=-Infinity
  outer:for(const {low,high,planes} of solids){
   if(x<low.x||x>high.x||z<low.z||z>high.z||high.y<=y)continue
   let top=high.y,bottom=low.y
   for(const f of planes){
    const d=-f.d-f.x*x-f.z*z
    if(f.y>1e-9)top=min(top,d/f.y)
    else if(f.y< -1e-9)bottom=max(bottom,d/f.y)
    else if(d<0)continue outer
    if(bottom>top||top<=y)continue outer
   }
   y=top
  }
  return y
 }

 function contains(x,y,z,r=0){
  if(x<lo.x-r||x>hi.x+r||y<lo.y-r||y>hi.y+r||z<lo.z-r||z>hi.z+r)return false
  outer:for(const {low,high,planes} of solids){
   if(x<low.x-r||x>high.x+r||y<low.y-r||y>high.y+r||z<low.z-r||z>high.z+r)continue
   for(const f of planes)if(f.d+f.x*x+f.y*y+f.z*z>r)continue outer
   return true
  }
  return false
 }

 function constrain(p,previous,clearance=.21,bed){
  const r=clearance
  if(!contains(p.x,p.y,p.z,r))return false
  const prev=previous??p,px=prev.x,py=prev.y,pz=prev.z
  // Heading into a corner, keep the side we came from. Internal station
  // boundaries are invisible and must not catch a swimmer moving along it.
  for(let pass=0;pass<6;pass++){
   outer:for(const {low,high,planes} of solids){
    if(p.x<low.x-r||p.x>high.x+r||p.y<low.y-r||p.y>high.y+r||p.z<low.z-r||p.z>high.z+r)continue
    let best=-Infinity,normal,depth
    for(const f of planes){
     const d=f.d+f.x*p.x+f.y*p.y+f.z*p.z-r
     if(d>0)continue outer
     const before=f.d+f.x*px+f.y*py+f.z*pz-r
     const score=d+(before>=-1e-6 ? .2 : 0)-(f.seam ? .3 : 0)
     if(score>best){best=score;normal=f;depth=.001-d}
    }
    p.x+=normal.x*depth
    p.y+=normal.y*depth
    p.z+=normal.z*depth
   }
   if(bed)p.y=max(p.y,bed(p.x,p.z)+r)
   if(!contains(p.x,p.y,p.z,r))return true
  }
  // A very tight gap can be narrower than the requested clearance.
  if(!contains(px,py,pz,r))p.set(px,py,pz)
  else p.y=max(p.y,hi.y+r+.001)
  return true
 }
 return {constrain,contains,roof}
}
