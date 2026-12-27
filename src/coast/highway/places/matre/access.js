import {concrete} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

// OSM 728195685, 728195683 and 728195684. The east approach merges
// into the curving forecourt that connects both generating halls.
const drive=[
 [15613,-7303.4],[15624.9,-7293.8],[15652.5,-7276.3],[15692.9,-7251],
 [15706.4,-7242.2],[15715.2,-7235.8],[15723.3,-7229],[15728.7,-7223.5],
 [15733.9,-7217.3],[15739,-7210.1],[15744.5,-7201.9]
]
const bridge=8
const stone=color=>({layer:concrete,color})
const mid=(a,b,t)=>a+(b-a)*t
const down=([x,y,z],d)=>[x,y-d,z]
const metal=0xb3bab5

function deck(g){
 const detail=g.near(180)
 const [x,z]=drive[bridge],[u,v]=drive[bridge+1]
 const len=Math.hypot(u-x,v-z)
 const f=g.local((x+u)/2,5.45,(z+v)/2,Math.atan2(u-x,v-z))
 const rail=detail.local(f.x,f.y,f.z,f.yaw)
 f.box(0,-.364,0,5.14,.57,len+.08,stone(0x89877f))
 for(const s of [-1,1]){
  const a=s*2.39
  f.box(0,-1.16,s*(len/2-.23),5.18,2.08,.56,stone(0x807d74))
  f.box(a,.008,0,.356,.335,len+.17,stone(0xbebcb0))
  f.box(1.64*s,-.76,0,.5,.51,len,stone(0x747571))
  for(let i=0;i<=6;i++){
   const h=(i/6-.5)*(len-.16)
   rail.box(a,.72,h,.069,1.12,.075,metal)
   rail.box(a,.191,h,.17,.052,.17,0x686f69)
  }
  for(const y of [.334,.78,1.267])
   f.rod([a,y,-len/2],[a,y,len/2],y>1?.043:.024,metal,7)
  for(let i=1;i<54;i++)if(i%9)
   rail.box(a,.793,(i/54-.5)*(len-.16),.026,.91,.026,metal)
 }
}

function pavement({g,height}){
 const road=g.near(570)
 const bands=[-2.34,-2.17,-1.97,-1.55,-.83,0,.83,1.55,1.97,2.17,2.34]
 const tones=[0x948d7e,0x777370,0x83817d,0x787673,0x817f7b]
 let last
 for(let i=0;i<drive.length-1;i++){
  const [x,z]=drive[i],[u,v]=drive[i+1]
  const [a,b]=drive[Math.max(i-1,0)],[c,d]=drive[Math.min(i+2,drive.length-1)]
  const start=Math.atan2(u-a,v-b),end=Math.atan2(c-x,d-z)
  const len=Math.hypot(u-x,v-z),count=Math.ceil(len/.64)
  for(let j=i?1:0;j<=count;j++){
   const t=j/count,yaw=mid(start,end,t),p=mid(x,u,t),q=mid(z,v,t)
   const row=bands.map(w=>{
    const X=p+w*Math.cos(yaw),Z=q-w*Math.sin(yaw)
    const crown=.012*(1-Math.abs(w)/2.34)
    const y=i===bridge?5.45:height(X,Z)+(i===bridge+1?.046:.05)
    return [X,y+crown,Z]
   })
   if(last){
    for(let k=0;k<row.length-1;k++)
     road.quad(last[k],row[k],row[k+1],last[k+1],stone(tones[Math.min(k,9-k)]))
    for(const k of [0,10])road.quad(last[k],row[k],down(row[k],.16),down(last[k],.16),0x666059)
   }
   last=row
  }
 }
 deck(road)
}

// Copper beech clipped along the yard fence, including the return at the
// entrance (OSM 728195669). A solid shaded core carries the distant form.
// Fine sprays break up the road-side silhouette in the near cells.
function beech({g,height}){
 const rand=random(728195669)
 const hedge=[[15629.8,-7307.9],[15625.5,-7301.1],[15626.4,-7296.6],[15728.9,-7232.4]]
 const leaf=[0x512d32,0x69383c,0x754244,0x61313c,0x876153,0x4c3232,0x67423a]
 const base=[0x39272b,0x493034,0x593639,0x634049,0x5d3c3e,0x472d30,0x3b2c2c]
 for(let i=1;i<hedge.length;i++){
  const [x,z]=hedge[i-1],[u,v]=hedge[i]
  const frame=g.near(570).local(x,0,z,Math.atan2(u-x,v-z))
  const edge=frame.near(180),fine=frame.near(80)
  const length=Math.hypot(u-x,v-z),count=Math.ceil(length/.245)
  let last
  for(let j=0;j<=count;j++){
   const t=j/count,s=length*t,y=height(mid(x,u,t),mid(z,v,t))
   const top=y+1.79+.09*rand()+.046*Math.sin(s*1.25)
   const w=.52+.07*rand()
   const row=[[-.44,y-.22,s],[-w,y+.35,s],[-w-.05*rand(),top-.28,s],[-.4,top-.03,s],
              [.06,top+.05*rand(),s],[.44,top-.12,s],[w,top-.45,s],[.46,y-.2,s]]
   if(last)for(let k=0;k<7;k++){
    const shade=.78+.35*rand()
    frame.quad(last[k],row[k],row[k+1],last[k+1],base[k],[shade,.89,1.08,shade])
    const n=k===1?17:k<5?7:2
    for(let l=0;l<n;l++){
     const b=rand(),a=mid(row[k][0],row[k+1][0],b),h=mid(row[k][1],row[k+1][1],b),d=s-rand()*.24
     const face=k<=2?-1:1,lift=k>=2&&k<=4, size=.04+rand()*.064
     const color=k===0&&rand()<.04?0x667438:leaf[Math.floor(rand()*leaf.length)]
     const tip=[a+size*face*(lift?.7:1.35),h+size*(lift?1.32:rand()-.46),d+size*(rand()-.5)]
     const f=l<3?edge:fine
     f.tri([a,h-.02,d-size*.52],tip,[a,h+size*.45,d+size*.54],color,[.55,1.31,.92])
    }
   }
   if(!j||j===count)for(let k=1;k<7;k++)frame.tri(row[0],row[k],row[k+1],0x492e33)
   last=row
  }
 }
}

export function build(site){
 pavement(site)
 beech(site)
}
