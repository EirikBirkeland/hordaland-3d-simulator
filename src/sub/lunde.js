import * as T from '../../vendor/three/three.module.js'

// LUNDE · single-seat observation sub. Hull stations run from bow (-Z) to stern.
export function build(){
 const group=new T.Group(),seat=[0,-.175,-.325]
 group.name='LUNDE'
 const {sin,cos,PI}=Math,turn=2*PI,sides=[-1,1],V=T.Vector3
 const up=new V(0,1,0),along=new V(0,0,1)
 function finish(color,roughness=.4,metalness=.1,extra={}){
  return new T.MeshStandardMaterial({color,roughness,metalness,...extra})
 }
 const yellow=finish(0xffc324,.255,.16),ochre=finish(0xd9830a,.32,.22)
 const shell=finish(0xe6eee9,.29,.22),bone=finish(0xadbdb8,.41,.18)
 const graphite=finish(0x243443,.36,.39),blue=finish(0x3e5360,.28,.48)
 const dark=finish(0x101d26,.62,.04),seal=finish(0x182127,.84,.02)
 const steel=finish(0xa8bdc4,.24,.78),titanium=finish(0x697d87,.33,.73)
 const bronze=finish(0xc28d4d,.26,.68),vermilion=finish(0xfe5027,.32,.18)
 const upholstery=finish(0x314758,.88,.02),liner=finish(0x7d948e,.71,.05)
 const screen=finish(0x082933,.2,.14,{emissive:0x042029})
 const acrylic=finish(0x99e6ef,.075,.035,{transparent:true,opacity:.14,depthWrite:false})
 const lamp=color=>new T.MeshBasicMaterial({color})
 const led=lamp(0xf4ffff),aqua=lamp(0x62ede1),amber=lamp(0xffb634),red=lamp(0xff4536)
 function mesh(g,m,p){
  const model=new T.Mesh(g,m)
  model.position.fromArray(p)
  group.add(model)
  return model
 }
 function block(p,dims,m,rx=0,ry=0,rz=0){
  const model=mesh(new T.BoxGeometry(...dims),m,p)
  model.rotation.set(rx,ry,rz)
  return model
 }
 // A rolled edge on the stamped panels and soft crew-seat cushions.
 function panel(p,[w,h,d],r,m,rx=0,ry=0,rz=0){
  const shape=new T.Shape(),bevel=Math.min(r*.44,d*.32)
  const x=w*.5-bevel,y=h*.5-bevel,b=r-bevel
  shape.moveTo(x-b,y)
  shape.lineTo(-x+b,y);shape.quadraticCurveTo(-x,y,-x,y-b)
  shape.lineTo(-x,-y+b);shape.quadraticCurveTo(-x,-y,-x+b,-y)
  shape.lineTo(x-b,-y);shape.quadraticCurveTo(x,-y,x,-y+b)
  shape.lineTo(x,y-b);shape.quadraticCurveTo(x,y,x-b,y)
  const g=new T.ExtrudeGeometry(shape,{depth:d-2*bevel,curveSegments:3,
    bevelSegments:2,bevelSize:bevel,bevelThickness:bevel})
  const model=mesh(g.translate(0,0,bevel-d*.5),m,p)
  model.rotation.set(rx,ry,rz)
  return model
 }
 function oval(p,x,y,z,m,n=16){
  const g=new T.SphereGeometry(1,n,Math.max(6,n*.5)).scale(x,y,z)
  return mesh(g,m,p)
 }
 function rod(a,b,r,m,n=12,r1=r){
  const start=new V(...a),end=new V(...b),delta=end.clone().sub(start)
  const model=mesh(new T.CylinderGeometry(r1,r,delta.length(),n),m,start.lerp(end,.5).toArray())
  model.quaternion.setFromUnitVectors(up,delta.normalize())
  return model
 }
 function axle(x,y,z0,z1,r,m,n=24,r1=r){
  return rod([x,y,z0],[x,y,z1],r,m,n,r1)
 }
 function post(x,z,y0,y1,r,m,n=24,r1=r){
  return rod([x,y0,z],[x,y1,z],r,m,n,r1)
 }
 function pipe(path,r,m,segments=18,n=8){
  const curve=new T.CatmullRomCurve3(path.map(p=>new V(...p)))
  return mesh(new T.TubeGeometry(curve,segments,r,n),m,[0,0,0])
 }
 function ring(p,r,t,m,n=40,vertical=false,s=8){
  const g=new T.TorusGeometry(r,t,s,n)
  return mesh(vertical?g.rotateX(PI/2):g,m,p)
 }
 // Radius and position of turned sections. The first angle is measured from +X.
 function turnShell(p,profile,m,n=64,vertical=false,angle=0,sweep=turn){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n,PI/2+angle,sweep)
  return mesh(vertical?g:g.rotateX(PI/2),m,p)
 }
 function revolvedHull(profile,m,n,angle,sweep){
  return turnShell([0,.016,0],profile,m,n,false,angle,sweep)
 }

 // The acrylic continues aft of the pilot's eyes. The fastening ring sits on a
 // stepped elastomer seat, leaving the entire forward hemisphere unobstructed.
 const dome=new T.SphereGeometry(.895,88,44,0,turn,0,Math.acos(-.315/.895))
 mesh(dome.rotateX(-PI/2),acrylic,[0,.016,-.615]).name='Acrylic'
 revolvedHull([[.798,-.28],[.799,-.338],[.816,-.356],[.842,-.356],[.85,-.333],[.853,-.28]],seal,80)
 revolvedHull([[.846,-.327],[.856,-.339],[.893,-.339],[.905,-.327],[.905,-.298],
  [.902,-.292],[.854,-.286]],steel,80)
 revolvedHull([[.904,-.312],[.918,-.303],[.922,-.29],[.918,-.228],[.91,-.22],
  [.872,-.217],[.86,-.243]],graphite,80)
 revolvedHull([[.921,-.286],[.922,-.278],[.92,-.263]],titanium,80)
 revolvedHull([[.856,-.246],[.884,-.233],[.889,-.222],[.89,-.176],[.881,-.167],
  [.855,-.161]],yellow,80)
 for(let i=0;i<40;i++){
  const a=turn*(i+.5)/40,x=cos(a)*.875,y=sin(a)*.875+.016
  axle(x,y,-.34,-.347,.018,graphite,10)
  axle(x,y,-.346,-.356,.013,steel,6)
 }

 // Yellow syntactic-foam fairing, dark keel panels and flush access seams.
 const stations=[[.86,-.194],[.865,-.163],[.854,-.044],[.835,.087],[.806,.216],
  [.781,.302],[.75,.388],[.718,.466],[.684,.532],[.648,.596],[.604,.664],
  [.551,.729],[.498,.786],[.449,.842],[.411,.896],[.381,.946],[.348,1.032],
  [.312,1.096],[.276,1.14],[.232,1.166],[.186,1.18]]
 revolvedHull(stations,yellow,60,-.58,PI+1.16)
 revolvedHull(stations,graphite,28,PI+.58,PI-1.16)
 for(const i of [3,7,11,16]){
  const [r,z]=stations[i],[prev,from]=stations[i-1],[next,to]=stations[i+1]
  const slope=(next-prev)/(to-from)
  const seam=[[r-.007*slope+.001,z-.007],[r+.002,z],[r+.007*slope+.001,z+.007]]
  revolvedHull(seam,i===11?graphite:ochre,58,-.58,PI+1.16)
  revolvedHull(seam,seal,26,PI+.58,PI-1.16)
 }
 for(const s of sides){
  const start=s===1?-.56:PI+.53
  revolvedHull(stations.map(([r,z])=>[r+.003,z]),shell,3,start,.032)
  // A pair of narrow inspection openings on either side of the aft fairing.
  for(let i=0;i<4;i++){
   const y=.24+i*.05,rad=.59,x=s*Math.sqrt(rad*rad-y*y)
   const vent=panel([x,y+.016,.682],[.172,.028,.023],.013,graphite)
   vent.quaternion.setFromUnitVectors(along,new V(x/rad,y/rad,1.37).normalize())
  }
 }
 // Battery enclosure's stepped end cover, insulated feedthroughs and dog bolts.
 axle(0,.016,1.144,1.188,.249,blue,48,.22)
 axle(0,.016,1.187,1.204,.209,steel,48)
 axle(0,.016,1.203,1.225,.188,graphite,48,.166)
 axle(0,.016,1.224,1.242,.12,yellow,40,.111)
 for(let i=0;i<12;i++){
  const a=turn*i/12
  axle(.197*sin(a),.016+.197*cos(a),1.203,1.215,.012,titanium,6)
 }
 for(const s of sides){
  axle(s*.05,.016,1.238,1.255,.028,bronze,8)
  axle(s*.05,.016,1.254,1.27,.023,seal,12)
  pipe([[s*.05,.016,1.265],[s*.09,.012,1.319],[s*.31,.08,1.237],[s*.45,.077,1.085]],.013,dark)
 }

 // Pressure bulkhead interior, removable ribs and seating.
 revolvedHull([[.001,.29],[.245,.258],[.405,.215],[.538,.148],[.655,.06],
  [.748,-.08],[.794,-.246],[.808,-.317]],liner,64)
 for(const [r,z] of [[.544,.13],[.76,-.144],[.791,-.291]])ring([0,.016,z],r,.02,bone,56)
 for(const s of sides){
  for(const a of [-.86,.03,.92]){
   pipe([[.797,-.308],[.741,-.083],[.642,.06],[.531,.14]].map(
    ([r,z])=>[s*r*cos(a),.016+r*sin(a),z]),.012,bone,10,6)
  }
  // Cabin lamps above the shoulder line.
  panel([s*.393,.554,-.005],[.21,.045,.052],.021,graphite,0,0,-s*.67)
  panel([s*.393,.554,-.032],[.166,.024,.012],.011,led,0,0,-s*.67)
  // Recirculation louvres and gauges in the recesses behind the shoulders.
  const first=group.children.length
  panel([0,0,0],[.165,.241,.054],.022,bone)
  panel([0,.045,-.029],[.128,.103,.016],.016,dark)
  for(let i=0;i<5;i++)block([0,.007+.019*i,-.041],[.114,.008,.012],blue,.32)
  axle(-.018,-.063,-.027,-.039,.041,graphite,20)
  axle(-.018,-.063,-.039,-.042,.034,shell,20)
  axle(-.018,-.063,-.042,-.045,.005,seal,10)
  rod([-.018,-.063,-.045],[-.032,-.04,-.045],.0028,vermilion,6)
  for(let j=0;j<3;j++)axle(.048,-.042-.022*j,-.028,-.034,.007,j===0?aqua:blue,8)
  const q=new T.Quaternion().setFromEuler(new T.Euler(-.31,.71*s,-s*.23))
  for(let i=first;i<group.children.length;i++){
   const part=group.children[i]
   part.position.applyQuaternion(q).add(new V(s*.574,.273,.053))
   part.quaternion.premultiply(q)
  }
  pipe([[s*.595,.163,.063],[s*.64,.102,-.017],[s*.608,-.18,-.058],
   [s*.457,-.306,-.152],[s*.376,-.272,-.401]],.016,blue)
  pipe([[s*.563,.16,.073],[s*.607,.094,-.037],[s*.581,-.178,-.072],
   [s*.431,-.287,-.19],[s*.352,-.246,-.387]],.009,ochre)
 }
 panel([0,-.59,-.259],[.78,.099,.608],.046,blue)
 panel([0,-.425,-.376],[.39,.283,.331],.06,graphite)
 panel([0,-.322,-.452],[.469,.107,.431],.045,upholstery)
 panel([0,.052,-.122],[.506,.703,.118],.058,graphite,.075)
 for(let i=0;i<4;i++)panel([0,-.177+i*.152,-.145-i*.026],[.452,.148,.079],.039,upholstery,-.161)
 panel([0,.478,-.222],[.267,.245,.137],.059,upholstery,-.06)
 for(const s of sides){
  rod([s*.076,.302,-.123],[s*.076,.444,-.206],.012,titanium)
  rod([s*.159,-.387,-.317],[s*.159,-.209,-.116],.036,blue)
  rod([s*.364,-.272,-.542],[s*.184,-.394,-.396],.038,blue)
  rod([s*.333,-.583,-.304],[s*.354,-.653,-.077],.033,steel)
  panel([s*.213,.195,-.184],[.073,.441,.105],.034,upholstery,.075,-s*.32)
  panel([s*.158,.322,-.205],[.082,.036,.017],.015,titanium,.075)
  panel([s*.158,.322,-.214],[.063,.021,.008],.008,dark,.075)
 }

 // Foot plates and side consoles are separate from the clear central sight line.
 for(const s of sides){
  const x=s*.173
  rod([x,-.502,-.295],[x,-.633,-.828],.031,blue)
  panel([x,-.616,-.878],[.196,.302,.031],.026,blue,PI/2)
  for(let i=-2;i<=2;i++)block([x,-.599,-.878+i*.052],[.158,.005,.017],seal)
  const u=s*.394
  panel([u,-.199,-.548],[.177,.252,.429],.033,graphite)
  panel([u,-.063,-.535],[.169,.051,.343],.022,blue)
  post(u,-.608,-.04,-.029,.049,dark,20,.044)
  post(u,-.608,-.029,-.013,.039,titanium,16)
  post(u,-.608,-.013,-.007,.035,s>0?vermilion:yellow,16)
  block([u,-.005,-.591],[.005,.005,.027],dark)
  for(let i=0;i<3;i++){
   post(u+s*.046,-.524+.043*i,-.04,-.018,.012,steel,10)
   post(u+s*.046,-.524+.043*i,-.018,-.013,.009,i===0?amber:dark,8)
  }
  rod([u,-.286,-.647],[s*.467,-.026,-.814],.03,titanium)
  // Tilt each display towards the pilot. Its local +Z points up and aft.
  const display=panel([s*.478,-.026,-.86],[.303,.208,.056],.024,graphite,-.55,-s*.55)
  function instrument(x,y,z,w,h,material){
   const position=new V(x,y,z).applyQuaternion(display.quaternion).add(display.position)
   const part=block(position.toArray(),[w,h,.003],material)
   part.quaternion.copy(display.quaternion)
  }
  instrument(0,.015,.029,.26,.135,screen)
  for(let j=0;j<5;j++){
   instrument(-.08,.059-j*.019,.031,.058+j*.01,.005,j===3?amber:aqua)
   instrument(.03+j*.019,-.037+.009*j,.031,.011,.021+.018*j,aqua)
   instrument(-.106+j*.051,-.074,.03,.022,.012,j===1?amber:titanium)
  }
  instrument(0,0,-.029,.201,.083,seal)
  for(let j=0;j<6;j++)instrument(-.072+j*.029,0,-.032,.011,.06,blue)
 }

 // Four ducted thrusters. The screws use pitched, cambered sections swept
 // backwards at the tip. The port and starboard screws have opposite pitch.
 function screwBlade(a,hand){
  const points=[],faces=[],segments=8
  const sections=[
   // radius, angular sweep, half-chord, thickness, pitch
   [.175,0,.082,.034,.98],[.25,.02,.123,.033,.86],[.4,.08,.167,.031,.67],
   [.554,.16,.18,.028,.51],[.685,.235,.166,.024,.43],[.748,.315,.132,.018,.38],
   [.774,.397,.076,.012,.32],[.78,.425,.012,.004,.28]
  ]
  for(const [r,sweep,c,t,p] of sections){
   const ang=a+hand*sweep
   for(let i=0;i<segments;i++){
    const b=turn*i/segments,y=c*cos(b),z=t*sin(b)+.12*c*sin(b)**2
    const u=y*cos(p)-hand*z*sin(p),v=hand*y*sin(p)+z*cos(p)
    const k=points.length/3,j=i===segments-1?k-i:k+1
    points.push(r*cos(ang)-u*sin(ang),r*sin(ang)+u*cos(ang),v)
    if(k>=segments)faces.push(k-segments,j-segments,k,k,j-segments,j)
   }
  }
  for(let i=1;i<segments-1;i++)faces.push(56,56+i,57+i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(faces);g.computeVertexNormals()
  return g
 }
 function thruster(p,r,vertical,hand){
  // Build the nozzle in its own frame, then rotate heave pods away from +Z.
  const start=group.children.length,n=vertical?30:40
  const cowl=(profile,m)=>turnShell([0,0,0],profile,m,n)
  cowl([[.804,-.53],[.84,-.654],[.903,-.687],[.955,-.671],[.99,-.609],
    [1,-.524],[.983,-.375],[.974,-.34]],vertical?yellow:shell)
  cowl([[.973,-.35],[.958,-.314],[.959,-.281],[.973,-.256],[.96,.286],
    [.943,.316],[.943,.427],[.919,.521],[.869,.563],[.818,.56],[.804,.534]],graphite)
  cowl([[.959,-.288],[.972,-.26],[.971,-.186]],vertical?steel:yellow)
  cowl([[.945,.313],[.948,.374],[.945,.423]],titanium)
  cowl([[.805,.535],[.787,.427],[.79,.144],[.795,-.256],[.805,-.536]],seal)
  cowl([[.804,.534],[.806,.551],[.845,.565],[.881,.552]],steel)
  for(let i=0;i<4;i++){
   const a=i*PI/2+PI/4
   const part=block([.487*cos(a),.487*sin(a),-.377],[.675,.048,.237],blue,0,0,a)
   part.rotateX(.245)
  }
  axle(0,0,-.628,.086,.224,graphite,20)
  axle(0,0,.085,.183,.227,steel,20,.173)
  axle(0,0,.182,.327,.173,blue,20,.098)
  axle(0,0,.327,.369,.098,bronze,8,.064)
  axle(0,0,-.715,-.624,.097,blue,20,.226)
  for(let i=0;i<5;i++)mesh(screwBlade(turn*i/5,hand),vertical?titanium:bronze,[0,0,0])
  // Thin anti-fouling grille over the exhaust side.
  for(let i=0;i<6;i++){
   const a=i*turn/6
   rod([.14*cos(a),.14*sin(a),.537],[.79*cos(a),.79*sin(a),.38],.019,titanium,6)
  }
  ring([0,0,.537],.142,.023,steel,16,false,6)
  const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),vertical?-PI/2:0)
  for(let i=start;i<group.children.length;i++){
   const part=group.children[i]
   part.position.multiplyScalar(r).applyQuaternion(q).add(new V(...p))
   part.quaternion.premultiply(q)
   part.scale.multiplyScalar(r)
  }
 }
 for(const s of sides){
  thruster([s*.739,.043,1.235],.339,false,s)
  thruster([s*.889,-.277,.544],.197,true,s)
  panel([s*.568,.041,.914],[.443,.15,.369],.063,graphite,0,-s*.36)
  panel([s*.56,.113,.89],[.378,.049,.185],.024,yellow,0,-s*.36)
  panel([s*.708,-.286,.524],[.33,.114,.184],.041,blue)
  // External power conduit with orange compression collars.
  pipe([[s*.516,.226,.733],[s*.661,.226,.888],[s*.74,.159,.968],[s*.741,.093,1.05]],.018,seal)
  rod([s*.602,.229,.815],[s*.634,.228,.851],.024,vermilion)
  pipe([[s*.727,-.288,.164],[s*.889,-.262,.241],[s*.896,-.26,.366]],.015,dark)
  axle(s*.893,-.26,.312,.365,.023,bronze,10)
 }

 // Skid chassis. Bent runners with replaceable rubber shoes and cross ties.
 for(const s of sides){
  const x=s*.599
  pipe([[x,-.808,-1.267],[x,-.955,-1.172],[x,-1.004,-1.05],[x,-1.009,-.868],
   [x,-1.009,.875],[x,-1.002,1.064],[x,-.958,1.161],[x,-.83,1.26]],.042,shell,60,12)
  for(const end of sides){
   const z=end<0?-1.259:1.252
   oval([x,-.837,z],.048,.051,.051,blue,12)
  }
  for(const z of [-.725,.742])panel([x,-1.043,z],[.102,.067,.676],.028,seal)
  for(const z of [-.98,-.5,.534,1.017])axle(x,-1.009,z-.037,z+.037,.047,titanium,12)
  // Lower ballast bottles clamped between the end frames.
  const bx=s*.651,y=-.803
  axle(bx,y,-.692,.715,.134,shell,24)
  for(const end of [-.692,.715])oval([bx,y,end],.134,.134,.112,shell,16)
  for(const z of [-.586,-.51,.526,.602])axle(bx,y,z-.021,z+.021,.14,graphite,20)
  for(const z of [-.39,.408])axle(bx,y,z-.012,z+.012,.136,yellow,20)
  axle(bx,y,.821,.864,.049,titanium,12)
  axle(bx,y,.863,.89,.027,bronze,8)
  pipe([[bx,y,.881],[x,-.737,.968],[x,-.58,.924],[s*.376,-.353,.675]],.012,dark)
  for(const end of sides){
   panel([x,-.911,end*.546],[.133,.171,.131],.026,blue)
   if(end<0){
    rod([bx,y,-.544],[s*.572,-.654,-.213],.063,graphite)
    rod([s*.634,-.771,-.473],[s*.595,-.698,-.31],.077,yellow)
   }else{
    rod([bx,y,.544],[s*.409,-.365,.463],.063,graphite)
    rod([s*.497,-.525,.493],[s*.591,-.694,.524],.077,yellow)
   }
   // Splayed uprights brace each end of the frame.
   const a=[x,-.981,end*1.024],b=[s*.786,-.539,end*.643]
   rod(a,b,.036,steel)
   rod(a,[s*.687,-.773,end*.845],.05,blue)
   rod([s*.669,-.816,end*.881],[s*.683,-.782,end*.853],.054,yellow)
   if(end>0)rod(b,[s*.829,-.373,.603],.043,titanium)
  }
  pipe([[x,-.838,1.245],[x,-.71,1.245],[s*.659,-.507,1.173],[s*.721,-.248,1.127]],.034,titanium)
  // Guard around each bow lamp. The return goes back to the rim of the dome.
  pipe([[x,-.838,-1.252],[s*.726,-.706,-1.188],[s*.912,-.567,-1.122],
   [s*.992,-.474,-1.054],[s*.995,-.318,-.938],[s*.971,-.239,-.756],
   [s*.921,-.196,-.408],[s*.853,-.185,-.266]],.026,steel,25,10)
  rod([s*.785,-.543,-.684],[s*.775,-.468,-.275],.053,yellow)
  pipe([[bx,y,-.592],[s*.733,-.694,-.74],[s*.796,-.568,-.779],[s*.853,-.462,-.823]],.032,blue)
  panel([s*.839,-.465,-.791],[.146,.114,.168],.044,titanium)
 }
 for(const z of [-.544,.546])rod([-.598,-.952,z],[.598,-.952,z],.042,graphite)
 panel([0,-.769,.316],[.841,.24,1.143],.089,graphite)
 panel([0,-.902,.172],[.632,.039,.95],.018,ochre)
 for(const x of [-.272,0,.272])panel([x,-.925,.174],[.077,.03,.844],.014,blue)
 for(const s of sides){
  panel([s*.184,-.768,.885],[.312,.154,.024],.017,blue)
  panel([s*.184,-.768,.898],[.273,.117,.014],.012,dark)
  for(let i=0;i<9;i++)block([s*(.071+.028*i),-.768,.908],[.01,.104,.013],titanium,0,.33*s)
  for(const f of sides)axle(s*.329,-.768+f*.056,.896,.905,.009,steel,6)
 }
 // Forward-looking acoustic instrument in the keel.
 panel([0,-.958,-.734],[.375,.104,.566],.047,graphite)
 axle(0,-.927,-.991,-1.061,.084,steel,28)
 axle(0,-.927,-1.058,-1.095,.089,blue,28,.076)
 oval([0,-.927,-1.095],.072,.072,.037,dark,24)

 // Paired work lights. Each can has milled cooling ribs and seven lens cups.
 for(const s of sides){
  const x=s*.859,y=-.465
  axle(x,y,-.809,-.913,.079,blue,28,.102)
  for(let i=0;i<4;i++){
   const z=-.859-i*.018
   axle(x,y,z,z-.009,.102,graphite,24)
  }
  axle(x,y,-.92,-.982,.11,yellow,32)
  axle(x,y,-.978,-1.004,.108,steel,32,.103)
  axle(x,y,-1.004,-1.009,.093,seal,32)
  for(let i=0;i<7;i++){
   const a=turn*i/6,r=i===6?0:.056,u=x+r*cos(a),v=y+r*sin(a)
   axle(u,v,-1.009,-1.014,.026,titanium,12)
   axle(u,v,-1.014,-1.018,.021,led,12)
  }
  ring([x,y,-1.009],.09,.004,led,32,false,6)
  pipe([[x,y,-.818],[s*.934,-.422,-.791],[s*.927,-.335,-.618],[s*.82,-.318,-.26]],.014,dark)
 }

 // Dogged top hatch, brushed-metal hinge, red handwheel and grab rails.
 const hatch=.099
 post(0,hatch,.659,.864,.347,graphite,48,.315)
 post(0,hatch,.863,.887,.329,titanium,48)
 post(0,hatch,.887,.903,.306,seal,48)
 post(0,hatch,.902,.925,.303,shell,48,.288)
 post(0,hatch,.924,.942,.246,yellow,48,.232)
 post(0,hatch,.94,.966,.082,blue)
 post(0,hatch,.965,.998,.034,steel,8)
 for(let i=0;i<12;i++){
  const a=turn*i/12
  post(.269*cos(a),hatch+.269*sin(a),.922,.936,.013,steel,6)
  if(i%2===0)rod([0,.987,hatch],[.155*cos(a),.987,hatch+.155*sin(a)],.009,vermilion,8)
 }
 ring([0,.987,hatch],.155,.012,vermilion,32,true)
 for(const s of sides){
  panel([s*.09,.876,hatch+.3],[.069,.135,.077],.017,blue)
  rod([s*.048,.929,hatch+.294],[s*.135,.929,hatch+.294],.028,steel)
  const x=s*.389
  pipe([[x,.703,-.077],[x,.853,-.073],[x,.89,-.033],[x,.89,.233],[x,.858,.273],[x,.65,.281]],.015,steel)
  post(x,-.075,.747,.781,.027,graphite,12)
  post(x,.276,.68,.721,.027,graphite,12)
 }
 // Crosswise lifting eye tied to the upper frame. Two cheeks and a visible pin.
 panel([0,.743,.541],[.328,.086,.183],.038,blue,-.44)
 for(const z of [.515,.567])panel([0,.795,z],[.253,.123,.031],.015,ochre)
 axle(0,.817,.477,.605,.047,titanium,16)
 axle(0,.817,.602,.624,.036,steel,6)
 pipe([[-.086,.811,.541],[-.108,.947,.541],[-.09,1.03,.541],[-.046,1.073,.541],
  [0,1.083,.541],[.046,1.073,.541],[.09,1.03,.541],[.108,.947,.541],[.086,.811,.541]],.028,vermilion,28,12)
 for(const s of sides){
  axle(s*.086,.817,.488,.6,.029,steel,12)
  axle(s*.086,.817,.599,.616,.025,bronze,6)
  // Marker lamps in low-profile housings, visible from the sides and astern.
  panel([s*.69,.424,.13],[.071,.087,.192],.031,graphite,0,0,s*.437)
  panel([s*.723,.439,.13],[.031,.037,.118],.014,s>0?aqua:red,0,0,s*.437)
 }
 // Emergency locator with amber lens, whip and separate hydrophone head.
 post(0,.875,.413,.584,.113,blue,24,.094)
 post(0,.875,.583,.693,.084,shell)
 post(0,.875,.681,.708,.088,graphite)
 post(0,.875,.704,.78,.076,amber,24,.068)
 post(0,.875,.78,.797,.073,graphite)
 post(0,.875,.796,.887,.038,steel,14,.021)
 post(0,.875,.885,1.103,.009,seal,10,.005)
 oval([0,1.103,.875],.01,.014,.01,seal,10)
 post(0,1.115,.271,.376,.082,titanium)
 post(0,1.115,.36,.451,.099,dark)
 oval([0,.445,1.115],.099,.053,.099,dark,20)
 for(const s of sides){
  // White rollover hoop doubles as a handling rail above the prop guards.
  pipe([[s*.33,.483,.682],[s*.401,.486,.837],[s*.493,.455,1.036],
   [s*.618,.441,1.178],[s*.738,.434,1.195],[s*.806,.396,1.193],[s*.816,.351,1.171]],.023,shell,22)
  post(s*.813,1.173,.354,.389,.038,blue,12)
 }

 // Enamel lettering follows the hull curvature. Local u runs horizontally
 // as viewed from outside each side of the pressure shell.
 function paint(s,z,y,w,h,m,tilt=0){
  const j=stations.findIndex(([,at])=>at>=z)
  const [a,z0]=stations[j-1],[b,z1]=stations[j]
  const r=a+(z-z0)*(b-a)/(z1-z0),x=s*Math.sqrt(r*r-(y-.016)**2)
  const normal=new V(x/r,(y-.016)/r,(a-b)/(z1-z0)).normalize()
  const right=new V().crossVectors(up,normal).normalize()
  const model=block([x+s*.003,y,z],[w,h,.005],m)
  model.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,new V().crossVectors(normal,right),normal))
  model.rotateZ(tilt)
 }
 for(const s of sides){
  // L U N D E
  const strike=(u,v,w,h,tilt=0)=>paint(s,.182-s*.01*u,.213+.01*v,.01*w,.01*h,graphite,tilt)
  for(const u of [-17,-10,-5,-2,3,6,14])strike(u,0,1.42,8.4)
  for(const u of [-14.5,-7.5,16.5])strike(u,-3.5,6.38,1.4)
  strike(16.5,3.5,6.4,1.4);strike(16.2,0,5.55,1.4)
  strike(.5,0,1.44,9.35,.601)
  strike(11.1,0,1.42,5.45)
  for(const f of sides){
   strike(7.82,f*3.5,4.92,1.42)
   strike(10.5,f*2.9,2.54,1.38,-f*.72)
  }
 }

 return {group,seat}
}
