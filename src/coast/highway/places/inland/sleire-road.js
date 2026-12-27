import {random} from '../../../../sites.js'
import {concrete,zinc} from '../../../village/finishes.js'

const {sin,cos}=Math
const dark=0x29342f,steel=0x959d9a

// Narrow, folded blades shade the inside of the ventilation grille.
function louvres(g,x,y,w,n){
 g.box(x,y,.049,w+.038,n*.05+.028,.023,dark)
 const close=g.near(80)
 for(let i=0;i<n;i++){
  close.box(x,y+(i-(n-1)/2)*.05,.077,w,.011,.058,0x50685b,0,.66)
 }
}

// OSM 1535083827, on the uphill verge directly below the bakery.
function kiosk(g){
 const mid=g.near(180),fine=g.near(80)
 const cast=g.finish(concrete,[1.6,0,0],[0,1.3,1.2])
 const roof=g.finish(zinc,[2.6,0,0],[0,0,2])
 // The slab crosses 27 cm of grade. Keep the door sills level.
 g.box(0,-.01,0,2.37,.50,1.96,cast(0x89877c))
 g.box(0,.273,0,2.30,.075,1.89,0x38443e)
 g.box(0,1.105,0,2.27,1.60,1.86,0x43574c)
 g.box(0,1.948,0,2.46,.11,2.074,0x343e3a)
 mid.box(0,2.099,0,2.452,.037,.093,0x667570)
 for(const s of [-1,1]){
  g.box(0,2.029,s*.516,2.43,.054,1.04,roof(0x53625e),0,s*.086)
  const u=s*1.21
  g.tri([u,1.974,-.978],[u,1.974,.978],[u,2.058,0],0x45564f)
  mid.box(0,1.979,s*1.048,2.478,.043,.032,0x667570)
  const f=mid.local(0,0,s*.93,s<0?Math.PI:0)
  f.box(0,1.088,.01,2.112,1.51,.031,dark)
  for(const end of [-1,1]){
   const x=end*.52
   f.box(x,1.088,.031,1.018,1.47,.026,end===1?0x506759:0x53695c)
   louvres(f,x,.603,.729,7)
   const hinge=f.near(80)
   for(const y of [.49,1.08,1.67]){
    hinge.box(end*1.032,y,.057,.085,.106,.019,0x3a5046)
    hinge.rod([end*1.04,y-.064,.074],[end*1.04,y+.064,.074],.015,steel,8)
   }
  }
  const side=mid.local(s*1.135,0,0,s*Math.PI/2)
  side.box(0,1.1,.012,1.708,1.506,.049,0x4d6357)
  louvres(side,0,1.55,1.47,8)
  for(let i=-4;i<=4;i++)side.box(i*.175,.828,.042,.025,.88,.022,0x586f60)
  f.box(.127,1.095,.058,.093,.27,.034,dark)
  const handle=f.near(80)
  handle.box(.127,1.101,.083,.034,.158,.029,steel)
  handle.rod([.127,1.169,.087],[.127,1.169,.11],.028,0xadb4ae,10)
 }
 // A small high-voltage plate. No speculative lettering or operator mark.
 mid.tri([-.696,1.254,.054],[-.344,1.254,.054],[-.52,1.56,.054],dark)
 mid.tri([-.665,1.273,.059],[-.375,1.273,.059],[-.52,1.523,.059],0xe0b72c)
 fine.quad([-.512,1.459,.064],[-.568,1.354,.064],[-.502,1.376,.064],[-.483,1.459,.064],dark)
 fine.tri([-.538,1.364,.064],[-.535,1.294,.064],[-.469,1.387,.064],dark)
 fine.box(-.52,1.21,.055,.31,.072,.009,0xdad9c8)
}

