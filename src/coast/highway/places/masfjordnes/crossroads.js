import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {cottage,sash} from './cottage.js'

const {PI,ceil,hypot,atan2,cos,sin}=Math
const pair=[-1,1],cream=0xf5f3e9,iron=0x363d3e,slate=0x656763,white=0xebece5
const stone=color=>({layer:concrete,color})

// Nested wings keep the same absolute floor as the house they join.
function wing(g,height,id,x,z,turn,options){
 const b=parcel(id)
 return cottage(g,height,id,{
  x:b.x+b.c*x+b.s*z,z:b.z-b.s*x+b.c*z,yaw:b.yaw+turn,
  door:null,windows:false,flue:false,...options
 })
}

function steps(g,height,width,run){
 const tip=g.local(0,0,run),rise=Math.max(.03,g.y-height(tip.x,tip.z))
 const n=Math.max(1,ceil(rise/.18)),m=g.near(300)
 for(let i=0;i<n;i++){
  const y=-i*rise/n,base=-rise-.48
  m.box(0,(y+base)/2,run*(i+.5)/n,width,y-base,run/n,stone(0xa49e92))
 }
}

// Plain casements on the homes differ from the older six-light windows.
function casement(g,x,y,w,h,n=1,transom=false){
 const m=g.near(300),a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2
 g.quad([a,l,.058],[b,l,.058],[b,t,.058],[a,t,.058],glass(0x405661),[.65,.57,1.13,1.18])
 for(let i=0;i<=n;i++)m.box(a+i*w/n,y,.075,.074,h+.08,.069,cream)
 for(const v of [l,t])m.box(x,v,.077,w+.15,.084,.08,cream)
 if(transom)m.box(x,y+h*.22,.09,w,.052,.05,cream)
 g.near(90).box(x,l-.044,.101,w+.23,.054,.18,cream,0,.13)
}

function entrance(g,height,x,color,n=1,run=.41){
 const d=g.local(x,0,0),m=d.near(300)
 d.box(0,1.045,.044,1.05,2.09,.075,color)
 m.box(0,2.14,.06,1.24,.105,.12,cream)
 for(const s of pair)m.box(.56*s,1.05,.059,.092,2.1,.115,cream)
 if(n)for(let i=0;i<n;i++)m.box(.28*(i-(n-1)/2),1.39,.093,n===1?.72:.165,1.13,.026,glass(0x435460))
 d.near(90).box(-.404,.973,.137,.14,.043,.089,iron)
 steps(d,height,1.24,run)
}

// The road reaches the grey lower floor through a gap in the garden wall.
function uphill(g,height){
 const b=cottage(g,height,677827300,{levels:2,wall:0xe5e3d4,roof:slate,
  trim:cream,pitch:.65,eave:7.52,windows:false,door:null,flue:false,floor:8.16})
 const road=b.local(0,0,-4.315,PI),rear=b.local(0,0,4.315)
 b.box(0,1.19,0,10.985,2.38,8.668,stone(0x969791))
 b.near(300).box(0,2.39,0,11.04,.108,8.72,cream)
 for(const s of pair){
  casement(road,s*3.15,1.46,1.63,1.16,3)
  const end=b.local(s*5.475,0,0,s*PI/2)
  for(const y of [3.92,6.44]){
   casement(road,s*2.84,y,s<0?1.35:2.21,1.18,s<0?2:3)
   casement(end,2.08*s,y,1.26,1.2,2)
   casement(end,-2.08*s,y,1.26,1.2,2)
   casement(rear,2.84*s,y,1.73,1.22,3)
  }
 }
 entrance(road.local(0,0,.021),height,0,0x737448,1,2.19)
 b.box(1.85,10.57,0,.53,1.32,.57,iron)
 b.near(300).box(1.85,11.2,0,.66,.11,.71,iron)
 const gate=road.local(0,0,2.25)
 const m=gate.local(0,height(gate.x,gate.z)-gate.y,0).near(300),f=m.near(90)
 for(const s of pair){
  for(let j=0;j<5;j++){
   const wall=m.local(s*(1.46+j*.86),0,0)
   const top=height(wall.x,wall.z)-wall.y+.69
   wall.box(0,top-1.03,0,.86,2.06,.29,stone(0x85857a))
  }
  m.box(s*.97,.15,0,.17,1.74,.17,stone(0x777970))
  for(let i=1;i<=7;i++)f.box(s*.127*i,.49,0,.021,.81,.023,iron)
 }
 for(const y of [.12,.84])m.box(0,y,0,1.89,.041,.043,iron)
}

