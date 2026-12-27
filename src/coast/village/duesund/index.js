import {concrete} from '../finishes.js'
import {shoulders} from './shoulders.js'

// Local +Z follows the crossing. Keep the original lift bearings, animated
// gates and both mobile ferry cables, which start at z=0 on this axis.
const steel=0x849192, iron=0x475054, oxide=0x925635, wire=0x514e46, rubber=0x292e30
const angle=Math.atan2(-.28,.96)
const mix=(a,b,t)=>a+(b-a)*t

function block(ctx,g,w,d,bottom,top){
  ctx.blocks.push({x:g.x,z:g.z,yaw:g.yaw,w,d,bottom,top})
}

function bed(ctx,g,w,d,top,bottom){
  const cast=g.finish(concrete,[2.5,0,.55],[0,1.42,1.34])
  g.box(0,(top+bottom-.14)/2,0,w-.034,top-bottom-.14,d-.034,cast(0x89867e))
  g.box(0,top-.074,0,w,.148,d,cast(0xaaa899))
  g.box(0,-.15,0,w-.013,1.09,d-.013,cast(0x55594f))
  ctx.decks.push({x:g.x,z:g.z,yaw:g.yaw,w,d,y:top,thickness:top-bottom})
}

// Gray spars, bearing shoes and the short dry run back from each fairlead.
// The tube centres rise slightly away from the concrete about the outer pin.
function anchor(ctx,g,s){
  bed(ctx,g.local(s*8.46,0,-5.49),2.92,1.36,1.98,-1.28)
  const m=g.near(210), n=g.near(90)
  const at=(u,h=0,d=0)=>[s*u,2.15+.036*(9.51-u)+h,-5.44+.11*(9.51-u)+d]
  g.rod(at(9.59),at(5.93),.103,steel,12)
  for(const u of [9.45,7.48]){
    const [x,y,z]=at(u)
    m.shadow(x,1.989,z,.58,.66,.45)
    m.box(x,2.003,z,.372,.046,.46,oxide)
    m.box(x,2.074,z,.16,.118,.19,iron)
    m.rod(at(u+.073),at(u-.073),.137,iron,10)
    n.rod(at(u+.044),at(u-.044),.145,u>8?oxide:steel,10)
    for(const offset of [-.14,.14])for(const dz of [-.18,.18]){
      n.rod([x+offset,2.024,z+dz],[x+offset,2.058,z+dz],.026,steel)
    }
    // Narrow rust runs under the feet, visible from the water.
    n.tri([x-.13,1.98,-4.808],[x-.052,1.98,-4.808],[x-.12,1.63,-4.821],0x886b55)
  }
  m.rod(at(6.01),at(5.89),.127,oxide,10)
  m.rod(at(5.92),at(5.87),.076,iron,10)
  m.rod(at(5.94,-.17),at(5.94,-.044),.05,iron)
  m.rod(at(5.94,-.165,-.06),at(5.94,-.165,.112),.06,oxide)
  // Join the rear face of the fixed socket. No stationary cable beyond it.
  const socket=[s*5.83,1.25,-1.61]
  const start=at(5.94,-.165,.087)
  m.rod(start,socket,.026,wire,8)
  n.rod(start,start.map((a,i)=>mix(a,socket[i],.095)),.042,iron)
  m.rod(socket,[s*5.83,1.25,-1.78],.106,steel,10)
  m.rod(socket,[s*5.83,1.25,-1.69],.126,oxide,10)
  block(ctx,g.local(s*7.74,0,-5.25),3.78,.43,1.87,2.35)
}

function warning(g){
  const d=g.near(90)
  g.box(0,0,0,.56,.32,.023,0x81817a)
  g.box(0,0,.013,.55,.31,.006,0xe4c375)
  d.tri([-.092,-.019,.018],[.092,-.019,.018],[0,.134,.018],0x3b382a)
  d.tri([-.072,-.009,.02],[.072,-.009,.02],[0,.112,.02],0xe4c375)
  d.box(0,.057,.022,.012,.05,.003,iron)
  d.box(0,.012,.022,.012,.012,.003,iron)
  for(const side of [-1,1])d.rod([side*.25,.005,.016],[side*.25,.005,.024],.01,steel)
}

