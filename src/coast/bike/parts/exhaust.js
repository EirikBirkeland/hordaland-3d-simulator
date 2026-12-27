const incline=.454

// Axial sections through the hot core and cooler expanding exhaust.
export function plume(T,parent){
 const xyz=[],rgba=[],index=[]
 for(const profile of [
  [[0,.026,0xfff7eb,1],[.12,.023,0xb3edff,.9],[.31,.014,0x469bff,.6],[.49,0,0x4963fd,0]],
  [[0,.03,0x6dd7ff,.48],[.17,.058,0x389eff,.36],[.37,.041,0x3b62ef,.24],[.53,.047,0x5d44dc,.12],[.76,0,0x7631be,0]]
 ]){
  for(const [j,[d,r,col,a]] of profile.entries()){
   const color=new T.Color(col),first=xyz.length/3
   for(let i=0;i<12;i++){
    const theta=i*Math.PI/6,x=first+i,y=first+(i+1)%12
    xyz.push(Math.cos(theta)*r,Math.sin(theta)*r,d)
    rgba.push(color.r,color.g,color.b,a)
    if(j)index.push(x-12,y-12,x,x,y-12,y)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 g.setIndex(index)
 const flame=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
  depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide}))
 flame.name='Nitro exhaust'
 flame.visible=false
 flame.position.set(.228,.289+.425*Math.sin(incline),.438+.425*Math.cos(incline))
 flame.rotation.x=-incline
 parent.add(flame)
 return flame
}

