import {wood,zinc,concrete} from '../../../village/finishes.js'
import {windows,letters,gable} from './shop.js'

const chalk=0xe9e6d8,graphite=0x38393a,frame=0x2b3032,steel=0x939a9e,slab={layer:concrete,color:0x858480}
const larch=[0xad6347,0xaf694c,0xb56f52,0xbf7556,0xaa5c41]

// The four-storey Fensfjordbygg has a long wing parallel to the road,
// a wing sharing the grocery's rear wall and two projecting service cores.
function block(g,x0,x1,z0,z1,h){
 const w=x1-x0,d=z1-z0,b=g.local((x0+x1)/2,0,(z0+z1)/2)
 b.box(0,-.79,0,w,1.58,d,slab)
 b.box(0,h/2,0,w,h,d,graphite)
 b.box(0,h+.034,0,w-.12,.07,d-.12,0x838687)
 for(const side of [-1,1]){
  b.box(side*(w/2-.07),h+.14,0,.18,.31,d+.04,frame)
  b.box(0,h+.14,side*(d/2-.07),w,.31,.18,frame)
 }
}
function facade(g,width,n){
 const step=width/n,mid=g.near(180)
 const boards=g.finish(wood,[2.76,0,0],[0,3,0])
 for(let i=0;i<n;i++){
  const x=(i+.5)*step-width/2
  const dark=(i===2||i===3||i===n-1)
  g.box(x,6.88,.057,step-.018,13.69,.124,dark?0x34393c:boards(larch[i%5]))
  for(let j=0;j<4;j++){
   const y=j?2.01+j*3.31:1.78
   const h=j?1.81:2.52
   const w=j?step*(i%3===0?.61:.78):step-.18
   windows(g,x,y,.13,w,h,w>2.32?2:1,frame)
   if(dark&&j)mid.box(x,y-1.28,.15,step-.036,.031,.055,0x62676c)
  }
  if(!dark)for(let k=0;k<4;k++)mid.box(x+step*(k-1.5)/4,3.61,.14,.024,.78,.04,larch[(k+i)%5])
 }
 g.box(0,13.76,.12,width+.14,.155,.26,frame)
}

// Fensfjordbygg, looking across the charging court. The two continuous
// balcony slabs stop short of the full-height graphite stair bay.
function frontage(g){
 const timber=g.finish(wood,[2.5,0,0],[0,2.6,0]),m=g.near(220)
 for(let i=0;i<6;i++){
  const x=-17.3+i*5.52
  g.box(x,10.24,.092,5.5,6.93,.158,timber(larch[i%5]))
  for(const h of [8.44,11.94])windows(g,x,h,.18,3.76,2.79,3,frame)
  if(i===1||i===3)g.box(x,3.45,.081,5.51,6.9,.144,timber(larch[i%5]))
  windows(g,x,5,.167,3.48,1.67,2,frame)
  windows(g,x,1.77,.17,3.32,1.78,2,frame)
 }
 for(const [y,right] of [[6.83,6.04],[10.31,13.47]]){
  const w=right+20.76,x=right-w/2
  g.box(x,y,.93,w,.34,1.98,chalk)
  g.box(x,y-.19,.91,w-.02,.081,1.97,0x777371)
  const n=Math.ceil(w/1.66)
  for(let i=0;i<=n;i++)m.box(right-w*i/n,y+.659,1.827,.046,1.05,.05,frame)
  for(const h of [.385,1.149]){
   g.box(x,y+h,1.827,w,.052,.057,frame)
   for(const edge of [right,-20.76])m.box(edge,y+h,1.034,.05,.05,1.63,frame)
  }
 }
 g.box(0,13.78,.644,41.65,.54,1.4,chalk)
 g.box(14.07,4.92,.106,12.93,3.54,.208,0x3f4547)
 windows(g,17.83,1.56,.04,4.43,3.08,4,frame)
 windows(g,17.83,5.063,.216,3.91,1.72,2,frame)
 for(const h of [8.44,11.94])windows(g,17.83,h,.063,4.2,2.75,3,frame)
 for(const side of [-1,1])m.box(17.83+side*.106,1.25,.22,.054,1.18,.072,steel)
 g.box(11.474,5.352,.225,6.41,1.093,.085,frame)
 letters(g,'FENSFJORDBYGG',11.474,5.36,.288,.434,.106)
 g.tri([8.87,8,.066],[7.99,9.31,.066],[9.75,9.31,.066],0xa62b2b)
 for(let i=0;i<5;i++)m.box(11.86,9.268-.27*i,.058,3.47-.104*i,.08,.104,0xc6c7bf)
}

