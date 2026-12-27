import * as T from '../../vendor/three/three.module.js'
// Station 0 at stem, +X aft, Y=0 design waterline, +Z port.
// Post-refit elevation scaled from the broadside views listed in research/masfjord.md.
// Underwater stations, colours, fittings and the far side are interpretations.
export const shipRecord={
 name:'D/S Masfjord',length:36.88,beam:6.13,built:1907,refit:1924,lost:'1944-02-03',
 approximateReference:{lat:60.812896295685825,lon:5.30384833004256,source:'User reference, position unverified',url:'https://maps.app.goo.gl/EPJ95Fx6VcwDDotKA'}
}
const {PI,cos,sin,max,min,abs,sqrt}=Math, tau=PI*2, V=T.Vector3
const L=shipRecord.length
const stations=[
 // distance, half beam, draught, deck, bulwark
 [0,.023,1.63,3.58,4.48],[.55,.31,2.29,3.36,4.21],[1.8,.9,2.63,3.22,3.97],
 [4,1.79,2.72,3.04,3.7],[6,2.42,2.76,2.94,3.46],[9,2.94,2.8,2.79,3.24],
 [12,3.055,2.84,2.65,3.09],[16,3.065,2.86,2.48,2.92],[21,3.065,2.89,2.37,2.73],
 [26,3.045,2.91,2.37,2.73],[30,2.98,2.93,2.43,2.8],[32,2.84,2.93,2.52,2.85],
 [33.65,2.62,2.38,2.59,2.92],[34.8,2.28,-.06,2.66,3.04],
 [36,1.56,-1.15,2.76,3.12],[36.68,.74,-1.78,2.83,3.15],[L,.016,-2.15,2.85,3.16]]
