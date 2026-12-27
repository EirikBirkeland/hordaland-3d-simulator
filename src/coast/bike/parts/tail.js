// Sections run aft to fore. The outlines describe half a mould, from the
// keel to the crown, in fractions of each station's width and height.
function mould(m,stations,outline,colour){
 const half=outline.slice(1,-1).reverse().map(([x,y])=>[-x,y])
 const section=outline.concat(half)
 const rows=stations.map(([f,base,top,w])=>section.map(([x,y])=>[x*w,base+y*(top-base),f]))
 m.surface(rows,colour,true)
 for(const i of [0,rows.length-1]){
  const [f,base,top]=stations[i],row=rows[i]
  for(let j=0;j<row.length;j++)m.tri([0,(base+top)/2,f],row[j],row[(j+1)%row.length],colour)
 }
}

// The side blades curl over two ducts. Loft the paint, aperture and lip
// from a common outline to keep each vent open right through the shell.
function rearCowl({paint,batch},deck){
 const {red,scarlet,carbon,white,gold,rubber,iron}=paint
 const body=batch('gloss'),trim=batch('matte'),metal=batch('metal')
 for(const s of [-1,1]){
  const rows=deck.map(([f,b,t,w,sill=.67])=>{
   const at=(x,y)=>[s*x*w,b+y*(t-b),f]
   return [at(0,0),at(.49,.02),at(.72,.11),at(.936,.18),
    at(.958,sill-.15),at(.982,sill-.07),at(.99,sill-.045),at(.996,sill-.022),
    at(1,sill),at(1.033,.735),at(1.023,.798),at(.93,.948),
    at(.78,1.038),at(.56,.961),at(0,.94)]
  })
  const skin=(m,c,a,b,part=rows)=>m.surface(part.map(row=>row.slice(a,b+1)),c)
  skin(body,scarlet,0,3)
  skin(body,red,3,4)
  skin(body,white,4,5)
  skin(body,carbon,5,6)
  skin(metal,gold,6,7)
  skin(body,scarlet,7,8)
  skin(body,red,8,9,rows.slice(0,2))
  skin(body,red,8,9,rows.slice(6))
  skin(body,red,9,12)
  skin(body,scarlet,12,13)
  skin(trim,carbon,13,14)
  for(const row of [rows[0],rows.at(-1)]){
   const origin=[0,(row[0][1]+row.at(-1)[1])/2,row[0][2]]
   for(let j=0;j<row.length-1;j++)body.tri(origin,row[j],row[j+1],red)
  }
  const duct=rows.slice(1,7).map(row=>{
   const a=row[8],b=row[9]
   return [a,[a[0]-s*.024,a[1]+.002,a[2]],[b[0]-s*.032,b[1]-.002,b[2]],b]
  })
  skin(body,carbon,0,1,duct)
  skin(trim,rubber,1,2,duct)
  skin(trim,carbon,2,3,duct)
  for(const edge of [duct[0],duct.at(-1)])trim.quad(...edge,rubber)
  // Lean the three vanes forward under the overhanging rail.
  for(let i=1;i<4;i++){
   const slat=(index,t)=>{
    const a=duct[i][index],b=duct[i+1][index]
    const [x,y,f]=a.map((v,j)=>v+(b[j]-v)*t)
    return [[x-s*.025,y,f-.013],[x-s*.003,y,f],[x-s*.003,y,f+.004]]
   }
   const vane=[slat(0,.17),slat(3,.58)]
   skin(trim,carbon,0,1,vane)
   skin(metal,iron,1,2,vane)
  }
 }
}

