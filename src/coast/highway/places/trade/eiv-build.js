import {wood, zinc, glass, concrete} from '../../../village/finishes.js'

const cream=0xe4dfcf, iron=0x353b3c, steel=0x81898a, red=0x983929
const sides=[-1,1]

function pane(g,x,y,w,h){
 const f=g.local(x,y,0),fine=f.near(80)
 f.box(0,0,.06,w+.22,h+.21,.126,cream)
 f.box(0,0,.12,w+.05,h+.05,.048,0x635e51)
 f.quad([-w/2,-h/2,.15],[w/2,-h/2,.15],[w/2,h/2,.15],[-w/2,h/2,.15],
  glass(0x32444c),[.5,.62,1.43,1.1])
 f.near(180).box(0,0,.166,.061,h,.046,cream)
 fine.box(0,0,.17,w,.041,.029,cream)
 fine.box(0,h/2+.107,.099,w+.31,.052,.237,0xcac8be,0,.093)
 fine.box(0,-h/2-.086,.13,w+.26,.046,.25,steel,0,.14)
}

// Outward-opening leaves, with long forged straps and a sliding bolt.
function gate(g,w,h,paint){
 const mid=g.near(180),close=g.near(80)
 g.box(0,h*.5,.048,w+.24,h+.14,.114,cream)
 g.box(0,h*.5,.11,w+.049,h+.027,.048,0x241f1d)
 const finish=g.finish(wood,[3.45,0,0],[0,3.1,0])
 for(const s of sides){
  const x=s*w*.25
  g.box(x,h*.5,.148,w*.5-.03,h-.036,.071,finish(paint))
  mid.box(x,h*.5,.19,Math.hypot(w*.5-.13,h-.56),.109,.049,paint,0,0,
   -s*Math.atan2(h-.56,w*.5-.13))
  for(const y of [.24,h-.24]){
   mid.box(x,y,.204,w*.5-.054,.135,.068,paint)
   mid.box(s*(w*.5-.186),y,.254,.5,.047,.028,iron)
   close.rod([s*(w*.5+.034),y-.075,.247],[s*(w*.5+.034),y+.075,.247],.025,iron)
   for(const dx of [.072,.3])close.rod([s*(w*.5-dx),y,.263],[s*(w*.5-dx),y,.28],.013,steel)
  }
 }
 mid.box(0,h+.073,.154,w+.34,.052,.29,0x626060,0,.12)
 close.box(0,1.08,.233,.374,.08,.056,iron)
 close.rod([-.18,1.08,.276],[.137,1.08,.276],.015,steel)
 close.box(-.105,1.032,.275,.025,.119,.027,steel)
}

function drain(g,x,top,base){
 const f=g.near(180).local(x,0,0)
 f.rod([0,top,.34],[0,top-.32,.116],.053,iron)
 f.rod([0,top-.32,.116],[0,base,.116],.049,iron)
 f.rod([0,base,.116],[0,base-.108,.229],.05,iron)
 for(let y=base+.22;y<top-.36;y+=1.64)
  f.near(80).box(0,y,.091,.118,.035,.17,steel)
}

