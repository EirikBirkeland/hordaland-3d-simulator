import {concrete,wood} from '../../../village/finishes.js'

const cast=color=>({layer:concrete,color})
const granite=cast(0xb1afa7),base=cast(0x807e75),grit=cast(0x827e72)
const iron=0x465056,steel=0x9ca8ac,blue=0x135796,white=0xedece2

// Sløvågen ferjekai stop. The blue plate faces along the bay, while
// the information case opens towards the passengers on the platform.
function stop(g){
 const n=g.near(180),f=g.near(80)
 g.rod([0,-.06,0],[0,.084,0],.113,base,12)
 g.rod([0,.05,0],[0,2.33,0],.034,steel,10)
 for(const y of [1.1,1.43,2.05])f.rod([0,y-.018,0],[0,y+.018,0],.043,iron,10)
 const sign=g.local(0,2.22,0,Math.PI/2)
 sign.box(0,0,0,.405,.265,.076,steel)
 for(const a of [0,Math.PI]){
  const face=sign.near(180).local(0,0,0,a)
  face.box(0,0,.04,.4,.26,.009,blue)
  face.box(0,.01,.047,.295,.101,.009,white)
  for(const x of [-.092,.092])face.rod([x,-.042,.045],[x,-.042,.054],.022,white,10)
  for(let i=0;i<4;i++)face.box(-.065+i*.054,.026,.054,.044,.043,.007,blue)
  face.box(-.118,.009,.054,.036,.077,.007,blue)
 }
 n.box(0,1.26,.071,.348,.49,.071,iron)
 n.box(0,1.26,.11,.322,.46,.011,white)
 n.box(0,1.455,.119,.314,.056,.009,blue)
 for(let i=0;i<12;i++){
  const y=1.392-i*.029
  f.box(-.101,y,.12,.057,.012,.006,0x505e67)
  f.box(-.061,y,.12,.006,.024,.006,0xbe714c)
  f.box(.036,y,.12,i%4?.155:.18,.009,.006,0x949691)
 }
 f.box(0,1.516,.086,.371,.017,.114,steel,0,.12)
}

function bench(g){
 const n=g.near(180),f=g.near(80)
 const timber=g.finish(wood,[0,0,2.1],[2,0,0])
 n.shadow(0,.005,0,2.06,.76,.34)
 for(const x of [-.67,.67]){
  n.box(x,.018,0,.118,.035,.49,iron)
  for(const z of [-.19,.19]){
   n.box(x,.215,z,.052,.365,.052,iron)
   f.rod([x+.038,0,z],[x+.038,.044,z],.011,steel)
  }
  n.box(x,.407,0,.067,.052,.516,iron)
  n.rod([x,.407,-.215],[x,.887,-.306],.025,iron)
  n.rod([x,.438,.202],[x,.651,.168],.02,iron)
  n.rod([x,.651,.168],[x,.651,-.22],.02,iron)
 }
 for(let i=0;i<5;i++){
  const z=i*.098-.196
  n.box(0,.45,z,1.84,.043,.089,timber(i%2?0x987450:0xa3825f))
  for(const x of [-.67,.67])f.disc(x,.473,z,.009,.009,iron)
 }
 for(let i=0;i<3;i++){
  const y=.618+i*.108
  n.box(0,y,-.209-i*.02,1.84,.097,.039,0x90714c,0,-.187)
 }
}

// Meet the five mitered outer shoulder vertices of road 614. The post
// on the approach stays on the road side of this seam.
function apron({x,z,g,height},road){
 const normal=i=>{
  const [u,v]=road.points[i],[a,b]=road.points[i+1],len=Math.hypot(a-u,b-v)
  return [(v-b)/len,(a-u)/len]
 }
 const edge=[]
 for(let i=road.points.length-7;i<road.points.length-2;i++){
  const [u,v]=road.points[i],[ax,az]=normal(i-1),[bx,bz]=normal(i)
  const k=(road.w/2+.5)/(1+ax*bx+az*bz)
  edge.push([u+k*(ax+bx),road.ys[i]-.062,v+k*(az+bz)])
 }
 const mix=(a,b,t)=>a+(b-a)*t
 const deck=cast(0x777673)
 const down=([x,y,z])=>[x,y-.18,z]
 let prev,seam
 for(const [i,u,v] of [[0,-30.48,-53.72],[1,-34.6,-48.4],[2,-37.13,-44.4],
  [2.5,-37.13,-39],[3,-37.13,-33.6],[3.5,-33.3,-31.4],[4,-23.1,-33.1]]){
  const row=[],a=edge[Math.floor(i)],b=edge[Math.ceil(i)]
  const [ex,ey,ez]=a.map((n,j)=>mix(n,b[j],i%1))
  for(let j=0;j<=10;j++){
   const t=j/10,X=mix(x+u,ex,t),Z=mix(z+v,ez,t)
   const fold=i===0||i===4||(!j&&(i<2||i>3))
   const Y=height(X,Z)+(fold?-.055:.062)
   row.push([X,mix(Y,ey,Math.max(0,4*t-3)),Z])
   if(prev&&j){
    // Keep the long edge unsplit so that its endpoints round to the
    // same two floats as the road, even 13 km from the origin.
    if(j===10&&i%1){
     seam=prev[j]
     g.tri(prev[j-1],row[j-1],seam,deck)
    }else if(j===10&&seam){
     g.tri(seam,prev[j-1],row[j],deck)
     g.tri(prev[j-1],row[j-1],row[j],deck)
     seam=null
    }else g.quad(prev[j-1],row[j-1],row[j],prev[j],deck)
   }
   if(j&&(i===0||i===4)){
    if(j===10)g.tri(row[j-1],down(row[j-1]),row[j],deck)
    else g.quad(row[j-1],down(row[j-1]),down(row[j]),row[j],deck)
   }
  }
  if(prev)g.quad(prev[0],row[0],down(row[0]),down(prev[0]),deck)
  prev=row
 }
}

