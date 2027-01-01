import {wood,concrete,zinc,glass} from '../../../village/finishes.js'
import {gable,windows} from '../hosteland/shop.js'
import {station} from './verge.js'

const {PI,min,max,sin,cos,abs,hypot,atan2,ceil,floor}=Math
const both=[-1,1],cream=0xece9da,iron=0x364143,spruce=0x31565a,oak=0x8f7659
const stone=color=>({layer:concrete,color})
const paint=[0xebe8d9,0xc7c4b7,0x97412f,0x635449,0xd8d1b9,0xe4dfd1,0x8c9390,0xd0a063]
const roofs=[0x454849,0x9a4c36,0x444748,0x52514c,0x733f36,0x383e41]

// Fitted rectangles from © OpenStreetMap contributors, ODbL 1.0.
// Way, X, Z, length along ridge, depth, yaw, use, entrance gable (0 for
// the long wall), and bench height fitted to the Kartverket relief.
// A few adjoining garages are trimmed to clear the eaves.
// Sills, storeys without a mapped count, finishes and yards are estimates.
const lots=[
 // Outlying parcels between the road and the shore, plus the upper
 // terrace behind Sandnesstykket. Benches from Kartverket NHM DTM.
 [920039258,-264.4,1238.8,12.4,9.9,.66,'home',1,7.1],
 [920038244,-272.2,1266.4,11.9,8.9,-.818,'cabin',0,11.1],
 [920039969,-275.8,1376.9,17.6,11,1.377,'home',0,11.7],
 [920039144,-319,1408.7,10.3,7.6,-.206,'garage',1,5.6],
 [920039076,-315.7,1423.2,14.3,11.9,-1.436,'home',2,6.8],
 [920039004,-325.6,1460.9,13,8.9,-1.441,'home',2,6.5],
 [920036520,-315.6,1475.4,9.1,7.9,-1.439,'garage',2,6.6],
 [920039191,-328.8,1494.7,21,12.4,-1.47,'home',2,7.7],
 [920039962,-303.6,1511.8,17.1,9.4,-1.325,'home',2,14.5],
 [920039896,-291.8,1526.1,9.1,7.8,.971,'garage',1,14.5],
 [920039939,-164.5,1493.8,14.4,11.5,1.491,'home',0,42.2],
 [920038285,-167.1,1520.6,15.5,8.2,1.47,'home',0,44],
 // Ways 920039936, 920039937, 920039932, 920039933 and 920039934.
 [920039932,-167.9,1564.8,32.7,10.95,-1.732,'terrace',2,48.5],
 [920038326,-170.1,1184.8,11.53,8.98,1.471,'home',1,12.3],
 [920038322,-209.7,1189.8,9.3,9,-0.097,'cabin',1,6.9],
 [920038232,-225.5,1224.4,12.48,10.91,1.555,'home',0,11.2],
 // L-shaped plan. The cross wing occupies only the eastern half.
 [920038234,-217.96,1260.55,18.79,9.38,.165,'home',1,16.4],
 [920038234,-214.8,1251.19,8.03,9.4,1.736,'wing',1,16.4],
 [920039530,-232.5,1315,14.1,7.8,1.024,'cabin',0,19.4],
 [920038240,-214.6,1318.6,6.9,5.1,1.875,'garage',0,20.9],
 [920038279,-147.8,1338.2,5.2,4.7,-3.012,'garage',1,33.6],
 [920038247,-223.1,1332.5,6.4,6.1,2.356,'barn',-1,23.5],
 [920038280,-158.8,1343.6,10.7,8.4,-3.077,'cabin',1,32],
 [920039538,-238.2,1350.9,10.6,7.6,1.478,'cabin',0,20],
 [920038277,-179,1372.4,7.7,7.6,-3.052,'cabin',1,28.7],
 [920038278,-222.4,1394.1,6.5,4,2.601,'garage',1,25.6],
 [920039537,-230.4,1399.1,11.34,8,2.556,'cabin',0,26.3],
 [920038290,-166.9,1431.5,14.7,10.1,-3.112,'home',1,37],
 [920038291,-180.1,1442.5,6.2,5.6,-1.427,'garage',0,34.2],
 [920036783,-201.3,1440.3,18.2,8.5,-1.754,'home',0,28.2],
 [920039472,-195.2,1469,8.3,6.7,-3.244,'garage',1,34.9],
 [920039757,-247.1,1465,7.8,5,2.937,'shed',-1,19],
 [920039900,-262.8,1466.9,9.2,6.2,-0.105,'garage',1,18.1],
 [920036756,-199.9,1490.3,15.34,8.84,-1.669,'home',0,33.1],
 [920039994,-266.8,1480.8,15.2,12.2,1.571,'home',0,17.8],
 [920039902,-269,1499.9,10,8,0.701,'garage',0,17.8],
 [920039935,-251.9,1512.8,15.9,9.7,1.285,'office',0,19.6],
 [920038283,-202.7,1522.7,14.7,7.6,-1.674,'home',0,33.9],
 [920038281,-198.5,1533.7,4.4,5.2,-1.667,'garage',0,35.6],
 [920039311,-259.4,1530.4,17.8,10.6,1.277,'office',0,18.8],
 [920039355,-215,1545.1,13,9.8,-3.226,'home',1,31.7],
 [920039358,-216,1558.1,13,9.8,-3.223,'home',1,32.5],
 [920039386,-217,1571.1,13,9.8,-3.218,'home',1,33.4],
 [920039391,-218.1,1583.8,13,9.8,-3.218,'home',1,35],
 [920039594,-219,1596.7,13,9.8,-3.224,'home',1,36.3],
 [920038284,-207,1599.4,8.4,5.5,-1.665,'garage',0,39.5],
 [920038286,-267.9,1597.9,10.9,8.8,2.913,'home',-1,18.4],
 [920038287,-225.3,1648.8,16.8,7.9,-1.624,'home',0,38.3],
 [920038497,-290.6,1704,13.2,9.7,1.179,'home',0,23.7],
 [920038898,-285,1725.8,6.1,4.8,2.758,'shed',-1,24.8],
 [920038506,-297.2,1768.5,8.5,8.4,1.367,'home',0,29.8],
 [920038504,-305.3,1810.1,13.1,11.8,2.936,'home',-1,27.7],
 [920038505,-292.4,1815,7,5.2,3.008,'garage',-1,29.5],
 [920038503,-231.3,1849.1,7.4,6.5,-1.584,'shed',0,41],
 [920038508,-239.7,1915.2,10.3,9.5,-1.594,'home',0,39.3],
 [920038487,-263.2,1922.9,9.5,7.9,-3.165,'home',1,34.5],
 [920038483,-235.8,1944.4,17.1,8.2,-1.578,'home',0,40.6],
 [920038489,-264.7,1955.6,16.4,10.7,-1.583,'home',0,33.2],
 [920038485,-237.5,1974.2,12.6,10,-1.461,'home',0,39.5],
 [920038638,-489.3,2147.4,16.2,8.1,0.283,'home',0,21.3],
 [920038311,-476.9,2196.5,14.7,14.6,-3.939,'home',1,36.7],
 [920038496,-524.6,2143.9,13,10,-0.512,'home',1,18.6],
 [920038482,-553,2152.1,16,7.6,1.756,'home',-1,14.6],
 [920038317,-524.1,2232.2,6.6,5.2,-2.532,'garage',0,41.3],
 [920039398,-574.2,2171.5,13.6,10.5,-0.552,'home',1,14.4],
 [920038313,-613.1,2188,10.5,6.8,0.818,'home',0,8.3],
 [920038321,-568.6,2264.5,19.7,12.8,-1.432,'home',-1,36.7],
 [920038911,-618,2235.7,18.2,10.1,0.772,'home',0,20.8],
 [920038315,-599.7,2275.5,19.7,9.8,-2.303,'workshop',0,29.1],
 [920038627,-642.8,2256.4,8.7,8,2.268,'garage',-1,21.5],
 [920038625,-674.9,2241.7,13.6,12.9,0.819,'home',0,15.9],
 [920038632,-652.5,2266.7,14.9,14.6,-0.549,'home',1,23.2],
 [920038626,-674.2,2257.1,7.2,6.2,0.817,'garage',0,19.9],
 [920039632,-729.1,2283,11.7,9,-0.869,'garage',1,18.7],
 [920038289,-748,2451.4,8.8,6.5,-2.622,'barn',0,43.5],
 [920038266,-738.5,2468,6.4,3.6,-2.138,'barn',0,47.2],
 [920038267,-745.8,2476.2,12.6,6.9,-2.122,'home',0,46.8],
 [920039920,-883.5,2452.8,12.6,9.9,1.065,'cabin',0,22.1],
 [920040001,-907.2,2487.4,8.1,7.7,1.112,'garage',0,23.3],
 [920038654,-922.1,2496.6,12,9,1.131,'home',0,22.4],
 [920039789,-966.6,2519.8,10.8,8.5,1.169,'garage',0,21.5],
 [920039557,-1000.5,2542.1,12.5,8.9,-0.513,'cabin',1,32.6],
 [920039020,-1004.3,2576.8,9.9,9.7,1.253,'cabin',0,38.4],
 [920039660,-1037.9,2605.1,14.2,8.3,1.604,'cabin',0,35.6],
 // Split the kindergarten and the civic building opposite the school
 // into their separate ranges. The lower barn and garages share walls.
 [677827288,-251.6,1445.2,24.6,11.1,1.39,'nursery',0,18.4],
 [677827288,-256.7,1429.5,14,10.2,.88,'nursery',0,18.1],
 [920038500,-242.2,1865.7,28.5,9.8,-1.55,'office',0,38.2],
 [920038500,-235.9,1889.5,18.8,10.8,-1.55,'office',0,39],
 [920038480,-443.6,2105.9,21.6,8.9,1.32,'barn',-1,20.4],
 [920039142,-454.6,2128.5,17.5,7.1,-.251,'garage',0,20.4],
 [920038490,-475.9,2116.2,15.6,11.7,1.32,'home',-1,20.4]
]