// Way 920045576 missed the road-distance filter. The bank drops an
// entire storey under it. Move the shell 0.6 m seaward for the gutter
// and guardrail. Upper entrance faces the lane, lower doors the inlet.
function bankShed({x,z,g,height}){
 const X=x-31.5,Z=z+.9,yaw=-.245
 const at=g.local(X,0,Z,yaw).local(0,0,-3.3)
 const y=height(at.x,at.z)+.16
 const shed=g.local(X,y,Z,yaw),mid=shed.near(180)
 const span=4.8,run=3.3,h=2.63,rise=2.08
 const foot=-3.77
 const stone=shed.finish(concrete,[3,0,0],[0,2.1,0])(0x73736a)
 shed.box(0,foot-.86,0,9.52,1.72,6.53,stone)
 for(let i=0;i<4;i++){
  const end=i%2,b=end?run:span
  const f=shed.local(0,0,0,i*Math.PI/2).local(0,0,end?span:run)
  const paint=f.finish(wood,[3.6,0,0],[0,3.75,0])(red)
  f.quad([-b,foot,0],[b,foot,0],[b,h,0],[-b,h,0],paint,[.51,.59,1,.87])
  if(end)f.tri([-b,h,0],[b,h,0],[0,h+rise,0],paint,[.87,1,.58])
  const fine=f.near(80)
  // Narrow cover strips cast raking shadows on the red siding.
  const n=Math.round(2*b/.3)
  for(let j=1;j<n;j++){
   const u=j*2*b/n-b,top=h+(end?rise*(1-Math.abs(u)/b):0)
   fine.box(u,(foot+top)/2,.013,.047,top-foot,.032,0xa83e2d)
  }
  if(end){
   pane(f,0,1.23,1.22,1.02)
   f.near(180).box(0,h+.74,.048,.64,.57,.106,0x462d24)
   for(let j=0;j<6;j++)fine.box(0,h+.51+j*.091,.11,.67,.056,.09,0x893122,0,-.43)
  }else{
   const roadside=i===2
   drain(f,span-.27,h-.16,roadside?.23:foot+.27)
   if(roadside){
    gate(f,2.36,2.12,0x793226)
    f.box(0,-.099,.28,2.75,.196,.64,stone)
    f.box(1.5,1.87,.087,.192,.266,.139,iron)
    f.near(180).box(1.5,1.865,.164,.136,.174,.089,0xe5dabb)
    fine.box(1.5,1.99,.16,.252,.05,.255,iron)
   }else{
    for(const s of sides)gate(f.local(s*2.22,foot+.037,0),3.45,3.16,0x72322a)
    f.box(0,foot-.06,.33,9.61,.178,.79,stone)
    f.box(0,-.06,.035,9.56,.16,.125,0x78291f)
   }
   for(const s of sides)pane(f,s*2.99,1.29,1.05,.91)
  }
 }
 const a=Math.atan2(rise,run),length=(run+.32)/Math.cos(a)
 for(const s of sides){
  const cover=shed.finish(zinc,[3.48,0,0],[0,-3*Math.sin(a),s*3*Math.cos(a)])(0x4c4b49)
  const roofY=h+rise+.066-.5*length*Math.sin(a)
  const offset=s*(run+.32)/2
  shed.box(0,roofY,offset,10.07,.143,length,cover,0,s*a)
  for(const t of sides){
   shed.box(t*(span-.044),(foot+h)/2,s*(run-.045),.161,h-foot,.161,cream)
   shed.box(5.044*t,roofY-.027,offset,.087,.191,length+.033,cream,0,s*a)
   mid.box(5.044*t,roofY+.08,offset,.121,.048,length+.071,steel,0,s*a)
  }
  shed.box(0,h-.21,2*offset,10.16,.15,.138,iron)
  for(let j=-11;j<=11;j++)
   mid.box(.435*j,roofY+.084,offset,.027,.039,length,0x626768,0,s*a)
 }
 shed.box(0,h+rise+.151,0,10.22,.114,.216,0x3b4141)
}

// Existing east shop columns end above the slope, 0.3 to 1.7 m clear of
// grade. Seat them on a concrete gallery with the stair under the door.
function gallery(g,width,entrance){
 const concreteFace=g.finish(concrete,[2.3,0,0],[0,2.3,0])
 const deck=concreteFace(0xa9a797),base=concreteFace(0x797a76)
 const mid=g.near(180),fine=g.near(80)
 const edge=width/2,run=1.81
 g.box(0,-1.21,.807,width-.1,2.16,1.79,base)
 g.box(0,-.113,.86,width+.1,.18,1.9,deck)
 mid.box(0,-.243,1.721,width-.11,.069,.066,0x515554)
 for(const x of [-.46*width,0,.46*width]){
  mid.box(x,.074,1.14,.25,.216,.25,0x616867)
 }
 // A continuous top rail turns down each side of the short flight.
 const z=run-.094
 for(const s of sides){
  const a=entrance+s*1.202,b=s*(edge-.11),n=Math.ceil(Math.abs(b-a)/1.75)
  for(let j=0;j<=n;j++){
   const x=a+(b-a)*j/n
   mid.box(x,.49,z,.054,1.044,.054,iron)
   fine.box(x,-.005,z,.12,.064,.12,steel)
   if(j<n)for(let k=1;k<11;k++){
    const u=x+(b-a)*k/(11*n)
    fine.box(u,.513,z,.023,.793,.023,0x656a69)
   }
  }
  for(const d of [.189,.934])mid.box(b,.49,d,.055,1.045,.055,iron)
  for(const y of [.119,.894,1.019]){
   mid.box((a+b)/2,y,z,Math.abs(b-a)+.04,.049,.058,y>1?steel:iron)
   mid.box(b,y,z/2,.054,.045,z,iron)
   mid.rod([a,y,z],[a,y,z+.113],.027,steel)
   mid.rod([a,y,z+.113],[a,y-.84,z+1.663],.026,steel)
  }
  for(const j of [2,4,5])
   mid.box(a,.49-j*.168,z+.087+j*.31,.051,1.066,.05,iron)
 }
 for(let j=1;j<=5;j++){
  const h=-.024-.168*j
  g.box(entrance,(h-1.81)*.5,run+.31*(j-.5),2.54,h+1.81,.31,deck)
  mid.box(entrance,h-.027,run+.31*j,2.56,.061,.049,0x696e6a)
 }
}

