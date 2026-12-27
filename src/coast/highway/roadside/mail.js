import {wood,zinc,concrete} from '../../village/finishes.js'

const enamel=[0x214b39,0x305e4a,0x2d5342,0x244437,0x393e40,0xdadcd3,0x777f7d,0x95382f]
const timber=[0x99866a,0x847560,0x716957,0x903b31,0xd6d3c4]
const shoe={layer:concrete,color:0x95958a}
const metal=0x939d9b

// Local +Z faces the road. The hinge is at the back and the rain lip
// projects beyond all three free edges of the lid.
function box(g,large,paint,lid,variant){
 const u=large ? .135 : .1325,d=large ? .165 : .13,h=large ? .4 : .34
 const fall=.19,front=h-d*fall
 const side=x=>[[x,0,0],[x,0,d],[x,front,d],[x,h,0]]
 const l=side(-u),r=side(u)
 g.quad(...l,paint,[.62,.7,.88,.85])
 g.quad(r[3],r[2],r[1],r[0],paint,[.85,.88,.7,.62])
 g.quad(l[0],r[0],r[1],l[1],paint,[.55,.55,.55,.55])
 g.quad(l[3],r[3],r[0],l[0],paint,[.8,.8,.59,.59])
 g.quad(l[1],r[1],r[2],l[2],paint,[.74,.74,1,1])
 const a=u+.013,b=d+.019
 g.box(0,h-.5*fall*d+.005,.5*d,2*a,.012,d+.038,lid,0,Math.atan(fall))
 const close=g.near(100)
 for(const sign of [-1,1]){
  const x=sign*a
  close.quad([x,h,-.017],[x,front-.006,b],[x,front-.027,b],[x,h-.021,-.017],lid,[1,1,.74,.74])
  close.rod([sign*.066,h,-.013],[sign*.114,h,-.013],.009,metal,4)
 }
 const strip=(z,y,w,t,color)=>close.quad([-w,y,z],[w,y,z],[w,y+t,z],[-w,y+t,z],color)
 strip(b,front-.027,a,.025,lid)
 strip(d+.004,front-.034,u,.014,0x222723)
 // A framed nameplate with two lines of fine print. No specific households.
 const y=front-.148-.024*variant
 strip(d+.005,y-.005,.078,.066,0x484d49)
 strip(d+.009,y,.073,.056,variant<.35?0xd7d1b7:0xe0dfd5)
 strip(d+.013,y+.033,.036+.022*variant,.006,0x4c514e)
 strip(d+.013,y+.016,.046-.019*variant,.004,0x70746e)
 for(const x of [-.065,.065]){
  close.quad([x-.004,y+.028,d+.013],[x,y+.024,d+.013],[x+.004,y+.028,d+.013],[x,y+.032,d+.013],metal)
 }
 if(variant<.46){
  strip(b+.003,front-.054,.015,.045,metal)
  strip(b+.006,front-.046,.003,.012,0x222427)
 }
}

function shelter(g,half,boards){
 // A 19 mm panel between the uprights and two pitched zinc sheets.
 const run=half+.16,pitch=.4,ridge=1.55+run*pitch
 const roof=g.finish(zinc,[2.4,0,0],[0,0,1.5])(0x485154)
 g.box(0,1.17,.043,2*half,.888,.019,boards)
 for(const z of [.0335,.0525])g.tri([-half,1.614,z],[half,1.614,z],[0,ridge,z],boards)
 for(const sign of [-1,1]){
  const angle=-sign*Math.atan(pitch),width=Math.hypot(run,run*pitch)+.012
  g.box(sign*run/2,ridge-run*pitch/2,.1,width,.034,.58,roof,0,0,angle)
  g.near(100).box(sign*run/2,ridge-run*pitch/2-.025,.383,width,.073,.024,0xe2dece,0,0,angle)
 }
}

export function mail(site,s,side,count){
 const key=side*Math.round(s*10)
 const rand=salt=>site.hash(key,690+salt)
 const p=site.sample(s,side,1.56+.18*rand(0))
 const rack=site.g.local(p.x,p.ground,p.z,Math.atan2(-p.nx,-p.nz))
 const pitch=.32,half=count*pitch/2
 const roof=count>1&&rand(1)<.32,steel=!roof&&rand(2)<.3
 const paint=timber[Math.floor(rand(3)*timber.length)]
 const boards=rack.finish(wood,[2.4,0,0],[0,2.4,0])(paint)
 const support=steel?metal:boards
 // Keep the rail level across a sloping verge, but seat the two feet
 // independently and measure the opening height from the uphill end.
 const posts=count===1?[0]:roof?[-half-.033,half+.033]:[-half+.1,half-.1]
 const feet=posts.map(x=>site.height(p.x+x*rack.c,p.z-x*rack.s)-p.ground)
 const rise=Math.max(0,...feet),g=rack.local(0,rise,0)
 for(const [i,x] of posts.entries()){
  const ground=feet[i]-rise,top=roof?1.59:1.126
  g.box(x,ground-.061,0,.134,.24,.166,shoe)
  g.box(x,(ground+top)/2,0,.066,top-ground,.105,support)
 }
 if(roof)shelter(g,half,boards)
 else if(count>1){
  const rail=steel?metal:rack.finish(wood,[0,2.4,0],[2.4,0,0])(paint)
  for(const y of [.9,1.075])g.box(0,y,.073,half*2,.077,.041,rail)
 }
 const z=count===1||roof ? .0525 : .0935
 const matched=rand(4)<.28
 for(let i=0;i<count;i++){
  const id=matched?0:i*4,large=rand(5+id)<.37
  const color=enamel[Math.floor(rand(6+id)*enamel.length)]
  const frame=g.local((i+.5)*pitch-half,1.185-(large ? .4 : .34),z)
  box(frame,large,color,rand(7+id)<.13?metal:color,rand(30+i))
 }
}
