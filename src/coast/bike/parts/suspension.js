// [right, up, forward] in metres. The brake carriers stay with the fork
// and swingarm, while the discs and rear sprocket turn with the wheels.
const {cos,sin,PI,atan2,acos,hypot}=Math
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const sides=[-1,1],steel=0x849199,titanium=0x65717b,dark=0x313840

// Pressings and castings, specified by the outline on the outboard face.
function plate(m,x,yf,t,color,edge=color){
 const face=yf.map(([y,f])=>[x,y,f]),back=yf.map(([y,f])=>[x-Math.sign(x)*t,y,f])
 for(let i=0;i<face.length;i++){
  const j=(i+1)%face.length
  m.quad(face[i],face[j],back[j],back[i],edge)
  if(i>0&&j){
   m.tri(face[0],face[i],face[j],color)
   m.tri(back[0],back[i],back[j],edge)
  }
 }
}

function bolt(m,[x,y,f],r,c=0xc0c9ce){
 const d=Math.sign(x)*r
 m.rod([x-d*.32,y,f],[x+d*.35,y,f],r,c,r,8)
 m.rod([x+d*.35,y,f],[x+d*.41,y,f],r*.48,0x202630,r*.48,6)
}

function hose({T,batch,paint},points){
 const path=new T.CatmullRomCurve3(points.map(([x,y,f])=>new T.Vector3(x,y,-f)))
 batch('matte').add(new T.TubeGeometry(path,18,.0047,6,false),paint.rubber)
}

// Radial brake calipers. Each jaw straddles the disc, leaving the swept
// area open between the pads. Small bridges join them outside the rotor.
function caliper(kit,s,front){
 const {batch,paint:{bronze,gold,iron,alloy,scarlet,red,white}}=kit,m=batch('metal')
 const a=front?-1.2:2.18,k=front?1:.8,f=front?.718:-.718
 const r=front?.155:.114,x=front?.067:.087
 const body=front?red:titanium,rib=front?scarlet:dark
 const yz=(u,v)=>[.312+(r+k*v)*cos(a)-k*u*sin(a),f+(r+k*v)*sin(a)+k*u*cos(a)]
 const p=(dx,u,v)=>[s*(x+k*dx),...yz(u,v)]
 const outline=[[-.059,-.016],[-.05,-.038],[.05,-.038],[.059,-.016],[.057,.01],[.038,.022],[-.038,.022],[-.057,.01]]
 const pad=[yz(-.043,-.029),yz(.043,-.029),yz(.043,.001),yz(-.043,.001)]
 for(const dx of [-.006,.037])plate(m,p(dx,0,0)[0],outline.map(q=>yz(...q)),k*.031,body,rib)
 for(const sign of sides){
  m.rod(p(-.028,sign*.037,.014),p(.032,sign*.037,.014),.009*k,body,.009*k,8)
  m.rod(p(.036,sign*.025,-.011),p(.041,sign*.025,-.011),.022*k,rib,.019*k)
  m.rod(p(.041,sign*.025,-.011),p(.044,sign*.025,-.011),.017*k,body,.014*k)
  bolt(m,p(.037,sign*.048,-.019),.006*k,alloy)
  // The dark pad backing plates sit between the casting and rotor.
  plate(m,p(sign*.005+.0015,0,0)[0],pad,.003*k,dark)
 }
 plate(m,p(.045,0,0)[0],[yz(-.038,-.018),yz(.032,-.018),yz(.038,-.003),yz(-.032,-.003)],k*.007,body,rib)
 // Raised split V on the bridge between the piston housings.
 const mark=(u,v)=>p(.046,u,-.01+v)
 for(const sign of sides)m.quad(mark(sign*.019,.006),mark(sign*.009,.006),
  mark(sign*.001,-.006),mark(sign*.008,-.006),front?white:gold)
 const collar=p(.018,front?.052:-.052,.006),fitting=p(.018,front?.062:-.062,.006)
 m.rod(p(.018,0,.006),collar,.008*k,bronze,.007*k,6)
 m.rod(collar,fitting,.01*k,gold,.01*k,6)
 if(front){
  for(const sign of sides){
   const u=sign*.036
   m.rod([s*.105,.362+u,.703-u*.43],p(.032,u,-.03),.016,iron,.013,8)
   bolt(m,p(.038,u,-.031),.006,alloy)
  }
  hose(kit,[fitting,[s*.122,.473,.568],[s*.134,.6,.557],[s*.139,.681,.528],[s*.123,.816,.459],[s*.114,.96,.431]])
 }else{
  m.rod([.12,.312,-.718],p(.024,.017,-.026),.023,iron,.016)
  m.rod([.125,.352,-.52],p(.018,-.036,-.019),.014,steel,.012)
  hose(kit,[fitting,[.107,.321,-.548],[.155,.411,-.415],[.161,.478,-.258],[.155,.521,-.168]])
 }
}