// White rendered basement and weatherboard upper floor of the family home.
function residence(g,height){
 const floor=4.32
 const b=wing(g,height,677827301,-.028,.006,0,{w:11.36,d:8.93,levels:2,wall:white,
  pitch:.711,eave:6.35,roof:slate,flue:true,floor})
 b.box(0,1.37,0,11.41,2.74,8.97,stone(0xebeae2))
 const road=b.local(0,0,-4.485,PI),rear=b.local(0,0,4.465)
 for(const x of [-3.79,-1.8,.37])sash(road,x,1.41,.9,1.31,cream)
 casement(road,3.04,1.38,1.71,1.59,2,true)
 entrance(road,height,-5.02,cream,0)
 entrance(road,height,4.77,cream,3)
 for(const x of [-4.14,-2.42])casement(road,x,4.17,1.21,1.59)
 casement(road,.7,4.17,2.31,1.59)
 casement(road,4.06,4.17,2.03,1.59)
 casement(road,1.54,5.83,.85,.39,2)
 for(const x of [-4.27,-1.45,1.45,4.27])sash(rear,x,4.15,1.22,1.41)
 const west=b.local(-5.68,0,0,-PI/2)
 for(const x of [-1.72,1.72])casement(west,x,7.15,.86,1.16,2,true)
 casement(west,-1.78,4.17,1.08,1.51,2,true)
 // The offset entrance is reached from the pavement by the west gable.
 const porch=wing(g,height,677827301,-6.16,2.09,PI/2,{w:3.02,d:1.46,
  floor,eave:5.04,pitch:.36,wall:white,roof:slate})
 const landing=porch.local(1.51,2.77,0,PI/2)
 landing.box(0,-.086,.38,1.51,.172,.8,stone(0x888580))
 landing.box(0,1.04,.034,1.01,2.08,.075,cream)
 steps(landing.local(0,0,.75),height,1.49,4.27)
}

// The circular brick stack rises behind the east gable. The two lips
// at its head and the narrowing barrel remain visible across the fjord.
function chimney(g){
 const count=16
 function shell(b,y,Y,r,R,paint){
  const p=(i,a,v)=>[a*sin(2*PI*i/count),v,a*cos(2*PI*i/count)]
  for(let i=0;i<count;i++)
   b.quad(p(i,r,y),p(i+1,r,y),p(i+1,R,Y),p(i,R,Y),paint,[.83,.87,1,.98])
 }
 shell(g,0,12.76,.88,.491,stone(0x96543e))
 shell(g,12.76,12.98,.491,.596,0x834934)
 g.rod([0,12.98,0],[0,13.22,0],.6,0x97593f,count)
 g.rod([0,13.22,0],[0,13.307,0],.636,0x574338,count)
 g.near(300).disc(0,13.31,0,.415,.415,0x201f1c)
 for(let j=0;j<77;j++){
  const y=3.27+j*.123,r=.88-.389*y/12.76+.006
  shell(g.near(90),y,y+.012,r,r,0x735045)
 }
}

