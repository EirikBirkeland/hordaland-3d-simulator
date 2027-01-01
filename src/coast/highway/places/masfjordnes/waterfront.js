import {cars} from '../../../village/cars.js'
import {wood,concrete,zinc,tiles,glass} from '../../../village/finishes.js'
import {letters,windows} from '../hosteland/shop.js'
import {cafe} from './cafe.js'
import {marina,quay} from './marina.js'

const {PI,hypot,atan2,sin,cos}=Math
const both=[-1,1],white=0xf1eee1,cream=0xdad8cb,iron=0x353b3d,galv=0x97a4a2
const red=0xa33c32,slate=0x42474a,oak=0x9b8367
const cast=color=>({layer:concrete,color})

// Each front faces +Z. The two falling roof planes share their ridge,
// while the ends of the bargeboards extend past the gutters.
function house(g,w,d,h,rise,color,roof,layer=zinc,verge=white,frontColor=color){
 const depth=d/2,angle=atan2(rise,depth),run=depth+.37,length=run/cos(angle)
 const high=h+rise,edge=high-length*sin(angle),mid=(high+edge)*.5
 const detail=g.near(350)
 g.shadow(0,.012,0,w+1.42,d+1.25,.51)
 g.box(0,-.19,0,w+.06,.86,d+.06,cast(0x858581))
 for(const s of both){
  const end=g.local(w*.5*s,0,0,s*PI/2)
  const wall=end.finish(wood,[0,3.33,0],[3.56,0,0])(s===1?frontColor:color)
  end.quad([-depth,.2,0],[depth,.2,0],[depth,h,0],[-depth,h,0],wall,[.7,.76,.9,.89])
  end.tri([-depth,h,0],[depth,h,0],[0,high,0],wall,[.9,.89,.8])
  const face=g.local(0,0,depth*s,s<0?PI:0)
  face.quad([-w/2,.2,0],[w/2,.2,0],[w/2,h,0],[-w/2,h,0],
    face.finish(wood,[0,3.33,0],[4.7,0,0])(color),[.83,.8,.73,.72])
  const metal=g.finish(layer,[3.44,0,0],[0,-4*sin(angle),4*s*cos(angle)])
  g.box(0,mid,s*run/2,w+.68,.18,length,metal(roof),0,s*angle)
  g.box(0,edge-.073,s*run,w+.78,.215,.115,iron)
  for(const k of both){
   detail.box(k*w/2,h/2,s*depth,.163,h,.163,cream)
   detail.box(k*(w/2+.35),mid,s*run/2,.12,.26,length+.11,verge,0,s*angle)
   const x=k*(w/2-.19),z=s*(depth+.105)
   detail.rod([x,edge-.11,s*run],[x,edge-.43,z],.058,iron)
   detail.rod([x,edge-.43,z],[x,.17,z],.052,iron)
  }
 }
 g.box(0,high+.091,0,w+.8,.113,.263,roof)
}

function rail(g,w,n,paint){
 const m=g.near(350),fine=g.near(100)
 for(let i=0;i<=n;i++){
  const x=w*(i/n-.5)
  m.box(x,.5,0,.092,1.04,.092,paint)
  if(i<n)for(let j=1;j<=7;j++)fine.box(x+w*j/(8*n),.536,0,.055,.834,.041,paint)
 }
 for(const y of [.12,1])m.box(0,y,0,w+.1,.081,.113,paint)
}

function balcony(g,w,bays,d){
 const deck=g.finish(wood,[0,0,3.3],[3,0,0])(oak)
 g.box(0,3.15,d/2,w,.23,d,deck)
 g.box(0,3.1,d,w+.09,.29,.117,cream)
 rail(g.local(0,3.265,d-.03),w,2*bays,white)
 for(const s of both)rail(g.local(s*w/2,3.265,d/2,PI/2),d,1,white)
 const m=g.near(350)
 for(let i=0;i<=bays;i++){
  const x=(w-.17)*(i/bays-.5)
  g.box(x,1.52,d-.14,.155,3.04,.155,cream)
  m.box(x,.124,d-.14,.194,.248,.194,iron)
  m.box(x,2.74,d-.42,.115,.126,.79,cream,0,-.79)
 }
 g.shadow(0,.012,d/2,w+.6,d+.54,.37)
}

