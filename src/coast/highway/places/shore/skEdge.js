import {concrete,wood} from '../../../village/finishes.js'

const iron=0x495356,steel=0x909b9c,oxide=0x86543e,rubber=0x272b2c
const cast={layer:concrete,color:0x999b94},yellow=0xd6a443

function bollard(g){
 const fine=g.near(80)
 g.box(0,.044,0,.72,.09,.69,iron)
 g.rod([0,.08,0],[0,.48,0],.185,yellow,14)
 g.rod([0,.45,0],[0,.55,0],.26,iron,14)
 g.rod([0,.55,0],[0,.575,0],.225,oxide,14)
 for(const x of [-.27,.27])for(const z of [-.25,.25]){
  fine.rod([x,.08,z],[x,.13,z],.04,steel)
 }
}

// The closed 1984 linkspan is recorded as 13.25 metres long.
// Keep the approach open, with a fixed rail at the seaward end.
function pier(g){
 const mid=g.near(180),fine=g.near(80),len=13.25
 g.box(0,-.65,1.85,8.6,1.3,3.7,cast)
 const f=g.local(0,0,3.7)
 f.box(0,-.09,len/2,6.62,.18,len,{layer:concrete,color:0x737a79})
 for(const z of [.13,len-.13]){
  f.box(0,.015,z,6.64,.035,.26,steel)
  for(let i=-12;i<=12;i++)f.near(80).disc(i*.24,.034,z,.028,.028,iron)
 }
 for(let i=1;i<43;i++)fine.box(0,.008,3.7+i*.308,5.78,.018,.045,0x8d9390)
 for(const side of [-1,1]){
  const x=side*3.16
  f.box(x,-.29,len/2,.24,.52,len,iron)
  f.box(x,-.56,len/2,.32,.07,len,oxide)
  f.box(x,.079,len/2,.32,.158,len,steel)
  for(const z of [3.9,8.1,12.3]){
   f.rod([x,-4.8,z],[x,-.24,z],.31,iron,10)
   f.rod([x,-2.25,z],[x,-1.54,z],.323,0x45493e,10)
   f.rod([x,-1.54,z],[x,-1.41,z],.328,oxide,10)
   if(z<10){
    f.rod([x,-.5,z],[x,-2.4,z+4.2],.085,iron)
    f.rod([x,-2.4,z],[x,-.5,z+4.2],.085,iron)
   }
  }
  for(const y of [.55,1.06])f.box(x,y,len/2,.066,.067,len,y===1.06?yellow:steel)
  for(let j=0;j<=8;j++){
   const z=.12+j*1.625
   f.box(x,.61,z,.075,.94,.075,steel)
   mid.box(x,.18,z+3.7,.21,.065,.21,iron)
  }
  bollard(g.local(3.69*side,0,2.87))
 }
 f.box(0,1.06,len-.13,6.34,.07,.07,iron)
 f.box(0,.62,len-.13,6.34,.064,.064,steel)
 for(const x of [-1.06,1.06])f.box(x,.55,len-.13,.074,1.1,.075,steel)
 // Narrow fender pier beside the linkspan. Cross braces visible from land.
 const q=g.local(5.4,0,0)
 q.box(0,-.25,13.4,1.95,.5,26.8,cast)
 q.box(-1.09,-.29,1.72,.35,.55,3.44,cast)
 q.box(.79,.07,13.4,.17,.14,26.8,iron)
 for(let i=0;i<6;i++){
  const z=1.1+i*4.88
  q.rod([0,-4.65,z],[0,-.44,z],.445,iron,12)
  q.rod([0,-2.15,z],[0,-1.37,z],.46,0x464a3d,12)
  q.box(0,-.57,z,1.87,.41,1.14,iron)
  q.box(-1.07,-1.09,z,.27,2.44,1.15,rubber)
  for(const dz of [-.38,0,.38])mid.box(4.12,-1.09,z+dz,.18,2.34,.32,0x484643)
  if(i>0)q.rod([0,-.55,z],[0,-2.12,z-4.88],.105,iron)
  if(i%2||!i)bollard(q.local(0,0,z))
 }
 const ladder=q.near(180)
 for(const z of [22.8,23.34]){
  ladder.rod([1.17,-2.81,z],[1.17,.85,z],.04,yellow)
  ladder.rod([1.17,.85,z],[.55,.85,z],.04,yellow)
  ladder.rod([.55,.85,z],[.55,0,z],.04,yellow)
 }
 for(let j=0;j<11;j++)ladder.rod([1.17,.43-j*.31,22.8],[1.17,.43-j*.31,23.34],.03,steel)
}

// Angular fill stones on the actual sloping shoreline. The lower faces
// darken into the tidal band. Each rock is sunk into the terrain.
function fill(g,height){
 let seed=646
 const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const colors=[0x777776,0x73787a,0x8c8982,0x8e8f8e,0x656969,0x999891]
 for(let z=-30;z<33;z+=.58){
  for(let x=-6;x<14;x+=.62){
   const u=x+.48*rand(),v=z+.43*rand(),y=height(g.x+u,g.z+v)
   if(y<-.29||y>.89||Math.abs(v-21)<1.25)continue
   const r=.25+.35*rand(),h=.38+.5*rand()
   const p=g.local(u,y-.09,v,rand()*6.28)
   const top=[.08,r*h,0],ring=[]
   const c={layer:concrete,color:colors[Math.floor(rand()*colors.length)]}
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3,t=r*(.8+.38*rand())
    ring.push([t*Math.cos(a),r*(.48*rand()-.1),.88*t*Math.sin(a)])
   }
   const light=y<.16?.55:1
   for(let i=0;i<6;i++){
    const a=ring[i],b=ring[(i+1)%6]
    p.tri(top,b,a,c,[light,.68*light,.68*light])
    p.tri([0,-r,0],a,b,c,[.19,.68*light,.68*light])
   }
  }
 }
}

