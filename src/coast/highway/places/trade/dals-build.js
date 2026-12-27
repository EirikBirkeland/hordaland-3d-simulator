import {wood,concrete,zinc,glass} from '../../../village/finishes.js'

// Profile offsets from the local OSM polygons, in the corresponding
// houses.js frames. Joinery, colours and fittings are interpretations.
const iron=0x394146, trim=0xe3dfd0, flash=0x8b918f, steel=0x657376
const signs=[-1,1]
const boards=(g,c)=>g.finish(wood,[3.1,0,0],[0,3,0])(c)
const cement=g=>g.finish(concrete,[2.2,0,0],[0,2.7,0])(0x99978c)

function panel(g,x,y,z,w,h,c,tone=1){
 const l=x-w/2,r=x+w/2
 g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c,[tone,tone,1,1])
}

function pipe(g,x,top,foot,z=.16){
 const mid=g.near(180),near=mid.near(80)
 mid.rod([x,top,.3],[x,top-.33,z],.063,iron,8)
 mid.rod([x,top-.33,z],[x,foot+.14,z],.058,iron,8)
 mid.rod([x,foot+.14,z],[x,foot,z+.14],.061,iron,8)
 for(let y=foot+.38;y<top-.42;y+=1.84){
  near.rod([x,y,z],[x,y+.047,z],.069,flash,8)
  near.box(x,y+.023,z/2,.069,.035,z,steel)
 }
}

// The terrain falls sharply into the stream. Close the gap below the
// generated shop apron, retaining its exact longitudinal grade.
function streamWall(front){
 const wall=front.local(-9.5,0,0),near=wall.near(80)
 const cast=wall.finish(concrete,[0,0,2.7],[0,2.9,0])(0x908e81)
 const grade=z=>-.12-.15*z
 for(let i=0;i<10;i++){
  const a=grade(i),b=grade(i+1)
  wall.quad([-.18,-2.83,i],[-.18,-2.83,i+1],[-.18,b,i+1],[-.18,a,i],cast,[.44,.46,.9,.9])
  wall.quad([.05,-2.83,i],[.05,a,i],[.05,b,i+1],[.05,-2.83,i+1],cast)
  wall.box(-.07,a-.048,i+.5,.33,.17,1.009,0xaba99f,0,Math.atan(.15))
  if(i%2===0)near.box(-.185,(a-2.82)/2,i,.016,2.7-.15*i,.025,0x686962)
 }
 for(const z of [0,10]){
  const y=grade(z)
  wall.quad([-.18,y,z],[.05,y,z],[.05,-2.83,z],[-.18,-2.83,z],cast)
 }
 for(const h of [.53,1.04]){
  wall.rod([-.086,grade(.1)+h,.1],[-.086,grade(9.9)+h,9.9],.032,steel,8)
 }
 for(let i=0;i<=7;i++){
  const z=.1+1.4*i,y=grade(z)
  wall.rod([-.086,y,z],[-.086,y+1.04,z],.036,steel,8)
  near.box(-.086,y+.074,z,.136,.027,.14,iron,0,Math.atan(.15))
 }
}

function shopEntrance(front){
 const mid=front.near(180),fine=front.near(80)
 // Two leaves straddle the centre canopy support. Keep the lettering
 // clear above the existing fascia. The threshold meets the sloped apron.
 front.box(0,1.62,.121,2.72,3.25,.106,iron)
 for(const s of signs){
  const x=s*.66
  panel(front,x,.15,.19,1.20,2.22,glass(s>0?0x435353:0x344449),.47)
  panel(front,x,2.59,.19,1.2,.53,glass(0x3d484b),1.29)
  mid.box(x,.118,.204,1.24,.15,.041,steel)
  mid.box(x,1.12,.201,1.22,.093,.032,0xb4362e)
  for(let i=-3;i<=3;i++)panel(fine,x+i*.143,1.37,.21,.064,.064,trim)
  for(const y of [.85,1.39])fine.rod([s*.19,y,.21],[s*.19,y,.32],.021,flash)
  fine.rod([s*.19,.85,.32],[s*.19,1.4,.32],.026,flash)
 }
 mid.box(0,2.49,.248,2.84,.193,.28,steel)
 mid.box(0,2.44,.402,.22,.074,.098,iron)
 mid.box(0,-.19,.4,2.845,.406,.774,cement(front))
 mid.box(0,.024,.395,2.86,.043,.79,flash)
 for(let i=0;i<7;i++)fine.box(0,.048,.31+.065*i,2.79,.012,.026,iron)
 // Red collection box and notice case in the sheltered bay beside the doors.
 const box=mid.local(1.98,0,.21),red=0xb53727
 box.box(0,.64,.06,.17,1.63,.22,steel)
 box.box(0,1.18,.23,.58,.81,.39,red)
 box.box(0,1.59,.232,.615,.11,.45,0xa32820,0,.1)
 box.box(0,1.431,.45,.448,.065,.073,0x241f1f)
 box.box(0,1.49,.48,.507,.029,.13,0xe14832,0,.27)
 panel(box,0,1.07,.438,.26,.225,0xe9e4d6)
 const note=box.near(80)
 for(let k=0;k<5;k++)panel(note,-.01,1.104+.037*k,.449,k%2?.192:.148,.013,iron)
 note.box(.195,.92,.436,.042,.04,.03,steel)
 const casework=mid.local(-2.61,0,.18)
 for(const x of [-.724,.724])casework.box(x,1.54,-.112,.068,.934,.269,iron)
 casework.box(0,1.5,.047,1.87,1.17,.11,steel)
 panel(casework,0,1,.113,1.74,1.01,0x957955,.7)
 for(let i=0;i<7;i++){
  const x=-.624+.413*(i%4),y=i<4?1.56:1.073
  const paper=[0xe5dcc0,0xc8cfca,0xd4b05e,0xebdfcc,0xb8cdd0,0xdddbcf,0xddbc98][i]
  panel(casework,x,y,.132,.327,.394,paper)
  const ink=casework.near(80)
  panel(ink,x,y+.3,.146,.277,.042,i%3?0x43545a:0x9e4034)
  for(let j=0;j<4;j++)panel(ink,x-.024*(j%2),y+.065+j*.05,.145,.25-.048*(j%2),.014,0x676760)
 }
}

