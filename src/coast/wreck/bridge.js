import * as T from '../../../vendor/three/three.module.js'
import {random} from './common.js'
import {markings} from './hull.js'

const V=T.Vector3, up=new V(0,1,0)
const rust=0x856049, oxide=0x694639, iron=0x574f46, crust=0xa07d55
const bronze=0x928461, patina=0x637869, shadow=0x403b35
const oak=0x685241,grain=0x88745a,tar=0x363632
const mix=(a,b,t)=>a.clone().lerp(b,t)
const shift=(p,dir,d)=>p.clone().addScaledVector(dir,d)

// The frame is racked both fore-and-aft and athwartships. Work in each
// opening's own coordinates so that the beads, glass and hinge pins follow.
function bay(a,b,c,d,normal){
 return (u,v,h=0)=>mix(mix(a,b,u),mix(c,d,u),v).addScaledVector(normal,h)
}

function batten(w,a,b,out,width,depth,color,detail=false){
 const axis=b.clone().sub(a).normalize(),across=out.clone().cross(axis).normalize()
 const basis=new T.Matrix4().makeBasis(axis,across,axis.clone().cross(across))
 const g=new T.BoxGeometry(a.distanceTo(b),width,depth)
 w.add(g.applyMatrix4(basis).translate(...mix(a,b,.5).toArray()),color,detail)
}

// Waterlogged boarding. Each strip of grain ends separately at a fracture.
// Model the backs, bevels and end grain too, visible through missing boards.
function boards(w,at,lengths,tint,thickness,fracture,rand){
 const xyz=[],rgb=[],ix=[],color=new T.Color()
 const point=(p,hex,t)=>{
  color.setHex(hex).multiplyScalar(t)
  rgb.push(color.r,color.g,color.b)
  return xyz.push(...p.toArray())/3-1
 }
 const quad=(a,b,c,d)=>ix.push(a,b,d,b,c,d)
 lengths.forEach((length,i)=>{
  if(!length)return
  const light=.72+rand()*.49,warp=rand()*.013
  let prev
  for(const u of [.021,.075,.33,.57,.93,.979]){
   const x=(i+u)/lengths.length,edge=u<.07||u>.94
   const split=length<1,tip=length+(split?fracture*(rand()-.5):0)
   const height=warp*tip+(split?.012*(rand()-.5):0)
   const faded=light*(edge?.44:.74+rand()*.5)
   const back=point(at(x,0,-thickness),shadow,.74)
   const heel=point(at(x,0,edge?-.005:0),tint,.72*faded)
   const face=point(at(x,tip*.78,height*.51-(edge?.006:0)),tint,faded)
   const lip=point(at(x,tip,height-(edge?.006:0)),split?grain:tint,.9*faded)
   const end=point(at(x,tip,height-thickness),oak,.81*faded)
   if(prev){
    const [a,b,c,d,e]=prev
    quad(a,b,heel,back)
    quad(b,c,face,heel)
    quad(c,d,lip,face)
    quad(d,e,end,lip)
    quad(e,a,back,end)
   }
   if(edge){
    if(!prev){
     quad(back,end,face,heel)
     ix.push(end,lip,face)
    }else{
     quad(back,heel,face,end)
     ix.push(face,lip,end)
    }
   }
   prev=[back,heel,face,lip,end]
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix)
 g.computeVertexNormals()
 w.add(g,null)
}

function sash(w,at,normal,broken){
 const rail=(u,v,s,t,h,width,depth,tint,detail=false)=>
  batten(w,at(u,v,h),at(s,t,h),normal,width,depth,tint,detail)
 for(const x of [.085,.915]){
  const end=broken&&x>.5?.42:.932
  rail(x,.065,x,end,0,.063,.088,oak)
  rail(x,.081,x,end,.045,.029,.022,grain,true)
  rail(x,.081,x,end,-.045,.017,.021,grain,true)
 }
 rail(.041,.065,.959,.065,0,.062,.098,oak)
 rail(.022,.015,.98,.015,.044,.042,.113,grain)
 rail(.043,.936,broken?.47:.96,.936,0,.071,.085,oak)
 // Part of the horizontal brass glazing bar has pulled free.
 rail(.1,.675,broken?.53:.9,broken?.574:.675,-.014,.022,.034,bronze)
 if(!broken)rail(.114,.675,.905,.675,.011,.037,.024,oak,true)
 for(const t of broken?[.17]:[.17,.79]){
  rail(.905,t,.985,t,.048,.092,.014,patina,true)
  w.tube(at(.956,t-.062,.059).toArray(),at(.956,t+.062,.059).toArray(),.015,bronze,true,6)
 }
 // Small triangles of opaque fouled glass are still held in the rebates.
 const xyz=[]
 for(const tri of broken?[
  [[.094,.079],[.404,.078],[.097,.294]],
  [[.69,.083],[.91,.08],[.91,.175]]
 ]:[
  [[.094,.079],[.85,.078],[.465,.17]],[[.094,.079],[.465,.17],[.094,.45]],
  [[.675,.908],[.9,.915],[.906,.701]],[[.247,.67],[.1,.674],[.104,.426]]
 ])for(const [u,v] of tri)xyz.push(...at(u,v).toArray())
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.computeVertexNormals()
 w.add(g,0x445858,true)
}

// Turned profiles, including the shaped shoulders of each handgrip.
// Only the two ends need caps, even on multi-part castings.
function turned(w,origin,axis,profile,n=8,detail=true){
 const xyz=[],rgb=[],index=[],c=new T.Color()
 profile.forEach(([y,r,hex],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n
   xyz.push(r*Math.sin(a),y,r*Math.cos(a))
   c.setHex(hex).multiplyScalar(1+.14*Math.sin(4*a+i*.67))
   rgb.push(c.r,c.g,c.b)
   if(i){
    const x=i*n+j,y=i*n+(j+1)%n
    index.push(x-n,y-n,x,x,y-n,y)
   }
  }
 })
 const top=(profile.length-1)*n
 for(let j=1;j<n-1;j++)index.push(0,j+1,j,top,top+j,top+j+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 g.computeVertexNormals()
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis))
 w.add(g.translate(...origin.toArray()),null,detail)
}