// Wrap the crown over the tyre, rolling down the sides and narrowing at
// the leading lip. Both fenders leave space for the round tyre shoulder.
function mudguard(kit,front){
 const {batch,paint:{red,scarlet,carbon,white}}=kit
 const skin=batch(front?'gloss':'matte')
 const f=front?.718:-.718
 function p(t,u,lift=0){
  const a=front?-1.066+2.03*t:.2+1.22*t
  const w=front?.082-.013*t**5:.112
  const r=.338-.009*u*u-.027*Math.abs(u)**5+lift
  return [w*u,.312+r*cos(a),f+r*sin(a)]
 }
 const n=front?22:15
 skin.surface(steps(n,t=>steps(12,x=>p(t,2*x-1))),front?red:carbon)
 for(const s of sides){
  skin.surface(steps(n,t=>[p(t,s),p(t,s,-.008)]),front?scarlet:dark)
  if(front){
   const line=t=>s*(.82-.54*t*t)
   skin.surface(steps(n,t=>[p(t,line(t),.002),p(t,line(t)+s*(.096-.07*t),.002)]),white)
   skin.surface(steps(n,t=>[p(t,line(t)+s*(.106-.07*t),.002),p(t,line(t)+s*(.18-.14*t),.002)]),scarlet)
  }
 }
 for(const t of [0,1])skin.surface(steps(12,i=>[p(t,2*i-1),p(t,2*i-1,-.008)]),front?scarlet:dark)
}

export function frontSuspension(kit){
 const {batch,paint:{gold,scarlet,red,carbon,black,iron,alloy,white}}=kit,m=batch('metal')
 const coat=batch('gloss'),trim=batch('matte')
 mudguard(kit,true)
 m.rod([-.133,.312,.718],[.133,.312,.718],.017,iron)
 for(const s of sides){
  const axis=y=>[s*.102,y,.718-(y-.312)*.294/.683]
  // Hard chrome stanchion, dust seal, anodised inverted slider and clamps.
  for(const [y,y2,r,c,r2] of [
   [.301,.387,.032,dark,.026],[.387,.559,.022,0xd5dce2],[.558,.567,.032,black],
   [.567,.584,.033,0xb87820],[.584,.59,.033,0xf7cc78,.031],
   [.59,.726,.031,gold,.03],[.726,.739,.031,black],[.739,.744,.031,0xf7cc78],
   [.744,.772,.03,gold,.029],[.771,.795,.033,0xe5a941],
   [.821,.976,.029,gold],[.792,.825,.038,iron],[.948,.964,.034,dark],
  ])m.rod(axis(y),axis(y2),r,c,r2??r,14)
  m.rod([s*.078,.312,.718],[s*.132,.312,.718],.032,iron,.027,14)
  m.rod([s*.131,.312,.718],[s*.135,.312,.718],.024,0xc79250,.022,14)
  bolt(m,[s*.136,.312,.718],.018)
  for(const y of [.348,.374])bolt(m,[s*.128,y,axis(y)[2]],.005)
  // Carbon inner support and painted aerodynamic fork shroud.
  const profile=[[.393,.703],[.417,.647],[.57,.572],[.617,.558],[.625,.604],[.559,.667],[.425,.713]]
  plate(trim,s*.09,profile,.015,carbon,black)
  plate(coat,s*.137,[[.403,.698],[.439,.65],[.59,.595],[.614,.613],[.54,.675],[.423,.719]],.014,red,scarlet)
  // Scalloped carbon insert, pearl leading edge and three slanted vents.
  plate(trim,s*.139,[[.442,.69],[.54,.63],[.556,.632],[.524,.665],[.466,.689]],.004,carbon,black)
  const skin=(y,f)=>[s*.138,y,f]
  coat.quad(skin(.434,.677),skin(.552,.615),skin(.572,.612),skin(.46,.674),white)
  for(let i=0;i<3;i++){
   const y=.469+i*.021,f=.68-i*.009
   plate(trim,s*.141,[[y,f],[y+.013,f-.013],[y+.021,f-.016],[y+.009,f-.003]],.003,black,titanium)
  }
  for(const [y,f] of [[.424,.69],[.569,.623]]){
   m.rod([s*.078,y,f],[s*.137,y,f],.009,iron)
   bolt(m,[s*.138,y,f],.006)
  }
  caliper(kit,s,true)
  m.rod([s*.102,.808,.505],[s*.021,.792,.397],.024,iron,.03,8)
 }
 m.rod([-.102,.808,.505],[.102,.808,.505],.018,iron)
 m.rod([0,.857,.354],[0,.901,.401],.038,iron,.033,12)
 m.rod([0,.893,.4],[0,.977,.411],.026,steel,.029,14)
}

