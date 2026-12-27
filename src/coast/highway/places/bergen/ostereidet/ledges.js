import {random} from '../../../../../sites.js'
import {concrete} from '../../../../village/finishes.js'

const gneiss=[0x777976,0x696f71,0x807e76,0x686962,0x767978]

// Long polished stoss slope and a short fractured lee face. The pale vein
// follows the same folds as the darker rock, sharing its edges.
function ledge(g,height,rand,length,rise){
 const stone={layer:concrete,color:gneiss[Math.floor(rand()*gneiss.length)]}
 const vein={layer:concrete,color:0xa49f90}
 const cap={layer:concrete,color:rand()<.4?0x77785d:0x84847a}
 const ground=(u,v)=>height(g.x+u*g.c+v*g.s,g.z-u*g.s+v*g.c)-g.y
 const dip=rand()*.28-.14
 let prev
 for(const [t,h] of [[-1,0],[-.59,.43],[-.1,.86],[.44,1],[.78,.83],[1,0]]){
  const u=t*length,v=rand()*.65
  const base=ground(u,v),top=base+h*rise*(.88+.21*rand())
  const seam=base+h*rise*(.42+t*dip+.05*rand())
  const depth=2+rise*.45
  const row=[
   [u,base-1.6,v],
   [u,seam-.18,v+.21],
   [u,seam,v+.26],
   [u,top-.1,v+.5],
   [u,Math.max(top,ground(u,depth)+.45*h)-.25,depth],
   [u,ground(u,depth+2)-1.5,depth+2]
  ]
  if(prev){
   for(let j=0;j<5;j++){
    g.quad(prev[j],prev[j+1],row[j+1],row[j],j===1?vein:j>=3?cap:stone,
     j===0?[.35,.86,.86,.35]:undefined)
   }
  }
  prev=row
 }
}

export function build({g,height,road}){
 const rand=random(662451)
 const {points,ys,structures}=road
 // Stay outside the Eikefet quarry and the Ostereidet junction.
 for(const name of ['Vikanestunnelen','Utnestunnelen','Eikefettunnelen']){
  const tunnel=structures.find(s=>s.name===name)
  if(!tunnel)continue
  const end=structures.find(s=>s.flag===1&&s.start>tunnel.end)?.start
  if(!end)continue
  for(let i=tunnel.end+14;i<end-14;i+=10+Math.floor(rand()*19)){
   if(road.flags.slice(i-9,i+10).some(Boolean))continue
   const [x,z]=points[i],[a,b]=points[i-2],[c,d]=points[i+2]
   const yaw=Math.atan2(b-d,c-a)
   const offset=(road.halfWidths?.[i]??road.w/2)+3.7+2*rand()
   for(const side of [1,-1]){
    const f=g.near(520).local(x,ys[i],z,yaw+(side<0?Math.PI:0))
    const bank=f.local(0,0,offset)
    const crest=f.local(0,0,offset+5)
    const foot=height(bank.x,bank.z)-ys[i]
    const rise=height(crest.x,crest.z)-ys[i]
    if(foot<-.3||rise<2||rise<foot+.85)continue
    ledge(bank,height,rand,5+5*rand(),Math.min(5.8,rise*.7))
    if(rand()<.45)ledge(bank.local(6,0,2),height,rand,4+3*rand(),Math.min(3,rise*.45))
    break
   }
  }
 }
}
