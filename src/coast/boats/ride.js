import {halfLength,northLandingGate,southLandingGate} from './crossing.js'

const {abs,cos,sin,max}=Math
const eye=1.55+1.65,eps=1e-6

// Use deck coordinates at the previous sample. A flying camera, diver or
// pilot has no contact. A parked motorcycle still occupies the linkspan.
function local(p,ferry,dx=0,dz=0){
 const u=p.x-(ferry.x-dx),v=p.z-(ferry.z-dz)
 const c=ferry.cos??cos(ferry.yaw),s=ferry.sin??sin(ferry.yaw)
 return {x:abs(c*u-s*v),z:s*u+c*v}
}
function pedestrian({camera,sub,player,motorcycle}){
 if(!sub&&!player&&!motorcycle)return camera?.position
}
function lowered(ferry,z){
 return z<0?(ferry.northGate??ferry.gate)===0:ferry.southGate===0
}

export function onDeck(p,ferry){
 return abs(p.y-eye)<.11&&onBoard(p,ferry)
}
function onBoard(p,ferry,dx=0,dz=0){
 const {x,z}=local(p,ferry,dx,dz)
 if(x<=5.47+eps&&abs(z)<=17.5+eps)return true
 return lowered(ferry,z)&&x<=3.55+eps&&abs(z)<=halfLength+eps
}

// Include the raised kerbs of the linkspan beside the stop arms and the
// wheelbase of a bike. On the south side the arm sits further inland.
function betweenGates(p,ferry,bike){
 const {x,z}=local(p,ferry),south=z>0
 if(!lowered(ferry,z)||x>=4.9)return false
 const inland=abs(z)-halfLength
 const gate=south?southLandingGate.gateZ:-northLandingGate.gateZ
 if(inland>=gate+(bike?1.2:.30)||abs(z)<=15.14-(bike?1.2:.39))return false
 const grade=south?.55/12.5:.8/28.32
 const kerb=x>4.6&&inland>-.24 ? .075 : 0
 return abs(p.y-(bike?1.55:eye)-grade*max(0,inland)-kerb)<(bike?.25:.035)
}

export function onRamp(frame,ferry,bike){
 const p=(frame.diving||bike)&&pedestrian(frame)
 return !!(p&&betweenGates(p,ferry,false)||bike&&!bike.airborne&&betweenGates(bike,ferry,true))
}

// A manual time skip must never leave a passenger or parked vehicle
// suspended over water. Also protect the short gap between the arms.
export function occupied(frame,ferry,bike){
 const p=pedestrian(frame)
 return !!(p&&(onDeck(p,ferry)||betweenGates(p,ferry,false))||
  bike&&!bike.airborne&&(abs(bike.y-1.55)<.25&&onBoard(bike,ferry)||betweenGates(bike,ferry,true)))
}

export function carry(frame,ferry,dx,dz){
 if(frame.paused||(!frame.diving&&frame.ascend)||(!dx&&!dz))return false
 const p=pedestrian(frame)
 if(!p||abs(p.y-eye)>eps||!onBoard(p,ferry,dx,dz))return false
 // The cable ferry keeps its yaw. Apply exactly the hull displacement
 // before navigation snapshots the camera for the next walking step.
 p.x+=dx
 p.z+=dz
 return true
}
