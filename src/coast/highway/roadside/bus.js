import {concrete,glass,wood} from '../../village/finishes.js'

const steel=0x949fa0, iron=0x505d60, blue=0x14558d, white=0xf2f1e6
const cast=color=>({layer:concrete,color})
const rect=(g,x,y,z,w,h,c)=>g.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c)

// N300 sign 512. The timetable faces the road, the two 400 × 260 mm
// pictograms face along it. Leave the wheels visible below the coach body.
function sign(g){
 g.box(0,0,0,.032,.26,.4,white)
 for(const d of [-1,1]){
  const p=g.local(0,0,0,d*Math.PI/2)
  rect(p,-.19,-.12,.022,.38,.24,blue)
  p.quad([-.148,-.044,.028],[.145,-.044,.028],[.145,.062,.028],[-.138,.062,.028],white)
  for(const x of [-.084,.091]){
   p.quad([x-.024,-.044,.028],[x-.014,-.067,.028],[x+.014,-.067,.028],[x+.024,-.044,.028],white)
  }
  const n=p.near(100)
  rect(n,-.128,-.032,.034,.044,.081,blue)
  for(let j=0;j<4;j++)rect(n,-.074+j*.052,.006,.034,.042,.043,blue)
 }
}

// Abstract rows and section headers, without invented route numbers or times.
function timetable(g,large){
 const n=g.near(100),w=large?.49:.324,h=large?.648:.47
 g.box(0,0,0,w+.026,h+.026,.058,iron)
 rect(g,-w/2,-h/2,.036,w,h,glass(0xe7e5d9))
 rect(n,-w/2,h/2-.056,.043,w,.056,0x355463)
 rect(n,-w/2,h/2-.072,.043,w,.016,0xd0763a)
 const cols=large?3:1,rows=large?14:7
 for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
  const x=-w/2+.02+j*w/cols,y=h/2-.11-(h-.16)*i/(rows-1)
  rect(n,x,y,.043,w/cols-.045-.009*((i+2*j)%3),i%5?.008:.018,i%5?0x95978d:0x414e53)
 }
 if(large)n.box(0,h/2+.018,.012,w+.066,.018,.101,steel,0,.095)
}

// A cast end panel with two open lights, looking up the road. Form the
// reveals and their chamfers in the mesh so the view through them moves
// with the rider. Local +Z is away from the road and +X follows traffic.
function endWall(g,outer,inner){
 const left=-1.45,right=-1.31
 const levels=[0,.19,.89,1.22,1.43,1.8,2.14],shade=[.47,.83,1,1,1,1,.74]
 for(const [x,c] of [[left,outer],[right,inner]]){
  for(let j=1;j<levels.length;j++){
   const y=levels[j-1],Y=levels[j],a=shade[j-1],b=shade[j]
   const band=(z,Z)=>g.quad([x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],c,[a,a,b,b])
   if(j===3||j===5){
    band(1.36,1.63)
    band(2.51,2.82)
   }else band(1.36,2.82)
  }
 }
 g.quad([left,0,1.36],[right,0,1.36],[right,2.14,1.36],[left,2.14,1.36],outer,[.59,.59,.93,.93])
 g.quad([left,0,2.82],[right,0,2.82],[right,2.14,2.82],[left,2.14,2.82],outer)
 for(const [lo,hi] of [[.89,1.22],[1.43,1.8]]){
  const rim=(x,t)=>[[x,lo+t,1.63+t],[x,lo+t,2.51-t],[x,hi-t,2.51-t],[x,hi-t,1.63+t]]
  let a=rim(left,0)
  for(const [layer,b] of [rim(left+.025,.025),rim(right-.025,.025),rim(right,0)].entries()){
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    g.quad(a[i],b[i],b[j],a[j],layer===1?cast(i===0?0x929383:0x77776d):outer)
   }
   a=b
  }
 }
}

// Damp concrete along the foot of each slab. The narrow strip at the
// head sits under the projecting roof, sheltered from direct light.
function shell(g,outer,inner){
 endWall(g,outer,inner)
 function panel(x,z,X,Z){
  const strip=(y,Y,a,b)=>g.quad([x,y,z],[X,y,Z],[X,Y,Z],[x,Y,z],outer,[a,a,b,b])
  strip(0,.19,.47,.83)
  strip(.19,1.8,.83,1)
  strip(1.8,2.14,1,.74)
 }
 panel(1.31,1.36,1.45,1.36)
 panel(1.45,1.36,1.45,2.82)
 panel(1.45,2.82,-1.31,2.82)
 const rear=(y,Y,a,b)=>g.quad([-1.31,y,2.7],[1.31,y,2.7],[1.31,Y,2.7],[-1.31,Y,2.7],inner,[a,a,b,b])
 rear(0,.65,.39,.82)
 rear(.65,2.14,.82,.57)
 g.quad([1.31,0,1.36],[1.31,0,2.7],[1.31,2.14,2.7],[1.31,2.14,1.36],inner,[.61,.38,.57,.83])
 g.box(0,2.216,2,3.214,.152,1.94,cast(0x98988e))
 g.box(0,2.309,2,3.235,.035,1.957,cast(0x686e66))
}

