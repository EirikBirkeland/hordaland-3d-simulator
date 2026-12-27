// Rise from the chin seal, half-width, chin reach, occiput and neck rise (mm).
// The last six columns trace the paint lines in degrees from the back of
// the head. The white spears fold back at the hinges and meet on the crown.
const profile=[
 [  0,104,171, 92,42],
 [  6,119,190,111,39],
 [ 13,124,199,121,36],
 [ 17,125,199,124,34,  3,  6, 24,129,148,162],
 [ 32,128,204,134,29,  4,  8, 36,114,149,161],
 [ 52,133,204,145,21,  6, 13, 49, 96,151,161],
 [ 75,137,201,155,13, 11, 21, 64,100,150,162],
 [102,143,194,166, 6, 27, 38, 80,113,155,168],
 [130,147,184,174, 1, 44, 52, 98,127,159,171],
 [138,148,181,176, 0, 47, 55,103,131,160,171],
 [159,149,175,179, 0, 38, 44, 83,106,161,171],
 [184,148,168,180, 0, 24, 28, 58, 75,161,171],
 [209,145,159,175, 0, 11, 15, 33, 46,161,170],
 [226,141,153,168, 0,  7, 11, 26, 34,160,167],
 [251,131,139,154, 0,  8, 13, 35, 49,159,166],
 [275,115,119,134, 0, 10, 16, 46, 68,159,167],
 [293, 95, 96,112, 0, 12, 20, 57, 87,157,165],
 [307, 73, 71, 88, 0, 16, 25, 65,104,151,160],
 [314, 56, 51, 70, 0, 21, 33, 69,109,143,154],
 [319, 38, 28, 49, 0, 31, 45, 74,106,130,142],
 [322, 22, 12, 34, 0, 48, 61, 80,100,117,130],
 [323, 12,  1, 23, 0, 69, 75, 85, 95,104,110]
]
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const mix=(a,b,t)=>a+(b-a)*t
function section(h){
 let i=1
 while(profile[i][0]<h)i++
 const p=profile[i-1],q=profile[i]
 return p.map((v,j)=>mix(v,q[j],(h-p[0])/(q[0]-p[0])))
}
function point(a,[h,w,front,rear,rise],lift=0){
 const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
 const cheek=1-Math.max(c,0)**2*Math.max(0,1-h/164)*.28
 return [s*(w*cheek+lift)*.001,1.308+.001*(h+rise*(1-c)*.5),
  .223+.001*((front-rear)*.5+c*((front+rear)*.5+lift))]
}
const at=(a,h,lift)=>point(a,section(h),lift)