// The low wire barrier separates the cable bed from the road. Leave the
// pedestrian approach to the waiting shelter open at the landward end.
function barrier(ctx,g,s,y){
  const x=s<0?-5.65:5.84,a=-11.85,b=-7.03
  const m=g.near(210),n=g.near(90)
  for(let i=0;i<=3;i++){
    const z=mix(a,b,i/3)
    const h=i===3?1.78:y
    m.rod([x,h,z],[x,y+.92,z],.032,steel,8)
    n.box(x,h+.019,z,.15,.038,.19,iron)
    n.rod([x,y+.89,z],[x,y+.94,z],.038,iron,8)
    if(i===0)continue
    const first=mix(a,b,(i-1)/3)
    for(const h of [.38,.84]){
      const v=t=>[x,y+h-.14*t*(1-t),mix(first,z,t)]
      for(let j=0;j<4;j++)m.rod(v(j/4),v((j+1)/4),.011,wire,5)
      n.rod([x,y+h-.025,z],[x,y+h+.025,z],.045,iron,8)
    }
  }
  // Face the sign diagonally up the approach.
  const sign=m.local(x-s*.063,y+.79,mix(a,b,1/3),-s*1.99)
  sign.box(0,0,-.046,.088,.16,.08,iron)
  warning(sign)
  block(ctx,g.local(x,0,(a+b)/2),.123,b-a+.06,1.75,y+.94)
}

function cable(g,pts,radius=.023){
  for(let i=1;i<pts.length;i++)g.rod(pts[i-1],pts[i],radius,rubber,6)
}

function coils(g,x,y,z,turns){
  const points=[]
  g.shadow(x,y+.009,z,1.26,1.63,.37)
  for(let i=0;i<=turns*19;i++){
    const theta=i*2*Math.PI/19,k=i/(turns*19)
    const r=.31+.22*k+.013*Math.sin(theta*3+k)
    points.push([x+r*Math.cos(theta),y+.031+.04*k,z+1.33*r*Math.sin(theta)])
  }
  cable(g,points,.024)
  return points.at(-1)
}

function wiring(g){
  const n=g.near(90)
  const east=coils(n,6.84,1.92,-10.67,4)
  cable(n,[east,[7.4,1.947,-10.11],[7.29,1.95,-9.42],[7.02,1.95,-8.19],
    [7.05,1.97,-7.57],[7.06,1.841,-7.42],[7.15,1.813,-6.4],[7.17,1.813,-6.1]])
  const west=coils(n,-9.28,1.88,-9.22,5)
  cable(n,[west,[-8.63,1.912,-9.63],[-8.14,1.916,-9.89],[-7.49,1.92,-9.73],
    [-7.15,1.96,-9.53],[-7.08,2.41,-9.27],[-7.06,2.58,-9.09]])
  for(const dx of [-.09,.05]){
    cable(n,[[-9.83+dx,1.88,-11.87],[-9.66+dx,1.922,-10.05],[-9.95+dx,1.923,-9.28],
      [-10+dx,1.925,-8.52],[-9.58+dx,1.927,-7.56],[-9.53+dx,1.836,-7.46],
      [-9.15+dx,1.813,-6.32],[-9.03+dx,1.812,-6.12]])
  }
}

export function build(v){
  const {ctx,source}=v
  const [x,z]=source[114].points[0]
  const g=v.g.local(x,0,z,angle)
  // Return into the existing western winch pad and eastern forecourt.
  bed(ctx,g.local(-9.39,0,-9.75),1.98,4.5,1.88,-1.22)
  bed(ctx,g.local(7.95,0,-10.28),4.86,5.56,1.92,-1.33)
  // Two small steps from the raised forecourt to the lower cable bed.
  bed(ctx,g.local(8.17,0,-12.86),4.42,.47,2.11,-1.23)
  for(const s of [-1,1]){
    bed(ctx,g.local(s*7.95,0,-6.83),4.86,1.34,1.78,-1.28)
    anchor(ctx,g,s)
    barrier(ctx,g,s,s<0?1.88:1.92)
  }
  wiring(g)
  shoulders(v,g)
}