function doors(g,x,y){
 windows(g,x,y+1.132,0,1.016,2.056,1,white)
 const m=g.near(200)
 m.box(x,y+.432,.136,1.01,.74,.044,cream)
 m.box(x+.326,y+1.103,.174,.185,.038,.077,iron)
}

function stair(g,x,y,dx,dy,z){
 const n=16,m=g.near(350),fine=m.near(90)
 for(const s of both){
  const p=(t,h)=>[x+t*dx,y+t*dy+h,z+s*.58]
  g.rod(p(0,-.14),p(1,-.14),.128,cream,4)
  for(const h of [.12,.98])m.rod(p(0,h),p(1,h),.066,white,4)
  for(let j=0;j<=n;j++)fine.rod(p(j/n,-.08),p(j/n,.98),j%4?.035:.065,white,4)
 }
 for(let j=1;j<=n;j++)m.box(x+(j-.5)*dx/n,y+j*dy/n-.048,z,Math.abs(dx)/n+.022,.096,1.21,cream)
}

// 920039300. The upstairs access faces inland. The second flight
// returns over the first, with the tiled gable above the paired doors.
function hotel(g){
 const body=g.local(.665,0,-.755)
 house(body,11.02,9.27,6.08,3.48,white,0x774537,tiles)
 const street=body.local(5.51,0,0,PI/2),sea=body.local(-5.51,0,0,-PI/2)
 const m=street.near(350)
 for(const s of both){
  windows(street,2.85*s,4.67,0,.94,1.27,1,white)
  windows(street,1.72*s,6.96,0,.65,1.2,1,white)
  windows(street,.43*s,8.49,0,.37,.52,1,white)
  const x=s*.654
  street.box(x,6.87,.038,1.11,2.11,.116,cream)
  street.box(x,6.87,.106,.945,2.01,.066,0x9e3436)
  m.box(x,7.21,.156,.299,.299,.044,iron,0,0,PI/4)
  m.box(x+s*.34,6.84,.172,.132,.041,.067,galv)
  m.box(s*1.24,2.91,1.29,.125,5.82,.125,white)
  for(const y of [1.43,4.36])windows(sea,s*2.88,y,0,1.64,1.31,2,white)
  doors(sea,s*.87,3.16)
  windows(sea,s*.91,7.11,0,1.13,1.21,2,white)
 }
 doors(street,.07,0)
 doors(sea,-.83,0)
 street.box(0,5.78,.68,2.72,.194,1.36,white)
 rail(street.local(0,5.877,1.32),2.61,2,white)
 rail(street.local(1.32,5.877,.66,PI/2),1.32,1,white)
 street.box(-4.83,2.88,1.28,1.25,.194,2.56,white)
 for(const z of [.12,2.45])street.box(-5.38,1.4,z,.14,2.8,.14,white)
 rail(street.local(-5.41,2.98,1.28,PI/2),2.54,2,white)
 stair(street,-.96,0,-3.28,2.98,1.94)
 stair(street,-4.24,2.98,3.01,2.90,.665)
 // The stepped outline widens at the south bay and at the quay end.
 const side=body.local(0,0,4.635)
 side.box(.14,2.72,.73,4.76,5.46,1.51,side.finish(wood,[0,3.34,0],[3.8,0,0])(white))
 side.box(.14,5.61,.78,5.11,.18,1.92,slate,0,.306)
 for(const x of [-3.72,.14,3.96])for(const y of [1.45,4.32])windows(side,x,y,x===.14?1.49:0,1.55,1.2,2,white)
 balcony(sea,7.53,2,1.28)
 const pitch=atan2(3.48,4.635)
 for(const s of both){
  const roof=body.near(350)
  roof.box(-.25,7.93,2.39*s,.88,.081,1.35,iron,0,s*pitch)
  roof.box(-.25,7.987,2.43*s,.749,.043,1.21,glass(0x47575d),0,s*pitch)
 }
}

