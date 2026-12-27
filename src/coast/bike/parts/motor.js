// V4, cast twin spars and rearsets. Points are [right, up, forward] in metres.
export function motor({T,batch,paint}){
 const m=batch('metal'),dry=batch('matte')
 const {alloy,red,iron,rubber,black,carbon}=paint
 const cast=0x50545b,edge=0x909599,shadow=0x22272b,magnesium=0xaf8254,lip=0xd7b381
 const {cos,sin,PI}=Math
 const sides=[-1,1]

 // The exhaust primaries and coolant hoses need smooth bends even at the collector.
 function pipe(path,r,c,material=m,segments=12){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,f])=>new T.Vector3(x,y,-f)))
  material.add(new T.TubeGeometry(curve,segments,r,8,false),c)
 }
 const cylinder=(x,end,y,f,r,c,n=12,outer=r)=>m.rod([x,y,f],[end,y,f],r,c,outer,n)
 function bolt(s,x,y,f,r){
  cylinder(s*(x-.002),s*(x+.003),y,f,r,alloy,6)
  cylinder(s*(x+.002),s*(x+.004),y,f,r*.46,shadow,6)
 }

 // Narrow gearbox between the final drive and clutch, with a deeper oil sump.
 m.box([0,.398,-.037],.204,.205,.216,shadow)
 cylinder(-.156,.162,.404,.033,.119,cast,24)
 m.box([0,.292,.025],.207,.072,.195,iron)
 m.box([0,.266,.024],.222,.011,.21,edge)
 m.box([0,.233,.022],.18,.063,.18,shadow)
 for(const angle of [.43,-.875]){
  const point=(d,k=0)=>[0,.42+d*cos(angle)+k*sin(angle),.016-d*sin(angle)+k*cos(angle)]
  m.box(point(.127),.238,.162,.134,cast,angle)
  m.box(point(.198),.271,.042,.157,iron,angle)
  m.box(point(.216),.274,.008,.163,edge,angle)
  dry.box(point(.237),.262,.036,.156,black,angle)
  for(const offset of [-.046,.046]){
   const [,y,f]=point(.231,offset)
   cylinder(-.134,.134,y,f,.036,iron,14)
  }
  for(const d of [.115,.143,.171])m.box(point(d),.247,.006,.143,edge,angle)
 }

 // Inclined cooler with fine horizontal vanes, two collectors and protective stays.
 const cooler=t=>[0,.42+.24*t,.317+.06*t]
 dry.box(cooler(.5),.328,.247,.029,rubber,-.245)
 for(let i=1;i<31;i++){
  const [,y,f]=cooler(i/31)
  m.box([0,y-.004,f+.016],.325,.0025,.004,cast,-.245)
 }
 for(const s of sides){
  m.box([s*.171,.54,.347],.022,.253,.04,iron,-.245)
  m.rod([s*.073,.419,.338],[s*.073,.658,.398],.004,shadow,.004,6)
  const h=s===1?.094:-.094
  pipe([[s*.17,.54+h,.338+h*.25],[s*.18,.516+h,.265],[s*.154,.488+h,.17],[s*.117,.503+h,.136]],.014,rubber,dry)
  m.rod([s*.173,.531+h,.314+h*.24],[s*.175,.529+h,.303+h*.24],.016,alloy)
  // Front and rear banks pass either side of the sump before the 4-1 collector.
  const x=s*.058
  pipe([[x,.54,.193],[x,.486,.24],[x,.338,.262],[x,.246,.25],[.09+x*.56,.207,.214],[.104,.203,.187]],.021,0xb5936b)
  pipe([[x,.593,-.107],[x,.552,-.186],[x,.316,-.216],[x,.216,-.145],[x,.184,.053],[.088+x*.55,.19,.148],[.104,.203,.187]],.019,0x876e57,m,18)
 }
 m.rod([.103,.202,.213],[.104,.203,.17],.045,0xb59c7a,.037,16)

 // Tapered castings, specified by outside x and the two ends of each cross section.
 // A small bevel on each edge picks up light along the length of the frame.
 function casting(s,profile,depth,bevel,color){
  const rows=profile.map(([x,y0,f0,y1,f1])=>{
   const t=bevel/Math.hypot(y1-y0,f1-f0)
   const p=(d,k)=>[s*(x-d),y0+(y1-y0)*k,f0+(f1-f0)*k]
   return [p(depth,0),p(bevel,0),p(0,t),p(0,1-t),p(bevel,1),p(depth,1)]
  })
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   for(let j=0;j<6;j++){
    const k=(j+1)%6
    m.quad(a[j],a[k],b[k],b[j],j===3?edge:color)
   }
  }
  for(const a of [rows[0],rows.at(-1)]){
   m.quad(a[0],a[1],a[4],a[5],color)
   m.quad(a[1],a[2],a[3],a[4],color)
  }
 }
 m.rod([0,.747,.399],[0,.891,.34],.059,iron,.05,16)
 for(const s of sides){
  casting(s,[
   [.147,.396,-.128,.423,-.196],[.148,.474,-.083,.535,-.157],
   [.158,.546,-.034,.603,-.118],[.169,.607,.056,.691,-.024],
   [.17,.686,.211,.774,.133],[.124,.741,.343,.831,.292],
   [.055,.747,.409,.865,.368]
  ],.052,.011,cast)
  // Recessed engine mount ears and a shallow strengthening rib.
  m.rod([s*.136,.539,-.066],[s*.155,.646,.186],.026,iron,.038,10)
  m.rod([s*.17,.621,.017],[s*.171,.712,.166],.005,edge,.009,6)
  for(const [x,y,f] of [[.16,.55,-.075],[.17,.691,.106]]){
   cylinder(s*(x-.015),s*(x+.004),y,f,.023,shadow,16)
   bolt(s,x+.004,y,f,.012)
  }
  // Different diameters for the clutch and the generator. The recessed centre
  // is surrounded by two machined lips and a dark gasket line.
  const clutch=s===1
  const y=clutch?.394:.397,f=clutch?-.014:.005,r=clutch?.098:.092
  // Overlap the capped discs in depth so no inner cap shares a visible plane.
  const layer=(start,end,r0,r1,c,n=32)=>cylinder(s*(start-.0015),s*end,y,f,r*r0,c,n,r*r1)
  layer(.098,.171,1.1,1.1,shadow)
  layer(.171,.18,1.075,1.075,edge)
  layer(.18,.198,1,.905,magnesium)
  layer(.198,.201,.905,.898,lip)
  layer(.201,.202,.857,.857,shadow)
  layer(.202,.207,.799,.747,magnesium)
  layer(.207,.21,.673,.63,0x896340)
  layer(.21,.211,.55,.55,shadow)
  // Inlaid V on the clutch cover and inspection plug on the generator.
  if(clutch){
   for(const k of sides){
    const p=(u,v)=>[s*.2115,y+v,f+k*u]
    m.quad(p(0,-.026),p(0,-.006),p(.015,.018),p(.029,.018),k===1?red:lip)
   }
  }else{
   layer(.211,.214,.319,.275,lip,16)
   layer(.214,.215,.185,.185,black,6)
   // Radial stiffeners cast into the generator housing.
   for(let i=0;i<6;i++){
    const a=i*PI/3
    const point=(x,t)=>[s*x,y+t*r*cos(a),f+t*r*sin(a)]
    m.rod(point(.21,.31),point(.207,.74),.0045,magnesium,.003,5)
   }
  }
  for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4,b=y+r*cos(a),d=f+r*sin(a)
   cylinder(s*.166,s*.192,b,d,.012,magnesium,10,.01)
   bolt(s,.192,b,d,.006)
  }

  // Triangulated rearset with a slim heel guard, knurled peg and toe control.
  const p=[s*.163,.279,-.246]
  casting(s,[[.15,.35,-.175,.387,-.226],[.151,.373,-.147,.41,-.202],[.147,.411,-.133,.43,-.174]],.013,.004,cast)
  for(const [h,l] of [[.366,-.162],[.389,-.21]]){
   m.rod([s*.143,h,l],p,.014,edge,.011,7)
   bolt(s,.151,h,l,.007)
  }
  casting(s,[[.161,.278,-.256,.292,-.23],[.16,.304,-.296,.323,-.235],[.153,.39,-.331,.373,-.243],[.15,.414,-.308,.407,-.27]],.009,.003,carbon)
  cylinder(s*.153,s*.249,.279,-.246,.013,alloy,10)
  for(let i=0;i<7;i++)cylinder(s*(.174+i*.01),s*(.18+i*.01),.279,-.246,.015,cast,8)
  m.rod([s*.171,.279,-.246],[s*.194,.25,-.104],.009,edge,.006,7)
  cylinder(s*.19,s*.229,.25,-.104,.009,rubber,8)
 }
 // A partial cover over the left drive sprocket leaves the chain line visible.
 casting(-1,[[.15,.35,-.11,.374,-.14],[.151,.354,-.052,.433,-.142],[.151,.391,-.046,.456,-.103]],.014,.005,iron)
 bolt(-1,.151,.396,-.118,.009)
}
