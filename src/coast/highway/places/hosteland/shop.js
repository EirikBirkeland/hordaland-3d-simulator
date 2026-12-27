import {wood,glass,tiles,concrete} from '../../../village/finishes.js'

const white=0xf8f6ea,black=0x252729,aluminium=0xafb7b6,red=0xd1212b
const stone={layer:concrete,color:0x92918a}
// Raised sans lettering. Coordinates are in cap-height units.
const glyph={
 S:'82 71 73 81 27 81 18 72 18 54 27 45 73 45 82 36 82 19 73 10 27 10 18 19',
 P:'19 10 19 81 70 81 82 70 82 55 70 44 19 44',
 A:'12 10 43 81 56 81 87 10|26 37 73 37',R:'19 10 19 81 70 81 82 70 82 55 70 44 19 44|54 44 84 10',
 F:'19 10 19 81 84 81|19 48 71 48',E:'84 10 19 10 19 81 84 81|19 48 71 48',
 N:'19 10 19 81 81 10 81 81',J:'82 81 82 24 67 10 33 10 17 25',O:'18 23 18 68 31 81 69 81 82 68 82 23 69 10 31 10 18 23',
 B:'19 10 19 81 69 81 81 70 81 55 69 45 19 45|69 45 83 34 83 21 70 10 19 10',
 D:'18 10 18 81 65 81 81 66 81 25 65 10 18 10',Y:'12 81 50 48 88 81|50 48 50 10',
 G:'82 67 69 81 31 81 18 68 18 23 31 10 69 10 82 23 82 44 52 44',
 T:'11 81 89 81|50 81 50 10',H:'19 10 19 81|19 45 81 45|81 10 81 81',L:'19 81 19 10 81 10',
 9:'80 41 19 41 19 80 80 80 80 10 19 10',2:'19 80 80 80 80 45 19 45 19 10 80 10',
 0:'19 10 19 80 80 80 80 10 19 10',1:'30 67 56 80 56 10',8:'19 10 19 80 80 80 80 10 19 10|19 45 80 45','-':'19 45 80 45'
}
export function letters(g,label,x,y,z,h,weight=.11,color=white){
 for(let i=0;i<label.length;i++)for(const path of glyph[label[i]].split('|')){
  const a=path.split(' ').map(Number)
  for(let k=2;k<a.length;k+=2){
   const dx=a[k]-a[k-2],dy=a[k+1]-a[k-1]
   g.box(x+h*(i-label.length*.5+(a[k]+a[k-2])*.005),y+h*((a[k+1]+a[k-1])*.005-.455),z,
    h*(.01*Math.hypot(dx,dy)+.65*weight),weight*h,.073*h,color,0,0,Math.atan2(dy,dx))
  }
 }
}
function sign(g,s){
 const a=g.local(0,0,0)
 a.box(0,0,0,5.22*s,1.14*s,.16,white)
 a.box(-.55*s,0,.09,4.05*s,1.04*s,.052,red)
 letters(a,'SPAR',-.55*s,0,.135,.97*s,.156)
 const f=a.local(2.03*s,0,.128),green=0x127944
 f.rod([0,0,-.04],[0,0,0],.475*s,green,32)
 f.rod([0,0,0],[0,0,.01],.39*s,white,32)
 f.tri([-.39*s,-.17*s,.02],[.39*s,-.17*s,.02],[0,.38*s,.02],green)
 f.box(0,-.3*s,.025,.16*s,.25*s,.03,green)
}
export function windows(g,x,y,z,width,h,n,trim=0x46494a){
 const f=g.local(x,y,z),mid=f.near(200),step=width/n
 f.box(0,0,.046,width+.13,h+.12,.12,trim)
 for(let i=0;i<n;i++){
  const u=(i+.5)*step-width*.5,a=u-step*.5+.044,b=u+step*.5-.044
  f.quad([a,-h/2,.109],[b,-h/2,.109],[b,h/2,.109],[a,h/2,.109],
   glass([0x2a393f,0x34434a,0x31454e,0x3e5159][i%4]),[.57,.63,1.39,1.24])
  mid.box(u,h*.26,.135,step,.045,.055,trim)
  if(i)mid.box(u-step/2,0,.134,.067,h,.072,trim)
 }
 mid.box(0,-h/2-.06,.12,width+.2,.067,.23,aluminium)
}
export function gable(g,w,d,h,rise,wall,roof=0x424247){
 const half=d/2+.46,angle=Math.atan(2*rise/d),span=half/Math.cos(angle)
 const y=h+rise-.5*span*Math.sin(angle)
 for(const side of [-1,1]){
  const end=g.local(w*.5*side,0,0,Math.PI*side/2)
  end.tri([-d*.5,h,0],[d*.5,h,0],[0,h+rise,0],end.finish(wood,[2.75,0,0],[0,3,0])(wall))
  const cover=g.finish(tiles,[3,0,0],[0,-3*Math.sin(angle),3*side*Math.cos(angle)])(roof)
  g.box(0,y,side*half/2,w+.85,.2,span,cover,0,side*angle)
  g.box(0,h-.46*Math.tan(angle)-.064,side*half,w+.88,.24,.105,black)
  const mid=g.near(200)
  for(const x of [-1,1]){
   mid.box(x*(w/2+.45),y,side*half/2,.132,.28,span+.09,0x646567,0,side*angle)
   mid.rod([x*(w/2-.27),-.25,side*(d/2+.12)],[x*(w/2-.27),h-.16,side*(d/2+.12)],.065,black)
  }
  mid.rod([-w/2-.44,h-.22,side*half],[w/2+.44,h-.22,side*half],.085,0x383e40)
 }
 g.box(0,h+rise+.108,0,w+.91,.17,.31,roof)
}
function plants(g){
 const f=g.near(90)
 for(let k=0;k<3;k++){
  f.box(0,.17+.34*k,-k*.28,2.52,.05,.34,0x8d7555)
  for(let i=0;i<11;i++){
   const x=(i-5)*.218,y=.2+.34*k,z=-k*.28
   f.rod([x,y,z],[x,y+.135,z],.091,i%3===1?0x9c4f37:0x3b3934)
   f.rod([x,y+.127,z],[x,y+.253,z],.106,[0x56723e,0x324c23,0x64803f][i%3])
   for(let j=0;j<3;j++){
    const a=x+.058*Math.cos(2*j+i),b=z+.06*Math.sin(2*j+i)
    f.rod([a,y+.21,b],[a,y+.29+.039*Math.sin(j+i*k),b],.043,[0xf8eaaa,0xcd3d66,0xffb442,0x92283e,0xd9c0ea][(i+k)%5])
   }
  }
  for(const s of [-1,1])f.box(s*1.16,.09+.17*k,-k*.28,.07,.18+.34*k,.07,0x463930)
 }
}
function trolley(g){
 g.box(0,.365,0,.57,.045,.86,aluminium)
 for(const s of [-1,1]){
  for(const p of [-1,1]){
   g.rod([s*.22,.069,p*.32],[s*.26,.069,p*.32],.069,black,9)
   g.rod([s*.235,.072,p*.32],[s*.29,.926,p*.42],.02,aluminium)
  }
  for(let i=0;i<14;i++)g.rod([s*.27,.395,(i-6.5)*.063],[s*.27,.87,(i-6.5)*.063],.007,aluminium)
  for(const y of [.5,.63,.76,.88]){
   g.rod([s*.27,y,-.41],[s*.27,y,.41],.011,aluminium)
   g.rod([-.27,y,s*.41],[.27,y,s*.41],.011,aluminium)
  }
 }
 g.rod([-.31,.916,.43],[.31,.916,.43],.033,red)
}
export function shop(g){
 const face=0x343232
 g.box(0,-.65,-.305,45.55,1.3,25.11,stone)
 g.box(0,2.29,-.305,45.55,4.58,25.11,g.finish(wood,[3,0,0],[0,3,0])(face))
 gable(g.local(0,0,-.305),45.55,25.11,4.58,2.83,face,0x864432)
 for(const s of [-1,1]){
  const end=g.local(s*22.78,0,-.305,s*Math.PI/2)
  end.box(0,2.27,0,25.1,4.54,.036,end.finish(wood,[3,0,0],[0,3,0])(face))
  sign(end.local(0,5.43,.103),1.18)
  if(s===1){
   end.box(-5,1.8,.06,4.7,3.6,.08,0x858480)
   for(let i=1;i<8;i++)end.near(140).box(-5,i*.449,.107,4.7,.027,.017,black)
   windows(end,5,1.74,.07,6,1.32,4)
  }else windows(end,0,1.61,.04,16,2.09,8)
 }
 const f=g.local(0,0,12.25)
 windows(f,-18.3,1.61,0,6.1,2.01,4)
 for(const x of [1.67,9.74,17.81])windows(f,x,1.61,0,6.56,2.01,4)
 for(const x of [-14.3,-2.23,5.7,13.77,21.66]){
  f.box(x,2.13,.1,.19,4.28,.19,black)
  f.box(x,2.96,.24,.34,.16,.23,aluminium)
  f.box(x,2.89,.25,.3,.06,.17,white)
 }
 const e=f.local(-9.77,0,.65)
 e.box(0,2.27,-.327,8.14,4.54,.69,e.finish(wood,[2.62,0,0],[0,3,0])(0x242424))
 sign(e.local(0,3.78,.11),1.13)
 e.box(0,2.84,.22,8.38,.18,.69,black)
 windows(e,0,1.38,0,5.2,2.57,4,aluminium)
 const m=e.near(165)
 m.box(0,1.11,.16,5.14,.07,.024,white)
 for(const s of [-1,1]){
  m.box(s*1.94,1.69,.155,1.01,.48,.027,0x1a583c)
  letters(m,s<0?'9-20':'9-18',s*1.94,1.69,.184,.222)
  m.box(s*.65,1.35,.151,.39,.39,.035,red)
  m.box(s*.65,1.35,.18,.28,.038,.035,white)
 }
 for(const [y,c] of [[2.26,red],[1.76,0x1381ba]])m.box(-3.32,y,.08,1.18,.38,.13,c)
 letters(m,'POST',-3.32,2.26,.16,.232)
 letters(m,'NORD',-3.32,1.76,.16,.232)
 for(const s of [0,1])m.box(3.33,2.09,.13,s?.22:.73,s?.73:.22,.13,0x58b75d)
 for(const x of [-15.94,-5.18,-1.58])plants(f.local(x,0,1.08))
 for(let i=0;i<3;i++)trolley(f.near(80).local(-19.7+i*.67,0,.77,.03))
 // Posten collection box at node 9673678663.
 const post=f.local(-3.31,0,1.09)
 post.box(0,.58,0,.12,1.16,.125,aluminium)
 post.box(0,1.19,0,.55,.78,.35,red)
 post.box(0,1.414,.18,.394,.084,.03,black)
 post.box(0,1.467,.21,.464,.029,.143,red)
 post.box(0,1.135,.185,.24,.184,.022,white)
}