// The loft stops at the small step in the road wall. Only the lower
// open-sided shelter follows the two diagonal segments of the bend.
function works(g,height){
 const id=920037738,floor=4.41,{x,z,yaw}=parcel(id),ochre=0xb47847
 const b=g.local(x,floor,z,yaw)
 // Continue over the short connection to the taller house.
 const loft=wing(g,height,id,-3.59,0,0,{w:12.16,d:7.28,floor,
  wall:ochre,eave:5.29,pitch:.47,roof:0x714135})
 loft.box(0,1.347,0,12.19,2.694,7.32,stone(white))
 const road=b.local(0,0,-3.66,PI),end=b.local(2.49,0,0,PI/2)
 for(const u of [-.84,2.16,5.12,7.72]){
  sash(road,u,4.15,1.08,1.61)
  if(u<0)casement(road,u,1.49,1.37,1.44,3,true)
  else sash(road,u,1.49,1.01,1.38)
  sash(b.local(0,0,3.64),-u,4.15,1.02,1.57)
 }
 sash(end,0,4.44,1.11,1.61)
 const fine=b.near(90)
 fine.rod([2.41,2.68,-3.68],[1.16,.036,-3.7],.051,cream)
 // Sloping sheet roof, half-height boards and the open strip beneath
 // the fascia. A timber gate occupies the first part of the end wall.
 const plan=[[2.47,-3.278],[4.53,-3.308],[6.4,-2.333],[8.46,-.801],[8.47,3.647],[2.47,3.647]]
 const h=u=>3.25-.137*(u-2.47)
 const roof=b.finish(zinc,[0,0,3.72],[4.3,0,0])(0x4f5453)
 const pt=([u,v],top=0)=>[u,h(u)+top,v]
 for(let i=1;i<plan.length;i++){
  const p=plan[i-1],q=plan[i],[u,v]=p,[U,V]=q
  const d=hypot(U-u,V-v),side=b.local((u+U)/2,0,(v+V)/2,atan2(v-V,U-u)+PI)
  const board=side.finish(wood,[3.58,0,0],[0,3.8,0])(white)
  if(i>1){
   b.tri(pt(plan[0],.18),pt(q,.18),pt(p,.18),roof)
   b.tri(pt(plan[0]),pt(p),pt(q),iron)
  }
  b.quad(pt(p),pt(q),pt(q,.18),pt(p,.18),cream)
  b.box(u,h(u)/2-.33,v,.116,h(u)+.66,.116,cream)
  if(i===4){
   const gate=side.local(.95,0,0)
   side.box(-1.28,.83,0,1.94,3.22,.105,board)
   for(let j=-8;j<=8;j++)gate.near(300).box(.141*j,.981,0,.095,1.962,.059,cream)
   for(const y of [.24,1.66])gate.near(300).box(0,y,-.042,2.4,.104,.074,cream)
   gate.near(300).box(0,.947,-.061,2.72,.113,.054,cream,0,0,-.552)
  }else if(i===5){
   b.quad([u,-.77,v],[U,-.77,V],pt(q),pt(p),board)
  }else side.box(0,.44,0,d,2.28,.093,board)
 }
 chimney(b.local(3.34,0,3.03))
}

