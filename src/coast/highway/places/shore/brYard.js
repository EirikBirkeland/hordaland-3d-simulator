import {random} from '../../../../sites.js'
import {concrete,wood} from '../../../village/finishes.js'

const mix=(a,b,t)=>a+(b-a)*t
const blend=([a,b],[c,d],t)=>[mix(a,c,t),mix(b,d,t)]

// Lay out the turn and both worn tracks from the last Brandangervegen
// cross-section. No road graph or riding surface changes.
export function brYard({g,x,z,height,roads}){
 const road=roads.find(r=>r.id===628)
 if(!road)return
 const f=g.local(x,0,z),rnd=random(4335866115)
 const gravel=f.finish(concrete,[2.65,0,0],[0,0,2.65])(0x9c917c)
 const grade=(u,v)=>height(x+u,z+v)
 const [X,Z]=road.points.at(-2),len=Math.hypot(X-x,Z-z)
 const nx=(Z-z)/len,nz=(x-X)/len
 const end=[[-3*nx,-3*nz],[3*nx,3*nz]]
 const apron=[end,[[-5.4,0],[1.2,-4.85]],[[-6.6,-3.3],[1,-7.4]],
  [[-9.9,-6.5],[.6,-10.1]],[[-13.2,-10],[.1,-13.35]],
  [[-17.39,-14],[-4.49,-20.93]]]
 // Subdivide every join equally, also where a spur branches off a side.
 const n=12
 function strip(rows,main,south=false){
  let prev
  for(let j=0;j<=(rows.length-1)*n;j++){
   const k=Math.min(Math.floor(j/n),rows.length-2),q=j/n-k
   const left=blend(rows[k][0],rows[k+1][0],q)
   const right=blend(rows[k][1],rows[k+1][1],q)
   const row=[]
   for(let i=0;i<=n;i++){
    const t=i/n,[u,v]=blend(left,right,t)
    const y=grade(u,v),rim=i===0||i===n
    const fade=main?1:Math.min(1,((rows.length-1)*n-j)/6)
    let top=y+.086*fade-.045*(1-fade)
    if(main&&j<8){
     const lip=road.ys.at(-1)-(rim?.062:0)
     top=mix(lip,top,j/8)
    }
    if(south&&i<8&&j<5){
     top=mix(top,road.ys.at(-1)-.062,(1-i/8)*(1-j/5))
    }
    // Blend flush into the garage door ramp at its outer sill.
    if(main&&k===rows.length-2)top-=.058*q
    const p=[u,top,v],low=[u,y-.12,v]
    const rut=Math.exp(-((Math.abs(t-.5)-.23)**2)/.009)
    const shade=(rim?.75:1)-.12*rut+.14*(rnd()-.5)
    row.push({p,low,shade})
    if(i&&prev){
     const a=prev[i-1],b=prev[i],c=row[i-1]
     f.quad(a.p,b.p,p,c.p,gravel,[a.shade,b.shade,shade,c.shade])
    }
    if(rim&&prev){
     const joined=main&&((k===0&&!i)||(k===3&&i))
     if(!joined)f.quad(prev[i].p,prev[i].low,low,p,0x786f5e)
    }
    if(i&&main&&j===(rows.length-1)*n)f.quad(row[i-1].p,row[i-1].low,low,p,0x746e61)
   }
   prev=row
  }
 }
 strip(apron,true)
 strip([[end[0],apron[1][0]],[[-2.18,5.28],[-6.63,3.88]],[[-2.7,8.4],[-6.17,8.75]],
  [[-1.85,12.93],[-5.15,13.57]],[[.45,18],[-2.6,19.17]]],false,true)
 strip([[apron[4][1],apron[3][1]],[[3.46,-14.43],[5.28,-11.56]],
  [[5.9,-17.79],[8.75,-16.23]],[[8.46,-23.7],[11.45,-22.7]]],false)
 stock(f.local(-14.68,0,-15.07,.4926),height,rnd)
}

// Stock stacked across the slope on unequal timber bearers, at the
// downhill edge of the yard. Leave the concrete garage ramp clear.
function stock(f,height,rnd){
 const mid=f.near(180),fine=f.near(80)
 const boards=f.finish(wood,[0,2.4,0],[4.5,0,0])
 const ground=(a,b)=>height(f.x+a*f.c+b*f.s,f.z-a*f.s+b*f.c)
 const top=Math.max(ground(1.6,-.66),ground(1.6,.66),ground(-1.6,-.66),ground(-1.6,.66))+.22
 for(const u of [-1.3,0,1.3]){
  for(const v of [-.44,.44]){
   const y=ground(u,v)-.14
   mid.box(u,(top+y)/2,v,.23,top-y,.26,0x68614d)
  }
  mid.box(u,top-.056,0,.21,.112,1.4,0x81745c)
 }
 for(let j=0;j<6;j++){
  const y=top+j*.115
  for(let i=0;i<6;i++){
   if(j===5&&i<2)continue
   const u=(rnd()-.5)*.18,v=(i-2.5)*.204
   const w=3.55+rnd()*.23
   const shade=[0xb69c75,0xae9269,0xb89e7b,0x997f5f][Math.floor(rnd()*4)]
   mid.box(u,y+.055,v,w,.106,.197,boards(shade))
   fine.box(u+w/2,y+.055,v,.014,.104,.193,0xc1a57e)
  }
 }
 for(const u of [-1.21,1.24]){
  fine.box(u,top+.692,.204,.043,.009,.82,0x3d594e)
  fine.box(u,top+.633,-.202,.043,.117,.009,0x3d594e)
  fine.box(u,top+.576,-.407,.043,.009,.41,0x3d594e)
  for(const v of [-.612,.612])fine.box(u,top+(v>0?.344:.286),v,.043,v>0?.69:.58,.01,0x3d594e)
 }
}