// Compute the same normal on both sides of each paint edge. Reflect the
// forward coordinate into Three.js here, as with any geometry passed to add.
function shell({T,paint,batch}){
 const {white,carbon,red}=paint
 const lacquer=batch('gloss')
 const rows=[]
 for(let i=3;i<profile.length;i++){
  const q=profile[i],p=profile[i-1]
  if(i>3&&Math.abs(q[8]-p[8])>13)rows.push(section((p[0]+q[0])/2))
  rows.push(q)
 }
 const cuts=rows.map(row=>{
  const [h,,,,,a,b,c,d,e,f]=row
  const delta=Math.min(12,(324-h)*.7)
  const lo=section(h-delta),hi=section(Math.min(h+delta,profile.at(-1)[0]))
  return {row,lo,hi,edges:[0,a,b,c,c+2,d,d+2,e,f,180]}
 })
 const along=new T.Vector3(),up=new T.Vector3()
 const steps=[6,2,6,1,11,1,12,2,3]
 const colors=[carbon,white,red,white,carbon,white,red,white,carbon]
 for(const side of [-1,1])for(const [i,color] of colors.entries()){
  const positions=[],normals=[],faces=[]
  const width=steps[i]+1
  for(const {row,lo,hi,edges} of cuts){
   for(let j=0;j<width;j++){
    const a=side*(180-mix(edges[i],edges[i+1],j/steps[i]))
    const [x,y,z]=point(a,row)
    const [lx,ly,lz]=point(a,lo),[hx,hy,hz]=point(a,hi)
    const [ax,ay,az]=point(a-.1,row),[bx,by,bz]=point(a+.1,row)
    const normal=up.set(hx-lx,hy-ly,lz-hz).cross(along.set(bx-ax,by-ay,az-bz)).normalize()
    const k=positions.length/3
    positions.push(x,y,-z)
    normals.push(normal.x,normal.y,normal.z)
    if(k>=width&&j){
     const l=k-width-1
     if(side>0)faces.push(l,l+1,k-1,k-1,l+1,k)
     else faces.push(l,k-1,l+1,k-1,k,l+1)
    }
   }
  }
  const peak=positions.length/3
  positions.push(0,1.632,-.212)
  normals.push(0,1,0)
  for(let j=peak-width;j<peak-1;j++){
   if(side>0)faces.push(j,j+1,peak)
   else faces.push(j,peak,j+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(faces)
  lacquer.add(g,color)
 }
}

export function helmet(kit){
 shell(kit)
 const {T,batch,paint}=kit
 const {red,white,scarlet,carbon,rubber,gold,alloy,iron}=paint
 const enamel=batch('gloss'),trim=batch('matte'),lens=batch('glass'),metal=batch('metal')
 const voidColor=0x08090d
 // Rolled neck seal, charcoal chin skirt and its thin red reveal.
 const ring=(h,lift)=>sample(56,t=>at(t*360,h,lift))
 const base=ring(0,0),bead=ring(13,1)
 const inside=base.map(([x,y,f])=>[x*.68,y+.002,.195+(f-.195)*.57])
 trim.surface([inside,base,ring(6,1),bead],rubber)
 enamel.surface([bead,ring(15,1)],red)
 trim.surface([ring(15,1),ring(17,1),ring(17,-2)],carbon)

 // A slotted intake has a recessed floor, a proud forward lip and a
 // tapering cowl. Close both flanks so the inlet reads in profile too.
 for(const side of [-1,1]){
  function duct(rows,n=6){
   const body=rows.map(([a,b,h,d,slope=0])=>sample(n,t=>at(side*mix(a,b,t),h+t*slope,d)))
   trim.surface(body.slice(0,2),voidColor)
   trim.surface(body.slice(1,3),iron)
   enamel.surface(body.slice(2),carbon)
   for(const i of [0,n]){
    const flank=rows.map(([a,b,h,,slope=0],k)=>[body[k][i],at(side*(i?b:a),h+(i?slope:0),-.5)])
    trim.surface(flank,rubber)
   }
  }
  duct([[1,12,50,2,7],[1,18,83,3,5],[1,18,85,9,5],[2,19,89,8,7],[3,20,99,0,4]])
  for(const h of [59,68,77]){
   const vane=lift=>sample(5,t=>at(side*(1+t*(h-8)/4.5),h+6*t+lift,4+lift))
   trim.surface([vane(0),vane(2)],iron)
  }
  for(const [a,h] of [[31,40],[36,57],[42,74]]){
   duct([[a,a+32,h,2,20],[a+4,a+33,h+8,2.5,13],[a+4,a+33,h+9,6,14],
    [a+6,a+34,h+13,0,12]],7)
  }
  duct([[14,39,229,2,-4],[16,41,242,2,-5],[15,43,244,10,-4],
   [17,45,250,11,-5],[24,48,269,6,-7],[39,49,287,-1,-6]])
  duct([[118,151,160,2,-9],[121,151,174,3,-16],
   [122,152,176,8,-16],[128,153,187,0,-22]],7)
  // Matching split V badges on the brow and on the black rear shield.
  for(const [a,h] of [[0,235],[180,116]]){
   const mark=(k,span)=>at(a+side*span,h+k,2.2)
   metal.surface([[mark(0,.7),mark(0,1.7)],[mark(13,3),mark(13,6)],
    [mark(29,6),mark(29,11)]],gold)
  }
  for(const [tip,span,depth,ink] of [[74,31,10,white],[89,28,15,red]]){
   const stroke=k=>sample(9,t=>at(180+side*t*span,tip+51*t+depth*k*(1-.9*t),2.1))
   enamel.surface([stroke(0),stroke(1)],ink)
  }
 }

 // Wrap the shield back around the eye sockets. Pull the bottom seal up
 // at the bridge of the nose and tuck both ends behind the hinge caps.
 function visor(u,t,lift=6+6*Math.sin(Math.PI*t)){
  const a=u*(95-6*(2*t-1)**2),d=Math.abs(a)/95
  const lo=103+16*(1-d)**6+43*d**5,hi=222-21*d*d-24*d**6
  return at(a,mix(lo,hi,t),lift)
 }
 const segments=40
 const arc=(t,lift)=>sample(segments,u=>visor(2*u-1,t,lift))
 trim.surface([arc(0,-2),arc(0,5),arc(.05),arc(.074)],rubber)
 lens.surface([arc(.074),arc(.089)],0x7b9ba6)
 trim.surface([arc(.941),arc(.99),arc(1,5),arc(1,-2)],rubber)
 // Central lock and two low ribs on the thumb tab.
 const latch=(t,d)=>sample(6,u=>visor(.058*(u*2-1),t,d))
 trim.surface([latch(-.08,2),latch(-.05,10),latch(.04,11),latch(.079,7)],carbon)
 for(const t of [-.03,.009])trim.surface([latch(t,11),latch(t+.018,12)],iron)

 for(const side of [-1,1]){
  const pivot=x=>[side*x,1.469,.226]
  trim.rod(pivot(.145),pivot(.161),.027,rubber,.025,24)
  enamel.rod(pivot(.161),pivot(.163),.023,carbon,.022,24)
  metal.rod(pivot(.163),pivot(.164),.017,iron,.0155,20)
  trim.rod(pivot(.164),pivot(.165),.014,voidColor,.014,20)
  metal.rod(pivot(.165),pivot(.167),.009,alloy,.008,12)
  trim.rod(pivot(.167),pivot(.168),.004,voidColor,.0035,6)
  // Three partial red segments round the cam release.
  for(let j=0;j<3;j++){
   const rim=r=>sample(6,t=>{
    const a=Math.PI*(2*j/3+.5*t+.08)
    return [side*.1654,1.469+Math.sin(a)*r,.226+Math.cos(a)*r]
   })
   enamel.surface([rim(.011),rim(.013)],red)
  }
  const peg=d=>visor(.67*side,.57,d)
  trim.rod(peg(10),peg(14),.007,rubber,.006,12)
  metal.rod(peg(14),peg(17),.004,alloy,.004,10)
  trim.rod(peg(17),peg(17.5),.002,voidColor,.002,6)
 }

 // The raised trailing edge bridges a pair of outlets. The side tips
 // disappear into the temples and the centre has a small V-shaped notch.
 function wing(u,h,length){
  const sweep=1-u*u,notch=Math.min(1,Math.abs(u)*4)
  const [x,y,f]=at(180+u*68,196+(h-196)*sweep)
  const d=length*sweep*(.76+.24*notch)
  return [x*(1+.002*d),y-.00021*d,f-.001*d]
 }
 for(const s of [-1,1]){
  const deck=[[262,-1],[252,8],[243,28],[238,51],[237,55],[232,55],[228,48],[229,22],[236,-2]]
  const foil=deck.map(([h,d])=>sample(16,t=>wing(s*t,h,d)))
  for(const [a,b,c] of [[0,3,carbon],[3,4,white],[4,12,red],[12,16,carbon]]){
   enamel.surface(foil.slice(0,4).map(row=>row.slice(a,b+1)),c)
  }
  enamel.surface(foil.slice(3,5),carbon)
  enamel.surface(foil.slice(4,6),scarlet)
  trim.surface(foil.slice(5),rubber)
  const throat=[[235,2],[217,5],[212,2],[211,-1]].map(([h,d])=>sample(12,t=>wing(s*t*.75,h,d)))
  trim.surface(throat.slice(0,2),voidColor)
  enamel.surface(throat.slice(1),carbon)
  for(const p of [0,.38,.71]){
   const fin=u=>[[207,-2],[215,16],[230,43],[239,3]].map(([h,d])=>wing(s*u,h,d))
   const left=fin(p),right=fin(p+.04)
   trim.surface([left,right],iron)
   if(p)trim.quad(...left,carbon)
   trim.quad(...right,carbon)
  }
 }

 // The mirrored coating shifts from petrol blue at the centre to violet
 // at the temples. The glass finish supplies the moving sky reflection.
 const layers=[
  [.089,0x111325,0x251233],[.2,0x182540,0x451b41],[.4,0x163f5b,0x482258],
  [.54,0x136583,0x414080],[.61,0x349bb3,0x5361a3],[.72,0x205d88,0x363061],
  [.86,0x162c53,0x242244],[.941,0x0d162a,0x181626]
 ]
 const points=[],colors=[],indices=[]
 for(const [t,front,side] of layers){
  const a=new T.Color(front),b=new T.Color(side)
  for(const [j,[x,y,f]] of arc(t).entries()){
   const color=a.clone().lerp(b,(2*j/segments-1)**2)
   const k=points.length/3,prev=k-segments-1
   points.push(x,y,-f)
   colors.push(color.r,color.g,color.b)
   if(j&&prev>=0)indices.push(prev-1,k-1,prev,prev,k-1,k)
  }
 }
 const shield=new T.BufferGeometry()
 shield.setAttribute('position',new T.Float32BufferAttribute(points,3))
 shield.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shield.setIndex(indices)
 lens.add(shield)
}