function waitingArea({x,z,g}){
 // The mapped stop (-41,-39) falls on the smoothed rock cut in the
 // terrain mesh. Set it onto the flat strip immediately below the cut.
 const pad=g.local(x-38.05,2.4,z-39,Math.PI/2)
 const n=pad.near(180),f=pad.near(80)
 pad.box(0,-.225,-.088,10.8,.4,1.984,base)
 for(let i=0;i<9;i++){
  const u=(i-4)*1.2
  pad.box(u,-.047,-.089,1.194,.094,1.97,cast(i%3?0xa3a29b:0x9c9b93))
  pad.box(u,-.211,.995,1.189,.433,.18,granite)
  n.box(u,.005,.682,1.186,.009,.092,0xd5ae4a)
 }
 // Ribbed walking surface and paired warning tiles at the boarding end.
 for(let i=0;i<6;i++)n.box(-3.56+i*.083,.006,-.17,.034,.012,1.54,0xbbb8a7)
 for(let i=0;i<8;i++)for(let j=0;j<3;j++)f.rod([-3.59+i*.078,-.006,.81+j*.075],[-3.59+i*.078,.014,.81+j*.075],.017,0xcac5ad,8)
 stop(pad.local(-2.48,0,-.046))
 bench(pad.local(1.04,0,-.584))
}

function lamp(g){
 const n=g.near(180),f=g.near(80)
 g.rod([0,-.48,0],[0,.154,0],.242,base,12)
 g.rod([0,.154,0],[0,.191,0],.191,iron,12)
 g.rod([0,.19,0],[0,3.6,0],.089,steel,10)
 g.rod([0,3.6,0],[0,7.53,0],.067,steel,10)
 n.rod([0,3.56,0],[0,3.66,0],.094,0x748287,10)
 n.box(0,.809,.083,.106,.467,.017,0x77858a)
 for(const y of [.61,1.008])f.rod([0,y,.091],[0,y,.099],.009,iron)
 for(const s of [-1,1]){
  for(const t of [-1,1])f.rod([s*.1,.19,t*.1],[s*.1,.229,t*.1],.019,steel)
  g.rod([0,7.29,0],[s*.76,7.54,0],.048,steel,8)
  g.box(s*.955,7.54,0,.592,.116,.327,iron,0,0,s*.056)
  n.box(s*.955,7.608,0,.623,.033,.339,steel,0,0,s*.056)
  n.box(s*1.004,7.477,0,.422,.028,.263,0xe8e6d1,0,0,s*.056)
  for(let i=0;i<5;i++)f.box(s*(.744+i*.027),7.624+i*.0015,0,.013,.029,.264,iron,0,0,s*.056)
 }
}

// The narrow island tracks the inside edge of the three-lane waiting
// bend. Both carriageways are narrower in the simulation than on site.
function island({g,height,clearance},road){
 const pts=road.points,rows=[]
 for(let i=3;i<=24;i++){
  const k=pts.length-1-i,[x,z]=pts[k],[a,b]=pts[k-1],[c,d]=pts[k+1]
  const yaw=Math.atan2(a-c,b-d),offset=4.48-.103*Math.max(0,i-16)
  const frame=g.local(x,0,z,yaw).local(-offset,0,0)
  const half=Math.min(.766,clearance(frame.x,frame.z)-.76,.22+.32*Math.min(i-3,24-i))
  if(half<.2)return
  const y=Math.max(...[-half,0,half].map(u=>{
   const p=frame.local(u,0,0)
   return height(p.x,p.z)
  }))+.125
  rows.push({frame:frame.local(0,y,0),half})
 }
 // A pale bevel on the granite coping above the dark, rain-washed base.
 const profile=({frame,half})=>{
  const edge=[[-half,-.94],[-half,.015],[-half+.033,.05],[-half+.148,.05],[-half+.148,0]]
  return edge.concat(edge.slice().reverse().map(([u,v])=>[-u,v])).map(([u,v])=>{
   const p=frame.local(u,v,0)
   return [p.x,p.y,p.z]
  })
 }
 let prev
 for(const [i,r] of rows.entries()){
  const row=profile(r)
  if(prev)for(let j=0;j<row.length-1;j++){
   const paint=[base,granite,granite,base,grit][Math.min(j,8-j)]
   g.quad(prev[j],row[j],row[j+1],prev[j+1],paint)
  }
  if(i===0||i===rows.length-1){
   const {frame,half}=r
   frame.quad([-half,-.94,0],[half,-.94,0],[half,0,0],[-half,0,0],base)
   for(const s of [-1,1]){
    const u=s*half,v=s*(half-.148),w=s*(half-.033)
    frame.quad([u,0,0],[u,.015,0],[w,.05,0],[v,.05,0],granite)
    frame.tri([u,0,0],[v,.05,0],[v,0,0],granite)
   }
  }
  if(i===2||i===10||i===18)lamp(r.frame)
  prev=row
 }
}

export function build(site){
 const road=site.roads.find(r=>r.id===614)
 if(!road||road.points.length<26)return
 waitingArea(site)
 apron(site,road)
 island(site,road)
}
