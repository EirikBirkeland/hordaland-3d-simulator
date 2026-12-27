import {approach} from './approach.js'
// ENBR, based on Avinor AIP AD 2.12 and the January 2026 stand chart.
// Coordinates in the airfield frame increase towards the terminal (+u)
// and along RWY 17 (+v). The terrain bake grades the field at 45 m.
import * as T from '../../../../../vendor/three/three.module.js'
import {batch} from '../../../village/batch.js'
import {glass} from '../../../village/finishes.js'
import {parked} from './parked.js'
import {terminal} from './terminal.js'

const angle=Math.atan2(483.61,2950.46),sn=Math.sin(angle),cs=Math.cos(angle)
const origin=[-4580,45.15,57445],white=0xe3e6e3,steel=0x829198,ink=0x313b43
const gates=[666,711,756,801,846,891]
export function airportClear(x,z){
 if(z<55885||z>59000||x< -4960||x> -3600)return false
 const u=(x+4580)*cs-(z-57445)*sn,v=(x+4580)*sn+(z-57445)*cs
 return u>-95&&Math.abs(v)<1520&&(u<230||v> -450&&v<1330&&u<(v>940?360:v>584&&v<880?717:610))
}

// Keep the surface, touchdown markings and taxiway lines on one depth
// sample at jet altitude. The transparent areas expose the terrain grass.
function pavement(ctx){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=4096
 const c=canvas.getContext('2d')
 c.scale(1024/680,4096/3000);c.translate(60,1500)
 const box=(x,z,w,d,tint)=>{
  c.fillStyle=tint
  c.fillRect(x-w/2,z-d/2,w,d)
 }
 const chalk='#eeeede',yellow='#f1c446',blacktop='#53575b',concrete='#95958f'
 const stroke=(d,color,w)=>{
  c.lineWidth=w;c.strokeStyle=color;c.stroke(d)
 }
 box(174,0,28,2680,blacktop)
 box(368,255,304,1320,concrete)
 box(537,644,111,535,concrete)
 box(278,1107,146,380,concrete)
 box(175,1185,96,216,blacktop)
 const paths=[]
 for(const [v,end] of [[-1325,-1325],[-1045,-1045],[-724,-724],[-521,-521],[-380,-225],[260,260],[565,705],[995,995],[1305,1305]]){
  for(const s of [-1,1]){
   const p=new Path2D()
   p.moveTo(0,v);p.lineTo(47,v)
   p.bezierCurveTo(112,v,174,end-8*s,174,end+48*s)
   paths.push(p)
   stroke(p,blacktop,25)
  }
 }
 for(const v of [-314,-120,84,275,427,573,792,886,1042,1223]){
  box(217,v,94,31,blacktop)
  box(218,v,89,.88,yellow)
 }
 box(174,0,.94,2660,yellow)
 box(269,290,.86,1240,yellow)
 for(const p of paths)stroke(p,yellow,.76)
 for(const v of gates){
  box(386,v,240,42,'#a6a4a0')
  box(389,v,240,.84,yellow)
  box(486,v,38,1.6,'#544e43')
  box(507,v,1.4,6.5,yellow)
  box(475,v+21,77,.62,chalk)
  box(458,v+20,1,35,'#ba453a')
 }
 for(let i=-360;i<366;i+=45){
  box(361,i,186,.93,yellow)
  box(427,i,1.3,6.2,yellow)
 }
 for(let i=-1480;i<=1480;i+=60){
  for(const x of [161,187])box(x,i,1.6,2.5,'#739fff')
 }
 box(0,0,53,2990,'#717472')
 box(0,0,45,2990,'#4c5053')
 for(let v=-1140;v<=1140;v+=60)box(0,v,.98,30,chalk)
 for(let k=0;k<2;k++){
  c.save()
  c.rotate(k*Math.PI)
  // Looking down final approach, the runway name reads towards the nose.
  box(0,1225,45,2.4,chalk)
  box(0,1377,45,236,'#6d7074')
  box(22,0,1.2,2990,chalk)
  for(const side of [-1,1]){
   for(let i=0;i<6;i++)box(side*(2.6+i*3.33),1204,1.72,32,chalk)
   box(side*11.8,849,6.2,47,chalk)
   for(let i=1;i<=6;i++){
    for(let j=0;j<4-Math.ceil(i/2);j++)box(side*(10.2+j*3.25),1225-150*i,1.65,22,chalk)
   }
   for(let i=0;i<9;i++)box(side*(3.2+i*.57),866+(i%4)*28,.78,130+i*16,'#23252440')
  }
  c.fillStyle=chalk;c.textAlign='center';c.font='bold 19px sans-serif'
  c.scale(1,1.72)
  c.fillText(k?'17':'35',0,1176/1.72,18)
  c.scale(1,1/1.72)
  for(let i=0;i<3;i++){
   const z=1290+78*i
   const arrow=new Path2D()
   arrow.moveTo(0,z+17);arrow.lineTo(0,z-14);arrow.lineTo(3,z-4)
   arrow.moveTo(0,z-14);arrow.lineTo(-3,z-4)
   stroke(arrow,chalk,1.5)
  }
  for(let i=-1200;i<=1200;i+=40)box(23.2,i,1.5,2.3,i< -620?'#ffd878':'#ffffff')
  c.restore()
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 const mat=new T.MeshLambertMaterial({map:texture,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const surface=new T.Mesh(new T.PlaneGeometry(680,3000),mat)
 surface.position.set(origin[0]+280*cs,origin[1],origin[2]-280*sn)
 surface.rotation.set(-Math.PI/2,angle,0,'YXZ')
 surface.name='Flesland · 17 / 35'
 surface.receiveShadow=true
 ctx.coast.add(surface)
 return surface
}

function gate(g,plane){
 const a=g.near(2200)
 a.box(22.5,5.15,-4.2,14,3.2,3.4,0xc5ccce,.31)
 a.box(22.5,5.35,-4.2,14.2,1.3,3.52,glass(0x395265),.31)
 a.box(15.7,4.45,-2.9,3.6,3.6,2.6,0xa8b6bd)
 a.box(17,1.38,-3.2,1.1,2.76,1.7,ink)
 if(plane!==null){
  parked(g,plane)
  a.shadow(0,.035,0,30,4.8,.47)
  a.shadow(-3,.035,0,4.9,28,.32)
  // Yellow airport tug and pair of baggage dollies, clear of the wing.
  for(let i=0;i<3;i++){
   a.box(14-i*3.8,.71,10,3.1,1,1.74,i?steel:0xf1b92c)
   a.box(13.3-i*3.8,1.67,10,i?1.7:1.45,1.05,1.61,i?white:ink)
  }
 }
}

function oldTerminal(g){
 // A glazed circular satellite with radial passenger bridges.
 const h=g.local(404,0,562)
 h.rod([0,-3,0],[0,12,0],46,glass(0x405965),22)
 h.rod([0,11.8,0],[0,14,0],49,steel,22)
 h.rod([0,14,0],[0,16,0],31,0xbec8cb,22)
 h.rod([0,16,0],[0,16.6,0],12,glass(0x446075),18)
 h.box(75,6,0,105,13,54,0xb3bbc0)
 h.box(75,7,0,104,6,55,glass(0x294c5a))
 h.box(144,4.7,-3,51,17,131,0x718087)
 h.box(144,13.8,-3,53,1.2,134,white)
 h.box(150,6,72,22,12,58,glass(0x486973))
 for(let i=-2;i<=2;i++){
  const yaw=i*.61,a=h.local(-76*Math.cos(yaw),0,76*Math.sin(yaw),yaw)
  gate(a,[null,0,2,null,1][i+2])
 }
}

function tower(g){
 const h=g.local(448,0,101),light=0xef4e32
 h.box(0,7,0,11,21,11,0xaab3b7)
 h.rod([0,12,0],[0,37,0],4.2,0x8f999c,8)
 h.rod([0,32,0],[0,38,0],6.5,white,8)
 h.rod([0,37,0],[0,38.2,0],9.8,ink,10)
 h.rod([0,38,0],[0,42.5,0],8,glass(0x395360),10)
 h.rod([0,42.4,0],[0,43.5,0],9.4,white,10)
 h.rod([0,43,0],[0,48,0],2.1,steel,10)
 h.rod([0,48,0],[0,55,0],.27,light)
 h.box(0,55,0,.86,.88,.86,light)
 for(const i of [-1,1])h.rod([i*5,43,0],[i*5,50,0],.19,white)
}

function hangars(g){
 for(const [x,v,w,d] of [[417,-351,97,89],[434,-222,108,117],[452,-97,106,108],[480,15,90,68],[475,200,112,80],[537,313,99,108]]){
  const h=g.local(x,0,v)
  h.box(0,6.8,0,w,19,d,0xbfc6c8)
  h.box(0,16.85,0,w+2,1.5,d+2,steel)
  h.box(-w/2,7,0,1.2,14,d*.85,ink)
  h.box(-w/2-.25,7,0,1.4,2,d*.85,glass(0x385568))
  for(let z=-d*.4;z<=d*.4;z+=10)h.box(-w/2-.8,7,z,.45,14,.32,steel)
 }
 for(const [z,livery] of [[-280,2],[1092,1],[1193,0]]){
  const a=g.local(z<0?314:299,0,z)
  parked(a,livery)
  a.shadow(0,.035,0,31,4,.4)
 }
}

function hotel(g){
 const h=g.local(561,0,449,.09)
 h.box(0,8,0,31,26,72,0x58636b)
 h.box(0,21.5,0,33,1.1,74,0x9fa7ac)
 h.box(2,22.5,6,16,2.5,18,steel)
 h.box(17,5,0,7,.58,35,white)
 for(const s of [-1,1]){
  h.box(0,11,s*36,22,16,.9,glass(0x4d6673))
  for(let i=0;i<5;i++)h.box(15.6*s,6.5+i*3.15,0,.65,2,71,glass(i%2?0x2a444c:0x3a5061))
  for(let i=-31;i<34;i+=4)h.box(16*s,13,i,.76,15,.43,0xc2c8c4)
 }
}

// The Flyplassvegen departures spur is baked at 50 metres above sea level.
function hall(g){
 const deck=50-origin[1]
 // Main departures hall and the low, parallel gate pier.
 terminal(g.local(640,deck,737))
 g.box(640,deck/2-1.8,737,72,deck+3,271,0x788789)
 g.box(535,5.6,780,34,14,272,0x9fa6a7)
 g.box(535,12.9,780,35.4,.65,273,white)
 g.box(518,7.6,780,.54,4,268,glass(0x395468))
 g.box(534,13.4,780,7,.85,260,glass(0x46616b))
 const fine=g.near(1600)
 for(const z of [681,789]){
  g.box(578,8.3,z,81,10,36,glass(0x465d69))
  g.box(578,13.8,z,81,1.2,38,0x848e93)
  for(let j=-1;j<=1;j++)g.box(578,14.5,z+j*8,70,.31,3.1,glass(0x344e59))
  for(let i=0;i<4;i++)fine.box(561+i*15,2.6,z,1.7,6,26,0xa6aba4)
 }
 // The drop-off canopy and railings run off the carriageway.
 fine.box(683,deck-.55,727,14.6,1.28,156,0xaeb0a9)
 fine.box(683,deck+4.96,727,14.6,.36,156,steel)
 fine.box(690.2,deck+4.93,727,.24,.49,156,white)
 for(let i=0;i<12;i++){
  const z=656+i*13.5
  fine.rod([688,deck,z],[688,deck+5,z],.14,ink)
  fine.box(687,deck+4.7,z,5,.2,.55,0xffefbe)
  if(i%3===1){
   fine.box(688.4,deck+2,z,1,4,1,0x9f1460)
   fine.box(688.95,deck+3.35,z,.12,.25,.9,white)
  }
 }
}

export function airport(ctx,roads,height,clearance){
 const {g,finish,update}=batch(ctx)
 const airfield=g.near(7200).local(...origin,angle)
 const surface=pavement(ctx)
 const boards=approach(ctx,g,roads,height,clearance)
 hall(airfield)
 gates.forEach((v,i)=>gate(airfield.local(490,0,v),[0,null,1,0,null,2][i]))
 oldTerminal(airfield)
 tower(airfield)
 hangars(airfield)
 hotel(airfield)
 for(let v=-255;v<1100;v+=125){
  const lamp=airfield.near(2200).local(246,0,v)
  lamp.rod([0,0,0],[0,24,0],.23,steel)
  lamp.box(0,24,0,1,2,5,ink)
  lamp.box(.5,24,0,.2,1.7,4.7,0xfff6df)
 }
 finish()
 return {update(frame){
  update(frame)
  const {x,z}=frame.camera.position
  surface.visible=frame.fullRange||(x-origin[0])**2+(z-origin[2])**2<10400**2
  if(boards)boards.visible=frame.fullRange||(x+550)**2+(z-53500)**2<7400**2
 }}
}
