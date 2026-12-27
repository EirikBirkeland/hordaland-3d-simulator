import {concrete,glass,zinc} from '../../../village/finishes.js'

const steel=0x677173,trim=0xe3e2d8,dark=0x383f42,shadow=0x222a2c
const both=[-1,1]
function ground(f,height,u,v){
 return height(f.x+f.c*u+f.s*v,f.z-f.s*u+f.c*v)-f.y
}

// Cap the mapped works without changing the base hall or its clerestory.
// The gable and east court follow satellite evidence. All fittings are
// scenic estimates, including how the two sills meet the sloping ground.
function roof(f,w,d,h,height){
 const rise=2.61,eave=h+.34,b=d/2+.43,a=w/2+.46
 const top=eave+rise,angle=Math.atan2(rise,b),span=Math.hypot(b,rise)
 const mid=f.near(180),close=f.near(80)
 f.box(0,top+.1,0,2*a+.06,.16,.34,dark)
 for(const k of both){
  const panel=f.finish(zinc,[3.44,0,0],[0,-2*rise/b,2*k])
  f.box(0,top-rise/2,k*b/2,2*a,.18,span,panel(0x41464a),0,k*angle)
  f.box(0,eave-.09,k*b,2*a,.24,.12,steel)
  mid.rod([-a,eave-.14,k*(b+.12)],[a,eave-.14,k*(b+.12)],.095,dark,10)
  const end=f.local(k*(w/2+.025),0,0,k*Math.PI/2)
  const siding=end.finish(zinc,[2.6,0,0],[0,2.8,0])
  end.tri([-b,eave,0],[b,eave,0],[0,top,0],siding(0xaab3b3))
  end.box(0,h+.13,.205,d+.43,.45,.14,steel)
  end.box(0,eave+.97,.06,1.86,1.05,.14,trim)
  end.box(0,eave+.97,.14,1.69,.89,.07,shadow)
  for(let n=-4;n<=4;n++)end.near(180).box(0,eave+.97+n*.095,.22,1.68,.036,.16,steel,0,.24)
  for(const s of both){
   f.box(s*(a+.02),top-rise/2,k*b/2,.11,.29,span+.06,dark,0,k*angle)
   const x=s*(w/2-.36),z=k*(d/2+.13)
   const foot=ground(f,height,x,z)+.19
   mid.rod([x,eave-.15,k*(b+.12)],[x,eave-.47,z],.072,steel,8)
   mid.rod([x,eave-.47,z],[x,foot,z],.072,steel,8)
   mid.rod([x,foot,z],[x,foot-.09,k*(d/2+.31)],.072,steel,8)
   for(let i=0;i<4;i++)close.box(x,.58+i*2,z,.17,.054,.18,dark)
  }
 }
 // Galvanized exhaust cowls, one tall flue and one low return.
 for(const [x,z,rise] of [[-3.8,2.15,1.16],[5.9,-1.3,.64]]){
  const y=top-.29*Math.abs(z),flue=f.local(x,y,z)
  flue.rod([0,-.27,0],[0,rise,0],.31,steel,12)
  flue.rod([0,rise-.1,0],[0,rise+.15,0],.315,dark,12)
  flue.rod([0,rise+.15,0],[0,rise+.24,0],.44,0x959fa1,12)
 }
}

function fenestration(f,L,h){
 const mid=f.near(180),n=Math.max(1,Math.floor(L/10))
 const width=L/n-.64,panes=Math.round(width/1.48)
 for(let i=0;i<n;i++){
  const x=L*((i+.5)/n-.5)
  for(const s of both)f.box(x,h-1.525+s*.59,.088,width+.16,.095,.18,trim)
  for(let j=0;j<=panes;j++)mid.box(x+width*(j/panes-.5),h-1.525,.093,.079,1.1,.112,trim)
 }
 for(const s of both)f.box(s*(L/2-.09),h/2,.035,.185,h,.11,steel)
 f.box(0,.065,.038,L,.13,.102,steel)
}