// Leave the woodland between the house groups. Cut wider clearings for
// the school, the barn court and the sloping meadow above the last bend.
const clearings=[[-312,1873,47],[-339,1876,26],[-312,1934,31],[-452,2121,31],[-217,1325,21],[-295,1770,17],
 [-755,2457,31],[-773,2435,23],[-787,2460,25],[-770,2475,21]]
// Only inspect lots in the current 64 m cell. The outer margin lets the
// subdivision change continuously back to the road spacing.
const cells=new Map()
const key=(x,z)=>floor(x/64)+1024*floor(z/64)
for(const [,x,z,w,d,yaw,,,level] of lots){
 const pad={x,z,u:w/2,v:d/2,c:cos(yaw),s:sin(yaw),level,r:hypot(w,d)/2+4.7}
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const k=key(x+64*i,z+64*j)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(pad)
 }
}

function nearby(x,z){
 if(x< -1110||x> -95||z<1110||z>2680)return
 return cells.get(key(x,z))
}
export function farmClearance(x,z){
 if(x< -1065||x> -120||z<1160||z>2635)return false
 return clearings.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)||
  !!nearby(x,z)?.some(p=>(x-p.x)**2+(z-p.z)**2<p.r*p.r)
}

export function farmSpacing(x,z,d){
 if(d<=9)return d
 const local=nearby(x,z)
 if(!local)return d
 let gap=64
 for(const p of local)gap=min(gap,hypot(x-p.x,z-p.z)-p.r)
 if(gap>=40)return d
 const size=min(d,max(9,gap))
 return gap<25?size:terrace(d,size,gap-25,15)
}

