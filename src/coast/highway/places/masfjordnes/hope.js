import {house} from '../../../village/house.js'
import {facade} from '../../../village/facade.js'
import {roof} from '../../../village/roof.js'
import {deck} from '../../../village/deck.js'
import {outbuild} from '../../../village/outbuild.js'
import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'
import {station} from './verge.js'

const {abs,min,max,cos,sin,hypot,PI,floor}=Math
const sides=[-1,1],cream=0xe9e7db,iron=0x373c3d
const windows=[0x23343b,0x46565b,0x373f3e,0x26373c].map(glass)

// Rectangles fitted to the roadside buildings on Austfjordvegen, in
// chainage order. © OpenStreetMap contributors, ODbL. Heights of the
// building pads are medians from Kartverket NHM DTM, 4 m grid.
// Way, use, east, south, yaw, length, depth, pad height, road distance.
// Openings, storeys, finishes and the farmyard details are estimates.
const footprints=[
 [920038999,'cabin',-1076.2,2647.9,1.058,13.9,10.7,31.2,51],
 [920039038,'cabin',-1108.4,2669.8,1.242,16.5,9.5,25.0,73],
 [920039681,'shed',-1064.4,2699.5,2.677,5.9,5.1,33.8,21],
 [920039005,'cabin',-1072.5,2706.5,2.699,11.5,11.1,33.7,26],
 [920038685,'cabin',-1088.8,2748.0,1.145,11.8,10.6,36.3,28],
 [920038990,'cabin',-1141.2,2733.3,1.211,15.8,11.6,31.2,82],
 [920039123,'cabin',-1128.7,2810.8,1.017,19.9,6.6,40.6,46],
 [920039491,'industrial',-1191.3,2928.1,1.552,52.9,19.7,17.7,70],
 [920039486,'industrial',-1169.5,2968.4,1.633,21.1,12.4,17.7,59],
 [1534773569,'service',-1173.3,3015.1,0.993,2.0,1.7,18.2,73],
 [920039326,'barn',-1184.3,3483.1,2.771,16.7,9.3,24.6,107],
 [1534773570,'service',-1069.2,3634.3,-1.664,1.6,1.3,42.9,7],
 [920038271,'farm',-1105.2,3633.1,1.387,14.9,10.7,36.9,29],
 [920039411,'garage',-1092.7,3649.8,2.941,9.5,7.3,38.4,14],
 [920038275,'barn',-1152.9,3679.4,1.543,12.8,8.1,31.3,71],
 [920038276,'barn',-1098.7,3723.0,1.841,6.1,5.5,38.2,12],
 [920038096,'garage',-1235.1,3819.6,-0.258,5.5,4.3,33.5,30],
 [920039536,'cabin',-1246.5,3825.9,1.421,10.6,5.3,34.2,29],
 [920038094,'house',-1354.2,3818.7,1.347,11.3,6.0,10.1,99],
 [920038095,'shed',-1346.7,3833.7,1.349,11.4,10.8,12.0,83],
 [920038099,'house',-1352.5,3912.8,1.716,13.2,8.8,28.0,42],
 [920038097,'garage',-1343.5,3928.1,0.105,6.6,5.2,29.3,27],
 [920036521,'house',-1462.4,3997.7,1.189,15.0,8.6,20.4,69],
 [920039031,'garage',-1480.3,4007.3,0.092,7.3,6.2,23.3,70],
 [920039368,'house',-1482.3,4031.7,1.453,20.0,10.3,24.4,53],
 [920036519,'house',-1517.7,4039.0,-0.210,11.9,10.3,17.0,74],
 [920038102,'garage',-1546.7,4032.4,1.338,8.0,6.0,11.0,100],
 [920039345,'house',-1578.4,4985.1,-1.449,17.2,8.7,50.4,27],
 [920039535,'cabin',-1152.1,5368.4,1.201,10.2,8.9,66.7,27],
 [920038085,'cabin',-1023.8,5374.1,-0.372,9.1,8.4,63.3,48],
 [920039551,'cabin',-970.5,5404.8,1.272,10.7,7.2,58.2,25],
 [920038083,'garage',-938.4,5544.2,-1.769,7.1,5.5,15.1,108],
 [920038921,'garage',-878.2,5411.9,-0.095,8.0,7.9,52.2,31],
 [920039405,'house',-863.3,5409.1,-0.412,15.9,10.6,53.1,36],
 [920039371,'garage',-826.0,5406.5,-0.424,5.6,4.6,47.2,45],
 [920038082,'farm',-810.4,5410.6,-0.326,12.1,10.0,46.0,45],
 [920038080,'barn',-800.2,5445.6,-0.266,16.1,10.6,41.6,13],
 [920038105,'farm',-772.5,5372.6,-0.548,14.8,9.4,51.5,91],
 [920038081,'barn',-753.9,5367.7,1.174,7.9,5.5,52.0,102],
 [920039178,'garage',-735.3,5376.3,1.030,8.4,7.0,50.5,101],
 [920038316,'barn',-725.3,5400.1,-0.604,21.7,11.1,49.0,83],
 [920038327,'barn',-715.5,5384.3,-0.443,15.2,6.6,51.9,102],
 [1534773573,'service',-710.0,5494.9,0.485,1.7,1.3,43.3,6],
 [920038307,'house',-635.6,5517.3,-0.443,10.6,10.5,48.9,22],
 [920038309,'barn',-564.5,5616.5,2.671,23.7,5.8,36.6,31],
 [920038318,'retail',-526.0,5647.9,1.732,30.6,9.5,33.7,22],
 [920039814,'garage',-535.1,5692.2,1.081,12.6,6.6,31.1,41],
 [920038320,'farm',-542.4,5701.9,2.637,13.1,10.0,31.0,47],
 [920038409,'house',1150.2,6047.2,0.528,9.1,7.7,33.0,31],
 [920038407,'house',1146.1,6013.1,1.726,16.2,11.5,32.9,36],
 [920038418,'civic',1231.1,5950.0,2.972,14.5,7.5,6.8,40],
 [920038493,'barn',1304.5,5785.9,1.816,15.6,9.6,19.5,16],
 [920039162,'garage',1339.1,5686.4,0.724,9.1,7.3,34.3,17],
 [920038488,'farm',1347.5,5694.4,2.306,12.7,10.9,34.8,16],
 [920038484,'barn',1358.3,5733.8,2.468,21.1,11.5,32.4,32],
 [920038495,'barn',1409.8,5787.9,1.380,19.3,10.0,36.2,39],
 [920038310,'garage',1442.3,5785.7,1.774,12.0,6.6,41.9,17],
 [920038491,'farm',1448.0,5803.7,1.764,13.7,9.2,42.7,22],
 [920036772,'house',1452.2,5836.4,1.846,13.9,7.7,43.0,31],
 [920038420,'barn',1448.6,5861.1,1.658,16.2,14.6,41.7,46],
 [1534773576,'service',1507.3,5847.9,0.627,1.7,1.3,57.2,8],
 [920038415,'barn',1463.9,5909.4,2.267,17.5,10.9,44.2,67],
 [920038423,'garage',1462.8,5942.5,2.960,7.4,5.8,46.0,95],
 [920038421,'farm',1482.8,5949.4,2.988,12.2,7.8,48.5,93],
 [920038416,'farm',1502.5,5897.7,1.713,13.3,10.1,53.0,38],
 [920038422,'garage',1516.5,5911.2,1.530,5.4,4.8,53.5,47],
 [920038426,'house',1605.3,5921.8,3.003,15.1,10.4,64.1,43],
 [920039879,'garage',1626.0,5943.1,-1.624,9.2,8.0,59.6,63],
 [920038425,'garage',1651.1,5940.4,-2.941,3.3,3.3,48.4,63],
 [920038424,'house',1659.3,5935.6,-1.374,7.7,7.0,49.3,60],
 [920038462,'house',1674.0,5960.7,-1.297,8.6,9.8,48.8,89],
 [920038427,'garage',1664.6,5914.4,-1.518,8.0,5.9,50.9,42],
 [920038464,'garage',1726.9,5943.7,2.768,7.7,7.2,54.6,101],
 [920038111,'barn',1736.4,5805.2,3.012,5.8,5.1,45.0,52],
]

