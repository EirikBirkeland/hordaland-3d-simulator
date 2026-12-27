import * as T from '../../../vendor/three/three.module.js'

const {min,max,cos,PI}=Math
const {smoothstep}=T.MathUtils
const front=new T.Vector3(),side=new T.Vector3(),basis=new T.Matrix4()
const pos=new T.Vector3(),rotation=new T.Quaternion()

// Project the line out of the crack onto each supporting face. The tail
// points into cover on a shelf, on a vertical wall and under an overhang.
function stance(outward,n){
 side.crossVectors(outward,n)
 if(side.lengthSq()<1e-10){
  front.set(1,0,0)
  if(Math.abs(n.x)>.9)front.set(0,0,1)
  side.crossVectors(front,n)
 }
 side.normalize()
 front.crossVectors(n,side)
 return new T.Quaternion().setFromRotationMatrix(basis.makeBasis(front,n,side))
}

// Under the split slabs the whole route is in water. Preserve full size
// and let the roof occlude the animal, even when it is fully withdrawn.
function underCover({perch,hide,peek,normal},size,rand){
 const facing=stance(perch.clone().sub(hide),normal)
 const scale=new T.Vector3().setScalar(size)
 const alarm=.55+size*2+.17*rand()
 const wait=1.04+rand(),inspect=.74+rand(),dash=.26+.14*rand()
 const emerge=1.71+.95*rand(),cycle=rand()*2*PI
 let last,safeAt=-Infinity,phase=0,remaining=0,activity=0,lift=0
 return function step(t,diver,matrix){
  if(last===undefined||t>last){
   const start=last??t,previous=phase
   last=t
   if(diver&&perch.distanceToSquared(diver)<(alarm+(phase?.2:0))**2)safeAt=t+wait
   if(start<safeAt){
    phase=min(1,phase+(min(t,safeAt)-start)/dash)
    remaining=inspect
   }
   if(t>safeAt&&phase>0){
    let dt=t-max(start,safeAt)
    // Consume only the time to reach the lip. The remainder is first
    // spent looking around, then walking the last few centimetres out.
    if(phase>peek){
     const walk=(phase-peek)*emerge
     phase=dt>=walk?peek:phase-dt/emerge
     dt=max(0,dt-walk)
    }
    if(phase===peek){
     const watch=min(remaining,dt)
     remaining-=watch
     dt-=watch
    }
    phase=max(0,phase-dt/emerge)
   }
   const flick=4*phase*(1-phase)*(.78-.2*cos(4*PI*phase))
   activity=phase>previous?flick:phase<previous?.13:0
   lift=phase>previous?.23*size*flick:0
  }
  pos.lerpVectors(perch,hide,phase).addScaledVector(normal,lift)
  matrix.compose(pos,facing,scale)
  // Pivot on the walking legs as the antennae clear the chipped rim.
  const scan=1-smoothstep(Math.abs(phase-peek),0,.15)
  if(scan>0)matrix.multiply(basis.makeRotationY(.17*scan*Math.sin(last*4+cycle)))
  return activity
 }
}

export function retreat(route,size,rand){
 if(route.peek!==undefined)return underCover(route,size,rand)
 const {perch,hide,normal,hideNormal=normal}=route
 const outward=perch.clone().sub(hide)
 const open=stance(outward,normal),closed=stance(outward,hideNormal)
 const scale=new T.Vector3().setScalar(size)
 const pose=new T.Matrix4().compose(perch,open,scale)
 const lengths=outward.length()/size
 const alarm=.53+size*2+.16*rand()
 const dash=min(.43,.09+.07*lengths+.05*rand())
 const wait=1.35+.9*rand(),emerge=1.16+.21*lengths+.64*rand()
 let last,safeAt=-Infinity,phase=0,activity=0

 function move(backing){
  if(phase===0||phase===1){
   if(phase===1)pose.compose(hide,closed,scale)
   else pose.compose(perch,open,scale)
   activity=phase===1?-1:0
   return
  }
  // A long flick then a shorter tuck. Traversing the same arc slowly on
  // the way out lets another approach reverse the motion without a jump.
  const u=.61*smoothstep(phase,0,.49)+.39*smoothstep(phase,.42,1)
  pos.lerpVectors(perch,hide,u)
  rotation.slerpQuaternions(open,closed,u)
  pose.compose(pos,rotation,scale)
  // The hide point marks the lip of the seam. Angle the tail under it
  // first, leaving the head and antennae visible until the last moment.
  const tuck=smoothstep(u,.85,1)
  const m=pose.elements,arc=4*u*(1-u),lift=.38*arc-.45*tuck
  m[12]+=lift*m[4];m[13]+=lift*m[5];m[14]+=lift*m[6]
  if(tuck>0)pose.multiply(basis.makeRotationZ(.86*tuck*(1-tuck)))
  activity=arc*(backing ? .7-.3*cos(4*PI*phase) : .15)
 }

 return function step(t,diver,matrix){
  // Only an explicit diver can start or prolong a retreat. Freeze the
  // entire reaction, including its timer, when the simulation is paused.
  if(last===undefined||t>last){
   const start=last??t,previous=phase
   last=t
   if(diver&&perch.distanceToSquared(diver)<(alarm+(phase ? .25 : 0))**2)safeAt=t+wait
   if(start<safeAt)phase=min(1,phase+(min(t,safeAt)-start)/dash)
   if(t>safeAt&&phase>0)phase=max(0,phase-(t-max(start,safeAt))/emerge)
   if(phase!==previous)move(phase>previous)
  }
  matrix.copy(pose)
  return activity
 }
}