function ground(g,height,u,v){
 return height(g.x+g.c*u+g.s*v,g.z-g.s*u+g.c*v)-g.y
}

// Sample both long sides as well as the centre. Keep the threshold
// above the bank, facing a concrete lower storey on the open side.
function foundation(g,height,w,d){
 let lo=Infinity,hi=-Infinity
 for(const x of [-w/2,0,w/2])for(const z of [-d/2,0,d/2]){
  const y=ground(g,height,x,z)
  lo=min(lo,y);hi=max(hi,y)
 }
 const sill=max(.85,hi+.09,ground(g,height,0,0)+.36)
 const home=g.local(0,sill,0)
 const depth=sill-lo+.65
 home.box(0,-depth/2,0,w-.05,depth,d-.05,stone(0x898982))
 return home
}

function panel(g,x,y,w,h,z,color,tones){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,tones)
}

function timberDoor(g,w,h,barn){
 const door=g.near(350),f=door.near(90),board=g.finish(wood,[3.2,0,0],[0,3,0])
 panel(g,0,0,w+.26,h+.15,.025,cream)
 panel(g,0,0,w,h,.055,barn?board(0x743226):g.finish(zinc,[0,3,0],[3,0,0])(0x757d7e))
 if(barn){
  for(const s of both){
   const a=w*.25*s
   for(const y of [.21,h-.21])door.box(a,y,.086,w/2-.05,.126,.082,0x984136)
   door.box(a,h/2,.087,hypot(w/2-.13,h-.54),.134,.08,0x964236,0,0,-s*atan2(h-.54,w/2-.13))
   for(const y of [.21,h-.21])f.box(s*(w/2-.31),y,.143,.68,.064,.045,iron)
   f.box(.09*s,1.15,.13,.04,.22,.09,iron)
  }
  door.box(0,h/2,.09,.047,h,.037,iron)
 }else{
  for(let j=-2;j<=2;j++)panel(door,w*.18*j,h*.66,w*.15,.32,.075,glass(0x314047))
 }
}

function porch(g,height,color){
 const m=g.near(350),f=m.near(90)
 panel(g,0,0,1.26,2.28,.022,cream)
 panel(g,0,.012,1.08,2.14,.05,color)
 panel(m,0,1.18,.69,.76,.073,glass(0x344853))
 f.box(.35,1.04,.11,.184,.043,.058,0xb2b6ab)
 m.box(0,2.53,.72,2.65,.134,1.61,iron,0,.145)
 m.box(0,2.38,1.51,2.67,.153,.082,cream)
 for(const s of both)m.box(s*1.04,1.19,1.29,.104,2.46,.104,cream)
 const drop=max(.23,-ground(g,height,0,1.6)+.1)
 m.box(0,-drop/2-.054,.77,2.34,drop,1.51,stone(0x98998d))
 const steps=min(10,ceil(drop/.19))
 for(let j=1;j<steps;j++){
  const y=-.054-drop*j/steps,z=1.38+j*.294
  const bottom=min(y-.12,ground(g,height,0,z)-.26)
  m.box(0,(bottom+y)/2,z,1.69,y-bottom,.3,stone(0xb1ab9f))
 }
 if(steps>3)for(const s of both){
  const x=.747*s,z=1.38+(steps-1)*.294
  for(const [v,y] of [[1.38,0],[z,-drop*(steps-1)/steps]])m.box(x,y+.41,v,.073,.94,.073,color)
  m.rod([x,.88,1.38],[x,.88-drop*(steps-1)/steps,z],.048,color)
 }
}

// A cut on the road side, a lower gym floor and a level rectangle for the
// small pitch. Return to the unmodified hillside outside each garden.
function terrace(h,y,gap,run){
 const t=max(0,min(1,gap/run))
 return y+(h-y)*t*t*(3-2*t)
}
export function gradeFarm(x,z,h){
 const local=nearby(x,z)
 if(local)for(const p of local){
  const a=x-p.x,b=z-p.z
  if(abs(a)>p.r+3||abs(b)>p.r+3)continue
  const gap=max(abs(a*p.c-b*p.s)-p.u,abs(a*p.s+b*p.c)-p.v)
  const bank=p.level+max(-.51,min(.21,.19*(h-p.level)))
  h=terrace(h,bank,gap-1.8,5)
 }
 if(x> -368&&x< -275&&z>1820&&z<1974){
  const u=x+303.35+.039*(z-1864.7),v=z-1864.7-.039*(x+303.35)
  const x1=x+332.4,z1=z-1875.3
  const gym=max(abs(.675*x1+.738*z1)-16,abs(.675*z1-.738*x1)-12)
  const hall=max(-16-u,u-10.7,-27-v,v-42.8)
  const field=max(abs(x+311.8+.039*(z-1934.1))-16.3,abs(z-1934.1-.039*(x+311.8))-26.2)
  h=terrace(h,23.55,gym,10)
  h=terrace(h,26.1,hall,8)
  return terrace(h,23.55,field,4)
 }
 if(x> -498&&x< -420&&z>2080&&z<2150){
  const u=x+461,v=z-2116
  const a=.969*u+.247*v,b=.969*v-.247*u
  const edge=min(max(abs(a)-25,abs(b)-17),max(abs(a-14)-8,abs(b+14)-14))
  return terrace(h,20.4,edge,8)
 }
 return h
}

