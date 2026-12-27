import {southLandingGate} from '../boats/crossing.js'

// Continue the island chart along the cable axis, with room to swim clear
// of either side and walk from the Masfjordnes apron to the through road.
const {x,z,yaw}=southLandingGate
const slope=Math.tan(yaw),half=80,end=z+64
const centre=Z=>x+(Z-z)*slope

export function inChannel(X,Z,margin=0){
 return Z<=end-margin&&Math.abs(X-centre(Z))<=half-margin
}

export function limitChannel(p,r){
 p.z=Math.min(p.z,end-r)
 const x=centre(p.z)
 p.x=Math.max(x-half+r,Math.min(p.x,x+half-r))
}
