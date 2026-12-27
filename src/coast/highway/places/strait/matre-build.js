import {wood,zinc,concrete} from '../../../village/finishes.js'

// Matre, east of Fv5444. The three buildings, including every opening,
// already exist in houses.js. Work in those wall planes. Roof pitch,
// cladding, joinery, rainwater goods and access details are estimates.
const sides=[-1,1]
const iron=0x42494a, tin=0x878e8d, chalk=0xe6e3d5, slate=0x383c3f
const cast={layer:concrete,color:0x99988f}
function surface(f,height,u,v){
 return height(f.x+u*f.c+v*f.s,f.z-u*f.s+v*f.c)-f.y
}

function downpipe(wall,height,x,top,offset){
 const f=wall.local(x,0,0),near=f.near(80)
 const bottom=surface(f,height,0,.33)+.18
 const points=[[0,top,offset],[0,top-.12,offset],[0,top-.39,.16],
  [0,bottom+.16,.16],[0,bottom+.04,.22],[0,bottom,.34]]
 for(let i=1;i<points.length;i++)f.rod(points[i-1],points[i],.052,iron,9)
 for(let y=bottom+.63;y<top-.55;y+=2.2){
  near.box(0,y,.064,.07,.047,.18,tin)
  near.rod([0,y-.027,.16],[0,y+.027,.16],.059,tin,10)
 }
}

// The mapped barnehage has two wings at right angles. Run the hips
// around those wings and leave the inner corner flat over the existing
// rectangular base and its ventilator. The two inner pitches meet at e–j.
function kindergartenRoof(g,w,d){
 const x=w/2+.55,z=d/2+.55,y=6.84,rise=1.91
 const a=[-x,y,z],b=[x,y,z],c=[x,y,1.6],e=[.5,y,1.6],f=[.5,y,-z],h=[-x,y,-z]
 const j=[(-x+.5)/2,y+rise,(z+1.6)/2]
 const k=[x-4.25,y+rise,j[2]],l=[j[0],y+rise,5.4-z]
 for(const [p,q,r,t] of [[a,b,k,j],[b,c,k],[c,e,j,k],[e,f,l,j],[f,h,l],[h,a,j,l]]){
  const u=q[0]-p[0],v=q[2]-p[2],length=Math.hypot(u,v)
  const roof=g.finish(zinc,[3*u/length,0,3*v/length],[-3*v/length,0,3*u/length])(slate)
  if(t)g.quad(p,q,r,t,roof)
  else g.tri(p,q,r,roof)
  const edge=g.local((p[0]+q[0])/2,y,(p[2]+q[2])/2,Math.atan2(-v,u))
  edge.box(0,-.081,-.028,length,.166,.079,iron)
  edge.near(180).rod([-length/2,-.112,.052],[length/2,-.112,.052],.073,slate,9)
 }
 for(const [p,q] of [[a,j],[b,k],[c,k],[e,j],[f,l],[h,l],[j,l],[j,k]])
  g.rod(p,q,.065,0x53575a,7)
 // Continue the charcoal membrane over the lower return. The small
 // grille sits around, and slightly clear of, the base model's roof box.
 g.box(0,6.732,0,w+.98,.069,d+.98,slate)
 const vent=g.near(180).local(w*.18,7,0)
 vent.box(0,.325,0,4.33,.095,2.72,iron)
 for(let i=0;i<4;i++)vent.box(0,-.15+i*.113,-1.23,4.08,.053,.12,tin,0,.31)
}

