const steel=0x9ca7ab,iron=0x6f7c81,red=0xc92728,white=0xf6f4e7

// A wide turn can leave both nominal carriageways while still on the
// paved flare. Use the actual top triangles, omitting the gravel skirts.
export function apronHeight(faces){
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 for(const face of faces)for(const [x,,z] of face){
  west=Math.min(west,x);east=Math.max(east,x)
  north=Math.min(north,z);south=Math.max(south,z)
 }
 return (x,z)=>{
  if(x<west||x>east||z<north||z>south)return
  for(const [a,b,c] of faces){
   const u=b[0]-a[0],v=b[2]-a[2],p=c[0]-a[0],q=c[2]-a[2]
   const dx=x-a[0],dz=z-a[2],det=u*q-v*p
   const f=(dx*q-dz*p)/det,g=(dz*u-dx*v)/det
   if(f>=-1e-6&&g>=-1e-6&&f+g<=1.000001)return a[1]+f*(b[1]-a[1])+g*(c[1]-a[1])
  }
 }
}

function giveWay(f,height){
 const pole=f.local(0,0,-.075)
 const y=height(pole.x,pole.z)-pole.y
 const h=Math.max(y,0)+2.12
 f.rod([0,y-.22,-.075],[0,h+.18,-.075],.04,steel,8)
 f.rod([0,y-.19,-.075],[0,y+.065,-.075],.104,0x818581,8)
 const face=f.local(0,h,0)
 const corners=(r,z)=>[[-.866*r,.5*r,z],[0,-r,z],[.866*r,.5*r,z]]
 const back=corners(.532,-.026),rim=corners(.532,0),centre=corners(.34,0)
 face.tri(back[2],back[1],back[0],steel)
 face.tri(...centre,white)
 for(let i=0;i<3;i++){
  const n=(i+1)%3
  face.quad(back[i],back[n],rim[n],rim[i],steel)
  face.quad(rim[i],rim[n],centre[n],centre[i],red)
 }
 const detail=face.near(120)
 for(const [v,w] of [[.163,.644],[-.123,.327]]){
  detail.box(0,v,-.044,w,.036,.033,iron)
  detail.box(0,v,-.084,.109,.046,.093,steel)
 }
}

// The two short one-way arms (OSM 1374476822/23) share a single riding
// line in the model. Keep the separator flush so a turn across it is safe.
function splitter(f){
 const yellow=0xe7b74e
 const p=(side,t,inset=0)=>[side*(.09+.92*t-inset),.015,13.5-6.9*t]
 for(const side of [-1,1]){
  f.quad(p(side,0),p(side,1),p(side,1,.1),p(side,0,.09),yellow)
 }
 f.quad(p(-1,1,.1),p(-1,.982,.1),p(1,.982,.1),p(1,1,.1),yellow)
 for(const t of [.23,.405,.58,.755]){
  const u=t*1.22
  f.quad(p(-1,t,.1),p(-1,t+.029,.1),p(1,u+.029,.1),p(1,u,.1),yellow)
 }
 // The points of the teeth face traffic approaching from Masfjordnes.
 for(let i=0;i<5;i++){
  const x=1.42+.65*i
  f.tri([x-.221,.015,6.55],[x,.015,7.18],[x+.221,.015,6.55],0xe5e6d9)
 }
}

export function junction({road,bergen,g,height}){
 if(!bergen)return
 const [x,z]=road.points.at(-1),[u,v]=road.points.at(-5)
 // Local +Z looks back up Austfjordvegen. +X points to Bergen.
 const f=g.near(500).local(x,road.ys.at(-1),z,Math.atan2(u-x,v-z))
 giveWay(f.local(5.35,0,8.2),height)
 splitter(f.near(165))
}