// A few L and T plans have a distinct second ridge. Offsets are in the
// principal building's frame. Give the whole footprint a common terrace.
const wings={
 920039123:[[5.7,-5.83,5.36,7.68,PI/2]],
 920039491:[[-8.4,13.34,28,7,0],[20.1,18.22,16.8,12.8,PI/2]],
 920039536:[[3.08,4.4,4.35,3.52,0]],
 920039345:[[-4.72,8.08,7.5,6.1,PI/2]],
 920038309:[[-8.6,0,11.8,6.45,PI/2]],
 920038318:[[-1.14,0,12.6,7.3,PI/2],[-17.14,-.4,3.72,6.65,0]],
 920038407:[[9.5,1.88,4.85,6.42,0]],
 920038418:[[-4.92,5.68,4.67,3.91,0]],
 920038484:[[-5.08,7.82,7.2,4.22,0]]
}

// Bin each pad, including its transition into the hillside. Most terrain
// and forest samples along this road never enter a building's cell.
const cells=new Map(),edges=new Map()
const key=(x,z)=>floor(x/64)+256*floor(z/64)
function insert(map,pad,margin){
 const {x,z,w,d}=pad,radius=hypot(w+margin,d+margin)
 for(let j=floor((z-radius)/64);j<=floor((z+radius)/64);j++){
  for(let i=floor((x-radius)/64);i<=floor((x+radius)/64);i++){
   const index=i+256*j
   if(!map.has(index))map.set(index,[])
   map.get(index).push(pad)
  }
 }
}
function register(x,z,yaw,w,d,level){
 const pad={x,z,c:cos(yaw),s:sin(yaw),w:w/2,d:d/2,level}
 insert(cells,pad,10)
 if(level!==null)insert(edges,pad,60)
}
for(const [id,kind,x,z,yaw,w,d,level] of footprints){
 register(x,z,yaw,w,d,kind==='service'?null:level)
 for(const [u,v,a,b,turn] of wings[id]??[])
  register(x+cos(yaw)*u+sin(yaw)*v,z-sin(yaw)*u+cos(yaw)*v,yaw+turn,a,b,level)
}
function gap(p,x,z){
 const u=x-p.x,v=z-p.z
 return max(abs(p.c*u-p.s*v)-p.w,abs(p.s*u+p.c*v)-p.d)
}