function doorway(f,school){
 const near=f.near(80)
 const timber=f.finish(wood,[2.2,0,0],[0,2.1,0])
 const paint=school?0xc1944b:0x495b60
 // Landing wraps the existing step, at the paving height on the
 // school side. The north commercial entrance has a larger drop.
 f.box(0,-.225,.432,2.16,.49,.94,cast)
 if(!school)f.box(0,-.33,1.075,2.15,.29,.384,cast)
 near.box(0,.03,.51,1.48,.027,.56,0x414744)
 for(const sign of sides){
  f.box(sign*.943,1.2,.774,.111,2.37,.111,timber(paint))
  f.box(sign*.939,2.36,.555,.127,.143,1.16,paint)
  f.rod([sign*.943,1.95,.77],[sign*.943,2.324,.34],.041,iron)
  near.box(sign*.943,.111,.774,.136,.18,.14,tin)
  f.box(sign*.586,1.147,.105,.116,2.255,.108,chalk)
  near.box(sign*.59,1.134,.169,.019,2.14,.027,paint)
 }
 f.box(0,2.263,.101,1.3,.108,.135,chalk)
 f.box(0,2.508,.558,2.51,.159,1.267,iron)
 f.box(0,2.485,1.201,2.56,.146,.064,paint)
 near.box(0,.188,.11,1.042,.265,.036,tin)
 near.rod([.267,.978,.145],[.436,.978,.145],.017,tin,8)
 near.rod([.436,.978,.145],[.436,.978,.065],.022,iron,8)
 near.box(0,2.397,.78,.592,.045,.227,0xe2debc)
}

function mainBuilding({g,height},building,school){
 const {x,y,z,w,d,yaw}=building
 const base=g.local(x,y,z,yaw)
 if(school)kindergartenRoof(base,w,d)
 const color=school?0x923f32:0x536864
 for(let side=0;side<4;side++){
  const len=side%2?d:w
  const wall=base.local(0,0,0,side*Math.PI/2).local(0,0,(side%2?w:d)/2)
  const trim=wall.finish(wood,[2.63,0,0],[0,3.4,0])
  const mid=wall.near(180),near=wall.near(80)
  const bays=Math.floor(len/2.6),pitch=len/bays
  // Wood spandrels meet at a flashed drip edge between storeys.
  wall.box(0,school?3.495:3.635,.03,len,school?1.11:.83,.086,trim(color))
  wall.box(0,6.016,.032,len,.872,.081,trim(color))
  for(let i=0;i<=bays;i++){
   const u=i*pitch-len/2,halfGap=(pitch-1.85)/2
   const offset=i===0?halfGap/2:i===bays?-halfGap/2:0
   wall.box(u+offset,4.815,.029,offset?halfGap:2*halfGap,1.546,.071,trim(color))
  }
  mid.box(0,school?2.945:3.225,.061,len+.092,.064,.153,iron)
  mid.box(0,.053,.037,len,.104,.089,0x696a65)
  for(let i=0;i<bays;i++){
   const u=(i+.5)*pitch-len/2
   for(let j=0;j<2;j++){
    if(!side&&!j&&i===Math.floor(bays/2)){
     doorway(mid.local(u,0,0),school)
     continue
    }
    const v=.81+j*3.21
    mid.box(u,v+.035,.125,2.08,.078,.179,chalk,0,.117)
    mid.box(u,v+1.464,.104,2.027,.089,.133,chalk)
    for(const s of sides)mid.box(u+s*.938,v+.747,.1,.094,1.36,.124,chalk)
    near.box(u,v+.749,.127,.05,1.352,.055,chalk)
    near.box(u,v+1.02,.132,1.807,.048,.062,chalk)
    near.box(u,v+1.518,.145,2.039,.024,.152,tin)
    if(school&&!j&&side===1){
     const tint=[0x86633f,0x42635f,0xb78e46,0x8b3e36][i%4]
     mid.box(u,.463,.051,1.877,.581,.115,trim(tint))
    }
   }
  }
  for(const s of sides)mid.box(s*(len/2-.072),3.2,.05,.157,6.405,.087,trim(chalk))
  if(school){
   wall.box(0,6.547,.214,len+.8,.324,.46,trim(chalk))
   wall.box(0,6.46,.453,len+.93,.135,.08,iron)
  }else{
   wall.box(0,6.486,.172,len+.51,.201,.208,iron)
   mid.box(0,6.393,.217,len+.59,.055,.216,tin)
  }
  if(side===0||side===2)for(const s of sides)
   downpipe(mid,height,s*(len/2-.234),6.415,school?.501:.26)
 }
}