function landing(f,height){
 const mid=f.near(180)
 const stone=f.finish(concrete,[1,0,0],[0,0,1])(0x968e7d)
 // Leave the birches along the far edge of the yard untouched. Flare
 // the drive a little at its mouth and taper it to the gravel verge.
 function pt(i,j){
  const t=j/20,u=i/15
  const v=10.2*u+.17*Math.sin(j*1.7)*u
  const x=9.4*t-(1-t)*(11.65+6.55*Math.min(1,4*u,4*(1-u))-.43*v)
  const y=ground(f,height,x,v)+.068
  return [x,y,v]
 }
 for(let j=0;j<20;j++)for(let i=0;i<15;i++){
  const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j)
  const shade=([x,y,z])=>.9+.05*Math.cos(x*.6+z*.2)+.045*Math.sin(z*.9-x*.3)
  f.quad(a,d,c,b,stone,[a,d,c,b].map(shade))
  const drop=([x,y,z])=>[x,y-.32,z]
  if(!j)f.quad(a,d,drop(d),drop(a),stone)
  if(j===19)f.quad(b,c,drop(c),drop(b),stone)
  if(i===14)f.quad(c,d,drop(d),drop(c),stone)
  if(!i&&!j)f.quad(a,b,drop(b),drop(a),stone)
 }
 // Southern opening serves a dock, northern one a shallow ramp.
 const cast=f.finish(concrete,[2,0,0],[0,2,0])(0x96948c)
 f.box(-5,-1.08,1.17,9.6,2.09,2.44,cast)
 mid.box(-5,-.105,2.39,9.62,.14,.07,steel)
 for(const x of [-7.83,-3.27]){
  mid.box(x,-.31,2.47,.31,.57,.21,shadow)
  mid.box(x,-.19,2.58,.25,.066,.03,0xe0ae3d)
 }
 const ramp=f.finish(concrete,[2,0,0],[0,0,2])(0xaaa79e)
 const edge=(u,t)=>[u,-.024+(ground(f,height,u,8.9)+.097)*t,8.9*t]
 const low=([x,y,z])=>[x,y-1.32,z]
 for(let i=0;i<10;i++){
  const a=edge(2.6,i/10),b=edge(2.6,(i+1)/10),c=edge(8.5,(i+1)/10),d=edge(8.5,i/10)
  f.quad(a,b,c,d,ramp)
  f.quad(a,low(a),low(b),b,cast)
  f.quad(d,c,low(c),low(d),cast)
  if(i===9)f.quad(b,low(b),low(c),c,cast)
 }
}

function dispatch(f,w){
 const mid=f.near(180),fine=f.near(80)
 for(const k of both){
  const x=k*w/4
  for(const s of both){
   mid.box(x+s*2.73,2.23,.13,.16,4.46,.24,steel)
   mid.box(x,3.13+s*.4,.14,4.98,.084,.11,trim)
  }
  for(let j=-3;j<=3;j++)mid.box(x+j*.81,3.13,.16,.066,.77,.094,trim)
  for(let j=1;j<=7;j++)if(j!==5)fine.box(x,.09+j*.52,.107,5.19,.027,.025,steel)
  mid.box(x,4.49,.19,5.73,.17,.38,dark)
 }
 f.box(-5,4.64,1.42,9.83,.17,3.03,dark,0,.055)
 mid.box(-5,4.55,2.95,9.86,.21,.09,steel)
 for(const x of [-9.56,-.44]){
  mid.box(x,2.27,2.04,.14,4.62,.14,steel)
  mid.box(x,.17,2.04,.25,.42,.25,dark)
  mid.rod([x,3.44,2.04],[x,4.56,.77],.062,steel)
 }
 // Returnable perforated bread trays in the sheltered end of the dock.
 for(const [x,z,count,a] of [[-1.85,.62,6,.05],[-1.12,.57,4,-.14],[-1.63,1.19,3,-.04]]){
  const rack=mid.local(x,-.035,z,a)
  for(let j=0;j<count;j++){
   const tray=rack.local(0,j*.18,0)
   const c=j%3===0?0x385a5d:0x356672
   tray.box(0,.082,0,.586,.16,.389,0x244146)
   tray.box(0,.16,0,.622,.04,.425,c)
   tray.box(0,.022,0,.606,.044,.408,c)
   for(let i=-3;i<=3;i++)tray.near(80).box(.088*i,.093,0,.026,.115,.403,c)
  }
 }
}

