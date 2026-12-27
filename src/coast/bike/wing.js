import * as T from '../../../vendor/three/three.module.js'
import {builder} from './parts/kit.js'
import {helmet} from './parts/helmet.js'

const {sin,cos,PI,abs,sqrt}=Math
// Ram-air wing in the bike kit's [right, up, forward] coordinates.
// t runs from the leading-edge intake to the trailing seam.
function foil(u,t,side,puff=0){
 const a=u*1.02,chord=2.84*sqrt(1-.91*u*u)
 const camber=.075*sin(PI*t)-.06*t
 const thickness=(.084+.017*puff)*sqrt(1-t)*(.36+.64*sin(PI*Math.pow(t,.5)))
 const r=6.27+chord*(camber+side*thickness)
 return [r*sin(a),r*cos(a),chord*(.55-t)-.54*u*u]
}
function wing({batch,paint}){
 const cloth=batch('cloth'),lines=batch('matte')
 const {white,black,red,scarlet,carbon}=paint
 const count=36
 for(let i=0;i<count;i++){
  const rib=(i+1)/count*2-1
  const d=abs((i+.5)*2/count-1)
  const stripe=.2+.65*d
  const stops=[0,stripe-.1,stripe-.055,stripe,stripe+.07,1]
  const colors=d>.92?[carbon,carbon,white,red,carbon]:d>.8?[red,carbon,white,white,carbon]:[0xff361c,scarlet,white,white,red]
  for(const side of [-1,1]){
   for(let j=0;j<colors.length;j++){
    const rows=[]
    for(let k=0;k<=4;k++){
     const u=rib-(1-k/4)*2/count
     const n=Math.ceil((stops[j+1]-stops[j])*28)
     rows.push(Array.from({length:n+1},(_,l)=>foil(u,stops[j]+(stops[j+1]-stops[j])*l/n,side,sin(PI*k/4))))
    }
    cloth.surface(rows,colors[j])
   }
  }
  const prev=rib-2/count
  cloth.quad(foil(prev,0,1),foil(rib,0,1),foil(rib,0,-1),foil(prev,0,-1),0x41181b)
  lines.rod(foil(rib,0,1),foil(rib,0,-1),.009,red)
 }
 for(const side of [-1,1]){
  cloth.surface(Array.from({length:25},(_,i)=>[foil(side,i/24,1),foil(side,i/24,-1)]),black)
  // Two staggered cascades and the brake fan on each side.
  for(const t of [.14,.58,.96]){
   for(let j=0;j<3;j++){
    const base=[side*.32,0,t>.9?.24:.35]
    const fork=foil(side*(j+.5)/3,t,-1).map((v,i)=>.54*v+.46*base[i])
    lines.rod(base,fork,.009,t>.9?0xffaa3b:black,.006,5)
    for(const k of [0,2,4,6])lines.rod(fork,foil(side*(j*6+k)/18,t,-1),.005,carbon,.004,5)
   }
  }
 }
}
function harness({batch,paint}){
 const m=batch('cloth'),{black,red,white,rubber,scarlet,carbon,alloy}=paint
 m.oval([0,.93,.07],.225,.376,.165,black,-.14)
 m.oval([0,.79,-.13],.245,.42,.165,carbon,-.24)
 m.oval([0,.56,.055],.26,.153,.368,rubber)
 m.oval([0,1.08,-.245],.19,.102,.06,scarlet)
 m.rod([0,1.14,.03],[0,1.35,.07],.098,black)
 for(const s of [-1,1]){
  const p=(x,y,f)=>[s*x,y,f]
  const hip=p(.125,.61,.14),knee=p(.14,.62,.55),ankle=p(.138,.19,.72)
  m.rod(hip,knee,.124,black,.102)
  m.rod(p(.226,.64,.14),p(.227,.65,.55),.024,red)
  m.oval(knee,.108,.118,.107,carbon)
  m.rod(knee,ankle,.102,black,.063)
  m.rod(p(.14,.38,.65),ankle,.088,rubber,.07)
  m.oval(p(.14,.136,.78),.082,.085,.146,black,.23)
  m.rod(p(.14,.27,.694),p(.14,.237,.705),.084,white)
  const shoulder=p(.21,1.13,.024),elbow=p(.365,1,.176),hand=p(.32,1.32,.29)
  m.oval(shoulder,.109,.11,.115,white)
  m.rod(shoulder,elbow,.094,red,.074)
  m.oval(elbow,.082,.081,.079,carbon)
  m.rod(elbow,hand,.074,black,.048)
  m.rod(p(.345,1.16,.233),p(.332,1.24,.262),.069,red,.061)
  m.oval(hand,.057,.079,.068,rubber)
  m.rod(p(.22,.59,.04),p(.32,1.45,.35),.021,black,.013)
  m.rod(p(.22,.66,-.075),p(.32,1.45,.35),.014,carbon)
  m.rod(hand,p(.32,1.45,.24),.009,red)
  m.oval(p(.26,.93,.16),.026,.038,.022,alloy)
 }
}
export function gliderModel(){
 const root=new T.Group(),pilot=new T.Group(),shell=new T.Group(),sail=new T.Group()
 root.name='Paraglider'
 root.add(pilot,sail);pilot.add(shell)
 shell.position.set(0,-.07,.158)
 sail.position.y=1.45
 const build=builder()
 build(shell,'V4 helmet',helmet)
 build(pilot,'Pilot and harness',harness)
 build(sail,'Wing and rigging',wing)
 function pose(p,cockpit){
  root.visible=true
  root.position.set(p.x,p.y,p.z)
  root.rotation.set(0,-p.heading,-p.bank*.35,'YXZ')
  pilot.visible=!cockpit
  sail.rotation.z=-p.bank*.65
  sail.rotation.x=-.035-p.open*Math.min(.17,Math.max(-.07,(-p.vy-2)*.024))
  sail.scale.set(.055+.945*p.open,.12+.88*Math.sqrt(p.open),.18+.82*p.open)
 }
 return {root,pose}
}