// UBB-KK-N-306-109 shows a second, smaller name on the port bridge wing.
// Reuse the bow's letterforms on a tighter pitch, just forward of centre.
function wingName(w){
 for(const [i,shape] of markings().entries()){
  const g=new T.ExtrudeGeometry(shape,{depth:.014,bevelSize:.002,bevelThickness:.002,bevelSegments:1})
  g.scale(.738,.823,1).translate(15.634+i*.196,4.392,3.031)
  w.add(g,[0xc4b388,0xab986d,0x978760,0xb5a074][i%4])
 }
}

function wings(w,rand){
 for(const side of [1,-1]){
  const at=(x,y,z=3.015)=>[x,y,side*z]
  // The photographs show a deep, nearly black fascia over three
  // sidelights. Box the edge back into the deckhead above the ports.
  w.box(at(16.61,4.495),[3.434,.874,.036],0x373734)
  w.box(at(16.61,4.067,2.89),[3.434,.05,.288],iron)
  w.box(at(16.61,4.065,3.026),[3.448,.054,.033],oxide)
  w.box(at(16.61,4.93,2.956),[3.452,.067,.163],oak)
  w.box(at(14.95,4.203,2.407),[.09,.31,1.18],iron)
  w.box(at(18.307,4.49,2.873),[.04,.865,.277],iron)
  for(const x of [15.24,16.18,17.15,18.20]){
   const a=new V(...at(x,3.82,2.756)),b=new V(...at(x,4.056,2.968))
   batten(w,a,b,new V(1,0,0),.062,.053,rust)
   w.box(at(x,3.925,2.777),[.117,.242,.034],oxide,true)
   w.box(at(x,4.702,2.871),[.066,.46,.053],oxide)
   w.tube(at(x,4.904,2.871),at(x,4.449,2.721),.021,iron,true,6)
  }
  // Raised nuts protruding from damaged lips, as on the exposed beams
  // in Dykking's underwater photograph. Leave some vacant fastener holes.
  for(let i=0;i<24;i++){
   const x=14.98+.14*i
   if(rand()>.21)w.tube(at(x,4.077,3.032),at(x,4.077,3.057),.014,rust,true,5,.011)
   if(rand()>.44)w.tube(at(x,4.953,2.975),at(x,4.98+rand()*.031,2.975),.019,iron,true,6)
  }
  for(const x of [15.7,16.65,17.63]){
   const brow=new T.TorusGeometry(.173,.018,5,13,Math.PI*.91)
   brow.rotateZ(.118).translate(...at(x,3.742,2.795))
   w.add(brow,iron,true)
  }
 }
 wingName(w)
}