// Five west-facing gables at Sandnesstykket. Each outline steps in on
// the uphill side. The south corner under the gable opens to the deck.
// Colours and glazing follow Vegbilder FV570 S3D1, May 2025, 7835–7905.
const hillside={
 920039355:0x60715d,920039358:0x63745e,
 920039386:0xe5ba69,920039391:0xeac775,920039594:0x983036
}
function light(face,x,y,w,h,trim=cream){
 panel(face,x,y-h/2-.065,w+.13,h+.13,.035,trim)
 panel(face,x,y-h/2,w,h,.056,glass(0x405461),[.56,.59,1.22,1.13])
 face.near(200).box(x,y-h/2-.06,.092,w+.17,.056,.155,trim)
}
function hillsideHome(b,id,color,height){
 const trim=id===920039594?color:0xe4c891
 const front=b.local(6.5,0,0,PI/2)
 const h=5.12,deck=2.54,rise=1.65
 const main=b.local(1,0,0)
 gable(main,11,9.8,h,rise,color,0x393e41)
 // The low rear projection occupies just the northern 5.5 metres.
 const rear=b.local(-4.5,0,2.15,-PI/2)
 rear.box(0,1.85,1,5.5,5.04,2,rear.finish(wood,[0,3.3,0],[3,0,0])(color))
 rear.box(0,4.39,1,5.76,.18,2.4,iron,0,.035)
 panel(rear,-2.15,0,9.8,h,0,rear.finish(wood,[0,3.3,0],[3,0,0])(color))
 light(rear.near(350),-4.85,3.9,1.45,1.16)
 for(const s of both){
  const side=main.local(s<0?-.7:0,0,s*4.9,s<0?PI:0)
  const w=s<0?9.6:11
  panel(side,0,0,w,deck,0,stone(0xe0dfcc))
  panel(side,0,deck,w,h-deck,0,side.finish(wood,[0,3.4,0],[3,0,0])(color))
  for(const u of [-3.3,2.75])light(side.near(350),u,4.37,1.22,.54,trim)
 }
 const boards=front.finish(wood,[0,3.2,0],[3,0,0])(color)
 front.tri([-4.9,h,.014],[4.9,h,.014],[0,h+rise,.014],boards)
 panel(front,-1.9,0,6,deck,0,front.finish(wood,[3,0,0],[0,3,0])(color))
 panel(front,-1.9,deck,6,h-deck,0,boards)
 for(const [u,w] of [[-4.04,.94],[-2.43,1.98]])light(front,u,4.16,w,1.56,trim)
 light(front,-.31,4.69,1.79,.49,trim)
 const green=id===920039355||id===920039358
 if(green)light(front,-3.04,1.57,1.09,1.14)
 else for(const u of [-3.88,-2.34])light(front,u,1.48,1.37,1.31)
 light(front,-.31,2.02,1.79,.5)
 for(const u of [-4.76,-1.37,1.02])panel(front.near(350),u,deck,.12,h-deck,.027,trim)
 const alcove=front.local(3,0,-1.4),mid=front.near(350)
 panel(alcove,0,0,3.8,h,0,boards,[.73,.68,.5,.43])
 panel(front.local(1.1,0,-.7,PI/2),0,0,1.4,h,0,color)
 for(const y of [0,deck]){
  panel(alcove,-.55,y,1.1,2.23,.026,trim)
  panel(alcove,-.55,y,.94,2.15,.049,color)
  light(alcove,-.55,y+1.56,.73,.87)
  light(alcove,.79,y+1.51,1.04,1.01)
 }
 front.box(3,deck-.095,0,3.85,.19,2.83,0x7e6850)
 mid.box(4.76,h/2,-.05,.14,h,.14,color)
 for(const u of [1.23,4.76]){
  const foot=min(0,ground(front,height,u,1.27)-.19)
  mid.box(u,(foot+deck)/2,1.27,.14,deck-foot,.14,color)
 }
 for(const [rail,len] of [[front.local(3,deck,1.39),3.8],
  [front.local(1.14,deck,0,-PI/2),2.8],[front.local(4.86,deck,0,PI/2),2.8]]){
  rail.near(350).box(0,1,0,len+.13,.085,.144,color)
  rail.near(350).box(0,.12,0,len,.09,.112,color)
  const n=Math.round(len/.25),detail=rail.near(200)
  for(let j=0;j<n;j++)detail.box(len*((j+.5)/n-.5),.5,.058,.184,1.01,.066,color)
 }
 for(const s of both){
  mid.box(s*2.65,h+rise*.46,.49,5.67,.112,.078,trim,0,0,-s*atan2(rise,4.9))
 }
 main.near(350).box(-1,h+rise+.17,.48,.53,1.37,.54,iron)
}