// Small open boat with a raked stem, a rubbing strake and a shaded cockpit.
function skiff(g){
 const cream=0xdad9c9,blue=0x305971
 const sections=[[-2.25,.69,.51],[-1.73,.82,.53],[-.72,.92,.54],[.24,.92,.56],
  [1.04,.8,.61],[1.73,.52,.68],[2.19,.23,.75],[2.45,.024,.8]]
 for(const side of [-1,1]){
  let prev
  for(const [z,w,h] of sections){
   const x=side*w,stem=Math.max(0,z-1.17)
   const row=[[0,-.32,z-.48*stem],[x*.7,-.078,z-.25*stem],
    [x,h-.21,z],[x,h-.16,z],[x,h,z],[x*.88,h,z],[x*.68,.14,z-.19*stem]]
   if(prev){
    for(let j=1;j<row.length;j++){
     const face=[prev[j-1],prev[j],row[j],row[j-1]]
     if(side<0)face.reverse()
     g.quad(...face,[0,iron,cream,blue,cream,cream,0x9fa69f][j])
    }
    g.rod(prev[4],row[4],.032,rubber)
    if(side>0){
     const reflect=([x,y,z])=>[-x,y,z]
     g.quad(reflect(prev[6]),reflect(row[6]),row[6],prev[6],0x848e8a)
    }
   }
   prev=row
  }
 }
 g.box(0,.19,-2.25,1.39,.66,.08,cream)
 g.rod([0,.79,2.45],[0,-.2,1.9],.034,cream)
 for(const [z,w] of [[-1.57,1.4],[-.14,1.57],[1.23,1.22]]){
  g.box(0,.395,z,w,.085,.34,cream)
  g.box(0,.29,z,w*.75,.23,.29,0x9da49c)
 }
 g.box(0,.13,-2.48,.21,.91,.22,iron)
 g.box(0,.53,-2.36,.27,.11,.27,steel)
 g.box(0,.68,-2.56,.36,.47,.51,0x263239)
 g.box(0,.81,-2.56,.373,.043,.524,0x995340)
 for(const z of [-.65,.33]){
  g.rod([1.02,.15,z],[1.02,.48,z],.093,cream,10)
  g.rod([1.02,.48,z],[.88,.56,z],.012,iron)
 }
 g.rod([.66,.51,-2.21],[1.36,.61,-3.35],.017,0xa99a82)
 g.rod([0,.79,2.43],[1.36,.61,3.4],.017,0xa99a82)
}

function pontoon(g){
 const timber=g.finish(wood,[0,0,3],[2,0,0])
 g.box(0,.43,0,2.1,1.14,1.64,cast)
 g.box(0,.755,3.79,1.22,.13,6.04,timber(0x9a9280),0,.071)
 for(const s of [-1,1]){
  const x=s*.64
  g.rod([x,.96,.76],[x,.52,6.84],.07,steel)
  g.rod([x,1.92,.76],[x,1.48,6.84],.036,steel)
  for(let j=0;j<=4;j++){
   const z=.76+j*1.52,y=.96-j*.11
   g.rod([x,y-.055,z],[x,y+.965,z],.034,steel)
  }
  g.box(s*.74,.035,10.7,.52,.54,8.36,rubber)
  g.box(s*1.06,.36,10.7,.11,.23,8.38,iron)
  for(const z of [7.64,11.27,14.39]){
   g.rod([s*.91,.48,z],[s*.91,.61,z],.045,steel)
   g.rod([s*.91,.61,z-.17],[s*.91,.61,z+.17],.03,steel)
  }
 }
 g.box(0,.4,10.7,2.04,.2,8.38,timber(0xb0a287))
 skiff(g.local(-2.27,0,10.99))
}

function buoy(g,color){
 const ring=(y,r,a)=>[r*Math.cos(a),y,r*Math.sin(a)]
 const profile=[[-.16,.08],[.02,.24],[.16,.21],[.26,.09],[.32,.052]]
 for(let j=1;j<profile.length;j++)for(let i=0;i<12;i++){
  const a=i*Math.PI/6,b=a+Math.PI/6,lo=profile[j-1],hi=profile[j]
  g.quad(ring(...lo,a),ring(...hi,a),ring(...hi,b),ring(...lo,b),j===4?iron:color)
 }
 g.disc(0,.32,0,.052,.052,iron)
}

export function skEdge({g,x,z,height}){
 const shore=g.local(x,0,z)
 pier(shore.local(0,2,0,Math.atan2(4.51,2.63)))
 fill(shore.near(180),height)
 pontoon(shore.local(-5.5,0,21,Math.PI/2))
 for(const [u,v,c] of [[14,18,0xcd542a],[18,25,0xe6e2cd],[11,30,0xc74d33]]){
  buoy(shore.near(180).local(u,0,v),c)
 }
}