// The lower house between the bridge and the uptake has folded inwards.
// Its footprint and four side bays come from the afloat reconstruction.
// Keep the loose frames below the lip of the raised collision surface.
function deckhouse(w){
 const rand=random(1907),length=.696
 for(const s of [-1,1]){
  const at=(x,y,z)=>new V(x,y,z*s)
  const sill=[],head=[],feet=[]
  w.box([20.017,3.792,1.864*s],[2.881,.115,.087],iron)
  w.box([20.017,3.853,1.864*s],[2.881,.027,.132],rust)
  for(let i=0;i<5;i++){
   const x=18.625+i*length
   const bottom=at(x,3.859,1.861)
   const ledge=at(x-.007,3.884+.044*Math.sin(i+s),1.193)
   const crown=at(x-.01,3.865+.065*Math.cos(i*1.07),.374+i*.024)
   feet.push(bottom)
   sill.push(ledge)
   head.push(crown)
   batten(w,bottom,ledge,up,.084,.096,iron)
   if(s===1||i===0||i===4)batten(w,ledge,crown,up,.087,.094,oak)
   else batten(w,ledge,mix(ledge,crown,.14+rand()*.41),up,.071,.076,oxide)
   if(i===0)continue
   const port=s===1
   const a=feet[i-1],b=sill[i-1],c=head[i-1]
   batten(w,b,ledge,up,.109,.089,oak)
   // Recessed timber panel and bronze handle on the remaining door.
   if(port&&i===1){
    const door=bay(a,bottom,b,ledge,up)
    boards(w,door,[1,1,1,.84,.71],grain,.044,.19,rand)
    for(const u of [.124,.876])batten(w,door(u,.09,.024),door(u,.91,.024),up,.052,.041,oak)
    for(const v of [.1,.9])batten(w,door(.095,v,.026),door(.91,v,.026),up,.057,.043,oak)
    const pin=door(.904,.826,.04)
    w.tube(pin.toArray(),shift(pin,up,.063).toArray(),.018,bronze,true,7)
    w.tube(shift(pin,up,.061).toArray(),door(.733,.793,.097).toArray(),.019,patina,true,7,.014)
   }else if(i!==3){
    const heights=port?[1,.82,.4,.73,1]:[.16,.39,.24,.14,.31]
    boards(w,bay(a,bottom,b,ledge,up),heights,oak,.038,.2,rand)
   }
   if(port){
    if(i!==3)batten(w,c,crown,up,.084,.085,tar)
    else batten(w,c,mix(c,crown,.39),up,.087,.085,rust)
    if(i<=2)sash(w,bay(b,ledge,c,crown,up),up,i===2)
    else if(i===4){
     batten(w,shift(b,up,.048),shift(ledge,up,.048),up,.067,.029,grain)
     batten(w,mix(b,c,.68),mix(ledge,crown,.68),up,.031,.026,bronze)
    }
   }
  }
  // A line of sheared studs marks each exposed flange.
  for(let i=0;i<21;i++){
   if(rand()<.34)continue
   const x=18.659+i*.133
   w.tube([x,3.856,s*1.904],[x,3.892+rand()*.033,s*1.904],.017,iron,true,6)
  }
 }
 for(const x of [18.633,21.294]){
  w.box([x,3.77,0],[.088,.1,3.703],iron)
  w.box([x,3.811,0],[.123,.018,3.695],oxide)
 }
 // A section of roof timber slipped over the broken starboard lights.
 const rake=bay(new V(18.68,3.954,-1.07),new V(18.68,3.933,-.36),
  new V(21.29,3.932,-1.53),new V(21.26,3.821,-.78),up)
 boards(w,rake,[.53,.72,.66,.44,.31],grain,.054,.12,rand)
 batten(w,rake(0,.083,.012),rake(1,.083,.012),up,.057,.027,oxide)
}

