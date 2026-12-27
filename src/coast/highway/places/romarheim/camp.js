import {wood,concrete,zinc,glass} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

// OSM Indre Haugsdal, campsite service loop, Fjon access. World X/Z metres.
// The paved approach joins the crossing below E39. Side drives follow the
// terrain, so that the existing off-road surface stays rideable.
const road=[[15662,-3228],[15645,-3210],[15634,-3199],[15626,-3192],[15614,-3185],[15590,-3173],[15536,-3150],[15523,-3144],[15501,-3133],[15482,-3122],[15467,-3111],[15439,-3088],[15426,-3075],[15405,-3049],[15376,-3009],[15354,-2980],[15332,-2947],[15276,-2871],[15248,-2831],[15233,-2806],[15222,-2777],[15217,-2752],[15215,-2738],[15215,-2722],[15228,-2593],[15228,-2564],[15225,-2552],[15221,-2540],[15216,-2529],[15210,-2519],[15191,-2497],[15180,-2487],[15172,-2476],[15167,-2466],[15163,-2454],[15162,-2443],[15161,-2417],[15159,-2407]]
const loop=[[15405,-3049],[15433,-3031],[15417,-3010],[15395,-2982],[15386,-2973],[15364,-2954],[15353,-2942],[15348,-2936],[15338,-2917],[15326,-2889],[15318,-2868],[15314,-2863],[15305,-2857],[15298,-2857],[15289,-2861],[15276,-2871]]
const drive=[[15222,-2777],[15213,-2776],[15207,-2774],[15204,-2770],[15203,-2762],[15203,-2753],[15205,-2713],[15206,-2688],[15210,-2670],[15209,-2661],[15206,-2654],[15197,-2635],[15189,-2612],[15185,-2608],[15178,-2604],[15169,-2599],[15163,-2589],[15156,-2574],[15152,-2565],[15140,-2548]]
const yard=[[15189,-2612],[15187,-2604],[15169,-2567],[15163,-2567],[15156,-2574]]
const walk=[[15169,-2567],[15168,-2562],[15167,-2556],[15170,-2553],[15173,-2549]]
const rows=[[road,2.7],[loop,1.65],[drive,1.58],[yard,2.2],[walk,1.27]]
const corridors=rows.flatMap(([path,w])=>path.slice(1).map(([x,z],i)=>{
 const dx=path[i][0]-x,dz=path[i][1]-z
 return {x,z,dx,dz,inv:1/(dx*dx+dz*dz),r2:(w+2.8)**2}
}))
export function campClear(x,z){
 if(x<15128||x>15670||z<-3238||z>-2398)return false
 if((x-15173)**2+(z+2540)**2<30**2||
   (x-15183)**2+(z+2660)**2<11**2||
   (x-15298)**2+(z+2852)**2<21**2||
   (x-15344)**2+(z+2901)**2<19**2||
   (x-15367)**2+(z+2931)**2<23**2||
   (x-15404)**2+(z+2982)**2<26**2)return true
 for(const s of corridors){
   const u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv))
   if((u-s.dx*t)**2+(v-s.dz*t)**2<s.r2)return true
 }
 return false
}

const rock=color=>({color,layer:concrete})
const iron=0x393a37,ivory=0xe3dfcb,glassBlue=glass(0x39525d)
function lane(g,height,path,w){
 const main=path===road
 const tarmac=rock(main?0x787976:0xa59a84),side=rock(0x948c7b)
 let last
 function normal(i){
   const [x,z]=path[Math.max(0,i-1)],[u,v]=path[Math.min(i+1,path.length-1)]
   const len=Math.hypot(x-u,z-v)
   return [(v-z)/len,(x-u)/len]
 }
 for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i]
   const a=normal(i-1),b=normal(i),n=Math.ceil(Math.hypot(x-u,z-v)/1.55)
   for(let k=i===1?0:1;k<=n;k++){
     const t=k/n,dx=a[0]*(1-t)+b[0]*t,dz=a[1]*(1-t)+b[1]*t
     const row=[-w-.32,-w,-w/2,0,w/2,w,w+.32].map((r,j)=>{
       const X=x+(u-x)*t+dx*r,Z=z+(v-z)*t+dz*r
       return [X,height(X,Z)+(j===0||j===6?-.035:main?.058:path===walk?.034:.046),Z]
     })
     if(last)for(let j=0;j<6;j++)g.quad(last[j],row[j],row[j+1],last[j+1],j===0||j===5?side:tarmac)
     last=row
   }
 }
}