function market(home,b){
 const front=home.local(0,0,b.d/2),mid=front.near(180),fine=front.near(80)
 streamWall(front)
 shopEntrance(front)
 const pitch=b.w/7
 for(const s of signs){
  for(let i=1;i<=3;i++){
   const x=s*i*pitch
   mid.box(x,2.64,.123,pitch-.04,.068,.089,steel)
   mid.box(x,1.89,.126,.071,2.94,.085,steel)
   mid.box(x,.41,.135,pitch-.055,.068,.267,flash,0,.12)
   // A muted, opaque kick panel under the display glazing.
   panel(mid,x,.46,.185,pitch-.119,.472,0xdad7c7,.68)
   fine.box(x,.944,.201,pitch-.085,.046,.068,steel)
   for(const j of signs)fine.box(x+j*(pitch/2-.059),1.875,.111,.085,2.96,.115,steel)
  }
  front.box(s*7.205,4.311,.269,4.73,.057,.612,flash)
  pipe(front,s*9.29,3.42,s<0?-.08:.64)
 }
 for(const x of [-8.74,0,8.74]){
  const base=x<0?-.34:x===0?-.32:.44
  mid.box(x,base+.218,1.14,.261,.459,.256,iron)
  mid.box(x,base+.447,1.14,.278,.059,.277,flash)
  mid.box(x,3.325,1.14,.272,.225,.286,iron)
  for(const s of signs)mid.rod([x,2.83,1.14],[x+s*.58,3.421,1.14],.051,iron)
 }
 mid.box(0,3.413,1.425,19.43,.127,.115,steel)
 for(let i=-2;i<=2;i++){
  const x=i*3.82
  fine.box(x,3.389,.817,1.273,.091,.241,steel)
  fine.box(x,3.336,.817,1.214,.032,.179,0xe3dcc7)
 }
 // South return overlooking the stream. The 5.85 m-wide central
 // projection extends half a metre beyond the simplified envelope.
 const side=home.local(-b.w/2,0,0,-Math.PI/2),bay=side.local(.355,0,0)
 const skin=boards(bay,0xe3dfd1)
 bay.box(0,-.915,.21,5.86,2.095,.555,cement(bay))
 bay.box(0,2.16,.21,5.855,4.12,.548,skin)
 bay.box(0,4.253,.291,6.12,.174,.783,iron,0,.09)
 for(const x of [-1.43,1.43]){
  bay.box(x,2.89,.49,1.93,.934,.151,trim)
  panel(bay,x,2.495,.576,1.78,.792,glass(0x37484e),.72)
  bay.near(180).box(x,2.89,.589,.069,.837,.048,trim)
 }
 side.box(0,4.96,.116,b.d+.1,.241,.273,steel)
 front.box(0,4.96,.12,b.w+.323,.238,.279,steel)
 pipe(side,12.05,4.98,-2.1)
 pipe(side,-11.89,4.98,-1.6)
}

function light(g,x,y,w,h,c=trim){
 const f=g.local(x,y,0),mid=f.near(180),near=f.near(80)
 f.box(0,h/2,.052,w,h,.114,c)
 panel(f,0,.073,.121,w-.16,h-.15,glass(0x314049),.58)
 panel(mid,0,h*.68,.134,w-.16,h*.32-.08,glass(0x46545b),1.25)
 mid.box(0,h*.68,.146,w,.057,.063,c)
 mid.box(0,h/2,.149,.061,h,.065,c)
 near.box(0,.034,.113,w+.085,.041,.27,flash,0,.176)
 near.box(0,h+.026,.115,w+.094,.067,.25,c,0,.125)
}