// Three related long elevations above the rock cutting. All have a
// light ground storey. The red house and its white neighbour share
// the paired rows of three picture windows below the south eaves.
function longFront(face,id,w,h,color){
 const red=id===920036783,long=id===920038283
 const y=h/2,trim=red?0x724238:cream,mid=face.near(350)
 const boards=face.finish(wood,[3.51,0,0],[0,3,0])
 panel(face,0,0,w,y,0,stone(0xe7e6da))
 panel(face,0,y,w,y,0,boards(color))
 const x=long?0:-w*.33,len=long?w-.5:3.98,depth=long?1.58:1.26
 const rail=face.local(x,y,depth)
 face.box(x,y-.09,depth*.5,len,.18,depth,0x92806b)
 for(const [part,width] of [[rail,len],[rail.local(-len/2,0,-depth/2,-PI/2),depth],[rail.local(len/2,0,-depth/2,PI/2),depth]]){
  const n=long?9:5
  for(let j=0;j<n;j++)part.near(350).box(0,.087+.93*j/(n-1),0,width+.09,long?.056:.135,.081,color)
  const posts=ceil(width/1.82)
  for(let i=0;i<=posts;i++)part.near(350).box(width*(i/posts-.5),.45,-.068,.087,1.1,.087,color)
 }
 for(let i=0;i<ceil(len/.62);i++)mid.box(x-len/2+.22+.62*i,y-.22,depth*.51,.11,.15,depth,oak)
 if(long){
  for(const u of [-5.81,-1.46,1.42,2.79,5.12]){
   light(face,u,y+1.54,1.13,1.43)
   light(mid,u,1.36,1.12,1.09)
  }
  for(const u of [-5.5,.2,5.5])mid.box(u,y/2,depth-.087,.14,y,.14,color)
 }else{
  const width=w*.109,centre=w*.249
  panel(face,centre,y,width*3.17,1.07,.012,face.finish(wood,[0,3,0],[3,0,0])(color))
  for(let j=-1;j<=1;j++)for(const k of [0,1])
   light(face,centre+j*width*1.07,k*y+(k?1.72:1.43),width-.1,k?1.47:1.31,k?cream:trim)
  for(const u of [x-.56,-w*.132])for(const k of [0,1])light(face,u,k*y+1.47,1.07,1.22,k?cream:trim)
  light(face,x+.72,y+1.2,.93,2.04)
 }
 panel(face,-.34,0,1.31,2.23,.023,cream)
 panel(face,-.34,0,1.13,2.11,.047,red?0x884533:spruce)
 light(face,-.34,1.52,.82,.86)
 if(!long)mid.box(-.34,2.37,.49,1.83,.085,1.04,0xbebbb4,0,.07)
}

function upperTerrace(b,w,d){
 // Approximate shared roof behind the five detached houses, with
 // party-wall intervals measured from the successive OSM outlines.
 gable(b,w,d,5.31,2.32,cream,0x504943)
 for(const s of both){
  const end=b.local(s*w/2,0,0,s*PI/2)
  panel(end,0,0,d,5.31,0,end.finish(wood,[0,3,0],[3,0,0])(cream))
  const face=b.local(0,0,s*d/2,s<0?PI:0)
  panel(face,0,0,w,5.31,0,face.finish(wood,[0,3,0],[3,0,0])(cream))
  let edge=-w/2
  for(const width of [6.5,6.42,5.7,7.04,7.04]){
   const bay=face.local((edge+width/2)*s,0,0)
   edge+=width
   light(bay,0,4.06,2.59,1.42)
   light(bay,-.85,1.42,2.12,1.32)
   panel(bay,1.25,0,1.06,2.18,.031,spruce)
   panel(bay.near(350),-width/2+.07,0,.14,5.3,.016,0xbab8af)
  }
 }
}