function anchor(g,height,x,z,yaw,w,d){
 const f=g.local(x,0,z,yaw)
 let bottom=Infinity,top=-Infinity
 for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
   const p=f.local(w*a,0,d*b),h=height(p.x,p.z)
   bottom=Math.min(bottom,h);top=Math.max(top,h)
 }
 const floor=top+.08,depth=floor-bottom+.3
 f.box(0,floor-depth/2,0,w,depth,d,rock(0x85817a))
 return f.local(0,floor,0)
}

function pane(g,x,y,w,h,c=ivory){
 g.box(x,y,.038,w+.16,h+.15,.084,c)
 g.box(x,y,.086,w,h,.024,glassBlue)
 const near=g.near(160)
 near.box(x,y,.102,.046,h,.04,c)
 near.box(x,y-h/2-.06,.094,w+.21,.057,.17,c)
}

// Low green board-and-stone chapel with turf peeling down over the gateway.
// Massing from OSM way 381751106 and the church's own entry photographs.
function lodge(g,w,d,h,rise,color,turf=false){
 const u=w/2,v=d/2
 const wall=g.finish(wood,[0,3,0],[3,0,0])(color)
 g.box(0,h/2,0,w,h,d,wall)
 const tile=turf?0x607436:{layer:zinc,color:0x484743}
 const rand=random(4196)
 for(const s of [-1,1]){
   const end=g.local(0,0,0,s===1?0:Math.PI).local(0,0,v)
   end.tri([-u,h,0],[u,h,0],[0,h+rise,0],wall)
   const angle=Math.atan2(rise,u),L=Math.hypot(u,rise)
   const x=s*u/2,y=h+rise/2
   g.box(x,y,0,L+.83,.2,d+.86,iron,0,0,-s*angle)
   g.box(x,y+.145,0,L+.78,turf?.28:.107,d+.82,tile,0,0,-s*angle)
   if(turf){
     const fine=g.near(180)
     for(let k=0;k<d*w*4;k++){
       const a=rand(),b=rand(),X=s*a*u,Y=h+rise*(1-a)+.284,Z=(b-.5)*(d+.8)
       const c=[0x53642d,0x708337,0x818e44,0x646c33][k%4]
       fine.tri([X-.12,Y-.09,Z],[X+.13,Y-.08,Z+.05],[X+.05,Y+.07+.19*rand(),Z+.14],c)
     }
   }
   g.box(s*(u+.33),h-.09,0,.116,.28,d+.96,iron)
   g.near(210).rod([s*(u+.35),h-.21,v+.46],[s*(u+.35),h-.21,-v-.46],.073,0x555253)
 }
}

function chapel(g,height){
 const frame=g.local(15172,0,-2539,-.471)
 const block=(x,z,w,d)=>{
   const p=frame.local(x,0,z)
   return anchor(g,height,p.x,p.z,p.yaw,w,d)
 }
 const hall=block(1.4,3.7,14.4,19)
 lodge(hall,14.4,19,3.12,3.61,0x77785b,true)
 hall.box(-2.3,5.93,1.4,1.21,3.11,1.05,rock(0x968e81))
 hall.box(-2.3,7.55,1.4,1.35,.13,1.17,iron)
 const rand=random(381751106)
 for(const s of [-1,1]){
   const flank=hall.local(s*7.2,0,0,s*Math.PI/2)
   for(let j=0;j<4;j++){
     for(let x=-9.5;x<9.45;){
       const w=Math.min(19,.5+rand()*.83,9.5-x)
       flank.box(x+w*.5,.224+j*.443,.043,w-.012,.426,.12,rock([0x948e80,0x69695e,0x80796d,0xaca699][Math.floor(rand()*4)]))
       x+=w
     }
   }
   for(let j=-3;j<=3;j++)pane(flank,j*2.39,2.38,1.82,.84,0x7d3328)
 }
 const front=hall.local(0,0,9.5)
 for(const i of [-2,-1,0,1,2])pane(front,i*2.34,1.85,1.72,1.8,0x7d3328)
 front.box(0,4.93,.061,.146,2.22,.14,ivory)
 front.box(0,5.35,.068,1.35,.139,.15,ivory)
 const wing=block(7.13,-12,4.73,12.8)
 lodge(wing,4.73,12.8,3.32,1.27,0x77785b,true)
 for(const s of [-1,1])for(let j=-2;j<=2;j++)pane(wing.local(2.37*s,0,0,s*Math.PI/2),j*2.3,1.65,1.38,1.18)
 const porch=block(-6.44,-6.55,7.55,4.78)
 lodge(porch,7.55,4.78,2.52,1.76,0x77785b,true)
 const gate=porch.local(5.36,0,-3.25,Math.PI)
 for(const s of [-1,1]){
   gate.box(s*1.48,1.55,0,.23,3.1,.28,ivory)
   gate.rod([s*1.48,2.06,0],[s*.66,3.06,0],.09,iron)
 }
 gate.box(0,3.02,0,3.3,.18,.32,iron)
 gate.box(0,3.25,-.09,3.55,.23,1.14,0x607436)
 for(const s of [-1,1])gate.rod([s*.54,2.55,.13],[s*.54,3.01,.13],.023,iron)
 gate.box(0,2.67,.157,1.74,.27,.062,0x99612e)
 gate.box(0,2.95,.157,.92,.23,.062,0x99612e)
}