function curve(x,k){
 let i=0
 while(i<stations.length-2&&stations[i+1][0]<x)i++
 const a=stations[i],b=stations[i+1],p=stations[max(0,i-1)],q=stations[min(stations.length-1,i+2)]
 const d=b[0]-a[0],t=(x-a[0])/d
 const m=(b[k]-p[k])/(b[0]-p[0]),n=(q[k]-a[k])/(q[0]-a[0])
 return a[k]+t*t*(3-2*t)*(b[k]-a[k])+d*t*(1-t)*(m*(1-t)-n*t)
}
const deck=x=>curve(x,3),rail=x=>curve(x,4),width=x=>curve(x,1)
function breadth(x,y){
 const keel=-curve(x,2),t=min(1,max(0,(y-keel)/(deck(x)-keel)))
 const flare=max(0,1-x/10),counter=max(0,min(1,(x-29)/5))
 const round=sqrt(max(0,1-(1-t)**5))
 const run=1-counter*.93*(1-t**1.8)
 return width(x)*round*run*(1-flare*.85*(1-t)**1.5)
}
export function masfjord(){
 const group=new T.Group()
 group.name=shipRecord.name
 group.userData={...shipRecord}
 const sides=[-1,1]
 const paint=(name,color,metalness=.18,roughness=.52)=>{
  const m=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
  m.name=name
  return m
 }
 const black=paint('Tar black',0x222d34),rim=paint('Wrought iron',0x3e4746,.47),coal=paint('Ironwork',0x131b21)
 const red=paint('Antifouling red',0x863c30,.13,.74),oxide=paint('Boot stripe',0x341f1b)
 const white=paint('Warm white enamel',0xe9e4d2),rope=paint('Tarred stays',0x393635,.05,.96)
 const line=paint('Hemp',0xb59463,.03,.85),pine=paint('Pitch pine',0xa26a37,.02,.59)
 const teak=paint('Teak',0x7b4b2a,.035,.47),oak=paint('Varnished timber',0x482d1e,.05,.43)
 const ochre=paint('Bronze',0xbc8a46,.64,.33),glass=paint('Daylight glass',0x345965,.46,.23)
 const brass=paint('Lettering',0xf1ca7f,.45,.4),canvas=paint('Canvas',0xbeb69e,.01,.88)
 const vermilion=paint('Red lead',0xa73321),navy=paint('Blue',0x1f3356)
 const planks=[0x997249,0xb4895a,0xad8254,0xa98056,0xab7e52].map((c,i)=>paint('Pine board '+i,c,.02,.8))
 function add(g,m,x=0,y=0,z=0){
  const mesh=new T.Mesh(g,m)
  mesh.position.set(x,y,z)
  group.add(mesh)
  return mesh
 }
 const block=(m,x,y,z,a,b,c)=>add(new T.BoxGeometry(a,b,c),m,x,y,z)
 const tube=(m,a,b,r,r2=r,n=8)=>{
  const p=new V(...a),q=new V(...b)
  const mesh=add(new T.CylinderGeometry(r2,r,p.distanceTo(q),n),m)
  mesh.position.lerpVectors(p,q,.5)
  mesh.quaternion.setFromUnitVectors(new V(0,1,0),q.sub(p).normalize())
  return mesh
 }
 const post=(m,x,y,z,h,r,r2=r,n=12)=>tube(m,[x,y,z],[x,y+h,z],r,r2,n)
 const ring=(m,x,y,z,r,w)=>add(new T.TorusGeometry(r,w,6,24),m,x,y,z)
 function grid(m,u,v,point){
  const pos=[],index=[]
  for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
   pos.push(...point(i/u,j/v,i,j))
   if(i&&j){
    const a=i*(v+1)+j
    index.push(a-v-2,a-v-1,a,a-v-2,a,a-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index);g.computeVertexNormals()
  return add(g,m)
 }
 function strand(m,fn,n,r){
  const pts=Array.from({length:n+1},(_,i)=>new V(...fn(i/n)))
  return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,5,false),m)
 }
 function span(m,a,b,r=.011,bow=.04){
  return strand(m,t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-bow*sin(PI*t),a[2]+(b[2]-a[2])*t],10,r)
 }
 function port(x,y,z,s,rad=.118){
  tube(ochre,[x,y,z],[x,y,z+s*.048],rad,rad,16)
  tube(coal,[x,y,z+s*.045],[x,y,z+s*.055],rad*.82,rad*.82,16)
  tube(glass,[x,y,z+s*.054],[x,y,z+s*.059],rad*.64,rad*.64,16)
 }
 // Keel, turn of bilge, sheer line, smooth upper plating and rubbing strakes.
 for(const s of sides){
  for(const [mat,lo,hi] of [[red,null,-.065],[oxide,-.065,.05],[black,.05,null]]){
   grid(mat,168,mat===red?16:6,(u,v)=>{
    const x=L*u,k=-curve(x,2),y=max(k,lo??k)+(max(k,hi??deck(x))-max(k,lo??k))*v
    return [x,y,s*breadth(x,y)]
   })
  }
  for(const [start,end] of [[0,13.47],[15.1,L]]){
   grid(black,92,2,(u,v)=>{
    const x=start+u*(end-start)
    return [x,deck(x)+v*(rail(x)-deck(x)),s*width(x)]
   })
   strand(rim,t=>{const x=start+t*(end-start);return [x,rail(x),s*width(x)]},74,.048)
  }
  for(const [offset,mat,r] of [[-.07,rim,.048],[-.32,black,.031],[-1.22,rim,.024]]){
   if(offset===-.07){
    for(const [from,to] of [[.04,18.14],[31.23,36.7]])strand(mat,t=>{
     const x=from+(to-from)*t,y=deck(x)+offset
     return [x,y,s*breadth(x,y)]
    },48,r)
    continue
   }
   strand(mat,t=>{
    const x=.04+t*(offset<-1?34.1:36.65),y=deck(x)+offset
    return [x,y,s*breadth(x,y)]
   },94,r)
  }
  for(let i=0;i<24;i++){
   const x=3.6+i*1.23,y=deck(x)-.62
   if(x>12.7&&x<15.3||i%7===3)continue
   port(x,y,s*(breadth(x,y)-.02),s,.113)
  }
  for(let i=0;i<184;i++){
   const x=2+.177*i,y=deck(x)-.18
   tube(rim,[x,y,s*(width(x)-.005)],[x,y,s*(width(x)+.014)],.013,.011,5)
  }
  // Cream salon side beneath the raised afterdeck.
  grid(white,44,4,(u,v)=>{
   const x=18.24+12.96*u-.12*sin(PI*v)
   return [x,deck(x)-.13+(3.75-deck(x))*v,s*(width(x)+.019)]
  })
  for(const x of [18.9,20.06,21.53,22.92,24.17,25.57,27.15,28.65,29.24,30.38])
   port(x,3.19,s*(width(x)+.014),s,.127)
  strand(oak,t=>[18.05+t*13.22,3.69,s*(width(18.05+t*13.22)+.044)],36,.073)
 }
 for(const x of [0,L])block(black,x,(rail(x)-curve(x,2))*.5,0,.047,rail(x)+curve(x,2),2*width(x))
 // Longitudinal planking terminates at the ship's sides.
 function boards(a,b,y,w){
  for(let j=-17;j<17;j++){
   grid(planks[(j*j+3*j+111)%5],64,1,(u,v)=>{
    const x=a+(b-a)*u,z=(j+v*.97)*.18
    return [x,y(x)+.016-.026*(z/3)**2,max(-w(x),min(w(x),z))]
   })
  }
 }
 grid(teak,116,2,(u,v)=>[L*u,deck(L*u)-.016,width(L*u)*(v*2-1)])
 boards(0,L,deck,width)
 grid(black,42,2,(u,v)=>[18.19+13.02*u,3.68,width(18.19+13.02*u)*(v*2-1)])
 boards(18.18,31.2,()=>3.73,width)
 for(const x of [18.23,31.17])block(black,x,3.05,0,.1,1.34,2*width(x))
 block(oxide,17.85,-2.775,0,31.24,.28,.19)
 // Single screw, stern frame, rudder and swept bronze blades.
 tube(red,[31,-2.04,0],[34.6,-2.04,0],.41,.13,20)
 tube(ochre,[34.26,-2.04,0],[34.83,-2.04,0],.18,.05,20)
 for(let j=0;j<4;j++)grid(ochre,14,12,(u,v)=>{
  const a=j*PI/2+.38*u,y=.11+.76*u,t=(v-.5)*.51*sqrt(max(.001,sin(PI*u)))
  return [34.49+t*.56, -2.04+y*cos(a)-t*sin(a),y*sin(a)+t*cos(a)]
 })
 block(red,35.29,-1.47,0,.78,2.67,.105)
 post(oxide,34.95,-2.89,0,3.38,.093)
 tube(red,[32.6,-2.9,0],[34.94,-2.9,0],.086)
 // Raised foredeck with the recessed cargo opening immediately ahead of the bridge.
 for(let j=0;j<2;j++){
  const x=4.58+6.15*j,y=deck(x)
  block(black,x,y+.14,0,2.95,.28,2.48)
  block(canvas,x,y+.34,0,2.9,.15,2.41)
  for(let k=-3;k<=3;k++)block(teak,x+k*.42,y+.43,0,.07,.05,2.44)
 }
 for(const x of [2.24,8.1,33.85]){
  const y=deck(x)
  block(rim,x,y+.085,0,1.05,.16,1.5)
  tube(coal,[x,y+.44,-.88],[x,y+.44,.88],.235,.235,20)
  for(const s of sides)for(const r of [.25,.6,.82])
   tube(rim,[x,y+.44,r*s],[x,y+.44,(r+.06)*s],.32,.32,16)
 }
 for(const s of sides){
  const x=1.1,y=2.99,z=s*(breadth(x,y)+.08)
  port(x,y,z,s,.18)
  tube(coal,[x,y,z],[x+.56,y-.62,z+s*.27],.064)
  tube(coal,[x+.16,y-.67,z+s*.12],[x+.91,y-.49,z+s*.47],.083)
  for(const dx of [.16,.91])block(coal,x+dx,y-.39,z+s*(dx*.46),.19,.39,.14).rotation.z=.24
  for(const x of [3.2,5.7,12.55,32.18,34.21])for(const dx of [-.16,.16]){
   const y=deck(x)+.03,z=s*(width(x)-.34)
   post(rim,x+dx,y,z,.37,.1)
   post(black,x+dx,y+.34,z,.04,.142)
  }
 }

 // Wheelhouse, bridge wings, and aft promenade.
 function house(x0,x1,y0,y1,w,count,front=0){
  const x=(x0+x1)/2,d=x1-x0
  block(oak,x,(y0+y1)/2,0,d,y1-y0,2*w)
  block(black,x,y1,0,d+.23,.12,w*2+.28)
  block(canvas,x,y1+.079,0,d+.1,.045,w*2+.14)
  for(const s of sides){
   for(let k=0;k<=(count*3);k++)block(teak,x0+d*k/(count*3),y0+.38,s*(w+.012),.025,.71,.025)
   for(const y of [y0+.09,y1-.98,y1-.1])block(teak,x,y,s*(w+.02),d+.04,.066,.07)
   for(let i=0;i<count;i++){
    const x=x0+(i+.5)*d/count,z=s*(w+.035),a=min(.72,d/count*.76)
    block(teak,x,y1-.55,z,a,.79,.04)
    block(glass,x,y1-.56,z+s*.035,a-.09,.69,.04)
    block(ochre,x,y1-.39,z+s*.064,a-.08,.015,.018)
    block(black,x,y1-.95,z+s*.04,a+.08,.041,.1)
   }
  }
  for(let i=0;i<front;i++){
   const z=-w+2*w*(i+.5)/front
   block(teak,x0-.041,y1-.57,z,.057,.85,w*1.75/front)
   block(glass,x0-.08,y1-.57,z,.046,.74,w*1.75/front-.1)
   block(ochre,x0-.105,y1-.46,z,.022,.022,w*1.75/front-.1)
  }
 }
 block(black,16.73,3.41,0,3.09,1.97,5.54)
 block(oak,16.55,4.37,0,3.39,.14,6.03)
 house(15.35,18.5,4.42,6.35,1.78,4,6)
 house(18.62,21.49,3.74,5.35,1.9,4)
 house(24.03,29.36,3.74,5.06,1.28,7)
 for(const s of sides){
  block(black,16.63,4.65,s*2.94,3.48,.55,.12)
  block(rim,15,4.69,s*2.34,.094,.56,1.12)
  block(white,15.47,5.05,s*2.85,.31,.23,.29)
  post(s<0?paint('Starboard lamp',0x008e5b):vermilion,15.47,5.16,s*2.86,.31,.105)
  post(rim,15.47,5.47,s*2.86,.042,.145)
  for(const x of [15.7,16.65,17.63])port(x,3.74,s*2.76,s,.152)
  for(const x of [18.5,26.81]){
   ring(white,x,4.59,2.81*s,.302,.067)
   for(let i=0;i<4;i++){
    const a=i*PI/2+.7
    const m=add(new T.TorusGeometry(.302,.071,6,5,.4),vermilion,x,4.59,2.81*s)
    m.rotation.z=a
   }
   post(white,x,3.73,2.81*s,.55,.025)
  }
  for(const [lo,hi] of [[.4,13.43],[15.05,18.15],[18.2,31.05],[31.14,36.85]]){
   const height=x=>lo===18.2?3.76:lo===15.05?4.94:rail(x)
   const up=lo===15.05?.43:.76
   const w=x=>s*(width(x)-.1)
   const n=Math.ceil((hi-lo)/.94)
   for(let k=0;k<=n;k++){
    const x=lo+k*(hi-lo)/n
    post(white,x,height(x),w(x),up,.021,.021,6)
   }
   for(const h of [.48,1])strand(h===1?white:rim,t=>{
    const x=lo+(hi-lo)*t
    return [x,height(x)+up*h,w(x)]
   },32,h===1?.029:.012)
  }
  // Two gangway openings with a narrow safety chain and hinged steps.
  span(rim,[13.45,3.15,2.97*s],[15.16,3.15,2.97*s],.016,.14)
  for(let i=0;i<4;i++)block(teak,14.24,2.58+i*.09,s*(2.98-i*.21),1.26,.075,.23)
  // Ladder up to the main deck at the stern.
  for(let i=0;i<7;i++)block(teak,31.25+i*.14,3.74-i*.171,s*1.66,.15,.069,.7)
  for(const z of [1.34,1.98])
   tube(white,[31.21,3.68,s*z],[32.22,2.49,s*z],.053)
 }
 // Emblematic tall black funnel with broad pale band and a rolled open lip.
 function funnel(y){return 22.5+(y-3.72)*.06}
 const pipe=(m,y0,y1,r0,r1)=>tube(m,[funnel(y0),y0,0],[funnel(y1),y1,0],r0,r1,48)
 pipe(black,3.7,4.41,1.16,.87)
 pipe(coal,4.4,6.99,.83,.771)
 pipe(white,6.99,8.29,.771,.748)
 pipe(black,8.29,10.12,.748,.714)
 for(const y of [4.4,6.98,8.28,10.1])pipe(rim,y,y+.061,y<5?.92:y<8?.79:.76,y<5?.92:y<8?.79:.76)
 post(paint('Funnel bore',0x060606),funnel(10.1),10.153,0,.011,.675,.675,48)
 tube(ochre,[21.63,4.6,0],[21.95,9.15,0],.061)
 post(ochre,21.95,9.11,0,.32,.09)
 for(const s of sides){
  for(const x of [19.22,26.2])span(rope,[funnel(8.35),8.35,.71*s],[x,3.77,s*2.61],.014,.02)
  // Swansneck air intakes and contrasting red-painted throats.
  for(const [x,z,h] of [[21.9,1.29,5.82],[23.91,1.39,5.72],[30.14,1.32,4.9]]){
   post(white,x,3.74,z*s,h-3.74,.143,.15,16)
   const neck=new T.CatmullRomCurve3([new V(x,h-.06,z*s),new V(x-.024,h+.19,z*s),new V(x-.24,h+.29,z*s)])
   add(new T.TubeGeometry(neck,8,.15,14),white)
   tube(white,[x-.23,h+.29,z*s],[x-.58,h+.29,z*s],.15,.31,22)
   tube(vermilion,[x-.58,h+.29,z*s],[x-.59,h+.29,z*s],.274,.274,22)
  }
 }
 // Hanging boats with clinker lips, canvas covers, iron davits and falls.
 for(const s of sides){
  const x0=26.54,z=s*2.146
  const section=u=>Math.pow(max(.0001,sin(PI*u)),.65)
  for(const side of sides){
   grid(white,30,7,(u,v)=>[x0+(u-.5)*5.19*(.83+.17*v),4.62+.25*(1-section(u))+.57*v,z+side*.68*section(u)*sqrt(v)])
   strand(teak,t=>[x0+(t-.5)*5.19,5.21+.25*(1-section(t)),z+side*.68*section(t)],30,.049)
  }
  grid(canvas,30,8,(u,v)=>[x0+(u-.5)*5.19,5.21+.25*(1-section(u))+.125*sin(v*PI),z+.68*(v*2-1)*section(u)])
  for(const dx of [-1.82,1.82]){
   const x=x0+dx
   const davit=new T.CatmullRomCurve3([new V(x,3.77,s*2.904),new V(x,5.58,s*2.904),new V(x,5.97,s*2.696),new V(x,6.02,z)])
   add(new T.TubeGeometry(davit,16,.064,9),white)
   for(const side of sides)tube(line,[x,6.02,z],[x,5.26,z+side*.411],.018)
   tube(ochre,[x-.05,5.88,z],[x+.05,5.88,z],.092)
  }
 }
 // Fore and aft derricks, two-part tackle, shrouds, ratlines, forestay.
 for(const [x,top,hinge,boom] of [[7.6,14.33,4.47,13.88],[28.85,14.09,5.87,32.35]]){
  const base=x<15?deck(x):5.06,end=x<15?8.56:9.87
  post(pine,x,base,0,top-base,.147,.044,16)
  for(const y of [base,hinge,end+.42,top-.05])post(rim,x,y,0,.14,y===top-.05?.073:.158)
  tube(pine,[x,hinge,0],[boom,end,0],.104,.075,14)
  tube(rim,[boom-.13,end,0],[boom+.13,end,0],.091)
  span(rope,[x,end+.59,0],[boom,end,0],.021,.088)
  span(rope,[x,hinge-.55,0],[boom,end-.16,0],.017,.054)
  post(ochre,boom,end-.67,0,.58,.018)
  ring(rim,boom,end-.74,0,.086,.025)
  const y=x<15?9.67:10.55
  tube(pine,[x,y,-1.4],[x,y,1.4],.043)
  for(const s of sides){
   for(const dx of [-.47,.47])tube(rope,[x+dx,x<15?3.33:3.75,2.76*s],[x,y+.12,0],.016)
   for(let i=0;i<16;i++){
    const f=i*.049,h=(x<15?3.33:3.75)*(1-f)+(y+.12)*f
    tube(rope,[x-.47*(1-f),h,2.76*s*(1-f)],[x+.47*(1-f),h,2.76*s*(1-f)],.011,.011,5)
   }
   span(line,[x,y,s*1.36],[x-.28,base+.32,1.41*s],.013,.05)
   span(rope,[x,top-.37,.02*s],[x+(x<15?-5.02:4.22),x<15?4.07:3.78,.96*s],.015,.08)
  }
  post(white,x,y+.25,0,.23,.121)
 }
 span(rope,[7.6,14.27,0],[28.85,14.04,0],.012,.53)
 tube(pine,[36.01,2.79,0],[36.77,6.04,0],.061,.028)
 // Norwegian ensign, subdivided on the cross boundaries.
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  const cols=[0,6,7,9,10,22],rows=[0,6,7,9,10,16]
  const mat=i===2||j===2?navy:i===0||i===4?j===0||j===4?vermilion:white:white
  grid(mat,6,3,(u,v)=>{
   const a=(cols[i]+u*(cols[i+1]-cols[i]))/22,b=(rows[j]+v*(rows[j+1]-rows[j]))/16
   return [36.72+1.78*a-.29*b,5.97-1.3*b-.43*a+.07*sin(tau*a)*a,.24*a*sin(a*8+1.3*b)]
  })
 }
 // Raised ship name. Individual strokes follow the flare on both sides.
 const letters={M:'0600234046',A:'062046 1434',S:'400003434606',F:'060040 0333',J:'404536160504',O:'0006464000',R:'0600404303 2346',D:'06003041453606'}
 for(const s of sides)for(const [i,ch] of Array.from('MASFJORD').entries()){
  const mark=(a,b)=>{
   const x=1.46+((s>0?i:8-i)*.282+s*a*.052)
   const y=rail(x)-.184-b*.05
   return [x,y,s*(width(x)+.04)]
  }
  for(const str of letters[ch].split(' '))for(let k=2;k<str.length;k+=2)
   tube(brass,mark(+str[k-2],+str[k-1]),mark(+str[k],+str[k+1]),.02,.02,6)
 }
 group.position.x=-L/2
 group.updateMatrixWorld(true)
 return group
}