// Bring the mesh down to roughly 4 m spacing under each foundation.
// Transition gradually so long triangle edges do not span a terrace.
export function hopeSpacing(x,z,d){
 if(d<=9||z<2500||z>6180||x< -1700||x>1850)return d
 const pads=edges.get(key(x,z))
 if(!pads)return d
 let nearest=60
 for(const p of pads){
  nearest=min(nearest,gap(p,x,z))
  if(nearest<=9)return 9
 }
 if(nearest>=d||nearest>=60)return d
 if(nearest<=40)return nearest
 const t=(nearest-40)/20
 return nearest+(d-nearest)*t*t*(3-2*t)
}

export function gradeHope(x,z,h){
 if(z<2600||z>6100||x< -1640||x>1780||h<.1)return h
 const pads=cells.get(key(x,z))
 if(!pads)return h
 let weight=0,target=0,blend=0
 for(const p of pads){
  if(p.level===null)continue
  const t=max(0,(gap(p,x,z)-1.6)/8)
  if(t>=1)continue
  const f=1-t*t*(3-2*t)
  // Favour the nearest wall when adjacent farm terraces blend together.
  const w=f/(.01+t*t)
  weight+=w
  target+=w*p.level
  blend=max(blend,f)
 }
 return weight?h+(target/weight-h)*blend:h
}