function cabin(g,height,x,z,yaw,w,d,color){
 const f=anchor(g,height,x,z,yaw,w,d)
 lodge(f,w,d,2.76,1.9,color)
 const entry=f.local(0,0,d/2)
 entry.box(-1.46,1.11,.032,1.16,2.22,.096,ivory)
 entry.box(-1.46,1.07,.089,.98,2.14,.056,0x593d2a)
 pane(entry,1.05,1.52,1.95,1.23)
 entry.box(0,-.04,1,w,.22,2.06,0x94714c)
 for(const s of [-1,1]){
   const side=f.local(s*w/2,0,0,s*Math.PI/2)
   for(let i=-1;i<=1;i++)pane(side,d*.3*i,1.57,1.21,1.01)
   entry.box(s*(w/2-.08),.53,1,.1,.92,2,0xa89a78)
   entry.box(s*(w/2-.08),-.92,1.87,.16,1.83,.16,iron)
 }
 f.box(1.18,4.12,-2.15,.65,2.27,.71,rock(0x797871))
 f.box(1.18,5.28,-2.15,.8,.11,.87,iron)
}

function terrace(g,height,x,z,occupied){
 const f=anchor(g,height,x,z,.91,3.05,5.95)
 for(let j=-15;j<=15;j++)f.box(0,.04,j*.19,3.13,.08,.181,0x95795b)
 for(const i of [-1,1]){
   f.box(i*1.43,.467,2.9,.115,.89,.115,iron)
   f.box(0,.42+i*.32,2.9,2.9,.09,.09,0xb6a68a)
 }
 if(!occupied)return
 const v=f.local(2.92,0,0)
 v.box(0,.28,0,1.97,.27,5.5,iron)
 v.box(0,1.47,0,2.32,2.14,5.86,0xf3f0e5)
 v.box(0,2.6,0,2.22,.16,5.74,0xe9e9dc)
 v.box(0,2.75,-1,.87,.17,.94,ivory)
 for(const s of [-1,1]){
   const side=v.local(1.16*s,0,0,s*Math.PI/2)
   side.box(0,.93,0,5.84,.15,.032,0x505d6e)
   for(const i of [-1,1])pane(side,i*1.42,1.72,1.56,.68,iron)
   v.rod([s*.95,.31,.14],[s*1.19,.31,.14],.34,0x232222,14)
   v.rod([s*1.19,.31,.14],[s*1.2,.31,.14],.185,0xa9a7a2,10)
 }
 pane(v.local(0,0,2.93),0,1.64,1.91,.82,iron)
}

export function camp({g,height,network}){
 if(!network.some(r=>r.id===661))return
 const site=g.near(1180)
 for(const [path,w] of rows)lane(site,height,path,w)
 chapel(site,height)
 for(const row of [[15183,-2660,.47,6,11,0x713b31],[15293,-2847,1,10,14,0x763831],
    [15304,-2865,1,7,9,0x5f4c3a],[15347,-2900,-.42,8,13,0x974234],
    [15361,-2920,-.42,8,14,0x6b4934],[15375,-2938,-.42,7.5,14,0x9a4736]])
   cabin(site,height,...row)
 for(let i=0;i<3;i++)terrace(site.near(620),height,15394+6.8*i,-2967-8.6*i,i!==1)
}