function house({g,height},[id,x,z,w,d,yaw,kind,end]){
 const farm=kind==='barn',shop=kind==='workshop'
 const utility=farm||shop||kind==='garage'||kind==='shed'
 const b=foundation(g.local(x,0,z,yaw),height,w,d)
 if(hillside[id])return hillsideHome(b,id,hillside[id],height)
 if(kind==='terrace')return upperTerrace(b,w,d)
 const office=kind==='office',nursery=kind==='nursery'
 const lowerOffice=id===920039935||id===920039311
 const long=id===920036783||id===920036756||id===920038283
 const creamCabin=id===920039537||id===920038278
 const greyHouse=id===920038326
 const levels=office&&!lowerOffice||kind==='home'&&(greyHouse||id===920038286||id===920038485||w>=14)?2:1
 const pitch=office?(lowerOffice?2.88:3.17):long||greyHouse?2.63:2.86
 const h=utility?(shop?4.64:farm?3.78:2.83):pitch*levels+.27
 const rise=long?1.58:creamCabin?d*.17:min(d*(shop?.17:utility?.25:.33),3.85)
 const color=long?(id===920036783?0x99342f:cream):creamCabin?0xddd6c1:greyHouse?0x737d80:
  lowerOffice||nursery?0xc68940:office?0xd9d6c7:farm?0x994237:shop?0x6d7779:utility?0x824a38:paint[id%paint.length]
 const roof=nursery?0x596451:long||lowerOffice||creamCabin||greyHouse?0x414345:
  office?0x954535:utility?0x454849:roofs[id%roofs.length]
 const trim=creamCabin?0x80362c:lowerOffice?0x784835:office?0x43595c:cream
 gable(b,w,d,h,rise,color,roof)
 if(!utility&&!office&&!nursery&&kind!=='wing'){
  b.near(350).box(w*.23,h+rise+.19,.37,.58,1.52,.64,0x665850)
  b.near(200).box(w*.23,h+rise+.99,.37,.72,.114,.76,iron)
 }
 for(const i of [0,1,2,-1]){
  const side=abs(i)===1,L=side?d:w,front=i===end
  const face=b.local(0,0,0,i*PI/2).local(0,0,(side?w:d)/2)
  if(long&&front){
   longFront(face,id,w,h,color)
   continue
  }
  const mid=face.near(350),fine=face.near(90)
  const boards=shop?face.finish(zinc,[3,0,0],[0,3,0]):
   id%2||utility?face.finish(wood,[3,0,0],[0,3,0]):face.finish(wood,[0,3.5,0],[3,0,0])
  panel(face,0,0,L,h,0,boards(color),[.78,.79,.99,.95])
  for(const s of both)panel(mid,s*(L/2-.082),0,.154,h,.018,trim)
  if(kind==='wing'&&i===-1)continue
  if(greyHouse&&i===0){
   panel(face,0,0,L,pitch,.016,stone(0xe0ded1))
   for(const u of [-3.18,0,3.18])light(face,u,4.08,1.58,1.35)
   continue
  }
  if(creamCabin&&!utility&&i===-1){
   light(face,.46,1.56,.88,2.03,trim)
   continue
  }
  if(side&&rise>1.69){
   if(farm){
    panel(mid,0,h+.13,.78,.79,.038,iron)
    for(let j=0;j<6;j++)fine.box(0,h+.17+j*.14,.078,.86,.052,.148,0x683329,0,.29)
   }else if(!utility)windows(mid,0,h+.59,0,1.09,.86,2,trim)
  }
  if(utility){
   if(front){
    const bays=L>13?2:1,width=min(4.25,L*.69)
    for(let j=0;j<bays;j++)timberDoor(face.local((j-(bays-1)/2)*L*.48,0,0),width,h-.56,farm)
   }else if(!side){
    const n=floor(L/3.6)
    for(let j=0;j<n;j++)windows(mid,L*((j+.5)/n-.5),h-.91,0,1.28,.91,2,cream)
   }
   continue
  }
  const n=max(2,floor(L/3)),span=L/n
  for(let k=0;k<n;k++){
   const u=(k+.5)*span-L/2,door=front&&k===floor(n/2)
   const width=min(span*.64,office?2.37:1.72)
   for(let j=0;j<levels;j++){
    const y=j*pitch+1.49
    if(door&&!j)porch(face.local(u,0,0),height,id%3===1?0x843a32:spruce)
    else if(front)windows(face,u,y,0,width,1.33,2,trim)
    else{
     panel(face,u,y-.73,width+.14,1.47,.032,trim)
     panel(face,u,y-.66,width,1.33,.061,glass(0x32434a),[.61,.64,1.14,1.19])
     panel(mid,u,y-.66,.056,1.33,.074,trim)
    }
   }
   if(ground(face,height,u,.24)<-2.13)windows(mid,u,-1.13,0,1.1,.75,2,cream)
  }
 }
}

// Hardstanding follows the same triangular relief as the cut road.
// Vary the shoulder width before each drive meets the gravel verge.
function drive({g,height,road},s,d,x,z,width){
 const start=station(road,s,d*(road.w*.5+.46))
 const span=hypot(x-start.x,z-start.z),yaw=atan2(x-start.x,z-start.z)
 const run=g.near(350).local(start.x,0,start.z,yaw)
 // At oblique junctions the mouth must stay parallel to the verge.
 const delta=start.yaw+d*PI/2-yaw
 const turn=atan2(sin(delta),cos(delta))
 const n=ceil(span/.75)
 let last
 for(let j=0;j<=n;j++){
  const v=span*j/n,a=width/2+max(0,1-v/2.85)*1.1
  const angle=turn*max(0,1-v/min(span,10))
  const points=[-a,-.97,-.53,.53,.97,a].map(u=>{
   const X=u*cos(angle),Z=v-u*sin(angle)
   return [X,ground(run,height,X,Z)+.048,Z]
  })
  if(last)for(let i=0;i<5;i++)run.quad(last[i],points[i],points[i+1],last[i+1],
   stone(i%2?0x8f897d:0xa19a8d))
  last=points
 }
}

function hedge({g,height,road},s,t,d,h){
 const row=g.near(350),n=ceil((t-s)/.72)
 let prev
 for(let i=0;i<=n;i++){
  const {x,z,yaw}=station(road,s+(t-s)*i/n,d)
  const y=height(x,z),top=y+h+.065*sin(i*2.09),r=.42+.046*cos(i*1.53)
  const at=(u,v)=>[x+u*cos(yaw),v,z-u*sin(yaw)]
  const p=[at(-r,y-.21),at(-r,top-.23),at(-r*.6,top),at(r*.6,top),at(r,top-.23),at(r,y-.21)]
  const palette=[0x405829,0x637834,0x798d49,0x5d7138,0x435b2c]
  if(prev)for(let j=0;j<5;j++)row.quad(prev[j],p[j],p[j+1],prev[j+1],palette[j],[.86,.92,1,1])
  if(!i||i===n)for(let j=1;j<5;j++)row.tri(p[0],p[j],p[j+1],0x435b2c)
  prev=p
 }
}

function letterboxes({g,height,road},s,d,n){
 const {x,z,yaw}=station(road,s,d),frame=g.near(200).local(x,height(x,z),z,yaw-Math.sign(d)*PI/2)
 const w=.39*n+.24
 for(const a of both)frame.box(a*(w/2-.14),.54,0,.11,1.81,.11,oak)
 frame.box(0,1.11,.082,w,.56,.11,oak)
 frame.box(0,1.51,.178,w+.19,.076,.69,iron,0,.18)
 for(let i=0;i<n;i++){
  const u=.39*(i+.5-n/2)
  frame.box(u,1.08,.241,.34,.481,.22,[0x906039,0x254536,0x95392f,0x455966][i%4])
  frame.box(u,1.31,.265,.36,.058,.29,iron,0,.166)
  frame.near(90).box(u,1.15,.36,.185,.056,.024,cream)
 }
}