function bench(g){
 const plank=g.finish(wood,[0,0,2.52],[2.15,0,0])
 for(const x of [-.69,.69]){
  g.box(x,.39,2.478,.05,.048,.464,iron)
  g.box(x,.264,2.675,.052,.312,.055,iron)
  g.box(x,.264,2.465,.042,.044,.47,steel,0,.578)
 }
 for(let i=0;i<4;i++)g.box(0,.438,2.304+.105*i,2.16,.05,.098,plank(i%2?0xa1714b:0x986644))
 const n=g.near(100)
 for(const x of [-.69,.69])for(let i=0;i<4;i++)n.disc(x,.466,2.304+.105*i,.013,.013,iron)
}

// Regional reference: the six-piece Førde Sementvare shelter described
// by Hermund Kleppa in Kringom, with a timber bench and roof-mounted sign.
function leskur(g){
 const paint=Math.abs(Math.floor(g.x+g.z))%3
 const outer=cast([0xaaa89b,0xb4b1a6,0xa4a59a][paint]),inner=cast(0xd2d0bf)
 shell(g,outer,inner)
 bench(g)
 timetable(g.local(.812,1.415,2.674,Math.PI),true)
 g.box(-1.2,2.34,1.408,.193,.036,.239,iron)
 g.rod([-1.2,2.35,1.408],[-1.2,2.505,1.408],.034,steel)
 sign(g.local(-1.2,2.628,1.408))
}

function pole(g){
 g.box(0,.039,1.365,.172,.08,.172,iron)
 g.rod([0,.062,1.365],[0,2.279,1.365],.032,steel)
 sign(g.local(0,2.404,1.365))
 timetable(g.local(0,1.364,1.31,Math.PI),false)
}

function floor(g,half,back,pad){
 // A shaded strip inside the walls, darkest under the cantilever bench.
 const edge=[-half,-1.4,-1.16,1.16,1.4,half]
 const rows=[[1.06,1,1],[1.35,.64,.9],[2.1,.54,.75],[2.57,.39,.42],[2.79,.48,.42],[back,1,1]]
 const tones=(i,j)=>j===0||j===5?1:rows[i][j===1||j===4?1:2]
 for(let i=1;i<rows.length;i++)for(let j=1;j<edge.length;j++){
  const x=edge[j-1],X=edge[j],z=rows[i-1][0],Z=rows[i][0]
  g.quad([x,0,z],[x,0,Z],[X,0,Z],[X,0,z],pad,[tones(i-1,j-1),tones(i,j-1),tones(i,j),tones(i-1,j)])
 }
}

// Level the back of the pad. At the front let the curb follow the road
// grade and meet its 50 cm shoulder. Reject sharp bends and steep banks
// before retaining a drawing closure for this stop.
export function bus(site,s,side,shelter){
 const half=shelter?1.89:1.08,back=shelter?3.02:1.73
 const p=site.sample(s,side),a=site.sample(s-side*half,side),b=site.sample(s+side*half,side)
 if([p,a,b].some(v=>!v||v.blocked||v.rail))return false
 const {x,y,z,nx,nz}=p,yaw=Math.atan2(nx,nz)
 const lip=v=>.42+(v.x-x)*nx+(v.z-z)*nz
 const left=lip(a),right=lip(b)
 if(Math.min(left,right)<.22||Math.max(left,right)>.61||Math.abs(a.y-b.y)>.23)return false
 let low=Infinity,top=y+.053
 for(let i=-2;i<=2;i++)for(let j=0;j<=4;j++){
  const u=i*half/2,v=.6+(back-.6)*j/4
  const X=x+u*nz+v*nx,Z=z-u*nx+v*nz
  if(j===2&&!site.clear(X,Z,shelter?1.17:.49))return false
  const h=site.height(X,Z)
  if(!Number.isFinite(h)||h<y-.68||h>y+.12)return false
  top=Math.max(top,h+.041)
  low=Math.min(low,h)
 }
 const bottom=low-top-.121,ya=a.y-top+.058,yb=b.y-top+.058
 return g=>{
  const f=g.local(x,top,z,yaw)
  const A=[-half,ya,left],B=[half,yb,right],C=[half,0,back],D=[-half,0,back]
  const E=[-half,0,1.06],F=[half,0,1.06],pad=cast(0x969488)
  f.quad(A,E,F,B,pad,[.81,1,1,.81])
  if(shelter)floor(f,half,back,pad)
  else f.quad(E,D,C,F,pad)
  const edge=[A,B,F,C,D,E]
  for(let i=0;i<edge.length;i++){
   const u=edge[i],v=edge[(i+1)%edge.length]
   f.quad(u,v,[v[0],bottom,v[2]],[u[0],bottom,u[2]],cast(0x878779),[1,1,.46,.46])
  }
  if(shelter)leskur(f)
  else pole(f)
 }
}