// The market and house share an edge in the survey. Reducing them
// to two rectangles left a 3.5 m gap. Rejoin the buildings here with
// the oblique eastern corner facing the entrance.
function join(home){
 const a=[9.41,12.29],b=[13.08,8.72],c=[13.08,-11.99],d=[9.41,-11.99]
 const angle=Math.atan2(a[1]-b[1],b[0]-a[0])
 const w=Math.hypot(a[0]-b[0],a[1]-b[1])
 const inset=home.local((a[0]+b[0])/2,0,(a[1]+b[1])/2,angle)
 const skin=boards(inset,0x96372c)
 const corners=[a,b,c,d]
 for(let i=0;i<4;i++){
  const p=corners[i],q=corners[(i+1)%4]
  const at=([x,z],y)=>[x,y,z]
  home.quad(at(p,-2.16),at(q,-2.16),at(q,.6),at(p,.6),cement(home),[.6,.6,1,1])
  home.quad(at(p,.6),at(q,.6),at(q,4.14),at(p,4.14),skin,[.72,.72,.99,.99])
  home.quad(at(p,4.14),at(q,4.14),at(q,4.37),at(p,4.37),iron)
 }
 home.quad(...corners.map(([x,z])=>[x,4.37,z]),0x505353)
 inset.box(0,4.24,.049,w+.12,.22,.142,steel)
 for(const x of [-1.13,1.13])light(inset,x,1.32,1.49,1.52)
}

function apartment(home,b){
 // The southern half of this facade stands 0.6 m proud of the
 // generalised wall. The smaller entrance sits uphill to its right.
 const front=home.local(0,0,b.d/2),mid=front.near(180)
 const bay=front.local(-4.205,0,.604),width=5.57
 bay.box(0,-.71,-.319,width,1.96,.654,cement(bay))
 bay.box(0,3.30,-.326,width,6.25,.652,boards(bay,0xe3e1d5))
 bay.box(0,6.5,-.33,width+.31,.243,1.013,steel)
 bay.box(0,3.188,.026,width+.04,.208,.116,0x6d7773)
 for(const s of signs){
  for(const h of [.824,4.034])light(bay,1.34*s,h,2.03,1.448,0x686f6d)
  bay.box(2.731*s,3.31,.045,.126,6.27,.115,trim)
 }
 pipe(bay,-2.57,6.453,-.902)
 // Wrap the shallow existing canopy and extend its uphill threshold.
 mid.box(0,2.485,.51,2.04,.17,1.25,steel)
 for(const s of signs){
  mid.box(.811*s,1.233,.893,.094,2.497,.098,trim)
  mid.box(.811*s,-.108,.893,.173,.543,.174,iron)
  mid.rod([s*.807,1.947,.89],[s*.807,2.48,.227],.039,trim)
 }
 mid.box(0,-.204,.454,1.774,.379,1.037,cement(front))
 mid.box(.354,1.021,.164,.062,.25,.07,flash)
 mid.box(0,6.29,.122,13.74,.17,.314,0x57605f)
 pipe(front,6.54,6.27,.878)
}

function house(home,b){
 // Roadside return on the house south of the bridge. Keep the new
 // mono-pitch below the original tiles and follow the surveyed offsets.
 const wing=home.local(4.445,0,b.d/2+1.39)
 wing.box(0,-.18,-.738,3.553,.69,1.518,cement(wing))
 wing.box(0,1.291,-.737,3.572,2.402,1.477,boards(wing,0xe5dfcc))
 const roof=wing.finish(zinc,[2.1,0,0],[0,-.55,2.8])(0x45484b)
 wing.box(0,2.66,-.656,4.02,.143,2.107,roof,0,.173)
 for(const s of signs){
  wing.box(1.742*s,1.29,.022,.109,2.42,.101,0x67655a)
  wing.box(1.937*s,2.649,-.654,.081,.189,2.137,0x605e56,0,.173)
  const x=1.78*s
  wing.tri([x,2.454,-1.46],[x,2.454,.01],[x,2.769,-1.46],0xd5d0c2)
 }
 light(wing,0,.722,2.184,1.47,0x646359)
 wing.box(0,2.42,.352,4.03,.133,.125,iron)
 pipe(wing,1.538,2.42,-.19)
 const front=home.local(0,0,b.d/2)
 pipe(front,-5.84,2.674,.34)
 for(const s of signs){
  const end=home.local(s*b.w/2,0,0,s*Math.PI/2)
  light(end,0,3.27,1.05,1.32,0x646359)
 }
}

export function build({buildings,g}){
 for(const b of buildings){
  const home=g.local(b.x,b.y,b.z,b.yaw)
  switch(b.id){
   case 920046044: market(home,b);join(home);break
   case 920044755: apartment(home,b);break
   case 920044776: house(home,b);break
   case 920044753: {
    const east=home.local(-b.w/2,0,0,-Math.PI/2)
    for(const x of [-1.085,1.085])light(east,x,6.045,1.247,1.491)
    break
   }
  }
 }
}