function bridgeDeck(w){
 const rand=random(475)
 // Pitch pine reaches the bridge wings. Some boards have lifted along
 // the outside edge, exposing the older dark deck below the caulking.
 const sole=(u,v,h)=>new V(14.89+3.31*v,4.454+h,5.77*(u-.5))
 boards(w,sole,[.68,.76,.55,.29,0,.47,.83,1,1,.93,1,.62,.71,.61,.87,1,1,1,1,
  1,.82,.73,.53,.74,1,.61,.45,1,1,1,1,.8,.62,0],grain,.026,.12,rand)
 // A fallen sash under the buckled port rafter and the ripped strip of
 // roof beneath it. The broken tongues lie across the deck seams.
 const frame=bay(new V(16.53,4.514,1.07),new V(16.79,4.492,1.61),
  new V(17.27,4.505,.69),new V(17.53,4.486,1.23),up)
 sash(w,frame,up,true)
 const pieces=bay(new V(17.48,4.508,-1.637),new V(17.795,4.488,-1.264),
  new V(16.65,4.486,-.797),new V(16.996,4.462,-.524),up)
 boards(w,pieces,[.74,.91,.56,.4],oak,.046,.24,rand)
 batten(w,pieces(-.02,.06,.009),pieces(1.07,.06,.009),up,.052,.023,iron)
 for(let j=0;j<4;j++){
  const at=h=>pieces((j+.5)/4,.06,h).toArray()
  w.tube(at(.015),at(.037),.015,oxide,true,5,.009)
 }
 // A length of slack wire drops from the starboard frame and settles
 // against the coaming at the back of the wheelhouse.
 const wire=new T.CatmullRomCurve3([
  new V(17.337,4.918,-2.04),new V(17.25,4.708,-1.943),new V(17.105,4.504,-1.844),
  new V(16.88,4.472,-1.62),new V(16.94,4.478,-1.379),new V(17.28,4.521,-1.226),
  new V(17.41,4.502,-.93),new V(17.531,4.469,-.757),new V(17.85,4.47,-.586),
  new V(18.135,4.477,-.631)
 ])
 w.add(new T.TubeGeometry(wire,32,.012,5),iron,true)
 for(let i=0;i<19;i++){
  if(rand()<.26)continue
  const z=-1.644+i*.181
  w.tube([18.169,4.444,z],[18.169,4.49+rand()*.027,z],.019,rust,true,6,.016)
 }
}