// The small red store just north of the bridge has one door in the
// eaves wall and another in the gable. Grade each sill independently.
function shutter(f,height,bh){
 const close=f.near(80),edge=2.3
 for(const sign of sides){
  f.box(sign*(edge+.062),bh/2,.077,.127,bh,.173,chalk)
  f.box(sign*(edge-.013),bh/2,.109,.073,bh,.084,iron)
  close.box(sign*(edge+.144),bh-.286,.117,.099,.129,.077,tin)
 }
 f.box(0,bh+.039,.079,4.88,.13,.194,chalk)
 f.box(0,bh+.104,.15,4.97,.035,.279,iron,0,.1)
 for(let j=-2;j<=2;j++){
  const u=j*.768
  for(const sign of sides)close.box(u+sign*.371,bh*.72+.16,.128,.043,.352,.056,iron)
 }
 for(const v of [bh*.72,bh*.72+.32])close.box(0,v,.134,3.914,.038,.054,tin)
 close.box(0,.699,.141,.38,.079,.088,iron)
 f.box(0,.029,.089,4.622,.078,.188,iron)
 const width=2.42
 for(let i=0;i<6;i++){
  const a=width*(i/3-1),b=a+width/3
  const foot=u=>[u,surface(f,height,u,1.723)+.024,1.723]
  const p=foot(a),q=foot(b),r=[a,.005,0],t=[b,.005,0]
  f.quad(r,p,q,t,cast,[.75,1,1,.75])
  f.quad(p,[a,p[1]-.16,p[2]],[b,q[1]-.16,q[2]],q,cast)
  for(const [m,n] of [[p,r],[q,t]]){
   if(Math.abs(m[0])<width-.001)continue
   f.quad(m,n,[n[0],-.94,0],[m[0],m[1]-.2,m[2]],cast)
  }
 }
}

function store({g,height},{x,y,z,w,d,yaw}){
 const b=g.local(x,y,z,yaw)
 const h=2.35+w*.107,rise=d*.235
 const pitch=Math.atan2(2*rise,d),length=(d/2+.34)/Math.cos(pitch)
 b.rod([-w/2-.399,h+rise+.143,0],[w/2+.399,h+rise+.143,0],.092,iron,9)
 const near=b.near(80)
 for(const s of sides){
  const low=h+rise+.18-length*Math.sin(pitch)
  for(let i=-9;i<=9;i++)
   near.rod([i*.535,h+rise+.174,0],[i*.535,low,s*(d/2+.34)],.018,0x686d6b,6)
 }
 for(let side=0;side<4;side++){
  if(side===2)continue
  const wall=b.local(0,0,0,side*Math.PI/2).local(0,0,(side?w:d)/2)
  const width=side?d:w
  const red=wall.finish(wood,[2.34,0,0],[0,3.3,0])(0x993e31)
  const mid=wall.near(180),close=wall.near(80)
  if(side<2)shutter(mid,height,h-.22)
  for(let j=1,n=Math.round(width/.214);j<n;j++){
   const u=(j/n-.5)*width
   if(side<2&&Math.abs(u)<2.51)continue
   const high=h+(side?rise*(1-2*Math.abs(u)/d)-.064:-.18)
   close.box(u,high/2,.029,.056,high,.067,red)
  }
  for(const s of sides)mid.box(s*(width/2-.066),h/2,.048,.144,h,.095,chalk)
  if(!side){
   mid.box(0,h-.192,.123,w+.14,.113,.291,chalk)
   for(const s of sides)downpipe(mid,height,s*(w/2-.269),h-.154,.34)
  }else{
   const vent=mid.local(0,h+.537,0)
   vent.box(0,0,.059,.92,.535,.128,iron)
   for(const s of sides)vent.box(s*.485,0,.082,.074,.631,.185,chalk)
   for(const s of sides)vent.box(0,s*.281,.089,1.04,.064,.2,chalk)
   for(let i=-2;i<=2;i++)vent.box(0,i*.095,.14,.903,.042,.092,tin,0,.44)
  }
 }
}

export function build(site){
 for(const b of site.buildings){
  if(b.id===920039447||b.id===920039291)mainBuilding(site,b,b.id===920039447)
  if(b.id===920036692)store(site,b)
 }
}