// Twin stacks straddle the street dormer. The broad road projection has
// a low hipped roof. The full transverse gable looks out over the quay.
function flats(g,height){
 const id=677827302,floor=3.94,roof=0x585c58
 const b=wing(g,height,id,0,-.166,0,{w:14.56,d:8.39,levels:1,
  pitch:.736,eave:3.46,wall:white,roof,floor,door:-.52})
 const road=b.local(0,0,4.195),sea=b.local(0,0,-4.195,PI)
 for(const x of [-5.84,-3.12,1.34])sash(road,x,1.63,1.17,1.38)
 for(const s of pair){
  const end=b.local(s*7.28,0,0,s*PI/2)
  for(const x of [-1,1])sash(end,x,4.42,.95,1.34)
  casement(end,0,5.88,.43,.39)
  casement(end,-s*2.26,1.62,1.12,1.13,2)
  sash(sea,5.2*s,1.64,2.17,1.43)
  const stack=b.local(s*1.71,6.52,0)
  stack.box(0,.37,0,.56,1.57,.58,stone(0x79726a))
  stack.near(300).box(0,1.16,0,.72,.132,.74,iron)
  stack.near(90).box(0,1.247,0,.38,.052,.41,0x25241f)
 }
 steps(road.local(-.52,0,.27),height,1.63,.61)
 const bay=wing(g,height,id,.23,-4,PI/2,{w:4.03,d:5.636,eave:3.37,pitch:.961,wall:white,roof,floor})
 const face=bay.local(2.015,0,0,PI/2)
 for(const s of pair)for(const y of [1.52,4.29])sash(face,1.14*s,y,1.21,1.29)
 const dormer=wing(g,height,id,-.52,2.13,PI/2,{w:3.27,d:2.38,eave:5.01,pitch:.79,wall:white,roof,floor})
 sash(dormer.local(-1.635,0,0,-PI/2),0,4.56,1.12,1.22)
 const hip=road.local(4.68,0,0)
 hip.box(0,1.02,.984,4.65,3.24,1.988,hip.finish(wood,[0,3.84,0],[4,0,0])(white))
 const a=[-2.48,2.66,2.17],b1=[2.48,2.66,2.17],l=[-2.48,2.66,-.23],r=[2.48,2.66,-.23]
 const top=[0,3.56,-.17],metal=hip.finish(tiles,[3.8,0,0],[0,0,4])(slate)
 hip.tri(a,b1,top,metal)
 hip.tri(l,a,top,metal)
 hip.tri(b1,r,top,metal)
 hip.quad(l,top,r,[0,2.63,-.23],metal)
 for(const corner of [a,b1])hip.near(300).rod(corner,top,.062,slate)
 hip.box(0,2.61,2.094,4.96,.13,.16,cream)
 for(const s of pair)hip.box(2.4*s,2.61,.98,.16,.13,2.4,cream)
}

// Ochre garage tucked into the slope. Its rusty sheet roof climbs from
// the long eaves above the door to the ridge by the offset uphill bay.
function garage(g,height){
 const {x,z,yaw}=parcel(920037736),b=g.local(x,5.24,z,yaw)
 const boards=b.finish(wood,[0,3.74,0],[4,0,0])(0xad7041)
 const roof=b.finish(zinc,[0,0,3.58],[4.1,0,0])(0x934938)
 const h=u=>4.8-.55*Math.abs(u-.91)
 for(const [lo,hi,v,V] of [[-3.57,.91,-2.45,1.61],[.91,1.37,-2.45,1.61],[1.37,3.57,-1.75,2.45]]){
  const y=h(lo),Y=h(hi),d=V-v
  for(const side of [v,V])
   b.quad([lo,-.7,side],[hi,-.7,side],[hi,Y,side],[lo,y,side],boards)
  for(const u of [lo,hi])if(u!==.91)
   b.box(u,(h(u)-.69)/2,(v+V)/2,.043,h(u)+.69,d,boards)
  const a=lo===-3.57?lo-.18:lo,c=hi===3.57?hi+.18:hi
  b.quad([a,h(a),v-.16],[a,h(a),V+.16],[c,h(c),V+.16],[c,h(c),v-.16],roof)
  for(const side of [v-.16,V+.16])b.near(300).rod([a,h(a),side],[c,h(c),side],.077,0x724939)
 }
 const door=b.local(-3.57,0,-.42,-PI/2),m=door.near(300)
 door.box(0,1.125,.045,3.23,2.25,.09,cream)
 for(const s of pair)m.box(.754*s,1.07,.111,1.49,2.14,.076,boards)
 const end=door.local(0,0,1.25),rise=door.y-height(end.x,end.z)
 m.box(0,-rise/2-.075,.625,3.3,.15,hypot(1.25,rise),stone(0x949084),0,atan2(rise,1.25))
}

export function crossroads({g,height}){
 uphill(g,height)
 residence(g,height)
 works(g,height)
 flats(g,height)
 garage(g,height)
}