// Rural collection box I19018 (OSM 9673682505), facing the lane.
function postBox(g){
 const close=g.near(80)
 const red=0xc62f27
 g.rod([0,-.36,-.159],[0,1.246,-.159],.042,steel,10)
 g.rod([0,-.17,-.159],[0,.087,-.159],.105,0x827e72,9)
 for(const y of [.872,1.189])g.box(0,y,-.126,.296,.068,.043,0x676e69)
 g.box(0,1.003,0,.403,.557,.241,0xa32722)
 g.box(0,.948,.122,.383,.422,.031,red)
 g.box(0,1.277,.006,.426,.04,.28,red,0,.102)
 g.box(0,1.201,.125,.336,.071,.016,0x3d2725)
 g.box(0,1.225,.155,.365,.014,.094,0xb6bdbb,0,.68)
 close.box(0,1.191,.19,.366,.016,.013,steel)
 close.box(0,.979,.144,.254,.097,.008,0xeae6d7)
 for(const y of [.959,.978,.997])close.box(0,y,.151,.183,.007,.004,0x707573)
 close.rod([0,.794,.129],[0,.794,.165],.021,steel,10)
 close.box(0,.794,.167,.005,.021,.004,dark)
 for(const x of [-.128,.128])close.rod([x-.033,.741,.139],[x+.033,.741,.139],.009,steel)
}

function verge(g,r,flower){
 const h=.12+.21*r()
 for(let j=0;j<11;j++){
  const a=j*2.4+r(),c=cos(a),s=sin(a),w=.009+.012*r(),d=.064+.21*r()
  const leaf=(t,y,side)=>[c*t*d-s*w*side,y,s*t*d+c*w*side]
  const l=h*(.49+.62*r()),tint=r()<.52?0x788445:0x8c964f
  const a1=leaf(.48,l*.79,1),a2=leaf(.48,l*.79,-1)
  g.quad(leaf(.1,-.039,1),leaf(.1,-.039,-1),a2,a1,tint,[.3,.3,.8,.8])
  g.tri(a1,a2,leaf(1,l,0),tint,[.8,.8,1.24])
 }
 if(!flower)return
 const y=h+.082+r()*.13,x=r()*.15-.075
 g.rod([0,-.03,0],[x,y,0],.0035,0x607540,4)
 for(let j=0;j<10;j++){
  const a=.6283*j,c=cos(a),s=sin(a)
  g.tri([x,y,0],[x+.032*c-.009*s,y+.007,.032*s+.009*c],
   [x+.032*c+.009*s,y+.007,.032*s-.009*c],0xe4e0ce)
 }
 g.disc(x,y+.004,0,.011,.011,0xe2ac32)
}

// Both bases lie within a single terrain triangle, with different slopes.
function contact(frame,height,w,d){
 const y=(u,v)=>{
  const p=frame.local(u,0,v)
  return height(p.x,p.z)-p.y
 }
 frame.near(180).shadow(0,y(0,0)+.005,0,w,d,.39,0,y(.5,0)-y(-.5,0),y(0,.5)-y(0,-.5))
}

export function build({x,z,g,height}){
 const r=random(967368)
 const place=(dx,dz,yaw)=>g.local(x+dx,height(x+dx,z+dz),z+dz,yaw)
 const sub=place(-12.8535,-5.4543,-.0196),box=place(-66.254,36.924,-2.7204)
 kiosk(sub)
 postBox(box.near(180))
 contact(sub,height,3,2.6)
 contact(box.local(0,0,-.159),height,.53,.45)
 // Leave the approach to the box open. The turf falls away towards
 // Myrdalselva, so sample the ground again for each little clump.
 for(const [frame,u,v,n,width] of [
  [sub,-1.56,.65,19,.42],[sub,1.46,.24,12,.42],[box,-.88,.27,24,1.28],
  [box,1.28,.61,26,1.28],[box,-1.98,1.87,21,1.28],[box,2.71,1.96,35,1.28]
 ]){
  for(let j=0;j<n;j++){
   const p=frame.local(u+(r()-.5)*width,0,v+(r()-.5)*1.26)
   verge(g.near(80).local(p.x,height(p.x,p.z),p.z),r,r()<.19)
  }
 }
}