// Straight common tangents and two arcs around the sprockets. A dark core
// carries the separate side plates and pin heads at the same pitch.
function chain(kit){
 const {batch,paint:{carbon,alloy,bronze}}=kit,m=batch('metal')
 const r=.089,q=.045,x=-.118,y=.312,f=-.718,h=.396,z=-.109
 const a=atan2(z-f,h-y),b=acos((r-q)/hypot(z-f,h-y))
 const lo=a-b,hi=a+b
 const at=(y,f,r,t)=>[y+r*cos(t),f+r*sin(t)]
 const pitch=2*PI*r/36
 const arc=(y,f,r,a,b)=>steps(Math.round(Math.abs(b-a)*r/pitch),t=>at(y,f,r,a+t*(b-a))).slice(0,-1)
 const run=(p,q)=>steps(Math.round(hypot(q[0]-p[0],q[1]-p[1])/pitch),t=>p.map((v,i)=>v*(1-t)+q[i]*t)).slice(0,-1)
 const path=[...run(at(y,f,r,lo),at(h,z,q,lo)),...arc(h,z,q,lo,hi),
  ...run(at(h,z,q,hi),at(y,f,r,hi)),...arc(y,f,r,hi,lo+2*PI)]
 const rows=path.map(([y,f],i)=>{
  const [ny,nf]=path[(i+1)%path.length],a=atan2(nf-f,ny-y)
  const p=(dx,offset)=>[x+dx,y-offset*sin(a),f+offset*cos(a)]
  m.rod(p(-.008,0),p(-.01,0),.0028,alloy,.0025,6)
  return [p(-.009,.006),p(.009,.006),p(.009,-.006),p(-.009,-.006)]
 })
 for(let i=0;i<rows.length;i++){
  const p=rows[i],q=rows[(i+1)%rows.length]
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   m.quad(p[j],q[j],q[k],p[k],j%2?(i%2?bronze:0xb9965a):carbon)
  }
 }
 m.rod([-.123,h,z],[-.113,h,z],q,steel,q,18)
 bolt(m,[-.125,h,z],.021)
 plate(batch('matte'),-.144,[[.411,-.807],[.419,-.826],[.441,-.745],[.482,-.282],[.452,-.288],[.416,-.665]],.042,carbon,dark)
 for(const [y,f] of [[.422,-.697],[.447,-.424]]){
  m.rod([-.138,y,f],[-.144,y-.073,f+.04],.008,dark)
  bolt(m,[-.144,y,f],.005)
 }
}