// The level paths, covered entrance and gym link join two mapped school
// footprints (667557350 and 667557349). The long elevation faces east.
function school({g,height}){
 const school=g.local(-303.35,height(-303.35,1864.7)+.14,1864.7,1.532)
 const play=g.local(-311.8,height(-311.8,1934.1)+.23,1934.1,-.039)
 function wing(b,w,d,h,rise,n,levels){
  const wall=0xe3dfce
  b.box(0,-1.43,0,w+.12,3.13,d+.12,stone(0x959387))
  b.box(0,(h+.11)/2,0,w,h-.11,d,b.finish(wood,[0,3.26,0],[4,0,0])(wall))
  gable(b,w,d,h,rise,wall,0xa03729)
  for(const sign of both){
   const face=b.local(0,0,sign*d/2,sign<0?PI:0)
   const span=w/n
   for(let k=0;k<n;k++){
    const u=span*(k+.5)-w/2
    for(let j=0;j<levels;j++){
     const door=!j&&n===14&&(k===3||k===10)
     const y=j*(h/levels)+(door?1.36:1.65)
     windows(face,u,y,0,span*.77,door?2.4:1.58,3,spruce)
     if(door){
      face.box(u,.02,.56,3.7,.25,1.22,stone(0x989790))
      face.box(u,2.92,1.09,4.38,.174,2.22,iron,0,.057)
      face.box(u,2.81,2.18,4.43,.223,.11,0x90372d)
      for(const side of both)face.near(350).box(u+side*1.83,1.36,2.02,.14,2.98,.14,spruce)
     }
    }
   }
   if(levels===2)face.box(0,h/2,.071,w+.2,.217,.182,0xbc6143)
   const end=b.local(sign*w/2,0,0,sign*PI/2)
   for(let i=0;i<levels;i++)for(const x of both)windows(end,x*d*.23,1.62+i*h/levels,0,2.44,1.54,3,spruce)
  }
 }
 wing(school,49.5,9.32,6.74,2.41,14,2)
 wing(school.local(-33.52,0,-3.27),17.89,18.19,4.18,2.56,5,1)
 wing(g.local(-332.4,height(-332.4,1875.3)+.14,1875.3,-.83),28.65,20.46,9.94,2.19,8,2)
 const link=school.local(-18.1,0,-11.1)
 link.box(0,.28,0,6.72,6.88,14.67,stone(0xa5a491))
 link.box(0,3.78,0,7.36,.22,14.76,iron)
 windows(link.local(3.36,0,0,PI/2),0,1.72,0,11.8,2.04,8,spruce)
 // Walk beside the long range and a fan of steps on the south return.
 school.box(0,-.155,7.17,49.6,.146,5.06,stone(0xaba99f))
 school.box(-33.54,-.155,7.83,17.43,.146,3.99,stone(0xaba99f))
 for(let k=0;k<4;k++)school.near(350).box(-3.36+k*2.24,.249,8.41,.114,.91,.114,iron)
 football(play)
}

function football(g){
 const fence=g.near(350)
 const white=0xedeed9,steel=0x626f6a
 const turf=g.finish(concrete,[6,0,0],[0,0,6])
 g.box(0,-.31,0,25.7,.54,44.7,stone(0x757976))
 for(let i=0;i<10;i++){
  const v=-22+i*4.4
  g.quad([-12.5,0,v],[-12.5,0,v+4.4],[12.5,0,v+4.4],[12.5,0,v],turf(i%2?0x507f4b:0x587f4a))
 }
 function line(x,z,w,d){fence.box(x,.015,z,w,.025,d,white)}
 line(0,0,22,.105)
 const point=(i,r)=>[r*cos(i*PI/16),.033,r*sin(i*PI/16)]
 for(let j=0;j<32;j++)fence.quad(point(j,3.01),point(j+1,3.01),point(j+1,3.12),point(j,3.12),white)
 for(const s of both){
  line(s*11,0,.104,40)
  line(0,s*20,22,.104)
  line(0,s*14.8,12,.104)
  for(const k of both)line(k*6,s*17.4,.104,5.2)
  const goal=fence.local(0,0,s*20,s===1?0:PI)
  for(const k of both){
   goal.rod([k*1.56,0,0],[k*1.56,2.04,0],.064,white)
   goal.rod([k*1.56,2.04,0],[k*1.56,0,1.11],.039,white)
  }
  goal.rod([-1.56,2.04,0],[1.56,2.04,0],.064,white)
  for(let i=-8;i<=8;i++)goal.near(90).rod([i*.19,2.04,0],[i*.19,0,1.11],.009,cream,4)
  for(let i=0;i<=11;i++)goal.near(90).rod([-1.53,2.04-i*.184,i*.1],[1.53,2.04-i*.184,i*.1],.009,cream,4)
  for(const side of [false,true]){
   const count=side?16:9,L=side?44:25,h=side?1.28:2.67
   const frame=side?fence.local(s*12.5,0,0,s*PI/2):fence.local(0,0,s*22,s<0?PI:0)
   frame.box(0,.13,0,L,.28,.081,0x475651)
   frame.box(0,h,0,L,.073,.073,steel)
   for(let k=0;k<=count;k++)frame.box(L*(k/count-.5),h/2,0,.072,h+.17,.073,steel)
   for(let j=1;j<5;j++)frame.box(0,h*j/5,0,L,.021,.024,steel)
   const n=ceil(L/.21)
   for(let i=1;i<n;i++)frame.near(90).box(L*(i/n-.5),h/2,0,.014,h,.015,steel)
  }
 }
}