export function offices(g){
 block(g,-63.44,-22.03,-37.57,-23.83,13.76)
 block(g,-22.03,-1.19,-37.57,-12.855,13.76)
 block(g,-18.42,-1.19,-44.24,-37.57,13.76)
 block(g,-30.36,-24.66,-45.64,-37.57,14.36)
 frontage(g.local(-42.735,0,-23.83))
 facade(g.local(-11.61,0,-12.855),20.84,7)
 facade(g.local(-63.44,0,-30.7,-Math.PI/2),13.74,4)
 facade(g.local(-1.19,0,-28.55,Math.PI/2),31.38,10)
 facade(g.local(-46.9,0,-37.57,Math.PI),33.08,11)
 facade(g.local(-9.805,0,-44.24,Math.PI),17.23,6)
 facade(g.local(-22.03,0,-18.34,-Math.PI/2),10.98,3)
 const core=g.local(-27.51,0,-45.64,Math.PI)
 for(let i=0;i<4;i++)windows(core,0,1.79+i*3.31,0,2.66,2.47,2)
 const roof=g.near(330)
 for(const [x,z] of [[-27.48,-40.91],[-48,-31],[-10,-22]]){
  const f=roof.local(x,14.48,z)
  f.box(0,.18,0,3.8,1.44,2.77,steel)
  for(const s of [-1,1]){
   f.box(1.916*s,.23,0,.08,.97,2.3,frame)
   for(let k=0;k<9;k++)f.near(170).box(1.96*s,.11*k-.205,0,.084,.052,2.36,steel)
   f.rod([1.04*s,.84,0],[1.04*s,1.04,0],.74,frame,16)
  }
 }
}

// Older shops and the detached garage on the higher, western end of the lot.
function timber(g,w,d,h,rise,col,roof){
 g.box(0,-1.28,0,w,2.56,d,slab)
 g.box(0,h/2,0,w,h,d,g.finish(wood,[3,0,0],[0,3,0])(col))
 for(const s of [-1,1]){
  const end=g.local(s*w/2,0,0,s*Math.PI/2)
  end.box(0,h/2,0,d,h,.032,end.finish(wood,[3,0,0],[0,3,0])(col))
  for(const p of [-1,1])end.box(p*(d/2-.07),h/2,0,.18,h,.14,chalk)
 }
 gable(g,w,d,h,rise,col,roof)
}
export function west(g){
 const row=g.local(-95.25,41.78,11.38)
 timber(row,30.5,14,6.48,3.07,0xd2c6ab,0x5d5753)
 const front=row.local(0,0,7)
 for(let i=0;i<10;i++){
  const x=(i-4.5)*2.97
  windows(front,x,4.77,0,1.62,1.55,2,chalk)
  const door=i===2||i===7
  windows(front,x,door?1.28:1.64,0,door?1.58:2.59,door?2.42:1.96,2)
  if(!door)continue
  front.box(x,2.84,.89,3.64,.19,1.9,graphite)
  for(let j=0;j<4;j++)front.box(x,-.08-.15*j,.61+.36*j,2.6,.17,1.13,slab)
 }
 for(const side of [-1,1]){
  const end=row.local(side*15.25,0,0,side*Math.PI/2)
  windows(end,0,7.5,.03,1.26,1.04,2,chalk)
  for(const x of [-4.3,0,4.3])windows(end,x,4.89,.03,1.58,1.55,2,chalk)
 }
 const extension=g.local(-76,42.04,5.29,Math.PI/2)
 timber(extension,11.7,8,5.81,1.95,0xb8ac93,0x545558)
 for(const x of [-3.66,0,3.66]){
  windows(extension,x,4.29,4,1.77,1.4,2,chalk)
  windows(extension,x,1.4,4,2.71,2.26,2)
 }
 const kiosk=g.local(-62.2,41.01,3.47,.7243)
 timber(kiosk,10.6,9.9,3.28,2.23,0x92513d,0xa1a3a0)
 for(const x of [-3.1,0,3.1])windows(kiosk,x,x?1.55:1.2,4.95,x?2.43:1.45,x?1.65:2.3,2,chalk)
 kiosk.box(0,2.64,5.59,3.31,.16,1.44,graphite)
 for(let i=0;i<6;i++)kiosk.box(0,-.12-i*.16,5.34+i*.33,2.59,.2,.8,slab)
 const garage=g.local(-87.59,43.42,-9.76,Math.PI/2)
 timber(garage,11.6,6.8,2.78,1.46,0x88392e,graphite)
 for(const x of [-3.71,0,3.71]){
  garage.box(x,1.16,3.44,3.12,2.32,.11,chalk)
  for(let i=1;i<6;i++)garage.near(180).box(x,.388*i,3.511,3.02,.022,.03,steel)
 }
 const transformer=g.local(-62.25,41,-9.45,.6)
 transformer.box(0,1.13,0,2.15,3.06,3.47,transformer.finish(zinc,[1,0,0],[0,1,0])(0x4b564c))
 transformer.box(0,2.69,0,2.29,.14,3.61,graphite)
 transformer.box(0,1.14,1.75,1.84,1.78,.052,0x42483e)
 for(let i=0;i<6;i++)transformer.near(140).box(0,1.29+.106*i,1.8,1.54,.05,.074,0x646a5b)
}