export function tail(kit){
 const {paint,batch}=kit
 const {red,carbon,iron,alloy,gold}=paint
 const body=batch('gloss'),trim=batch('matte'),metal=batch('metal'),seat=batch('cloth')
 const deck=[
  // Forward position, base, crown, half width, lower edge of the vent.
  [-.892,.907,.992,.128],[-.855,.889,1.002,.145,.677],[-.774,.86,1.003,.163,.48],
  [-.683,.823,.987,.177,.355],[-.61,.796,.961,.178,.38],[-.54,.766,.922,.166,.514],
  [-.478,.739,.858,.154,.68],[-.412,.711,.796,.147],[-.341,.694,.765,.142],
  [-.26,.68,.759,.137],[-.18,.668,.766,.123],[-.087,.683,.79,.115],[.03,.715,.816,.132]
 ]
 rearCowl(kit,deck)
 mould(trim,deck.map(([f,base,top,w])=>[f*.996,base-.022,base+.39*(top-base),w*.927]),
  [[0,0],[.55,.06],[.7,.18],[.96,.65],[1,.96],[.96,1],[0,1]],carbon)
 // The raised central spine stops just short of the split brake lights.
 const spine=[
  [-.881,.973,1.001,.044],[-.84,.968,1.019,.069],[-.735,.948,1.029,.098],
  [-.64,.921,1.022,.11],[-.559,.888,.99,.121],[-.508,.863,.967,.12],
  [-.47,.823,.905,.109],[-.44,.815,.857,.09]
 ]
 mould(body,spine,[[0,0],[.84,.07],[1,.28],[.95,.46],[.81,.82],[.66,.93],[.46,.97],[0,1]],carbon)
 const cushion=[
  [-.52,.866,.94,.09],[-.481,.818,.915,.124],[-.451,.78,.874,.143],
  [-.413,.75,.837,.151],[-.37,.735,.815,.155],[-.32,.73,.805,.155],
  [-.26,.724,.802,.146],[-.18,.73,.805,.131],[-.12,.747,.813,.119],
  [-.065,.76,.838,.103],[-.02,.771,.858,.089]
 ]
 mould(seat,cushion,[[0,0],[.82,.05],[.97,.17],[1,.32],[.99,.53],[.92,.78],
  [.8,.93],[.7,.97],[.43,1],[0,.96]],0x202127)
 for(const s of [-1,1]){
  // The split gold V from the tank badge points back at the tail light.
  const line=spine.slice(0,7).map(([f,b,t,w],i)=>{
   const x=[.002,.01,.026,.033,.033,.025,.004][i]
   return [x,x*1.21,x*1.4].map(u=>[s*u,t+.0013-.03*(t-b)*u/(.46*w),f])
  })
  metal.surface(line.map(row=>row.slice(0,2)),gold)
  body.surface(line.map(row=>row.slice(1)),red)
  // Piping hugs the saddle bolster, independent of the painted rail below it.
  seat.surface(cushion.map(([f,b,t,w])=>[
   [s*(w*.8+.003),b+(t-b)*.93,f],[s*w*.8,b+(t-b)*.93+.0022,f],
   [s*(w*.8-.003),b+(t-b)*.93+.0012,f]
  ]),red)
  // Triangulated subframe and visible machined mounting bosses.
  const pivot=[s*.116,.517,-.129],rail=[s*.1,.69,-.384],end=[s*.081,.821,-.653]
  metal.rod(pivot,rail,.022,iron,.018)
  metal.rod(rail,end,.018,iron,.012)
  metal.rod([s*.121,.647,-.084],rail,.019,iron,.017)
  metal.rod([s*.119,.565,-.204],[s*.119,.667,-.218],.015,iron,.014)
  for(const [x,y,f] of [pivot,rail]){
   metal.rod([x,y,f],[x+s*.027,y,f],.022,iron,.019)
   metal.rod([x+s*.027,y,f],[x+s*.033,y,f],.011,alloy,.01,6)
  }
 }
 plateTidy(kit)
 return brakeLight(kit)
}