// A harbour report mentions bottled gas on the quay. The exchange
// cabinet and its position under the eastern end of the canopy are inferred.
function bottleRack(face,terrain){
 const foot=face.local(-6.33,0,.82)
 const rack=foot.near(180).local(0,terrain(foot.x,foot.z)-foot.y+.077,0)
 const close=rack.near(80),galvanized=0x707c7d
 rack.box(0,-.071,0,1.72,.231,.66,0x626661)
 rack.box(0,.801,-.274,1.68,1.56,.066,0x3b4447)
 for(const s of sides){
  rack.box(.813*s,.811,0,.06,1.56,.579,galvanized)
  rack.box(.797*s,.811,.288,.054,1.55,.059,steel)
 }
 for(const y of [.069,.793,1.558])rack.box(0,y,0,1.716,.071,.641,galvanized)
 rack.box(0,1.635,0,1.775,.058,.725,steel,0,.084)
 rack.box(0,.811,.289,.057,1.55,.058,steel)
 for(let row=0;row<2;row++)for(let i=0;i<4;i++){
  if(row&&i===1)continue
  const f=rack.local((i-1.5)*.38,row*.724+.104,0),detail=f.near(80)
  const lid=i===2?0x325f61:0x99482a
  f.rod([0,0,0],[0,.469,0],.143,i%2?0xb7b7ad:0xcdcec5,10)
  f.rod([0,.457,0],[0,.535,0],.115,lid,10)
  detail.rod([0,.528,0],[0,.579,0],.033,0x8f7746)
  for(const s of sides)detail.box(.085*s,.574,0,.031,.106,.077,lid)
  detail.box(0,.622,0,.196,.033,.077,lid)
  detail.rod([0,.004,0],[0,.084,0],.15,lid,10)
 }
 for(let i=-8;i<=8;i++)if(i)close.box(i*.09,.818,.294,.011,1.454,.011,galvanized)
 for(let j=1;j<12;j++)close.box(0,.069+j*.124,.303,1.55,.012,.014,galvanized)
 close.box(.035,.817,.34,.192,.061,.036,iron)
 close.box(.063,.761,.37,.06,.081,.043,0x97835a)
}

