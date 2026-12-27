// Fitted around the saddle, clip-ons and rearsets in the riding position.
export function pilot({T,batch,paint},pose={}){
 const leather=batch('cloth'),armor=batch('matte')
 const {red,scarlet,white,carbon,rubber,alloy}=paint
 const graphite=0x30343b,stretch=0x17191f,slate=0x525861,sole=0x101115
 const seam=0x747983,welt=0x0d0e12
 let bend=pose.back

 // Section measurements in mm: centre (right, up, forward), two radii,
 // fabric of the next strip, seam rotation and optional chevron sweep.
 // Compute shared normals first so the fabric changes never facet a sleeve.
 function cut(side,[up,forward],panels,sections,material=leather){
  const steps=panels>=16?2:1,n=panels*steps
  const p=[],faces=[],byColor=new Map()
  const first=sections[0],last=sections.at(-1)
  const flip=side*((last[2]-first[2])*up-(last[1]-first[1])*forward)<0
  function face(a,b,c,color){
   if(!byColor.has(color))byColor.set(color,[])
   if(flip)[b,c]=[c,b]
   faces.push(a,b,c)
   byColor.get(color).push(a,b,c)
  }
  for(const [i,[x,y,f,w,h,dye=graphite,twist=0,sweep=0]] of sections.entries()){
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n+twist
    const c=Math.cos(a),d=h*Math.sin(a),v=sweep*Math.abs(c)
    const right=x+w*c,height=y+up*d-forward*v,reach=f+forward*d+up*v
    const [px,py,pf]=bend?bend(right,height,reach):[right,height,reach]
    p.push(side*px/1000,py/1000,-pf/1000)
    const l=i*n+j,r=i*n+(j+1)%n
    const color=typeof dye==='function'?dye(Math.floor(j/steps)):dye
    if(i<sections.length-1){
     face(l,l+n,r,color)
     face(r,l+n,r+n,color)
    }
    if(j>0&&j<n-1){
     if(!i)face(i*n,l,r,color)
     if(i===sections.length-1)face(i*n,r,l,color)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  // Share each vertex within a fabric. Only seams need duplicate vertices
  // so a colour change stays crisp without a second layer above the suit.
  const normal=g.attributes.normal.array
  for(const [color,subset] of byColor){
   const patch=new T.BufferGeometry(),ids=new Map(),points=[],normals=[]
   for(const v of subset)if(!ids.has(v)){
    ids.set(v,ids.size)
    const j=3*v
    points.push(p[j],p[j+1],p[j+2])
    normals.push(normal[j],normal[j+1],normal[j+2])
   }
   patch.setAttribute('position',new T.Float32BufferAttribute(points,3))
   patch.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   patch.setIndex(subset.map(v=>ids.get(v)))
   material.add(patch,color)
  }
  g.dispose()

  // Tailor trim to the actual triangles, including the bend of the second
  // pose. Coordinates are fractional section, panel around the body, mm lift.
  function point(row,panel,lift){
   const i=Math.min(Math.floor(row),sections.length-2)
   const a=((panel*steps)%n+n)%n,j=Math.floor(a)
   const x=row-i,y=a-j,l=i*n+j,r=i*n+(j+1)%n
   const [u,v,w]=x+y<=1?[l,l+n,r]:[r+n,r,l+n]
   const s=x+y<=1?x:1-x,t=x+y<=1?y:1-y
   function axis(k){
    const at=index=>p[index*3+k]+lift*.001*normal[index*3+k]
    return (1-s-t)*at(u)+s*at(v)+t*at(w)
   }
   return [axis(0),axis(1),-axis(2)]
  }
  // Each row runs between two panel offsets. Hard protectors have a
  // slightly flared skirt that meets the leather around their entire rim.
  return function trim(color,rows,segments=1,edge){
   function grid(base){
    const mesh=rows.map(([row,a,b,lift=2],k)=>{
     if(base){
      if(k===0)row-=.08
      if(k===rows.length-1)row+=.08
      a-=.13
      b+=.13
      lift=.6
     }
     return Array.from({length:segments+1},(_,j)=>point(row,a+(b-a)*j/segments,lift))
    })
    return flip?mesh.reverse():mesh
   }
   const face=grid(false)
   if(edge!==undefined){
    const rim=mesh=>[...mesh.map(r=>r[0]),...mesh.at(-1).slice(1),
     ...mesh.slice(0,-1).reverse().map(r=>r.at(-1)),...mesh[0].slice(1,-1).reverse()]
    armor.surface([rim(face),rim(grid(true))],edge,true)
    armor.surface(face,color)
   }else material.surface(face,color)
  }
 }

 // Seated pelvis, waist, shoulders, padded collar.
 const flank=j=>Math.min(j%12,11-j%12)
 const back=j=>flank(j)<2?stretch:graphite
 const ribs=j=>[stretch,carbon,scarlet,graphite,graphite,graphite][flank(j)]
 const yoke=j=>[stretch,scarlet,red,white,carbon,graphite][flank(j)]
 const shoulder=j=>[scarlet,red,white,white,graphite,graphite][flank(j)]
 const suit=cut(1,[.72,-.694],24,[
  [0,807,-348,75,46,stretch],[0,833,-311,146,92,stretch],
  [0,863,-263,185,122,back],[0,896,-228,179,127,back],
  [0,935,-197,158,119,back],[0,952,-181,154,116,stretch],
  [0,968,-165,153,115,back],[0,1011,-117,162,120,ribs,0,17],
  [0,1060,-69,185,130,yoke,0,33],[0,1119,-13,204,139,yoke,0,21],
  [0,1176,46,221,131,shoulder],[0,1215,81,221,118,yoke],
  [0,1241,103,179,102,stretch],[0,1258,118,113,90,graphite],
  [0,1269,128,102,87,stretch],[0,1274,135,90,76]
 ])
 // Tapered side seams and the piping at the edge of each shoulder blade.
 for(const side of [-1,1]){
  const mirror=rows=>side===1?rows:rows.map(([i,a,b])=>[i,12-b,12-a])
  suit(seam,mirror([[2,1.4,1.45],[3,1.63,1.72],[4,1.89,1.99],[5,2,2.07]]))
  suit(welt,mirror([[6,1.85,2],[7,1.86,2],[8,1.87,2],[9,1.9,2],[10,1.9,2]]))
  suit(white,mirror([[6,2,2.03],[7,2,2.11],[8,2,2.12],[9,2,2.08],[10,2,2.03]]))
  suit(slate,mirror([[8,4,4.07],[9,4,4.08],[10,4,4.09],[11,4,4.06]]))
 }
 cut(1,[.57,-.82],16,[
  [0,1236,95,82,74,stretch],[0,1295,139,79,75,stretch],
  [0,1331,165,74,77,rubber],[0,1386,189,77,81]
 ])

 // A raised, streamlined spine with swept insignia. The lumbar panel
 // concertinas below it where the rider folds over the tank.
 const spine=j=>j<2||j>=10?stretch:j===2||j===9?scarlet:j<5||j>=7?carbon:graphite
 const stripe=c=>j=>j>=2&&j<10?c:stretch
 const hump=cut(1,[.72,-.694],24,[
  [0,1042,-261,46,24,stretch],[0,1073,-232,80,34,spine,0,13],
  [0,1110,-203,98,47,spine,0,26],[0,1127,-192,103,56,stripe(white),0,35],
  [0,1139,-181,106,61,spine,0,38],[0,1149,-171,109,66,stripe(red),0,40],
  [0,1172,-150,111,75,spine,0,37],[0,1204,-116,109,82,spine,0,28],
  [0,1243,-72,103,80,spine,0,12],[0,1276,-30,93,63,stretch],
  [0,1299,17,73,39,stretch],[0,1302,38,51,25]
 ],armor)
 // Moulded central air channel. Slats follow the changing curvature all
 // the way up to the collar, clear of the swept V on the lower shell.
 hump(stretch,[[6.2,5.7,6.3,3],[7,5,7,5],[8,4.92,7.08,6],
  [9,5.19,6.81,5],[9.65,5.56,6.44,3]],6,slate)
 for(let i=0;i<5;i++){
  const row=7+i*.44,w=.84-i*.065
  hump(welt,[[row,6-w,6+w,7],[row+.25,6-w+.04,6+w-.04,7]],4)
  hump(slate,[[row+.25,6-w+.04,6+w-.04,8],[row+.32,6-w+.08,6+w-.08,8]],4)
 }
 for(const s of [-1,1]){
  const rail=[[6.1,3.05,.04],[7,2.85,.23],[8,2.9,.21],[9,3.24,.14],[9.7,4,.025]]
  hump(white,rail.map(([row,x,w])=>[row,6+s*x-w,6+s*x+w]),2)
 }
 const folds=[]
 for(let i=0;i<14;i++)folds.push([0,938+i*6,-308+i*7,116-i*2,i%2?47:41,i%2?stretch:carbon])
 cut(1,[.72,-.694],16,folds)

 for(const s of [-1,1]){
  bend=null
  // The upper leg sweeps out around the tank. Piping follows the twist
  // of the outer thigh, terminating just before the hard knee slider.
  const thigh=j=>j===15?scarlet:j===0?red:j===1?white:j>=6&&j<12?stretch:graphite
  const leg=cut(s,[.83,.558],16,[
   [98,873,-295,73,77,stretch],[120,850,-237,96,101,thigh,.37],
   [149,826,-184,102,112,thigh,.3],[185,790,-112,102,110,thigh,.2],
   [219,742,-41,92,97,thigh,0],[247,694,26,80,87,thigh,-.28],
   [259,666,61,73,80,stretch,-.34],[265,640,91,71,79,carbon,-.27],
   [266,617,118,66,74,carbon],[265,602,141,56,60,stretch],
   [264,593,158,37,38,stretch],[263,587,165,20,19]
  ])
  leg(welt,[[1,-1.18,-1],[2,-1.2,-1],[3,-1.2,-1],[4,-1.2,-1],[5,-1.2,-1],[6,-1.15,-1]])
  leg(seam,[[1,-1.28,-1.24],[2,-1.3,-1.22],[3,-1.3,-1.22],
   [4,-1.3,-1.22],[5,-1.3,-1.22],[6,-1.24,-1.2]])
  leg(red,[[1.2,2,2.03],[2,2,2.47],[3,2,2.21],[4,2,2.02]],2)
  // Stretch bellows just above the patella. Only the cap of each fold
  // stands proud, leaving dark grooves between the pleats.
  for(let i=0;i<5;i++){
   const k=5.46+i*.28,a=1.18+i*.065,b=5.93-i*.09
   leg(graphite,[[k,a,b,1],[k+.1,a+.02,b-.04,4.4],[k+.205,a+.04,b-.06,1]],10)
  }
  const calf=cut(s,[.79,-.613],16,[
   [264,627,110,70,77,carbon],[259,590,57,69,71,stretch],
   [250,562,14,69,77,stretch],[240,521,-43,71,76,stretch],
   [228,480,-106,62,62,stretch],[220,444,-150,47,53]
  ])
  calf(carbon,[[1,-2,-1.3],[2,-2.3,-.65],[3,-2.3,-.53],[4,-2.25,-1.2]],5)
  calf(slate,[[1,-2.1,-2],[2,-2.4,-2.3],[3,-2.4,-2.3],[4,-2.35,-2.25]])

  // Replaceable white wear pad on a wider red carrier.
  const slider=cut(s,[.79,-.613],14,[
   [303,660,131,15,29,stretch],[316,645,117,22,46,scarlet],
   [322,627,96,23,55,red],[323,604,73,23,53,red],
   [318,585,47,20,42,scarlet],[307,568,27,14,26]
  ],armor)
  slider(white,[[.85,-.65,.62,6],[1.37,-1.47,1.32,9],[2,-1.68,1.56,11],
   [3,-1.53,1.66,11],[3.82,-1.15,1.26,9],[4.27,-.45,.67,6]],6,welt)
  for(const i of [0,.53]){
   slider(graphite,[[1.64+i,-1.17,-.86,12],[1.95+i,-.16,.22,13],[2.23+i,.9,1.21,12]])
  }

  // Moulded shin protector, cuff and articulated ankle.
  const shin=j=>j===15||j===0?slate:j===14||j===1?white:carbon
  const brace=cut(s,[.79,-.613],16,[
   [242,528,-31,71,74,red],[240,519,-44,74,81,stretch],
   [238,512,-55,75,82,shin],[230,485,-95,69,77,shin,.21],
   [219,453,-141,58,66,shin,.32],[212,429,-179,53,60,stretch],
   [207,414,-199,51,58,carbon],[203,403,-217,55,58,stretch],
   [201,389,-235,52,59,carbon],[199,372,-259,54,63,rubber],
   [198,355,-281,48,56]
  ],armor)
  brace(red,[[2,1.98,2.14],[3,1.98,2.23],[4,1.98,2.15],[5,1.98,2.02]])
  brace(carbon,[[2.28,-.31,.41,5],[3,-.72,.7,7],[4,-.67,.6,7],
   [5,-.42,.64,7],[6,-.13,.9,6],[7,.25,1.04,5],[8,.34,.84,4]],4,welt)
  brace(slate,[[2.75,-.2,.18,8],[3,-.36,.23,9],[4,-.36,.19,9],
   [5,-.1,.22,9],[6,.31,.49,8],[7,.63,.68,7]])
  const boot=j=>j>=9&&j<15?sole:j===8||j===15?rubber:carbon
  const shoe=cut(s,[1,0],16,[
   [197,345,-337,29,36,carbon],[198,346,-321,48,56,boot],
   [199,350,-284,55,61,boot],[201,349,-246,54,58,boot],
   [205,337,-209,51,53,boot],[209,316,-176,57,44,boot],
   [211,303,-139,60,40,boot],[213,296,-103,52,37,boot],
   [212,291,-80,39,29,rubber],[210,286,-71,19,14]
  ])
  // Heel cup, welt, accordion instep and scuff-resistant toe slider.
  shoe(scarlet,[[.35,-.69,.38,3],[1,-.8,.87,6],[2,-.81,.91,7],
   [3,-.76,.31,6],[3.85,-.74,-.61,3]],4,welt)
  shoe(red,[[1,-.29,.33,8],[2,-.49,.02,9],[3,-.42,-.31,7]],2)
  shoe(slate,[[1,-1.15,-1],[2,-1.17,-1],[3,-1.17,-1],[4,-1.17,-1],
   [5,-1.17,-1],[6,-1.17,-1],[7,-1.17,-1],[8,-1.12,-1]])
  for(let i=0;i<4;i++){
   const k=4.16+i*.4
   shoe(rubber,[[k,1,6,1],[k+.13,1.18,5.8,4],[k+.26,1.27,5.73,1]],10)
  }
  shoe(slate,[[5.92,-.65,-.41,4],[6.52,-.83,.29,6],[7,-.87,.53,6],
   [8,-.78,1,6],[8.63,-.32,.76,4]],4,welt)
  shoe(alloy,[[6.76,-.51,-.45,7],[7,-.5,-.25,8],[8,-.42,-.05,8],[8.53,-.17,-.03,6]])
  const outside=(x,y,f)=>[s*x/1000,y/1000,f/1000]
  armor.rod(outside(244,376,-257),outside(262,376,-257),.032,stretch,.027,16)
  armor.rod(outside(262,376,-257),outside(265,376,-257),.023,red,.021,16)
  armor.rod(outside(265,376,-257),outside(267,376,-257),.015,graphite,.012,12)
  armor.rod(outside(267,376,-257),outside(268,376,-257),.007,alloy,.006,6)

  // Deltoid caps into panelled upper sleeves and elbow cups.
  bend=pose.arm
  const sleeve=j=>j===13?scarlet:j>13||j===0?red:j===1?white:j<4?graphite:stretch
  const cap=j=>j>=5&&j<11?red:j===0||j===15?carbon:white
  const upper=cut(s,[0,-1],16,[
   [176,1304,78,37,45,white],[190,1291,73,60,71,cap],
   [202,1260,68,81,92,cap],[216,1224,69,81,94,cap,.19],
   [226,1202,71,77,87,red,.33,-12],[238,1174,73,74,81,sleeve,.43,-12],
   [253,1135,76,71,81,sleeve,.56],[268,1094,77,64,77,sleeve,.77],
   [279,1052,79,61,70,stretch,.93],[287,1021,78,65,70,carbon],
   [291,993,82,63,64,carbon],[291,964,87,54,53,stretch],
   [290,945,93,38,35,stretch],[289,939,95,21,17]
  ])
  // Recessed cap with an exposed skid plate and rear-facing gills.
  upper(carbon,[[.73,-.37,.39,4],[1,-1.3,1.14,7],[2,-1.63,1.52,10],
   [3,-1.62,1.21,8],[3.84,-1.14,.32,6],[4.16,-.95,-.34,3]],8,welt)
  upper(alloy,[[1.26,-.78,.34,10],[2,-1.14,.19,13],[3,-1.29,-.26,11],
   [3.51,-1.04,-.72,9]],4)
  for(let i=0;i<3;i++){
   const row=1.76+i*.46,a=.47-i*.14
   upper(slate,[[row,a,a+.68,12],[row+.11,a-.06,a+.55,12]],2)
   upper(welt,[[row+.11,a-.06,a+.55,12],[row+.29,a-.14,a+.42,12]],2)
  }
  upper(scarlet,[[5,2,2.43],[6,2,2.32],[7,2,2.16],[8,2,2.04]])
  upper(seam,[[5,-3.11,-3],[6,-3.11,-3],[7,-3.11,-3],[8,-3.11,-3]])
  upper(carbon,[[5.35,-.09,.65],[6,-.52,.25],[7,-1.38,-.85],[7.89,-2,-1.88]],3)
  const forearm=j=>j<3||j===15?red:j===3?white:graphite
  bend=pose.forearm
  const lower=cut(s,[.996,.087],16,[
   [290,1003,46,53,55,carbon],[294,999,96,67,67,carbon],
   [298,997,129,71,67,forearm,.01],[301,994,153,71,66,forearm,.27],
   [302,991,184,65,61,forearm,.58],[302,987,217,57,54,stretch,.85],
   [301,982,252,48,45,stretch],[301,977,298,40,40]
  ])
  lower(scarlet,[[2,-.93,-.63],[3,-1,-.39],[4,-1,-.21],[5,-1,-.06]],2)
  lower(white,[[2.15,1.61,1.71],[3,1.19,1.63],[4,.46,.82],[4.92,-.11,-.05]],2)
  lower(seam,[[2,-1.22,-1.11],[3,-1.22,-1.11],[4,-1.22,-1.11],[5,-1.22,-1.11]])
  bend=pose.arm
  const elbow=cut(s,[0,-1],14,[
   [329,1053,57,12,18,stretch],[338,1036,61,18,34,scarlet],
   [345,1017,67,19,41,red],[346,996,74,19,43,red],
   [341,974,81,16,36,stretch],[333,965,83,10,23]
  ],armor)
  elbow(graphite,[[.8,-.6,.67,4],[1.46,-1.35,1.56,7],[2,-1.42,1.62,8],
   [3,-1.19,1.58,9],[4,-.7,.92,6],[4.39,-.37,.47,4]],6,welt)
  elbow(alloy,[[1.23,.19,.75,9],[2,-.49,.89,11],[3,-.71,.64,12],
   [3.79,-.32,.16,9]],3)
  // Gauntlets and knuckle armour. Fingers curl around each grip.
  bend=pose.forearm
  const glove=j=>j<3||j===15?white:carbon
  const cuff=cut(s,[.996,.087],16,[
   [302,987,214,59,55,carbon],[302,986,222,63,58,glove,.18],
   [302,982,252,57,53,glove,.42],[302,978,283,50,45,stretch],
   [301,977,298,48,41,red],[300,976,306,47,41,carbon],
   [298,979,326,50,38,carbon],[296,986,353,52,29,stretch],
   [295,990,369,49,23,stretch],[294,991,384,43,14]
  ])
  // Hard gauntlet outside the wrist, a wraparound closure and a short
  // bridge to the knuckle cups. All three pivot about the forearm.
  cuff(carbon,[[1.21,-.69,.9,4],[1.52,-1.19,1.42,6],[2,-1.47,1.15,6],
   [2.67,-1.1,.64,5],[2.87,-.62,.34,3]],6,scarlet)
  cuff(white,[[1.51,-.73,-.64,8],[2,-.43,.26,8],[2.61,.1,.31,7]],2)
  cuff(red,[[1.51,-.33,-.1,8],[2,.49,.86,8],[2.29,.71,.78,7]])
  cuff(graphite,[[3.16,-1.92,1.91,4],[3.81,-1.97,2.04,4],
   [4.14,-1.39,1.72,3]],8,welt)
  cuff(slate,[[3.26,-.19,.28,6],[3.82,-.19,.28,6]],2)
  cuff(scarlet,[[5.12,.54,3.81],[6,.65,4.67],[6.9,1.51,4.42]],9)
  bend=null
  for(let i=0;i<4;i++){
   const x=260+i*23,f=380-i*6
   const knuckle=cut(s,[1,0],8,[
    [x,996,f-38,10,10,carbon],[x,1003,f-19,12,18,graphite],
    [x,1003,f-5,12,17,carbon],[x,998,f+6,11,14,rubber]
   ],armor)
   knuckle(slate,[[.62,1.75,2.25],[1,1.12,2.88],[1.79,1.39,2.61]],4)
   cut(s,[0,-1],10,[
    [x,1005,f,10,14,graphite],[x,997,f+12,12,18,carbon],
    [x,982,f+23,12,15,red],[x,973,f+26,12,12,carbon],
    [x,956,f+24,11,12,rubber],[x,946,f+16,10,13,rubber],
    [x,938,f+5,8,9]
   ].map(([x,y,...rest])=>[x,y+4-i*3,...rest]))
  }
  cut(s,[1,0],10,[
   [267,967,320,16,19,stretch],[256,956,346,16,20,rubber],
   [263,945,371,16,15,rubber],[277,943,383,13,12]
  ])
 }
}