// Surviving bridge outline follows the six forward and four side bays in
// the afloat model. The failure pattern and exposed fittings are conjectural.
export function bridge(w){
 const rand=random(1726)
 const forward=new V(-1,0,0),port=new V(0,0,1),starboard=new V(0,0,-1)
 wings(w,random(109))
 deckhouse(w)
 bridgeDeck(w)

 // Angle iron. Each flange follows its bent member, including the short
 // returns visible through the open window bays.
 function angle(a,b,normal,color=rust,size=.073){
  const axis=b.clone().sub(a).normalize(),along=normal.clone().cross(axis).normalize()
  const face=axis.clone().cross(along)
  const basis=new T.Matrix4().makeBasis(axis,along,face)
  const mid=mix(a,b,.5),length=a.distanceTo(b),lip=size*.21
  function flange(h,d,y,z,c){
   const p=mid.clone().addScaledVector(along,y).addScaledVector(face,z)
   const g=new T.BoxGeometry(length+.009,h,d)
   w.add(g.applyMatrix4(basis).translate(p.x,p.y,p.z),c)
  }
  flange(size,lip,0,0,color)
  flange(lip,.8*size,(size-lip)*.5,-size*.48,iron)
  if(length>.2)for(const end of [a,b]){
   const p=mix(end,mid,.12/length)
   if(p.y<4.43)continue
   w.tube(p.toArray(),p.addScaledVector(face,lip*1.12).toArray(),.014,crust,true,6,.009)
  }
 }

 // Thin, torn remnants of the lower panels fold out between surviving
 // uprights. Vary the height and the oxidised edge independently.
 function panel(a,b,c,d,out,heights){
  const pos=[],rgb=[],index=[]
  const point=(p,color,tint)=>{
   const col=new T.Color(color).multiplyScalar(tint)
   pos.push(p.x,p.y,p.z)
   rgb.push(col.r,col.g,col.b)
  }
  heights.forEach((h,i)=>{
   const u=i/(heights.length-1)
   const lo=mix(a,b,u),hi=mix(c,d,u)
   const fold=Math.sin(u*Math.PI)*(.036+rand()*.09)
   const base=lo.addScaledVector(out,-.021)
   const edge=mix(base,hi,h).addScaledVector(out,fold-.018)
   const light=.7+rand()*.48
   point(base,shadow,light)
   point(mix(base,edge,.86),oxide,light)
   point(edge,rand()<.4?rust:crust,light)
   point(edge.clone().addScaledVector(out,-.018),iron,light)
   if(i)for(let j=0;j<3;j++){
    const k=(i-1)*4+j
    index.push(k,k+4,k+1,k+1,k+4,k+5)
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  g.computeVertexNormals()
  w.add(g,null)
 }

 const foot=[],sill=[],head=[]
 for(let i=0;i<=6;i++){
  const z=1.78*(i/3-1)
  foot.push(new V(15.35,4.42,z))
  sill.push(new V(15.31+.02*i,[5.04,4.73,4.94,5.32,5.34,5.35,5.33][i],z-.08))
  head.push(new V(15.46+.027*i,[5.43,4.94,5.18,5.68,6.11,6.24,6.29][i],z-.26))
  angle(foot[i],sill[i],forward,i%2?oxide:rust)
  if(i!==1)angle(sill[i],head[i],forward,iron,.056)
  if(i===0)continue
  if(i>=4)angle(sill[i-1],sill[i],forward,crust,.081)
  if(i>=5)angle(head[i-1],head[i],forward,oxide,.107)
 }
 angle(foot[0],foot[6],forward,oxide,.094)
 // Broken lintel over the missing central panes.
 angle(head[4],new V(15.6,5.81,-.14),forward,rust,.095)
 for(const [i,edge] of [
  [0,[.78,.82,.42,.63,.57,.32,.23]],
  [2,[.17,.19,.08,.12,.23,.25,.48,.83]],
  [3,[.87,.71,.62,.66,.32,.54,.78,.99]]
 ])panel(foot[i],foot[i+1],sill[i],sill[i+1],forward,edge)

 const corner=new V(16.36,6.14,1.48),breakPoint=new V(17.12,5.73,1.23)
 const p1=new V(16.1,4.42,1.78),p2=new V(16.86,4.42,1.78)
 const q1=new V(16.22,5.31,1.68),q2=new V(16.96,5.17,1.56)
 angle(foot[6],p2,port,iron,.108)
 angle(p1,q1,port,oxide)
 angle(q1,corner,port,rust,.054)
 angle(p2,q2,port)
 angle(q2,breakPoint,port,iron,.053)
 angle(head[6],corner,port,oxide,.108)
 angle(corner,breakPoint,port,oxide,.095)
 angle(sill[6],q1,port,iron,.083)
 angle(q1,q2,port,iron,.079)
 angle(breakPoint,new V(18.08,4.43,.93),port,rust,.087)
 // The port corner has held together. The starboard lights and most
 // of the timber below them have gone with the falling roof.
 const timber=random(1848)
 boards(w,bay(foot[6],p1,sill[6],q1,port),[1,1,1,.94,.76,.31],oak,.045,.17,timber)
 boards(w,bay(p1,p2,q1,q2,port),[.28,.64,.39,.3,0,.13],oak,.043,.18,timber)
 for(const i of [4,5]){
  const at=bay(foot[i],foot[i+1],sill[i],sill[i+1],forward)
  boards(w,at,i===4?[.24,.51,0,.1,.19]:[1,.89,.94,1,1],oak,.041,.14,timber)
  sash(w,bay(sill[i],sill[i+1],head[i],head[i+1],forward),forward,i===4)
 }
 sash(w,bay(sill[6],q1,head[6],corner,port),port,false)
 sash(w,bay(q1,q2,corner,breakPoint,port),port,true)
 // Two rafters are still joined at one end. The aft cross member has
 // buckled onto the deck behind the helm.
 const rafter=new V(16.54,5.95,.53)
 angle(corner,rafter,up,oxide,.066)
 // Slightly projecting roof seen from both sides in the archive views.
 // The remaining boards overhang the eaves and expose the cut joists.
 const roof=bay(head[6],head[4],corner,rafter,up)
 const cover=(u,v,h)=>roof(u*1.08-.099,v*1.28-.161,h+.061)
 boards(w,cover,[1,1,.94,.73,.41,.67,.34,.28,.11],grain,.043,.16,timber)
 for(const [a,b] of [[cover(0,0,-.025),cover(.96,0,-.025)],[cover(0,0,-.025),cover(0,1,-.025)]]){
  batten(w,a,b,up,.072,.114,tar)
  batten(w,shift(a,up,.048),shift(b,up,.048),up,.091,.029,grain,true)
 }
 // The pale fitting on the roof is indistinct in UBB-KK-N-306-109.
 // Leave a short socket on the surviving corner without assigning a use.
 const socket=cover(.225,.61,0)
 const across=cover(.325,.61,0).sub(socket).normalize()
 const roofNormal=cover(.225,.71,0).sub(socket).cross(across).normalize()
 const fore=across.clone().cross(roofNormal)
 turned(w,socket,roofNormal,[
  [-.024,.12,shadow],[.018,.124,iron],[.032,.118,crust],[.035,.068,patina],
  [.089,.065,bronze],[.102,.074,0xb6aa8e],[.108,.056,0xab9d7f],[.047,.05,tar]
 ],12)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+.31
  const p=shift(socket,across,.095*Math.sin(a)).addScaledVector(fore,.095*Math.cos(a))
  w.tube(shift(p,roofNormal,.028).toArray(),shift(p,roofNormal,.051).toArray(),.013,rust,true,6)
 }
 const knee=new V(17.56,5.17,.09)
 angle(breakPoint,knee,up,iron,.065)
 angle(knee,new V(17.66,4.43,-1.26),up,rust,.064)
 const aft=new V(18.16,4.42,-1.78),post=new V(17.43,4.42,-1.78)
 const twist=new V(17.32,5.02,-2.09),end=new V(18.07,5.16,-2.07)
 angle(foot[0],aft,starboard,oxide,.11)
 angle(sill[0],new V(16.17,4.44,-2.11),starboard,iron)
 angle(post,twist,starboard)
 angle(aft,end,starboard,oxide)
 angle(twist,end,starboard,iron,.084)
 panel(post,aft,twist,end,starboard,[.99,.93,.79,.39,.62,.74,.96])
 angle(aft,new V(18.18,4.42,1.78),forward,iron,.086)

 // Riveted corner knees on the surviving window openings.
 function kneePlate(p,a,b,n){
  const vertices=[p,mix(p,a,.19/p.distanceTo(a)),mix(p,b,.19/p.distanceTo(b))]
  const xyz=[]
  for(const depth of [.003,.024])for(const v of vertices){
   xyz.push(...v.clone().addScaledVector(n,depth).toArray())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex([0,1,2,3,5,4,0,3,1,1,3,4,1,4,2,2,4,5,2,5,0,0,5,3])
  const plate=g.toNonIndexed()
  plate.computeVertexNormals()
  w.add(plate,oxide)
  for(const v of vertices){
   const q=mix(v,p,.25)
   w.tube(q.toArray(),q.addScaledVector(n,.039).toArray(),.016,rust,true,7,.011)
  }
 }
 kneePlate(head[6],head[5],sill[6],forward)
 kneePlate(head[5],head[4],sill[5],forward)
 kneePlate(sill[4],head[4],sill[5],forward)
 kneePlate(corner,q1,head[6],port)
 kneePlate(q1,q2,p1,port)
 kneePlate(end,twist,aft,starboard)

 // Flanged casting and steering drum. Only a portion of the corroded
 // steering wheel rim survives. The broken spokes meet the same axle.
 const x=16.23,y=5.32,hub=16.57
 w.box([x,4.47,0],[.57,.092,.56],oxide)
 turned(w,new V(x,4.5,0),up,[
  [0,.236,shadow],[.058,.247,iron],[.103,.239,oxide],[.132,.211,bronze],
  [.189,.176,patina],[.216,.166,iron],[.237,.166,patina],[.54,.124,patina],
  [.587,.13,bronze],[.61,.159,shadow],[.631,.153,bronze],[.77,.151,iron]
 ],18,false)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,at=(r,h)=>[x+r*Math.cos(a),h,r*Math.sin(a)]
  w.tube(at(.216,4.619),at(.168,4.71),.025,iron,true,6,.016)
  w.tube(at(.164,4.71),at(.126,5.029),.017,patina,true,6,.012)
 }
 w.tube([16.01,y,0],[16.39,y,0],.168,iron,false,16)
 w.tube([16.37,y,0],[16.45,y,0],.19,bronze,false,16,.165)
 turned(w,new V(16.44,y,0),new V(1,0,0),[
  [0,.067,shadow],[.058,.071,patina],[.066,.106,bronze],[.087,.11,bronze],
  [.102,.095,patina],[.155,.095,iron],[.163,.106,bronze],[.183,.106,bronze],
  [.198,.085,patina],[.205,.061,patina],[.212,.061,bronze]
 ],16,false)
 w.tube([16.649,y,0],[16.691,y,0],.048,iron,false,6)
 w.tube([16.689,y,0],[16.702,y,0],.029,bronze,true,10,.023)
 const phase=.14
 const rim=(r,thick,dx,color,detail)=>{
  const g=new T.TorusGeometry(r,thick,detail?4:8,32,Math.PI*1.47)
  g.rotateZ(phase-.055).rotateY(Math.PI/2).translate(hub+dx,y,0)
  w.add(g,color,detail)
 }
 rim(.399,.034,0,iron,false)
 rim(.398,.009,.032,bronze,true)
 rim(.398,.009,-.032,patina,true)
 for(const a of [phase-.055,phase-.055+Math.PI*1.47]){
  const p=new V(hub,y+.399*Math.sin(a),-.399*Math.cos(a))
  const tangent=new V(0,Math.cos(a),Math.sin(a))
  w.tube(shift(p,tangent,-.007).toArray(),shift(p,tangent,.007).toArray(),.034,oxide,true,8)
 }
 for(let i=0;i<8;i++){
  const a=phase+i*Math.PI/4
  const radial=new V(0,Math.sin(a),-Math.cos(a))
  const profile=[[.084,.029,shadow],[.113,.031,bronze],[.126,.03,patina],[.14,.019,patina]]
  if(i<6)profile.push([.205,.022,patina],[.32,.013,bronze],[.34,.021,patina],[.355,.03,bronze],
   [.368,.027,patina],[.38,.04,bronze],[.411,.04,patina],[.425,.032,bronze])
  else profile.push([i===6?.19:.27,.014,iron])
  turned(w,new V(hub,y,0),radial,profile,8,false)
  if(i<6){
   const grip=[[.417,.023,iron],[.437,.028,bronze],[.45,.026,bronze]]
   if(i===0||i===2||i===3||i===5)grip.push([.458,.018,oak],[.51,.025,grain],
    [.548,.028,oak],[.565,.026,grain],[.577,.016,oak])
   turned(w,new V(hub,y,0),radial,grip)
  }
  const lug=(x,r)=>[x,y+r*Math.sin(a),-r*Math.cos(a)]
  w.tube(lug(16.442,.137),lug(16.47,.137),.016,oxide,true,6)
  w.tube(lug(16.623,.087),lug(16.643,.087),.009,iron,true,6)
 }
 for(const dx of [-1,1])for(const dz of [-1,1]){
  const a=x+dx*.23,b=dz*.22
  w.tube([a,4.51,b],[a,4.549,b],.028,iron,true,6)
 }
 // Paired conduits with distorted deck glands.
 for(const s of [-1,1]){
  const points=[[16.05,5.28,.11*s],[15.98,5.21,.126*s],[15.96,5.04,.151*s],
    [15.97,4.64,.183*s],[15.87,4.56,.194*s],[15.74,4.53,.17*s],[15.71,4.423,.17*s]]
  const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
  w.add(new T.TubeGeometry(path,17,.026,7),s>0?bronze:rust)
  w.tube([15.71,4.424,.17*s],[15.71,4.487,.17*s],.071,iron,false,10,.061)
  for(const t of [.25,.52,.79]){
   w.tube(path.getPoint(t-.021).toArray(),path.getPoint(t+.021).toArray(),.036,iron,true,9)
  }
 }

 // Slumped twin-face order transmitter with a patinated bezel and
 // irregular remnants of the dial. No lettering survives.
 const base=new V(15.93,4.43,-1.07),dial=new V(15.81,5.38,-1.22)
 turned(w,base,dial.clone().sub(base).normalize(),[
  [0,.195,iron],[.074,.193,iron],[.088,.176,bronze],[.094,.136,shadow],
  [.123,.126,patina],[.17,.084,patina],[.19,.089,bronze],[.21,.086,patina],
  [.588,.056,patina],[.612,.063,iron],[.65,.063,bronze],[.685,.091,patina],[.796,.108,iron]
 ],14,false)
 const axis=new V(.976,.11,-.188).normalize()
 const along=axis.clone().cross(up).normalize(),vertical=along.clone().cross(axis)
 const centre=d=>dial.clone().addScaledVector(axis,d).toArray()
 const point=(a,r,x)=>dial.clone().addScaledVector(axis,x)
  .addScaledVector(along,r*Math.sin(a)).addScaledVector(vertical,r*Math.cos(a))
 w.tube(centre(-.079),centre(.079),.228,patina,false,20)
 for(const s of [-1,1]){
  w.tube(centre(s*.076),centre(s*.104),.24,bronze,false,20)
  w.tube(centre(s*.102),centre(s*.111),.213,shadow,false,20)
  w.tube(centre(s*.109),centre(s*.149),.048,patina,true,10,.033)
  const lip=new T.TorusGeometry(.212,.008,5,28)
  lip.applyQuaternion(new T.Quaternion().setFromUnitVectors(port,axis))
  w.add(lip.translate(...centre(.112*s)),patina,true)
  for(let i=-5;i<=5;i++){
   const a=i*.316
   if(i!==-3&&i!==2){
    // Wedges of old enamel cling to the order scale. Missing sectors
    // expose the oxidised backing plate, with no legible order implied.
    const xyz=[]
    for(const k of [-1,0,1]){
     const theta=a+k*.147
     for(const r of [.102+.021*timber(),.198-.017*timber()])
      xyz.push(...point(theta,r,.114*s).toArray())
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setIndex([0,1,2,2,1,3,2,3,4,4,3,5])
    g.computeVertexNormals()
    w.add(g,i<0?0x95634c:i===4?0x79705a:0xb9af8d,true)
   }
   if(i%2===0)w.tube(point(a,.225,.102*s).toArray(),point(a,.225,.117*s).toArray(),.011,iron,true,6)
   w.tube(point(a+.158,.086,.112*s).toArray(),point(a+.158,.187,.112*s).toArray(),.005,bronze,true,5)
  }
  const lever=-.61
  const stem=(r,h)=>point(lever,r,h*s)
  batten(w,stem(-.079,.124),stem(.259,.124),axis,.029,.018,patina)
  w.tube(stem(.242,.123).toArray(),stem(.276,.123).toArray(),.025,bronze,true,7,.021)
  w.tube(centre(.131*s),centre(.153*s),.024,bronze,true,6)
 }
 const handle=point(-.61,.262,0)
 w.tube(shift(handle,axis,-.136).toArray(),shift(handle,axis,.139).toArray(),.017,bronze,false,8)
 turned(w,handle,axis,[
  [-.084,.02,iron],[-.069,.026,bronze],[-.058,.026,oak],[0,.03,grain],
  [.064,.025,oak],[.074,.029,iron],[.082,.021,bronze]
 ])

 // Brass speaking tube by the port light. Like the wheel and order
 // transmitter, its form is suggested by surviving steamer fittings.
 const pipe=new T.CatmullRomCurve3([
  new V(15.78,4.441,1.41),new V(15.76,4.88,1.44),new V(15.72,5.23,1.46),
  new V(15.71,5.45,1.45),new V(15.75,5.53,1.42),new V(15.81,5.54,1.39)
 ])
 w.add(new T.TubeGeometry(pipe,12,.033,8),patina)
 w.tube([15.78,4.434,1.41],[15.78,4.53,1.41],.095,iron,false,10,.066)
 const mouth=pipe.getPoint(1),dir=pipe.getTangent(1)
 turned(w,mouth,dir,[
  [-.022,.04,iron],[.024,.048,bronze],[.076,.087,patina],[.09,.094,bronze],
  [.102,.09,bronze],[.102,.079,bronze],[.069,.062,shadow],[.032,.033,tar]
 ],12,false)
 w.tube(shift(mouth,dir,.032).toArray(),shift(mouth,dir,.035).toArray(),.034,0x121918,true,12)
 w.tube([15.464,5.336,1.434],[15.724,5.336,1.46],.017,iron,true,6)
 w.tube(pipe.getPoint(.732).toArray(),pipe.getPoint(.781).toArray(),.045,bronze,true,9)
}
