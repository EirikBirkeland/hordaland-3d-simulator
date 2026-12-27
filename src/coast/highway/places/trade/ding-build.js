import {random} from '../../../../sites.js'
import {wood,concrete} from '../../../village/finishes.js'

const {sin,atan2,hypot,PI,max,min}=Math
const paint=0xdddcd2,edge=0xc8c7bf,dark=0x4d5252,metal=0x676967

// The surveyed house stands above the road. Its existing front door and
// step in houses.js are nearly two metres above the falling terrain here.
// Fit the flight across the slope, landing on the higher northern end.
function entrance(f,ground){
 const deck=f.local(0,-.039,0),fine=deck.near(80)
 const board=f.finish(wood,[0,0,3.6],[2.4,0,0])
 const cast=f.finish(concrete,[2,0,0],[0,2,0])(0x94948c)
 const run=.29,n=9,start=.07,end=start-n*run
 const drop=-ground(end-.31,1.19)-.095,rise=drop/n
 const angle=atan2(rise,run)
 for(const u of [.18,3.04])for(const v of [.29,1.67]){
  const y=ground(u,v)
  deck.box(u,y-.05,v,.32,.52,.32,cast)
  deck.box(u,y*.5-.057,v,.154,-y-.39,.154,0x87705a)
  deck.box(u,y+.185,v,.21,.105,.21,metal)
  deck.box(u,1.059,v,.109,2.62,.109,paint)
 }
 for(const v of [.29,1.67]){
  deck.box(1.611,-.169,v,3.17,.21,.134,0x755b45)
  fine.box(1.611,-.111,v+.072,3.19,.156,.035,edge)
  for(const s of [-1,1])deck.box(1.61+1.1*s,-.58,v,.988,.096,.101,0x927962,0,0,-s*.786)
 }
 for(let i=0;i<12;i++)deck.box(1.61,-.035,.075+i*.15,3.13,.07,.144,board(i%3?0xa08a74:0x967f6b))
 // Extend the existing narrow canopy out to the posts, below upstairs sills.
 deck.box(1.61,2.415,1,3.28,.175,2.09,paint)
 deck.box(1.61,2.58,1,3.38,.119,2.15,dark,0,.07)
 fine.box(1.61,2.465,2.062,3.38,.107,.065,metal)
 for(const y of [.12,.946]){
  deck.box(1.605,y,1.67,3.03,.082,.088,paint)
  deck.box(3.04,y,.976,.087,.082,1.394,paint)
 }
 for(let j=1;j<18;j++)fine.box(.18+j*2.86/18,.526,1.67,.083,.805,.053,edge)
 for(let j=1;j<9;j++)fine.box(3.04,.526,.29+j*1.38/9,.051,.806,.086,edge)
 for(const v of [.57,1.67]){
  const len=hypot(n*run,drop)
  deck.box(start-n*run/2,-drop/2-.18,v,len+.12,.206,.092,0x856d57,0,0,angle)
  for(const y of [.101,.946])deck.box(start-n*run/2,y-drop/2,v,len+.14,.078,.08,paint,0,0,angle)
  for(let i=0;i<=n;i++){
   const u=start-i*run,y=-i*rise
   deck.box(u,y+.365,v,.081,1.193,.084,edge)
   if(i<n)fine.box(u-run/2,y-rise/2+.52,v,.055,.83,.048,paint)
  }
 }
 for(let i=1;i<n;i++)deck.box(start-run*(i-.5),-rise*i-.034,1.12,run+.026,.067,1.29,board(0xa08a74))
 deck.box(end-.224,-drop-.173,1.12,1.13,.349,1.48,cast)
}

function house({g,height},b){
 const {x,y,z,w,d,yaw}=b
 const home=g.near(180).local(x,y,z,yaw),front=home.local(0,0,d/2)
 const ground=(u,v)=>height(front.x+front.c*u+front.s*v,front.z-front.s*u+front.c*v)-y
 const h=2*2.78
 for(const side of [0,1,-1]){
  const f=side?home.local(side*w/2,0,0,side*PI/2):front
  const fine=f.near(80),width=side?d:w,bays=side?3:4,pitch=width/bays
  const timber=f.finish(wood,[3.6,0,0],[0,2.1,0])
  // Fit light, weathered cover boards between existing window openings.
  for(let j=0;j<bays;j++){
   const u=pitch*(j+.5)-width/2
   const door=!side&&j===2
   for(let k=-6;k<=5;k++){
    const offset=(k+.5)*pitch/12
    const color=timber((k+j)%3?edge:paint)
    if(Math.abs(offset)>.84)fine.box(u+offset,h/2,.019,.055,h,.049,color)
    else{
     if(!door)fine.box(u+offset,.369,.019,.055,.738,.049,color)
     fine.box(u+offset,2.923,.019,.055,1.176,.049,color)
     fine.box(u+offset,5.319,.019,.055,.408,.049,color)
    }
   }
   for(const floor of [0,2.78]){
    if(door&&!floor)continue
    for(const s of [-1,1])f.box(u+s*.659,floor+1.53,.08,.088,1.432,.11,paint)
    f.box(u,floor+2.291,.083,1.49,.093,.148,paint)
    f.box(u,floor+.804,.086,1.5,.092,.22,edge,0,.09)
    fine.box(u,floor+.76,.19,1.51,.041,.04,metal)
   }
  }
  f.box(0,.058,.049,width,.113,.116,edge)
  if(side){
   f.box(0,h,.072,width,.14,.135,paint)
   f.box(0,h+1.33,.066,1.05,.843,.114,paint)
   f.box(0,h+1.33,.135,.903,.66,.049,dark)
   for(let i=-3;i<4;i++)fine.box(0,h+1.33+i*.089,.179,.897,.051,.091,edge,0,.45)
  }
 }
 // Louvered vents in the exposed plinth, and a weather cap on the
 // existing chimney. Keep both tied to the original house dimensions.
 for(const u of [-.375*w,.375*w]){
  const grille=front.local(u,-.426,-.05)
  grille.box(0,0,.026,.655,.31,.081,edge)
  grille.box(0,0,.087,.563,.223,.049,0x353633)
  for(let i=-1;i<=1;i++)grille.near(80).box(0,i*.066,.114,.568,.037,.071,metal,0,.44)
 }
 const ridge=h+d*.328
 home.rod([-w/2-.359,ridge+.15,0],[w/2+.359,ridge+.15,0],.117,0x4b4b4a,10)
 const stack=home.local(-w*.25,ridge+.895,.31)
 stack.box(0,.018,0,.623,.096,.706,metal)
 stack.box(0,.15,0,.448,.193,.494,0x363634)
 stack.box(0,.256,0,.659,.069,.771,dark)
 for(const side of [-1,1]){
  const u=side*(w/2-.233),low=ground(u,.14)+.18
  const joints=[[u,h-.12,.34],[u,h-.326,.34],[u,h-.524,.14],[u,low,.14],[u,low-.083,.302]]
  for(let i=1;i<joints.length;i++)front.rod(joints[i-1],joints[i],.064,dark,9)
  for(let v=low+.26;v<h-.51;v+=1.75){
   front.near(80).rod([u,v,.14],[u,v+.067,.14],.075,metal,10)
   front.near(80).box(u,v+.034,.058,.189,.047,.089,metal)
  }
 }
 entrance(front,ground)
}

