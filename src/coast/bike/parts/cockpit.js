// Local millimetres on the inclined instrument face. Positive depth is
// toward the rider. Leave a dark lens under the TFT when it is switched off.
const tilt=.58,cs=Math.cos(tilt),sn=Math.sin(tilt)
const face=(x,h,d)=>[x,1078+h*cs+d*sn,467+h*sn-d*cs]
const metres=p=>p.map(v=>v*.001)

function display({T,parent}){
 const canvas=globalThis.document?.createElement?.('canvas')
 if(!canvas)return ()=>{}
 canvas.width=448;canvas.height=192
 const ctx=canvas.getContext?.('2d')
 if(!ctx)return ()=>{}
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(.203,.087),new T.MeshBasicMaterial({map,toneMapped:false}))
 panel.name='V4 · TFT'
 const [x,y,f]=metres(face(0,0,2))
 panel.position.set(x,y,-f)
 panel.rotation.x=-tilt
 panel.visible=false
 parent.add(panel)
 ctx.textBaseline='middle'
 const text=(s,x,y,size,col,align='center')=>{
  ctx.textAlign=align;ctx.fillStyle=col
  ctx.font='italic 800 '+size+'px Arial, sans-serif'
  ctx.fillText(s,x,y)
 }
 // Match the dashboard to the transmission. Only upload pixels when
 // something visible changes, including crossing a tach segment.
 let lastSpeed,lastGear,lastBars,lastBrake
 return (bike,inCockpit)=>{
  panel.visible=!!inCockpit
  if(!inCockpit)return
  const speed=Math.round(3.6*bike.speed),bars=Math.min(42,Math.round(bike.rpm*42/14200))
  if(speed===lastSpeed&&bars===lastBars&&bike.gear===lastGear&&bike.braking===lastBrake)return
  lastSpeed=speed;lastGear=bike.gear;lastBars=bars;lastBrake=bike.braking
  const ice='#a5f3e4',bright='#f5fbff',hot='#ff4837'
  ctx.fillStyle='#09111a';ctx.fillRect(0,0,448,192)
  ctx.save()
  ctx.transform(1,0,-.21,1,0,0)
  for(let i=0;i<42;i++){
   const h=13+Math.min(i,23)*.72
   ctx.fillStyle=i<bars?(i>=37?hot:i>=31?'#ffc05b':ice):(i>=37?'#58272e':'#294152')
   ctx.fillRect(20+i*10,39-h,8,h)
  }
  ctx.fillStyle=bike.braking?hot:'#224454';ctx.fillRect(44,63,81,111)
  ctx.restore()
  text('GEAR',63,82,18,bright)
  text(bike.gear,56,137,85,bright)
  text(speed,331,126,speed>=1000?94:130,bright,'right')
  text('km/h',387,145,29,ice)
  text(bike.braking?'BRK':'V4',391,90,31,bike.braking?hot:'#758b98')
  map.needsUpdate=true
 }
}