// Short pasture strips keep the grouped byres and their house visible
// between belts of trees. Retain the wooded ravines between farms.
export function hopeClearance(x,z){
 if(z<2600||z>6100||x< -1640||x>1780)return false
 const pads=cells.get(key(x,z))
 if(pads)for(const p of pads)if(gap(p,x,z)<(p.level===null?2:8))return true
 if(x< -1070&&x> -1195&&z>3540&&z<3770)
  return ((x+1122)/52)**2+((z-3651)/101)**2<1
 if(x> -900&&x< -470&&z>5310&&z<5770){
  return ((x+798)/102)**2+((z-5414)/54)**2<1||
   ((x+557)/44)**2+((z-5646)/83)**2<1
 }
 if(x>1260&&x<1550&&z>5620&&z<6000){
  return ((x-1353)/52)**2+((z-5732)/88)**2<1||
   ((x-1456)/52)**2+((z-5867)/102)**2<1
 }
 return false
}

const paints={
 cabin:[0x81583d,0x5d4b3e,0x754539,0x594d47,0x634638],
 house:[0xe4dfce,0xb79d65,0xcebfa4,0x9b4535,0xe7e5d9,0xc9c9bb],
 farm:[0xe3d9ba,0xe6e4d9,0xcebf96,0xeae6d9,0xc9c6b3],
 barn:[0x903328,0x9b4430,0x7a3931,0x9d3826,0x81564a],
 garage:[0x934133,0x795340,0xafa392,0xc8c4b5],
 shed:[0x683c2d,0x705544],
 industrial:[0x7b8a90,0xa1a9aa],
 retail:[0x9f4435],
 civic:[0xd3c7af],
 service:[0x515750]
}
const slate=[0x45474a,0x4e5254,0x5d5f60,0x3d4243]
const clay=[0x9a4635,0x87412f,0x494b4a,0x495157,0x6a5f58]
function lot(height,[id,kind,x,z,yaw,w,d,,distance]){
 const c=cos(yaw),s=sin(yaw)
 const domestic=kind==='farm'||kind==='house'||kind==='cabin',modern=kind==='cabin'
 const barn=kind==='barn',shop=kind==='retail',hall=kind==='industrial',box=kind==='service'
 const levels=kind==='farm'||(kind==='house'&&w>10&&id%3===1)?2:1
 const h=box?1.87:shop?4.61:hall?6.4:barn?min(5.2,3.35+w*.102):domestic?levels*2.74+.16:kind==='civic'?3.62:2.85
 const rise=box?.12:min(4.1,d*(hall?.096:modern?.239:domestic?.33:.25))
 const palette=paints[kind],wall=palette[id%palette.length]
 const trim=wall>0xc00000?[0x555f55,0x535c64,0x8a4134][id%3]:cream
 const roofs=domestic&&!modern?clay:slate
 // Use the rendered triangles for the final foundation, even when
 // coarser terrain beyond the road doesn't reach the sampled pad level.
 let low=Infinity,high=-Infinity
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const u=w*i/4,v=d*j/4
  const y=height(x+c*u+s*v,z-s*u+c*v)
  low=min(low,y)
  high=max(high,y)
 }
 const middle=height(x,z)
 if(!(middle>.25&&Number.isFinite(high))||high-low>min(10,3+w*.35))return
 const y=max(middle+(domestic?.42:.16),high+(domestic?.04:0))
 return {id,kind,x,z,yaw,w,d,distance,modern,domestic,levels,h,rise,wall,trim,roof:roofs[id%roofs.length],low,y}
}

function panel(g,x,y,z,w,h,color){
 g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,[.69,.69,1,.99])
}

