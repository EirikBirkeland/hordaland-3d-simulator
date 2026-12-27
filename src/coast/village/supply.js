// Shore stores. All line is stowed. The centre of the pier and the
// water-side edge of each timber landing stay free for foot traffic.
const tau = 2*Math.PI
const iron = 0x2c3638, hemp = 0xc5aa77, teal = 0x39756b, linen = 0xdad1b4

function stow(v,deck,u,f,w,d,h,yaw) {
  const frame = deck.local(u,0,f,yaw)
  const {x,y,z}=frame
  v.ctx.blocks.push({x,z,yaw:frame.yaw,w,d,bottom:y,top:y+h})
  const g=frame.near(210)
  g.shadow(0,.005,0,w+.19,d+.16,.51)
  g.shadow(.15*h,.004,-.1*h,w+.3*h,d+.33*h,.21)
  return g
}

// Surface of revolution with a slight lean. The navy head moulding is
// deliberately much smaller than the soft, weathered vinyl bladder.
function buoy(g,paint,lean) {
  const blue=0x293d52
  const rings=[[0,.047],[.035,.102],[.11,.144],[.19,.14],
    [.255,.109],[.309,.067],[.33,.049],[.379,.031]]
  const row=(i,a)=>{
    const [y,r]=rings[i]
    return [r*Math.cos(a)+lean*y,y,r*Math.sin(a)]
  }
  for(let j=0;j<10;j++) {
    const a=tau*j/10,b=tau*(j+1)/10
    for(let i=1;i<rings.length;i++) {
      g.quad(row(i-1,a),row(i,a),row(i,b),row(i-1,b),i>5?blue:paint)
    }
    g.tri(row(7,a),[.39*lean,.387,0],row(7,b),blue)
  }
  g.near(90).rod([-.035+lean*.352,.354,0],[.035+lean*.352,.354,0],.012,0x141d20)
}

// Bound coil of laid rope. A continuous sweep avoids the cost of
// separate cylinders for each bend.
function coil(g,colour) {
  const rope=g.near(90)
  const point=(t,angle)=>{
    const r=.113+.158*t+.014*Math.cos(3*angle)
    const y=.034+.003*Math.sin(4*angle)
    return [[(r-.019)*Math.cos(angle),0,(r-.019)*Math.sin(angle)*.89],
      [r*Math.cos(angle),y,r*Math.sin(angle)*.89],
      [(r+.019)*Math.cos(angle),0,(r+.019)*Math.sin(angle)*.89]]
  }
  let prev=point(0,0)
  for(let j=1;j<=72;j++){
    const t=j/72,next=point(t,t*4.16*tau)
    for(let k=0;k<2;k++)rope.quad(prev[k],prev[k+1],next[k+1],next[k],colour)
    prev=next
  }
  for(const s of [-1,1])rope.box(0,.035,s*.164,.022,.009,.157,linen)
  rope.shadow(0,.004,0,.57,.48,.39)
}

// Low-pressure moulded fish boxes have tapered sides, a rolled lip and
// handholds. The dark floor remains visible in an empty upper box.
function crate(g,colour) {
  const fine=g.near(90)
  g.box(0,.023,0,.525,.046,.352,colour)
  fine.box(0,.047,0,.508,.004,.325,0x394a50)
  for(const s of [-1,1]){
    g.box(s*.273,.102,0,.018,.166,.359,colour,0,0,-s*.104)
    g.box(s*.281,.202,0,.041,.046,.406,colour)
    g.box(0,.116,s*.184,.553,.178,.018,colour,0,s*.096)
    g.box(0,.202,s*.188,.562,.046,.031,colour)
    for(const i of [-1,1]){
      fine.box(s*.291,.188,i*.12,.024,.044,.015,colour)
      fine.box(i*.22,.114,s*.195,.023,.179,.012,colour,0,s*.089)
    }
    fine.box(s*.302,.198,0,.004,.025,.163,0x1c2b33)
    fine.box(.053,.113,s*.195,.135,.047,.006,0xd7d9c9,0,s*.096)
    for(let i=0;i<3;i++)fine.box(.016+i*.031,.11,s*.199,.018,.022,.003,0x58656a)
  }
}

// Bundled green seine in a box, edged with short ochre cork floats.
function seine(g){
  const n=g.near(90)
  const cloth=[0x39645b,0x355952,0x466f65,0x28574c]
  const net=(i,j)=>[-.254+i*.0635,
    .202+.091*Math.sin(Math.PI*i/8)*Math.sin(Math.PI*j/6)+.018*Math.sin(i*1.8+j*2.5),
    -.163+j*.054]
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    g.quad(net(i,j),net(i+1,j),net(i+1,j+1),net(i,j+1),cloth[(3*i+j+2)%4])
  }
  for(let j=1;j<6;j++){
    for(let i=0;i<8;i++){
      const a=net(i,j),b=net(i+1,j)
      const widen=([x,y,z])=>[x,y+.004,z+.009]
      n.quad(a,b,widen(b),widen(a),0x628579)
    }
  }
  const line=t=>[t,.275+.028*Math.cos(9*t),.055*Math.sin(10*t)]
  for(let j=-2;j<=2;j++) {
    const x=.086*j
    n.rod(line(x-.042),line(x+.044),.006,hemp,4)
    n.rod(line(x-.03),line(x+.03),.024,j===1?linen:0xe4a449,6)
  }
}