// Clipped paddock with timber posts, a braced end and a galvanised gate.
// Use the sampled grade under each post, even on the cross-slope returns.
function paddock({g,height,road}){
 const fence=g.near(350),detail=fence.near(90)
 function rails(s,d,t,e,gate=false){
  const n=gate?1:ceil(hypot(t-s,e-d)/2.4)
  let last
  for(let i=0;i<=n;i++){
   const f=i/n,{x,z,yaw}=station(road,s+f*(t-s),d+f*(e-d))
   const y=height(x,z),p=h=>[x,y+h,z]
   const w=gate?.176:.108
   fence.box(x,y+.42,z,w,1.4,w,oak,yaw)
   if(last){
    const color=gate?0x939d9c:0x89785d
    for(const h of gate?[.19,.39,.59,.79,.99]:[.45,.91]){
     fence.rod(last(h),p(h),gate?.034:.052,color,5)
    }
    if(i===1||i===n)fence.rod(last(.16),p(.99),.047,color,5)
    if(gate){
     for(const h of [.21,.91])detail.rod(last(h-.08),last(h+.08),.113,iron,6)
    }
   }
   last=p
  }
 }
 rails(1612,7.2,1624,7.2)
 rails(1624.22,7.2,1627.98,7.2,true)
 rails(1628.2,7.2,1662,7.2)
 rails(1662,7.2,1662,35)
 rails(1612,7.2,1612,35)
}

// Rounded shoulders on wrapped silage bales. Set the lowest ring just
// into the pasture to avoid gaps between the wrap and the sloping soil.
function bale(g,height,x,z,yaw,color){
 const y=height(x,z)
 const b=g.near(350).local(x,y,z,yaw)
 const profile=[[-.18,.55],[.07,.673],[.96,.704],[1.13,.663],[1.20,.544]]
 const point=(i,[h,r])=>[r*cos(i*PI/6),h,r*sin(i*PI/6)]
 for(let i=0;i<12;i++){
  b.tri([0,1.211,0],point(i+1,profile[4]),point(i,profile[4]),color)
  for(let j=0;j<4;j++){
   const lo=profile[j],hi=profile[j+1],a=j===0?.52:j===1?.78:.98
   b.quad(point(i,lo),point(i,hi),point(i+1,hi),point(i+1,lo),color,[a,1,1,a])
  }
 }
}

function farms(site){
 const {g,height,road}=site
 paddock(site)
 for(const [s,d,count] of [[1618,15,4],[1620,16.7,3],[1641,23,5],[1652,13,2]]){
  for(let i=0;i<count;i++){
   const a=station(road,s+1.58*i,d+.127*sin(i*2.2))
   bale(g,height,a.x,a.z,a.yaw+i*.51,i%3?0xe4e5d9:0xb6caba)
  }
 }
 // Gravel yard between the two lower farm ranges. Leave the cottage
 // approach open and carry the apron under the double plank doors.
 const yard=g.near(350).local(-461,height(-461,2116),2116,-.251)
 yard.box(2.6,-.102,1.72,23.96,.292,10.45,stone(0x9e9889))
 yard.box(16.85,-.115,1.72,4.55,.318,10.45,stone(0xa49e90))
 yard.box(14.32,.125,-2.79,5.44,.214,1.93,stone(0x94938a),0,.123)
 for(let i=0;i<4;i++){
  const p=yard.local(-6.8+i*1.6,0,9.66)
  bale(g,height,p.x,p.z,.24*i,0xe3e5da)
 }
 const rack=yard.near(90).local(-6.74,0,-4.21)
 for(const s of both)rack.box(s*1.62,.72,0,.094,1.64,.96,oak)
 for(let j=0;j<7;j++)for(let i=0;i<12-j%2;i++){
  const x=(i-5.5+.5*(j%2))*.252,y=.146+.213*j
  rack.rod([x,y,-.46],[x,y,.45],.123,0x604737,7)
  rack.rod([x,y,.45],[x,y,.47],.103,i%2?0xc09564:0xad865e,7)
 }
 rack.box(0,1.68,0,3.63,.092,1.27,iron,0,.12)
}

export function austfjord({g,height,road}){
 const site={g:g.near(1050),height,road}
 for(const lot of lots)house(site,lot)
 school(site)
 farms(site)
 for(const args of [
  [254,-1,-212.6,1317.4,3.28],[332,-1,-220.6,1394,3.15],
  [706,-1,-293.1,1769.3,3.25],[755,-1,-289.1,1815,3.5],
  [789,-1,-293.8,1850.8,4.75],[832,-1,-295.5,1892.6,4.75],
  [1142,-1,-452.1,2131.8,4.7],[1605,1,-749.7,2450.2,3.56]
 ])drive(site,...args)
 for(const args of [
  [224,247,-6.3,1.07],[260,276,-6.4,1.2],[305,327,-7.2,.87],
  [354,380,7.9,1.26],[412,436,-6.9,.91],[474,529,7.4,1.18],
  [711,739,-6.2,.99],[763,777,-6.3,.83],[794,826,-6.3,.69],
  [861,881,7.3,1.1],[1175,1204,-6.3,.92],[1871,1896,-7.2,1.26]
 ])hedge(site,...args)
 for(const args of [[249,-5.3,3],[331,-5.6,2],[464,5.5,5],[710,-5.3,3],[1151,-5.7,3],[1596,5.6,2]])
  letterboxes(site,...args)
}
