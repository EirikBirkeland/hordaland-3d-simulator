// One millimetre of overlap keeps independently placed spans joined.
function topAt(deck,x,z,edge){
 const dx=x-deck.x,dz=z-deck.z,yaw=deck.yaw??0
 const c=Math.cos(yaw),s=Math.sin(yaw)
 // Inverse of Three's rotation about Y. Ramps take world coordinates.
 if(Math.abs(c*dx-s*dz)>deck.w*.5+edge+.001 ||
    Math.abs(s*dx+c*dz)>deck.d*.5+edge+.001)return NaN
 return deck.height?deck.height(x,z):deck.y
}

export function support(x,z,feet,decks,step,edge=0){
 let floor=-Infinity
 for(const deck of decks){
  const y=topAt(deck,x,z,edge)
  if(y<=feet+step+1e-6 && y>floor)floor=y
 }
 return floor
}

// Probe from the previous eye height. Also catch a swimmer entering
// the side of a slab between its underside and the walking surface.
export function ceiling(x,z,eye,decks,edge=0){
 let limit=Infinity
 for(const deck of decks){
  const y=topAt(deck,x,z,edge)
  if(y>=eye)limit=Math.min(limit,y-(deck.thickness??.25))
 }
 return limit
}