function monoshock(kit){
 const {T,batch,paint:{gold,iron,alloy,black}}=kit,m=batch('metal')
 const p=t=>[0,.389+.289*t,-.309+.133*t]
 for(const [t,u,r,c] of [[0,1,.014,alloy],[.29,.91,.026,iron],[.16,.23,.047,black],[.806,.858,.046,gold],[.864,.89,.044,iron]]){
  m.rod(p(t),p(u),r,c,r,14)
 }
 const helix=steps(94,t=>{
  const [,y,f]=p(.224+.588*t),a=t*PI*15
  return new T.Vector3(.038*cos(a),y-.0159*sin(a),-f-.0345*sin(a))
 })
 m.add(new T.TubeGeometry(new T.CatmullRomCurve3(helix),94,.0068,6,false),0xf1b530)
 for(const s of sides){
  m.rod([s*.021,.389,-.309],[s*.128,.397,-.249],.019,iron,.027)
  m.rod([s*.021,.678,-.176],[s*.112,.591,-.093],.017,iron,.021)
 }
 for(const t of [0,1]){
  const [,y,f]=p(t)
  m.rod([-.034,y,f],[.034,y,f],.024,iron)
  bolt(m,[.034,y,f],.012)
 }
}

export function rearSuspension(kit){
 const {batch,paint:{carbon,bronze,alloy,iron,black}}=kit,m=batch('metal')
 mudguard(kit,false)
 monoshock(kit)
 chain(kit)
 caliper(kit,1,false)
 m.rod([-.163,.312,-.718],[.163,.312,-.718],.019,iron)
 for(const s of sides){
  // Box section rising towards the pivot, with chamfered outer corners
  // and a recessed forging along the outboard web.
  const stations=[[-.785,.292,.331],[-.77,.277,.347],[-.654,.28,.356],
   [-.534,.292,.392],[-.415,.321,.423],[-.282,.348,.494],[-.199,.37,.486],[-.15,.386,.465]]
  const rail=stations.map(([f,b,t])=>[[.131,b+.006],[.137,b],[.151,b],[.159,b+.008],
   [.159,t-.008],[.151,t],[.137,t],[.131,t-.006]].map(([x,y])=>[s*x,y,f]))
  for(let i=1;i<rail.length;i++)for(let j=0;j<8;j++){
   const a=rail[i-1],b=rail[i],k=(j+1)%8
   m.quad(a[j],b[j],b[k],a[k],[dark,iron,dark,iron,titanium,iron,titanium,iron][j])
  }
  for(const row of [rail[0],rail.at(-1)])for(let i=1;i<7;i++)m.tri(row[0],row[i],row[i+1],iron)
  plate(m,s*.16,[[.309,-.613],[.371,-.298],[.459,-.265],[.405,-.407],[.34,-.61]],.005,dark,black)
  plate(m,s*.161,[[.317,-.584],[.379,-.304],[.396,-.339],[.335,-.558]],.005,titanium)
  plate(m,s*.162,[[.286,-.761],[.286,-.66],[.338,-.66],[.338,-.761]],.006,black)
  plate(m,s*.166,[[.289,-.75],[.289,-.694],[.335,-.694],[.335,-.75]],.004,steel)
  for(let i=0;i<5;i++)m.box([s*.163,.295,-.685+i*.005],.002,i%2?.009:.015,.002,alloy)
  m.rod([s*.147,.312,-.803],[s*.147,.312,-.77],.006,alloy)
  m.rod([s*.147,.312,-.8],[s*.147,.312,-.789],.011,titanium,.011,6)
  bolt(m,[s*.166,.312,-.718],.021,bronze)
  m.rod([s*.13,.426,-.156],[s*.162,.426,-.156],.043,iron,.04,18)
  m.rod([s*.162,.426,-.156],[s*.166,.426,-.156],.031,bronze,.031,18)
  bolt(m,[s*.167,.426,-.156],.024)
  m.rod([s*.143,.387,-.454],[s*.101,.521,-.488],.013,carbon)
 }
}