export function cockpit(kit){
 const {T,paint,batch}=kit
 const {carbon,black,iron,rubber,red,alloy,gold}=paint
 const trim=batch('matte'),metal=batch('metal'),gloss=batch('gloss')
 const pin=(m,color,a,b,r,end=r,n=10)=>m.rod(metres(a),metres(b),r*.001,color,end*.001,n)
 const tube=(points,r)=>{
  const curve=new T.CatmullRomCurve3(points.map(([x,y,f])=>new T.Vector3(.001*x,.001*y,-.001*f)))
  trim.add(new T.TubeGeometry(curve,12,r*.001,6,false),rubber)
 }

 const bezel=(half,height,d,cut)=>[
  [-half+cut,height],[half-cut,height],[half,height-cut],[half,cut-height],
  [half-cut,-height],[cut-half,-height],[-half,cut-height],[-half,height-cut]
 ].map(([x,h])=>metres(face(x,h,d)))
 const edge=bezel(122,59,-2,12),gasket=bezel(118,56,3,12),lip=bezel(108,48,3,8)
 const back=bezel(110,50,-27,12)
 trim.surface([back,bezel(121,58,-12,12),edge],carbon,true)
 metal.surface([edge,gasket],iron,true)
 trim.surface([gasket,lip,bezel(106,47,0,7)],rubber,true)
 for(const loop of [back,bezel(106,47,0,7)])for(let i=0;i<8;i++){
  const center=loop===back?face(0,0,-27):face(0,0,0)
  trim.tri(loop[i],loop[(i+1)%8],metres(center),0x0a1520)
 }

 // Milled top yoke. The fork axes and preload adjusters share the rake.
 const stem=(x,h,u=0)=>[x,995+.918*h+.395*u,424-.395*h+.918*u]
 for(const s of [-1,1]){
  const p=(x,y,f)=>[s*x,y,f]
  const spindle=(x,a,b,r,c,n=14,u=0)=>pin(metal,c,stem(s*x,a,u),stem(s*x,b,u),r,r,n)
  spindle(102,-22,-4,37,iron,20)
  spindle(102,-5,2,32,alloy,20)
  spindle(102,2,6,27,black)
  spindle(102,6,11,20,gold,6)
  spindle(102,11,15,10,0x406180,10)
  spindle(102,15,16,6,alloy,6)
  for(const u of [-1,1]){
   const section=(x,f,w)=>[[-29,-w],[-8,-w],[-4,3-w],[-4,w-3],[-8,w],[-29,w]]
    .map(([h,t])=>metres(stem(s*x,h,f+u*t)))
   metal.surface([section(1,-18+u*19,12),section(55,-7+u*19,7),section(99,20*u,10)],iron,true)
   pin(metal,alloy,face(113*s,u*34,3),face(113*s,u*34,4),3.3,3,6)
  }
  pin(trim,carbon,p(71,945,449),p(84,1062,486),10,7)
  pin(trim,black,p(80,991,441),p(104,1021,475),8)

  // Clip-ons, textured rubber grips, switch pods and bar-end weights.
  const grip=(x,h=0,f=0)=>p(x,968-.14*(x-295)+h,371-.25*(x-295)+f)
  const sleeve=(m,c,x,x2,r,end=r,n=14)=>pin(m,c,grip(x),grip(x2),r,end,n)
  pin(metal,iron,p(101,955,441),grip(161),21,14)
  sleeve(metal,alloy,155,358,12)
  sleeve(trim,carbon,185,226,30,28)
  sleeve(trim,rubber,226,233,26,22)
  sleeve(trim,rubber,231,356,16.5)
  for(let i=0;i<10;i++)sleeve(trim,0x24282d,238+12*i,241+12*i,17.1,17.1,12)
  sleeve(metal,iron,354,378,18,15)
  sleeve(metal,red,357,360,18.4)
  sleeve(metal,black,378,381,8,8,6)
  pin(gloss,s>0?red:iron,grip(205,16,-15),grip(205,24,-21),13,11,8)
  pin(trim,s>0?iron:red,grip(206,-3,-27),grip(206,-3,-32),8,7,8)

  // Adjustable, swept lever with a ball end. A radial piston sits inboard
  // of each pivot and feeds a braided line under the top bridge.
  pin(metal,black,grip(169),p(183,977,473),18,15)
  pin(metal,iron,p(179,974,424),p(212,974,464),14,10)
  pin(metal,alloy,p(197,958,449),p(197,991,449),8,8,6)
  const lever=[[192,977,447,12],[218,975,469,11],[237,971,463,8],
   [254,966,447,7],[294,959,433,6],[341,952,423,6],[361,952,428,7]]
  metal.surface(lever.map(([x,y,f,r])=>[[0,1],[.8,.7],[1,0],[.8,-.7],[0,-1],[-.8,-.7],[-1,0],[-.8,.7]]
   .map(([dy,df])=>metres(p(x,y+r*dy,f+1.3*r*df)))),0x999fa3,true)
  metal.oval(metres(p(363,952,429)),.011,.009,.01,iron)
  pin(metal,gold,p(213,974,454),p(213,987,454),8,8,8)
  tube([p(183,977,473),p(139,1010,493),p(75,1017,474),p(49,919,454),p(79,837,490)],4)
  tube([grip(199,0,-11),p(165,973,349),p(88,974,352),p(48,937,391),p(55,912,424)],5)

  // Brake and clutch fluid sight cups, caps, brackets and fasteners.
  const radius=s>0?23:17
  const cup=(a,b,r,c,n=14)=>pin(metal,c,p(158,a,444),p(158,b,444),r,r,n)
  pin(metal,iron,p(165,974,426),p(158,1020,444),6)
  cup(1011,1018,radius+1,black)
  cup(1018,1042,radius,0xd2ae6c)
  cup(1034,1043,radius+.4,0xe7dcc4)
  cup(1042,1051,radius+2,black,18)
  cup(1051,1053,radius-2,iron,18)
  for(const x of [-1,1])pin(metal,alloy,p(158+x*9,1053,444),p(158+x*9,1055,444),2.8,2.8,6)
 }
 pin(metal,iron,stem(0,-42,-15),stem(0,-3,-15),32,31,20)
 pin(metal,alloy,stem(0,-3,-15),stem(0,6,-15),23,23,6)
 pin(trim,carbon,stem(0,6,-15),stem(0,7,-15),13)
 return display(kit)
}