// 677827304. Hips rise to a short ridge across the quay frontage.
function apartments(g){
 const b=g.local(-.23,0,0),w=11.52,d=11.78,h=6.78
 b.box(0,-.22,0,w+.03,.65,d+.03,cast(0x999893))
 b.shadow(0,.012,0,w+1,d+1,.48)
 for(const s of both){
  const end=b.local(s*w/2,0,0,s*PI/2),side=b.local(0,0,s*d/2,s<0?PI:0)
  for(const [f,length] of [[end,d],[side,w]]){
   f.box(0,h/2,-.06,length,h,.12,f.finish(wood,[0,3.15,0],[4.1,0,0])(white))
   f.box(0,1.37,.004,length,2.74,.043,cast(0xe9e5db))
   f.near(350).box(0,2.75,.031,length,.084,.088,cream)
  }
  const x=s*6.08
  const roof=b.finish(tiles,[0,0,3.7],[3.4*s,-1.21,0])(0x62605c)
  b.quad([x,6.78,s*6.19],[x,6.78,-s*6.19],[0,8.91,-s*1.18],[0,8.91,s*1.18],roof)
  b.tri([-x,6.78,s*6.19],[x,6.78,s*6.19],[0,8.91,s*1.18],
    b.finish(tiles,[3.7,0,0],[0,-1.41,3.3*s])(0x676460))
  b.box(x,6.71,0,.13,.18,12.44,iron)
  b.box(0,6.71,s*6.19,12.28,.18,.13,iron)
  for(const k of both){
   b.near(350).rod([x,6.81,k*6.19],[0,8.94,k*1.18],.063,cream)
   b.near(350).rod([s*5.63,.08,k*6.01],[s*5.63,6.7,k*6.01],.056,iron)
  }
 }
 b.box(0,6.698,0,12.17,.16,12.39,cream)
 b.box(0,8.93,0,.14,.12,2.4,cream)
 for(const [x,y,z,c] of [[3.14,8.38,1.89,0xc1b7a6],[.92,9.15,-.94,0x63594f],[-1.49,8.99,-.97,0x85837d]]){
  b.box(x,y,z,.46,1.52,.48,cast(c))
  b.near(350).box(x,y+.75,z,.55,.11,.57,iron)
 }
 const front=b.local(w/2,0,0,PI/2),sea=b.local(-w/2,0,0,-PI/2)
 const outer=b.local(0,0,-d/2,PI)
 front.box(-1.48,1.24,.231,4.49,2.48,.491,cast(0xece9e1))
 front.box(-1.48,2.58,.43,4.88,.159,1.03,slate,0,.088)
 front.box(-1.48,2.49,.94,4.9,.186,.091,white)
 front.box(-.12,1.09,.535,1.11,2.17,.087,cream)
 windows(front,-.12,1.58,.588,.52,.59,2,white)
 front.near(90).box(.268,1.08,.64,.136,.036,.048,iron)
 for(const x of [-3.47,-2.03])windows(front,x,4.32,0,.696,1.33,1,white)
 windows(front,-.18,4.32,0,1.96,1.33,3,white)
 for(const x of [-3.47,1.36])windows(front,x,6.12,0,1.31,.84,3,white)
 // Offset exhaust stack beside the shop and a red timber bench.
 const m=front.near(350)
 const pipe=[[-5.18,2.07,.24],[-5.18,5.28,.24],[-4.65,5.54,.24],[-4.65,7.49,.24]]
 for(let j=1;j<pipe.length;j++)m.rod(pipe[j-1],pipe[j],.14,j===1?galv:0xa67e5b,8)
 m.box(-4.65,7.49,.24,.378,.088,.39,iron)
 m.box(-5.13,1.49,.23,1,.86,.45,cream)
 m.rod([-5.13,1.49,.453],[-5.13,1.49,.479],.295,iron,12)
 const bench=m.local(3.59,0,.46)
 bench.box(0,.439,0,1.87,.096,.44,red)
 for(const s of both){
  bench.box(.82*s,.24,0,.09,.47,.43,red)
  bench.box(.82*s,.66,-.22,.09,.5,.068,red)
 }
 for(const y of [.61,.798])bench.box(0,y,-.183,1.87,.167,.066,red)
 for(const s of both){
  windows(sea,s*3.32,1.46,0,1.67,1.31,2,white)
  windows(sea,s*3.32,4.19,0,1.67,1.32,2,white)
  doors(sea,s*.94,0)
  windows(outer,s*2.01,6.11,0,1.25,.85,2,white)
 }
 windows(outer,-2.01,4.2,0,1.25,1.29,2,white)
 doors(outer,3.93,0)
 doors(outer,2.02,2.77)
 // Solid parapet along the veranda on the exposed north side.
 outer.box(0,2.66,1.16,11.49,.22,2.32,cream)
 outer.box(0,3.12,2.29,11.53,.84,.106,white)
 for(const s of both)outer.box(s*5.71,3.12,1.14,.097,.84,2.31,white)
 for(const x of [-5.51,0,5.51])outer.box(x,1.285,2.14,.129,2.57,.129,white)
 outer.near(350).rod([-5.7,3.73,2.3],[5.7,3.73,2.3],.043,galv)
 for(const x of [-5.7,-1.9,1.9,5.7])outer.near(350).box(x,3.59,2.3,.06,.333,.06,galv)
}