// Right-side high exit. Local fabrication dimensions are in millimetres.
export function exhaust({T,batch,paint}){
 const metal=batch('metal'),trim=batch('matte'),coat=batch('gloss')
 const {carbon,iron,alloy,black,white,red}=paint
 const {PI,sin,cos,pow,sign}=Math
 const ti=0xb7aea1,edge=0xe3dacc,soot=0x090c10
 const mm=([x,y,f])=>[x*.001,y*.001,f*.001]
 const rod=(a,b,r,c,n=8)=>metal.rod(a,b,r*.001,c,r*.001,n)

 // Follow the V4 collector inside the keel. The last bend clears the peg and
 // meets the silencer on its axis. The weld beads sit proud of the heat tint.
 const path=new T.CatmullRomCurve3([
  [104,203,187],[103,196,46],[93,194,-120],[82,211,-209],
  [86,226,-266],[128,239,-324],[215,265,-392],[228,289,-438]
 ].map(p=>new T.Vector3(...p)))
 const pipe=(t,r)=>{
  const pos=path.getPoint(t),axis=path.getTangent(t)
  const u=new T.Vector3(0,1,0).cross(axis).normalize(),v=axis.clone().cross(u)
  return Array.from({length:16},(_,i)=>{
   const a=i*PI/8
   return mm(pos.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a)).toArray())
  })
 }
 let last=pipe(0,36)
 function weld(t,r,c){
  const next=pipe(t,r)
  metal.surface([last,next],c,true)
  last=next
 }
 for(const t of [.15,.29,.36,.43,.50,.57,.64,.69])weld(t,31,0x997b60)
 for(const t of [.737,.849,.947]){
  weld(t-.027,31,0xb39d80)
  weld(t-.011,31,0x857386)
  weld(t,32.6,0x586984)
  weld(t+.008,32.6,alloy)
  weld(t+.017,31,0x615d77)
  weld(t+.034,31,0x887766)
 }
 weld(1,32,ti)

 // A rounded, flat-sided titanium can tapering to a slash-cut circular bore.
 const c=cos(incline),s=sin(incline)
 const at=(l,x,y)=>mm([228+x,289+l*s+y*c,-438-l*c+y*s])
 const rounded=(x,n)=>sign(x)*pow(Math.abs(x),n)
 const circle=Array.from({length:24},(_,i)=>i*PI/12)
 function rim(l,w,h=w,n=.68,cut=0,ribs=false){
  return circle.map((a,i)=>{
   const rise=ribs&&(i%12===2||i%12===10)?4:0
   const x=(w+rise)*rounded(cos(a),n),y=(h+rise)*rounded(sin(a),n)
   return at(l+cut*y,x,y)
  })
 }
 function skin(m,color,...rows){m.surface(rows.map(row=>rim(...row)),color,true)}
 skin(metal,0x776758,[-14,34,34,1],[0,35,35,1],[12,36,36,1])
 skin(metal,ti,[12,36,36,1],[23,44,52,.83],[56,54,66],[70,55,69],[325,55,69])
 // Recessed carbon end cap and rolled, blued lip. The return wall goes well
 // inside the can so grazing angles show the thickness of the outlet.
 skin(coat,carbon,[325,55,69],[346,54,67],[377,49,57,.84,.18,true],[407,43,43,1,.36])
 skin(trim,black,[407,43,43,1,.36],[409,40,40,1,.36],[403,36,36,1,.36])
 skin(metal,0x847471,[403,36,36,1,.36],[426,36,36,1,.36])
 skin(metal,0x546881,[426,36,36,1,.36],[435,37,37,1,.36])
 skin(metal,edge,[435,37,37,1,.36],[437,36,36,1,.36],[437,33,33,1,.36])
 skin(metal,iron,[437,33,33,1,.36],[426,32,32,1,.36])
 skin(trim,soot,[426,32,32,1,.36],[351,30,30,1])
 skin(metal,iron,[404,32,32,1,.36],[400,27,27,1,.36],[394,27,27,1,.36])
 skin(trim,black,[394,27,27,1,.36],[388,31,31,1,.36])
 trim.rod(at(348,0,0),at(352,0,0),.031,0x040608,.031,24)

 // Rolled straps and fasteners. The wide inner strap takes the weight.
 for(const l of [74,145,321]){
  const half=l===145?11:5
  skin(metal,l===145?iron:edge,[l-half-1,54,68],[l-half,57,71],[l+half,57,71],[l+half+1,54,68])
  const inner=rim(l,55,69),outer=rim(l,59,73)
  for(let i=0;i<24;i+=3)rod(inner[i],outer[i],3.5,l===145?edge:iron,6)
 }
 const lug=at(145,-27,66),pivot=mm([99,690,-384])
 const brace=[pivot,mm([90,756,-516]),lug]
 for(let i=0;i<3;i++)rod(brace[i],brace[(i+1)%3],i===2?10:7,iron)
 for(const p of [pivot,lug]){
  const [x,y,f]=p
  rod([x-.015,y,f],[x+.015,y,f],14,black,12)
  rod([x+.015,y,f],[x+.019,y,f],9,alloy,6)
 }

 // Retaining spring bridging the slip joint, between two welded tabs.
 const loop=(l,h)=>at(l,9,h)
 rod(loop(-50,14),loop(-50,44),4,iron)
 rod(loop(34,50),loop(34,68),4,iron)
 const wire=[loop(-50,44),loop(-44,48)]
 for(let i=0;i<=60;i++){
  const a=i*PI/3
  wire.push(at(i-38,9+4*sin(a),49+i*.25+4*cos(a)))
 }
 wire.push(loop(29,66),loop(34,68))
 const spring=new T.CatmullRomCurve3(wire.map(([x,y,f])=>new T.Vector3(x,y,-f)))
 metal.add(new T.TubeGeometry(spring,72,.0013,5),alloy)

 // Folded carbon shield over the conical inlet, with a vent under its rim.
 const shield=[
  [-65,20,17],[-43,35,26],[2,43,29],[37,55,37],[74,63,35],[113,62,18]
 ].map(([l,x,h])=>[at(l,x-13,-h),at(l,x-3,-h*.7),at(l,x,0),
  at(l,x-5,h*.84),at(l,x-19,h)])
 coat.surface(shield,carbon)
 for(const [l,x] of [[-30,38],[92,63]]){
  rod(at(l,12,0),at(l,x+2,0),6,iron)
  rod(at(l,x+2,0),at(l,x+4,0),4,edge,6)
 }
 for(const l of [35,49,63]){
  const x=55+(l-37)*.21
  trim.quad(at(l-9,x-1,14),at(l-3,x,14),at(l+10,x+1,-14),at(l+4,x,-14),soot)
  metal.quad(at(l-9,x-1,14),at(l-10,x,14),at(l+3,x+1,-14),at(l+4,x,-14),iron)
 }
 // Enamel identification plate and the same split V as the engine casing.
 const badge=(x,color,...pts)=>coat.quad(...pts.map(([l,y])=>at(l,x,y)),color)
 badge(55.7,carbon,[177,-17],[284,-17],[302,17],[195,17])
 badge(56.6,red,[225,-12],[237,-12],[210,12],[196,12])
 badge(56.6,white,[237,-12],[251,-12],[282,12],[265,12])
}