// A continuous roof and four textured walls for the second row of farms.
// The same construction closes the cross wings of the nearer buildings.
function range(g,p,wing=false){
 const {w,d,h,rise,wall,trim,roof,kind,levels,domestic,id}=p
 const industrial=kind==='industrial',shop=kind==='retail'
 const angle=Math.atan2(rise,d/2),run=d/2+.31,peak=h+rise
 const mid=g.near(340)
 const depth=max(.7,p.y-p.low+.63)
 g.box(0,-depth/2,0,w-.044,depth,d-.044,{layer:concrete,color:0x8a8982})
 for(const s of sides){
  const z=s*run/2,y=peak-rise*run/d+.058
  const pan=g.finish(domestic&&!p.modern?tiles:zinc,[3.8,0,0],[0,-4*sin(angle),s*4*cos(angle)])
  g.box(0,y,z,w+.67,.15,run/cos(angle),pan(roof),0,s*angle)
  mid.box(0,peak-2*rise*run/d-.065,2*z,w+.71,.147,.11,iron)
  for(const t of sides)mid.box(t*(w/2+.34),y,z,.077,.207,run/cos(angle)+.055,trim,0,s*angle)
 }
 for(let i=0;i<4;i++){
  const end=i%2,span=end?d:w
  const f=g.local(0,0,0,i*PI/2).local(0,0,(end?w:d)/2)
  const cladding=f.finish(industrial?zinc:wood,[3.56,0,0],[0,3.58,0])(wall)
  panel(f,0,0,0,span,h,cladding)
  if(end)f.tri([-d/2,h,0],[d/2,h,0],[0,peak,0],cladding,[.99,1,.74])
  for(const sign of sides)panel(f.near(340),sign*(span/2-.075),0,.018,.145,h,trim)
  if(shop||wing&&i!==0)continue
  const bays=max(1,floor(span/(domestic?3.05:industrial?7:4.4))),pitch=span/bays
  for(let j=0;j<bays;j++){
   const x=(j+.5-bays*.5)*pitch
   const door=i===0&&(industrial||j===floor(bays*.5))
   for(let k=0;k<levels;k++){
    const entry=door&&!k
    const y=k*h/levels+(entry?0:domestic?.77:h*.55)
    const width=entry?(domestic?1.04:min(4.15,pitch*.82)):min(pitch*.62,domestic?1.44:1.97)
    const top=entry?(domestic?2.18:min(4,h-.38)):domestic?1.32:.74
    panel(f,x,y,.036,width+.16,top+.15,trim)
    panel(f,x,y+.065,.067,width,top,entry?industrial?0x616d71:0x5b372d:windows[(j+k+id)%4])
    if(!entry)panel(f.near(340),x,y+.061,.088,.055,top,trim)
   }
  }
 }
 if(domestic&&!wing)g.box(w*.23,peak+.21,.35,.57,1.45,.61,iron)
}

function crossWings(g,p,height,obstacles){
 for(const [u,v,w,d,turn] of wings[p.id]??[]){
  const f=g.local(u,0,v,turn)
  obstacles.push({x:f.x,z:f.z,yaw:f.yaw,w,d,kind:'wing'})
  const low=min(p.low,...sides.flatMap(i=>sides.map(j=>height(
   f.x+f.c*w*i/2+f.s*d*j/2,f.z-f.s*w*i/2+f.c*d*j/2))))
  const raised=p.kind==='retail'&&turn!==0||p.id===920038309
  const h=p.h+(raised?.34:-.27)
  const rise=raised?p.rise+.31:min(p.rise-.22,d*.26)
  range(f,{...p,w,d,h,rise,low},true)
 }
}