// Small missing strokes in the local shop alphabet (Æ, U, I, K).
export function shopSign(g){
 g.box(0,0,0,7.25,.887,.141,white)
 const f=g.near(200),h=.572,c=0x333e3d
 function pen(i,...p){
  for(let k=2;k<p.length;k+=2){
   const x=p[k-2],y=p[k-1],dx=p[k]-x,dy=p[k+1]-y
   f.box(h*(i-5+x+.5*dx),h*(y+.5*dy),.105,h*(hypot(dx,dy)+.055),.115*h,.044,c,0,0,atan2(dy,dx))
  }
 }
 for(const [i,a] of [[0,'N'],[2,'R'],[3,'B'],[5,'T'],[9,'E'],[10,'N']])letters(f,a,(i-5)*h,0,.105,h,.115,c)
 pen(1,-.46,-.36,-.095,.355,.43,.355)
 pen(1,.005,.35,.005,-.355,.43,-.355)
 pen(1,-.276,-.018,.386,-.018)
 pen(4,-.305,.355,-.305,-.236,-.18,-.355,.18,-.355,.305,-.236,.305,.355)
 pen(6,0,.355,0,-.355)
 for(const i of [7,8]){
  pen(i,-.29,.355,-.29,-.355)
  pen(i,.33,.355,-.285,-.104)
  pen(i,-.05,.073,.334,-.355)
 }
}

function grocery(g){
 // Way 920037732 follows both neighbours' party walls. The roof is a
 // single membrane with only about 10 cm of fall towards each fascia.
 const outline=[[12.31,-6.62],[-12.36,-6.66],[-10.72,3.83],[-11.67,3.92],
  [-11.53,6.66],[12.35,6.66],[12.32,4.91],[11.69,4.87],[12.31,-5.4]]
 const wall=g.finish(wood,[2.96,0,0],[0,4.1,0])(white)
 for(let i=0;i<outline.length;i++){
  const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
  const a=[x,3.34,z],b=[u,3.34,v]
  // Fan origin sits beyond both returns, inside the polygon kernel.
  g.tri([0,3.46,5.2],a,b,0x535557)
  if(i!==4){
   g.quad([x,-.21,z],[u,-.21,v],[u,3.1,v],[x,3.1,z],wall)
   g.quad([x,3.1,z],[u,3.1,v],[u,3.37,v],[x,3.37,z],iron)
  }
 }
 g.shadow(0,.012,0,24.6,14.24,.45)
 const front=g.local(.41,0,5.91),sea=g.local(0,0,-6.64,PI)
 front.box(0,1.49,-.095,23.82,3.35,.19,wall)
 front.box(0,2.89,.362,23.91,.526,.842,white)
 front.box(0,3.25,.778,23.92,.26,.083,iron)
 front.box(-11.85,1.33,.345,.21,2.66,.8,white)
 for(const x of [3.41,8.05,11.71])front.box(x,1.33,.654,.239,2.66,.237,white)
 const m=front.near(350)
 for(const x of [-6.27,-.016])m.box(x,1.36,.097,.096,2.72,.104,iron)
 for(const x of [2.17,4.63,6.88])windows(front,x,1.32,0,2.17,2.22,1,cream)
 windows(front,9.83,1.29,0,3.41,2.49,4,0x56382b)
 front.box(6.41,.31,.144,10.24,.385,.047,0x9b2732)
 front.box(8.99,2.894,.799,2.51,.34,.051,0x778380)
 letters(front.near(90),'SANDNESBRYGGJA',8.99,2.894,.838,.151,.118,white)
 for(const x of [-8.97,-4.48,0,4.48,8.97]){
  if(x===0)doors(sea,x,0)
  else windows(sea,x,1.68,0,2.56,1.33,3,white)
 }
}