// Keep the shop names, apertures and canopies supplied by houses.js.
// Set the reveals on the same bay spacing, beyond the flat glazing.
function shop(g,b){
 const signed=b.id===920046257,w=b.w,bays=Math.floor(w/2.6),pitch=w/bays
 const entrance=(Math.floor(bays/2)+.5)*pitch-w/2
 const mid=g.near(180),fine=g.near(80)
 const frame=signed?0x395143:0x535352
 const band=g.finish(wood,[3.4,0,0],[0,3.1,0])(signed?cream:0xbdb7a8)
 if(!signed)gallery(g,w,entrance)
 const height=signed?10.2:5.1
 mid.box(0,height-.106,.097,w+.34,.228,.217,band)
 mid.box(0,3.467,1.477,w+.45,.141,.08,0x353a3c)
 mid.box(0,3.549,1.485,w+.49,.038,.123,steel)
 for(let j=0;j<=bays;j++){
  const x=j*pitch-w/2
  mid.box(x,1.882,.108,.12,3.064,.161,frame)
  if(j%2===1){
   fine.rod([x,3.399,1.132],[x,3.07,.14],.032,iron)
   fine.box(x,3.368,.768,.86,.072,.173,0x90938d)
   fine.box(x,3.324,.768,.75,.023,.126,0xd3cdb8)
  }
  if(j===bays)continue
  const u=x+pitch*.5
  if(signed){
   mid.box(u,5.299,.072,pitch-.017,1.69,.204,band)
   mid.box(u,9.247,.072,pitch-.017,1.554,.204,band)
   mid.box(u,6.15,.122,pitch-.09,.065,.257,steel,0,.11)
   for(const s of sides)mid.box(u+s*(pitch/2-.118),7.318,.086,.209,2.33,.18,cream)
   mid.box(u,7.29,.124,.079,2.289,.076,cream)
   mid.box(u,7.65,.129,pitch-.39,.078,.084,cream)
  }
  if(j===Math.floor(bays/2)){
   for(const s of sides){
    const leaf=g.local(u+s*.59,0,.148)
    leaf.box(0,1.21,0,1.169,2.423,.099,frame)
    leaf.box(0,1.261,.059,1.039,2.113,.049,glass(s<0?0x2b4146:0x354543))
    leaf.near(180).box(0,1.11,.097,1.116,.085,.044,0xacaeaa)
    leaf.near(80).box(0,.122,.091,1.119,.129,.031,steel)
   }
   mid.box(u,2.45,.157,2.5,.165,.245,frame)
   fine.box(u,2.447,.308,.23,.097,.122,iron)
   fine.box(u,2.418,.373,.165,.046,.021,glass(0x232e30))
   continue
  }
  mid.box(u,.412,.135,pitch-.091,.081,.199,steel)
  // Frosted bands on the display windows catch reflected light.
  const bottom=signed?.91:.78
  mid.box(u,bottom,.132,pitch-.14,.236,.023,glass(signed?0x6b8276:0x858a85))
  fine.box(u,bottom+.155,.135,pitch-.152,.02,.013,0xb9bfb5)
 }
}

function olderShed(g,b){
 const h=2.35+b.w*.107,level=Math.min(3.88,h-.22)
 const width=Math.min(4.6,b.w*.68),mid=g.near(180)
 const broad=b.id===920045566
 // Recessed sidelights, framed lintels and thresholds aligned with the
 // existing garage-door leaves on the pair farther west.
 for(const s of sides){
  mid.box(s*(width/2+.095),level/2,.104,.117,level,.146,cream)
  const x=s*(width+b.w)*.25
  if(broad||s===1)pane(g,x,1.89,broad?1.19:.88,.842)
  else{
   mid.box(x,2.03,.087,.79,.611,.177,0x412c22)
   for(let j=0;j<6;j++)mid.box(x,1.802+j*.091,.176,.81,.064,.09,0x8e3929,0,-.28)
  }
 }
 mid.box(0,level+.057,.111,width+.411,.147,.209,cream)
 mid.box(0,level+.144,.125,width+.471,.042,.246,steel,0,.12)
 mid.box(0,level/2,.122,.071,level,.049,0x412726)
 mid.box(0,.08,.088,width+.19,.15,.399,0x898986)
 drain(g,b.w/2-.271,h-.16,broad?-.322:.18)
 const east=g.local(-b.w/2,0,-b.d/2,-Math.PI/2)
 pane(east,0,h*.61,broad?1.38:.94,.92)
 east.near(180).box(0,h+.33,.057,.57,.447,.116,0x522d23)
 for(let j=0;j<4;j++)
  east.near(80).box(0,h+.18+.099*j,.117,.61,.067,.093,0x983927,0,-.32)
}

export function build(site){
 if(!site.buildings.some(b=>b.id===920045576))bankShed(site)
 for(const b of site.buildings){
  const retail=b.id===920046257||b.id===920044351
  if(!retail&&b.id!==920045566&&b.id!==920045567)continue
  const face=site.g.local(b.x,b.y,b.z,b.yaw).local(0,0,b.d/2)
  if(retail){
   shop(face,b)
   if(b.id===920046257)bottleRack(face,site.height)
  }
  else olderShed(face,b)
 }
}
