import {concrete} from '../../../../village/finishes.js'

const wall={layer:concrete,color:0x888985}
const coping={layer:concrete,color:0xb1b1aa}
const base={layer:concrete,color:0x686f6e}

function abutment({frame,edge,height,at},s,depth,bearingOffset){
 const north=s===0
 const road=frame(s)
 // Keep +z facing the water at either shore.
 const end=road.local(-1.4,0,0,north?0:Math.PI).near(1600)
 const half=(edge(s,1)-edge(s,-1))*.5
 const seat=-depth-.46
 function foot(x,z){
  const p=end.local(x,0,z)
  return Math.min(seat-1.8,height(p.x,p.z)-p.y-1.25)
 }
 const low=Math.min(foot(-half,1.8),foot(0,1.8),foot(half,1.8))
 end.box(0,(low+seat-.48)/2,0,half*2,seat-.48-low,3.5,wall)
 end.box(0,seat-.26,0,half*2+.32,.52,3.8,coping)
 end.box(0,(seat-.12)/2,-.86,half*2,-.12-seat,1.72,wall)
 end.box(0,low+.3,0,half*2+1.3,.9,4.5,base)

 for(const side of [-1,1]){
  const x=side*bearingOffset
  end.box(x,seat+.23,.9,1.15,.46,1.22,0x363e41)
  for(const dy of [.05,.42])end.near(240).box(x,seat+dy,.9,1.45,.11,1.46,0x69767b)

  // Flared retaining walls lower toward the verge behind the deck.
  const wing=end.local(side*(half-.12),0,-1.5,-side*.22)
  const bottom=Math.min(low,foot(side*(half+2),-11))
  const corners=[[-.29,.25],[.29,.25],[.29,-9.75],[-.29,-9.75]]
  const top=corners.map(([x,z])=>[x,-.24+.078*z,z])
  const toe=corners.map(([x,z])=>[x,bottom,z])
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   wing.quad(toe[i],toe[j],top[j],top[i],wall)
  }
  wing.box(0,-.53,-4.75,.7,.22,10.08,coping,0,-.078)
 }
 const joint=road.near(115)
 const width=2*at(s).w
 joint.box(0,.003,0,width,.012,.19,0x303639)
 for(const z of [-.095,0,.095])joint.box(0,.009,z,width,.009,.031,0x889293)
}

export function ends(site){
 abutment(site,0,site.at(0).y-5.5,2.3)
 abutment(site,1608,2.2,2.6)
}