function sheds(shed,shop){
 // A pale plank gable and red sides on the boathouse. Both door leaves
 // open towards the lane. The smaller, tiled shop adjoins its south wall.
 house(shed,8.46,7.26,2.74,2.27,0xa33b34,0x696f61,zinc,red,0xd6bda1)
 const front=shed.local(4.23,0,0,PI/2)
 const planks=front.finish(wood,[3.57,0,0],[0,4,0])
 front.box(0,1.34,.069,3.65,2.7,.136,0x927660)
 for(const s of both){
  const m=front.near(200),x=.87*s
  front.box(x,1.30,.148,1.72,2.56,.084,planks(0xbb9c77))
  for(const y of [.27,2.34])m.box(x,y,.205,1.69,.093,.057,oak)
  m.box(x,1.305,.213,2.57,.096,.061,oak,0,0,s*.891)
 }
 const side=shed.local(0,0,-3.63,PI)
 side.box(-2.83,1.025,.04,.99,2.05,.096,iron)
 for(const x of [-.92,1.99])windows(side,x,1.45,0,1.38,1.29,2,iron)
 const stall=shop.local(0,0,.19)
 house(stall,11.94,4.18,2.53,1.29,white,0x754637,tiles)
 const gable=stall.local(5.97,0,0,PI/2)
 gable.box(-.69,1.06,.073,1.04,2.12,.129,cream)
 windows(gable,-.69,1.55,.15,.697,.82,1,white)
 const life=gable.near(200)
 for(let i=0;i<16;i++){
  const p=j=>[.831+.31*cos(j*PI/8),1.42+.31*sin(j*PI/8),.092]
  life.rod(p(i),p(i+1),.075,i%4===0?white:0xd94d2b,5)
 }
 const facade=stall.local(0,0,2.09)
 doors(facade,-.55,0)
 for(const x of [-3.51,2.944])windows(facade,x,1.41,0,3.01,1.38,3,cream)
 windows(stall.local(-5.97,0,0,-PI/2),0,1.49,0,2.43,1.3,3,cream)
}

function shop(g){
 // Site-local coordinates, fitted to OSM buildings 920037732, 920039300,
 // 677827304 and the pair 677827303 / 920037726 farther up the shoreline.
 grocery(g.local(-7.002,0,-2.09,-.0383))
 hotel(g.local(-23.934,0,-4.174,-1.4553))
 apartments(g.local(10.911,0,-1.689,-1.6693))
 sheds(g.local(38.082,0,3.44,-1.7783),g.local(33.009,.005,.874,-1.7613))
 const m=g.near(350)
 for(let i=0;i<=10;i++)m.box(-15.85+i*2.82,.011,12.26,.094,.02,4.87,0xd5d0b8)
 // Posten collection point I18205, mapped at node 9673679797.
 const post=m.local(1.608,0,5.853,-.038)
 post.box(0,.58,0,.097,1.16,.107,galv)
 post.box(0,1.188,0,.581,.754,.34,0xca3029)
 post.box(0,1.395,.183,.406,.085,.036,iron)
 post.box(0,1.459,.207,.468,.046,.117,red)
 post.box(0,1.134,.184,.241,.178,.034,white)
}

export function waterfront({g,height}){
 const shore=g.near(1500)
 const site=shore.local(-113,2.17,931,atan2(.785,.62))
 quay(site)
 shop(site)
 marina(site.local(0,-site.y,0),height)
 cars({ctx:{blocks:[]},g:site.near(350),parking:[{x:10.94,y:0,z:12.26,yaw:PI},{x:-3.16,y:0,z:12.04,yaw:.02},
  {x:2.48,y:0,z:12.15,yaw:PI-.028}]})
 cafe(shore.local(-113.93,Math.max(2.17,height(-121,1006)+.07),1005.48,-.072),height)
}