// The mapped retail building in Elvika has a transverse central bay.
// Broad windows face the road and a short canopy covers the entrance.
function elvika(g,p,height){
 const green=0x355954
 range(g,p)
 const front=g.local(-1.14,0,6.3)
 const m=front.near(340)
 for(const s of sides){
  const side=g.local(s*8.84,0,p.d/2)
  for(const x of [-2.58,0,2.58]){
   panel(side,x,.76,.045,2.31,2.13,cream)
   for(const t of sides)panel(side,x+t*.536,.832,.079,1.02,1.93,windows[1])
  }
  side.box(0,3.21,.19,8.49,.36,.46,green)
  front.box(s*1.94,1.32,.091,1.84,2.64,.14,cream)
  front.box(s*1.94,1.43,.178,1.63,2.21,.086,windows[0])
  front.box(s*.54,1.24,.13,1.06,2.48,.098,green)
  front.box(s*.54,1.326,.19,.881,2.01,.06,windows[1])
  m.box(s*.158,1.23,.264,.038,.61,.081,iron)
  m.box(s*2.72,1.51,1.75,.148,3.02,.156,green)
  const end=g.local(s*(s>0?p.w/2:19),0,s>0?0:-.4,s*PI/2)
  end.box(0,1.66,.07,4.8,3.32,.114,cream)
  end.box(0,1.61,.15,4.51,3.22,.091,0x858b88)
  for(let j=1;j<7;j++)panel(end.near(340),0,j*.45,.221,4.49,.04,iron)
 }
 front.box(0,2.99,.91,6.46,.223,2.33,green,0,.104)
 const lip=front.local(0,0,2.42)
 const depth=max(.45,front.y-height(lip.x,lip.z)+.28)
 front.box(0,-depth/2,1.23,6.12,depth,2.46,{layer:concrete,color:0xa49e92})
}

// Fence rails follow the bank between posts, in short runs with gaps
// for access to the farm yards. Set posts and bales on the final mesh.
function pasture(g,height,road){
 const m=g.near(340),f=g.near(90)
 for(const [start,end,offset] of [[2880,2936,-9],[5514,5547,9],[5581,5642,9],
   [5780,5828,-8],[8772,8839,-9],[8919,8967,-10]]){
  let last
  for(let i=0;i<=Math.ceil((end-start)/3);i++){
   const {x,z}=station(road,min(end,start+3*i),offset)
   const y=height(x,z)
   if(!hopeClearance(x,z)||y<=0){last=null;continue}
   m.rod([x,y-.19,z],[x,y+1.02,z],.063,0x796652,5)
   if(last&&abs(last.y-y)<1.65){
    for(const h of [.45,.88])m.rod([last.x,last.y+h,last.z],[x,y+h,z],.031,0x777568,4)
    f.rod([x,y+.83,z],[x,y+.93,z],.07,0xaaa697,5)
   }
   last={x,y,z}
  }
 }
 for(const [s,offset,n] of [[2924,-20,3],[5609,20,5],[8820,-30,4],[8922,-37,3]]){
  for(let i=0;i<n;i++){
   const {x,z}=station(road,s+1.68*i,offset+.35*sin(i))
   const y=height(x,z)
   if(y<1||!hopeClearance(x,z))continue
   // Wrapping follows the normal at the bale's contact patch.
   const dx=height(x-.5,z)-height(x+.5,z),dz=height(x,z-.5)-height(x,z+.5)
   if(hypot(dx,dz)>.33)continue
   const axis=h=>[x+h*dx,y+h,z+h*dz]
   m.rod(axis(-.071),axis(1.187),.719,0xd7d7c6,14)
   m.rod(axis(1.18),axis(1.255),.657,0xebeadd,14)
   f.rod(axis(.54),axis(.583),.724,0xc9cbbe,14)
  }
 }
}

export function hope({g,height,road}){
 const sites=footprints.map(p=>lot(height,p)).filter(Boolean)
 const close=[],obstacles=[]
 const scene=g.near(1180)
 for(const p of sites){
  const frame=scene.local(p.x,p.y,p.z,p.yaw)
  if(p.kind==='retail')elvika(frame,p,height)
  else if(p.kind==='civic'||(p.distance>48&&p.kind!=='service'))range(frame,p)
  else close.push(p)
  crossWings(frame,p,height,obstacles)
 }
 // Only the first row needs individual roof courses and clapboards.
 // Local decks stay out of the collision list on Duesundøy.
 const v={g:scene,height,roads:[road],sites:close,ctx:{terrain:{height},blocks:[],decks:[]}}
 for(const build of [house,facade,roof,outbuild])build(v)
 // Include cross wings in the porch builder's clearance checks.
 deck({...v,sites:close.concat(obstacles)})
 pasture(g,height,road)
}