// The gravel turn towards the fields is visible from above. Approximate
// its course in the open strip between the two existing stands of trees.
// u measures distance from the centre of Dingevegen, v runs south along it.
function fieldTrack({g,x,z,height}){
 const lane=g.near(180).local(x,0,z,-.409),fine=lane.near(80)
 const ground=(u,v)=>height(x+lane.c*u+lane.s*v,z-lane.s*u+lane.c*v)
 const grit=lane.finish(concrete,[1.57,0,0],[0,0,1.57])
 const roadbed=grit(0x9d9582),wheel=grit(0xada58f),bank=grit(0x847f61),grass=grit(0x80844e)
 const rnd=random(8271),scatter=random(9023)
 // The road bends away to the west near the entrance. Keep the wide
 // opening tangent to the gravel shoulder, through the gap in the posts.
 const us=[2.79,16,14,31.5],vs=[90,90.39,55,44]
 let prev
 for(let i=0;i<=116;i++){
  const k=i/116,l=1-k,t=k*52
  const bez=(a,b,c,d)=>l*l*l*a+3*l*l*k*b+3*l*k*k*c+k*k*k*d
  const slope=(a,b,c,d)=>l*l*(b-a)+2*l*k*(c-b)+k*k*(d-c)
  const u=bez(...us),v=bez(...vs)
  const du=slope(...us),dv=slope(...vs),len=hypot(du,dv)
  const lateral=off=>[u-dv/len*off,v+du/len*off]
  const flare=max(0,1-t/4)**2
  const half=1.234+1.863*flare+.045*sin(1.77*t)
  const end=max(0,(t-44)/8)
  // The inner ridge becomes grassy beyond the flared gravel mouth.
  const crown=.05+.067*flare-.113*end**3
  const row=[]
  for(const side of [-1,1]){
   const points=[]
   const flank=half+.13*(rnd()-.5)
   const track=.73+.37*flare+.056*sin(1.2*t)
   const median=(.17+.12*rnd())*min(1,max(.17,(t-6)/4))
   for(const [width,dy] of [[median,.007],[track-.214,0],[track+.214,-.006],[flank,.005],[flank+.25+.13*rnd(),-.121]]){
    const [a,b]=lateral(side*width)
    points.push([a,ground(a,b)+crown+dy,b])
   }
   if(side<0)row.push(...points.reverse())
   else row.push(...points)
   // Scatter a few low, partly embedded chips at the churned edges.
   if(i>2&&t<25&&scatter()<.72)for(let k=0;k<4;k++){
    const [p,q]=lateral(side*(flank+scatter()*.465-.093))
    const a=p+scatter()*.28-.14,b=q+scatter()*.28-.14
    const size=.018+.065*scatter(),y=ground(a,b)+.009
    const chip=scatter()>.55?0xb3a890:0x817e72
    const top=[a+.11*size,y+.53*size,b-.15*size]
    const left=[a-size,y-.026,b+.14*size],right=[a+.95*size,y-.023,b]
    const front=[a+.08*size,y-.014,b+.84*size],back=[a-.22*size,y-.014,b-.72*size]
    fine.tri(top,left,front,chip)
    fine.tri(top,front,right,chip)
    fine.tri(top,right,back,chip)
    fine.tri(top,back,left,chip)
   }
  }
  if(prev)for(let j=0;j<9;j++){
   const col=Math.abs(j-4)
   const mat=col===4?bank:col===2?wheel:col===0&&t>6?grass:roadbed
   const tone=1-.083*rnd()-.18*end
   lane.quad(prev[j],prev[j+1],row[j+1],row[j],mat,[tone,tone,tone+.05,tone+.05])
  }
  prev=row
 }
}

export function build(site){
 const b=site.buildings.find(b=>b.id===920046736)
 if(b&&!b.compact)house(site,b)
 fieldTrack(site)
}