// Each diamond-mesh strand is clipped to its panel's rectangular extent.
function mesh(g,P,w,h){
  for(const dir of [-1,1]){
    for(let k=-h+.035;k<w+h;k+=.072){
      const a=Math.max(0,k),b=Math.min(w,k+h)
      if(b-a<.008)continue
      const v=u=>dir>0 ? u-k : h-u+k
      g.quad(P(a,v(a)),P(b,v(b)),P(b,v(b)+.006),P(a,v(a)+.006),teal)
    }
  }
}

// Coated steel creel. The inward tapered entrance and its two pale
// mouths leave a genuine open passage through the netting.
function creel(g,top) {
  const wire=g.near(90)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      g.box(s*.338,.191,t*.421,.021,.376,.022,iron)
      g.box(s*.338,.191+.18*t,0,.022,.022,.864,iron)
      g.box(0,.191+.18*t,s*.421,.67,.022,.022,iron)
    }
    wire.box(s*.338,.192,0,.017,.359,.018,iron)
    mesh(wire,(u,v)=>[s*.338,.011+v,u-.421],.842,.36)
    mesh(wire,(u,v)=>[u-.338,.011+v,s*.421],.676,.36)
  }
  mesh(wire,(u,v)=>[u-.338,.012,v-.421],.676,.842)
  if(!top)return
  // Four strips of top net surrounding the central throat.
  for(const s of [-1,1]){
    mesh(wire,(u,v)=>[u-.338,.371,s*(v+.154)],.676,.267)
    mesh(wire,(u,v)=>[s*(u+.151),.371,v-.154],.187,.308)
  }
  for(let i=0;i<16;i++){
    const ring=(j,r,y)=>[r*Math.cos(tau*j/16),y,r*Math.sin(tau*j/16)]
    const rim=(j,y)=>{
      const a=tau*j/16
      return ring(j,.154/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),y)
    }
    wire.quad(rim(i,.371),rim(i+1,.371),ring(i+1,.145,.367),ring(i,.145,.367),teal)
    wire.quad(ring(i,.145,.367),ring(i+1,.145,.367),ring(i+1,.129,.378),ring(i,.129,.378),linen)
    wire.quad(ring(i,.129,.378),ring(i+1,.129,.378),ring(i+1,.084,.206),ring(i,.084,.206),i%2?0x526860:0x41554e)
    wire.quad(ring(i,.084,.206),ring(i+1,.084,.206),ring(i+1,.076,.202),ring(i,.076,.202),linen)
  }
}

function platform(g) {
  for(const s of [-1,0,1])g.box(.307*s,.052,0,.082,.1,1.14,0x746557)
  for(let j=0;j<7;j++){
    g.box(0,.117,.166*(j-3),.79,.032,.141,j%3?0x9f8a70:0x8c7864)
  }
}

export function supply(v){
  const pier=v.g.local(60,1.25,-461,Math.atan2(-6,32))
  const stack=stow(v,pier,-1.86,10.6,.79,1.16,.90,-.033)
  platform(stack)
  for(let i=0;i<3;i++){
    const tote=stack.local(0,.133+.222*i,-.276,.015*i)
    crate(tote,[0x4e6b78,0x889898,0x436c83][i])
    if(i===2)seine(tote)
  }
  const floatBox=stack.local(0,.133,.238,-.081)
  crate(floatBox,0x708886)
  buoy(floatBox.local(-.133,.048,0),0xd46039,-.15)
  buoy(floatBox.local(.14,.048,0),linen,.12)
  const traps=stow(v,pier,-1.85,12.16,.71,.88,.762,.089)
  creel(traps,false)
  creel(traps.local(0,.382,0,-.043),true)
  coil(pier.local(-1.76,0,13.13,.42),hemp)
  const single=stow(v,pier,-1.94,13.74,.32,.32,.39,-.21)
  buoy(single,0xcc513b,.06)
  const gear=stow(v,pier,-1.8,28.43,.612,.416,.55,-.123)
  crate(gear,0x426777)
  crate(gear.local(0,.222,0,.058),0x61898c)
  seine(gear.local(0,.222,0,.058))
  coil(pier.local(-1.9,0,29.09,-.48),0x849d8a)
  // Corner stores sit just outside the paired boathouse doors.
  for(const site of v.sites){
    if(site.id!==91 && site.id!==80)continue
    const {x,y,z,yaw,w,d}=site
    const landing=v.g.local(x,y-.04,z,yaw)
    const u=(site.id===91?1:-1)*(w/2-.63),f=d/2+.56
    const gear=stow(v,landing,u,f,.61,.412,site.id===91?.33:.43,.072)
    crate(gear,site.id===91?0x597889:0x64847a)
    if(site.id===91)seine(gear)
    else buoy(gear.local(.08,.045,0),0xd26c3b,.29)
  }
}