// Neither the house nor the industrial floor follows the terrain slope.
// Run the stairs to grade and sink the supports individually.
function steps(f,height,count,depth,color){
 const mid=f.near(180),fine=f.near(80),tread=.305
 const run=tread*count,drop=-ground(f,height,0,run+depth)
 const pitch=drop/count
 const cast=f.finish(concrete,[2,0,0],[0,1,0])(0xa39f98)
 mid.box(0,-.126,depth/2,1.95,.198,depth,cast)
 for(let j=1;j<count;j++){
  const z=depth+tread*(j-.5),y=-j*pitch
  mid.box(0,y-.078,z,1.73,.156,tread+.012,cast)
  fine.box(0,y-.018,z+.15,1.75,.048,.046,steel)
 }
 for(const s of both){
  const x=s*.83
  for(const z of [.2,depth-.1]){
   const y=ground(f,height,x,z)-.12
   mid.box(x,y/2-.09,z,.19,-y-.18,.19,cast)
  }
  const rail=(z,y)=>[x,y,z]
  const start=depth-.12,end=depth+run-.16
  const railDrop=drop-.09
  mid.rod(rail(start,-.16),rail(end+.17,-drop-.23),.115,steel,4)
  for(const z of [.11,start,(start+end)/2,end]){
   const y=-Math.max(0,z-start)/run*railDrop
   mid.rod(rail(z,y-.17),rail(z,y+.92),.036,color,8)
  }
  for(const y of [.43,.93]){
   mid.rod(rail(.07,y),rail(start,y),.035,color,8)
   mid.rod(rail(start,y),rail(end,y-railDrop),.035,color,8)
  }
 }
}

function south(f,height){
 const mid=f.near(180),fine=f.near(80)
 const door=f.local(-3.6,0,0)
 steps(door,height,7,1.37,steel)
 door.box(0,1.16,.095,1.57,2.37,.22,trim)
 door.box(0,1.12,.21,1.34,2.24,.088,0x465e66)
 door.box(0,1.53,.266,.96,.99,.055,glass(0x24373f))
 door.box(0,2.72,.84,2.63,.14,1.81,dark,0,.095)
 for(const s of both)door.near(180).rod([s*.97,2.11,.03],[s*.97,2.53,1.42],.046,steel)
 door.near(80).box(.56,1.02,.32,.06,.37,.077,trim)
 for(const x of [-6.5,.1,2.69,5.28]){
  const panel=mid.local(x,1.66,0)
  panel.box(0,0,.078,2.37,1.62,.178,trim)
  panel.box(0,0,.174,2.19,1.45,.063,glass(0x34474d))
  panel.box(0,0,.214,.092,1.53,.054,trim)
  panel.box(0,.37,.225,2.26,.078,.062,trim)
  panel.box(0,-.8,.16,2.51,.092,.38,steel,0,.12)
  fine.box(x,2.53,.148,2.48,.068,.34,steel)
 }
 for(const x of [-7.32,-.26,6.98]){
  mid.box(x,3.63,.13,.88,.27,.28,dark)
  mid.box(x,3.59,.28,.72,.145,.095,0xe1ddbf,0,.22)
 }
}

export function build({g,buildings,height}){
 const bakery=buildings.find(b=>b.id===920038222)
 if(bakery){
  const {x,y,z,w,d,yaw}=bakery
  const f=g.local(x,y,z,yaw),h=5.5+w*.08
  roof(f,w,d,h,height)
  for(let i=0;i<4;i++){
   const side=f.local(0,0,0,i*Math.PI/2).local(0,0,(i%2?w:d)/2)
   fenestration(side,i%2?d:w,h)
   if(i===0){
    landing(side,height)
    dispatch(side,w)
   }
   if(i===3)south(side,height)
  }
 }
 const farm=buildings.find(b=>b.id===920038225)
 if(farm){
  const {x,y,z,w,d,yaw}=farm
  const entrance=g.local(x,y,z,yaw).local(w/8,0,d/2)
  steps(entrance,height,5,1.09,trim)
 }
}