function brakeLight({T,batch,paint,lamp}){
 const glass=batch('glass'),rim=batch('matte'),vertices=[]
 for(const s of [-1,1]){
  // Smoked bezel, ruby lens and two hooked running lights, each sweeping
  // up from the centre to follow the tip of the fairing.
  const surround=[[.003,.91],[.091,.935],[.123,.949],[.126,.976],[.106,.988],[.007,.969]]
  const bevel=(scale,f)=>surround.map(([x,y])=>[s*(.06+(x-.06)*scale),.952+(y-.952)*scale,f])
  const border=bevel(1,-.9),lens=bevel(.9,-.902)
  rim.surface([bevel(1,-.881),border,bevel(.93,-.905),bevel(.89,-.899)],paint.carbon,true)
  glass.surface([bevel(.9,-.895),lens],0x65040d,true)
  for(let i=0;i<lens.length;i++)glass.tri([s*.06,.952,-.902],lens[i],lens[(i+1)%lens.length],0x3c0710)
  // One live brake material for the continuous blade and the six upper
  // segments. Use the same winding on both halves when seen from behind.
  function led(a,b,c,d){
   for(const [x,y] of (s>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]))vertices.push(s*x,y,.904)
  }
  const strip=[[.013,.922,.011],[.084,.943,.016],[.105,.951,.016],[.115,.958,.015]]
  for(let i=1;i<strip.length;i++){
   const [x,y,h]=strip[i-1],[u,v,k]=strip[i]
   led([x,y],[u,v],[u,v+k],[x,y+h])
  }
  for(let i=0;i<6;i++){
   const x=.016+.014*i,y=.949+.003*i
   led([x,y],[x+.009,y+.002],[x+.015,y+.013],[x+.006,y+.011])
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.computeVertexNormals()
 return lamp(g,0xad0b11)
}

function plateTidy({batch,paint}){
 const trim=batch('matte'),metal=batch('metal'),glass=batch('glass')
 const {carbon,iron,alloy,white}=paint
 trim.box([0,.863,-.799],.102,.043,.078,carbon,-.32)
 trim.rod([-.134,.841,-.864],[.134,.841,-.864],.009,carbon)
 for(const s of [-1,1]){
  trim.rod([s*.028,.872,-.798],[s*.046,.745,-.926],.014,carbon,.012)
  trim.rod([s*.024,.86,-.823],[s*.039,.787,-.914],.011,iron,.013)
  trim.rod([s*.107,.841,-.864],[s*.135,.841,-.864],.013,iron,.015)
  trim.rod([s*.129,.841,-.864],[s*.192,.852,-.85],.018,carbon,.008)
  glass.rod([s*.135,.841,-.875],[s*.191,.853,-.856],.012,0xff930a,.005)
 }
 // Local plate plane, pitched towards the chase camera. The lettering is
 // modelled in the existing batches so it needs no texture or font request.
 const a=.4,C=Math.cos(a),S=Math.sin(a)
 const at=(x,y,d)=>[x,.724+C*y+S*d,-.951+S*y-C*d]
 trim.box(at(0,0,0),.214,.139,.014,carbon,-a)
 metal.box(at(0,0,.007),.203,.129,.003,alloy,-a)
 trim.box(at(0,0,.009),.198,.124,.002,white,-a)
 trim.box(at(0,.073,0),.077,.024,.028,carbon,-a)
 glass.box(at(0,.068,.014),.063,.009,.006,0xc2d0d9,-a)
 for(const x of [-.056,.056])metal.rod(at(x,.035,.01),at(x,.035,.014),.005,iron,.005,6)
 function stroke(x,y,u,v,w,c=0x121823,d=.012){
  const k=.5*w/Math.hypot(u-x,v-y),dx=(v-y)*k,dy=(x-u)*k
  trim.quad(at(x-dx,y-dy,d),at(x+dx,y+dy,d),at(u+dx,v+dy,d),at(u-dx,v-dy,d),c)
 }
 stroke(-.085,-.062,-.085,.062,.027,0x174a85,.011)
 stroke(-.094,.03,-.076,.03,.014,0xd21e2c)
 stroke(-.088,.023,-.088,.037,.004,white,.013)
 stroke(-.094,.03,-.076,.03,.004,white,.013)
 stroke(-.088,.023,-.088,.037,.002,0x17355d,.014)
 stroke(-.094,.03,-.076,.03,.002,0x17355d,.014)
 const glyph=(x,y,w,h,t,points,c)=>{
  for(let i=1;i<points.length;i++){
   const [l,b]=points[i-1],[r,u]=points[i]
   stroke(x+w*l,y+h*b,x+w*r,y+h*u,t,c)
  }
 }
 glyph(-.092,-.033,.014,.023,.003,[[0,0],[0,1],[1,0],[1,1]],white)
 glyph(-.025,.008,.029,.043,.008,[[0,0],[0,1.09]])
 stroke(-.025,.051,.004,.051,.008)
 stroke(-.025,.029,-.002,.029,.008)
 glyph(.017,.008,.031,.043,.008,[[0,1],[.45,0],[.55,0],[1,1]])
 glyph(-.048,-.048,.03,.042,.008,[[1,1],[.12,1],[0,.91],[0,.53],[.88,.53],[1,.44],[1,.09],[.88,0],[0,0]])
 glyph(-.004,-.048,.03,.042,.008,[[0,1],[1,1],[.29,0]])
 glyph(.04,-.048,.03,.042,.008,[[.18,0],[0,.13],[0,.87],[.18,1],[.82,1],[1,.87],[1,.13],[.82,0],[.18,0]])
}
