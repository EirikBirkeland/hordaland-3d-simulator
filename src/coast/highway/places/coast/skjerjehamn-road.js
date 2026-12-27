import {wood,concrete,zinc,glass} from '../../../village/finishes.js'
import {siding,foundation} from '../../../village/siding.js'

const chalk=0xe6e0ca, coal=0x333839, iron=0x51585b, steel=0x909795
const sides=[-1,1]

// Skjerjehamn kai. The bus stop is on the bank above the turn towards
// the landing. Face the pictogram back down the final approach.
function stop(g){
 const mid=g.near(180), fine=g.near(80), blue=0x175690
 g.rod([0,-.21,0],[0,.14,0],.113,0x7c776e,10)
 g.rod([0,.08,0],[0,2.64,0],.035,steel,10)
 g.box(0,2.41,.049,.655,.493,.034,0xb0b7b7)
 g.box(0,2.41,.07,.63,.469,.013,blue)
 for(const y of [2.25,2.57,1.4,1.05]){
  fine.rod([0,y-.019,0],[0,y+.019,0],.047,iron,10)
  fine.box(0,y,.023,y>2?.44:.24,.024,.035,steel)
 }
 // Side elevation with two axles and the tall window in the door.
 mid.box(0,2.422,.086,.475,.164,.013,chalk)
 for(const x of [-.14,.143])mid.rod([x,2.343,.08],[x,2.343,.095],.036,chalk,12)
 for(let i=0;i<5;i++)mid.box(.182-.072*i,2.452,.097,.06,.064,.008,blue)
 mid.box(-.152,2.452,.097,.018,.064,.008,blue)
 mid.box(-.191,2.422,.097,.044,.127,.008,blue)
 // Shallow metal case with two timetable sheets below the plate.
 mid.box(0,1.22,.065,.379,.51,.056,iron)
 mid.box(0,1.22,.096,.347,.474,.012,chalk)
 mid.box(0,1.419,.107,.341,.053,.007,blue)
 for(const x of [-.083,.083]){
  fine.box(x,1.18,.11,.149,.368,.008,0xf0eee4)
  for(let j=0;j<12;j++)fine.box(x,1.34-j*.028,.118,.13,j%4?.005:.012,.006,j%4?0x99998b:0x59626a)
 }
}

// Narrow red shed at the inside of the approach. Vertical boards carry
// the tall door hinges and weather strips. The rear sits against rock.
function shed(site,g,w,d){
 const a=w/2,b=d/2, eave=2.94, rise=1.76, peak=eave+rise
 const mid=g.near(180), fine=g.near(80)
 for(const s of sides){
  const wall=g.local(0,0,s*b,s>0?0:Math.PI)
  const end=g.local(s*a,0,0,s*Math.PI/2)
  for(const [p,r,h] of [[wall,a,0],[end,b,rise]]){
   const paint=p.finish(wood,[3.36,0,0],[0,3.4,0])
   foundation(site,p,{low:g.y-1,y:g.y,id:920045372},r,0,.053,0x8b8881)
   siding(p,r,0,eave,h,paint(0x984338))
   const detail=p.near(80)
   const n=Math.floor(r/.14)
   for(let i=-n+1;i<n;i++){
    const x=i*r/n, high=eave+h*(1-Math.abs(x)/r)
    detail.box(x,high/2,.011,.038,high-.018,.028,i%3?0xa04739:0x92392f)
   }
   for(const side of sides)p.box((r-.052)*side,eave/2,.035,.145,eave+.023,.075,chalk)
   p.box(0,.035,.039,2*r-.24,.063,.045,0x77342a)
  }
  const run=b+.33, span=a+.32, pitch=rise/b, roof=g.local(0,0,0,s>0?0:Math.PI)
  const p=(x,z,h=0)=>[x,peak+.21-pitch*z+h,z]
  const sheet=roof.finish(zinc,[4.08,0,0,span/4.08],[0,0,4.5])
  roof.quad(p(-span,0),p(-span,run),p(span,run),p(span,0),sheet(0x525757),[1,.7,.77,1])
  roof.quad(p(-span,0,-.236),p(span,0,-.236),p(span,run,-.236),p(-span,run,-.236),0x62443b)
  roof.quad(p(-span,run,-.236),p(span,run,-.236),p(span,run),p(-span,run),chalk)
  for(const side of sides){
   const k=side*span
   roof.quad(p(k,0,-.236),p(k,run,-.236),p(k,run,.037),p(k,0,.037),chalk)
   roof.near(180).quad(p(k,0,.037),p(k,run,.037),p(k-.14*side,run,.037),p(k-.14*side,0,.037),steel)
  }
  for(let x=-span+.51;x<span-.08;x+=.51)
   roof.near(180).quad(p(x,0),p(x,.01,.031),p(x,run,.031),p(x,run),iron)
  const gutter=roof.near(180)
  gutter.rod(p(-span,run+.057,-.037),p(span,run+.057,-.037),.071,coal,8)
  const t=a-.196,z=b+.126
  gutter.rod(p(t,run+.057,-.037),[t,2.616,z],.054,iron,8)
  gutter.rod([t,2.64,z],[t,-.21,z],.047,iron,8)
  gutter.rod([t,-.19,z],[t,-.27,z+.16],.048,iron,8)
  for(const y of [.32,1.35,2.4])roof.near(80).box(t,y,z-.021,.109,.036,.158,steel)
 }
 g.rod([-a-.33,peak+.205,0],[a+.33,peak+.205,0],.096,iron,8)
 const front=g.local(0,0,b), door=front.local(-.68,0,0)
 const paint=door.finish(wood,[3.16,0,0],[0,2.76,0])
 door.box(0,1.267,.054,3.37,2.52,.07,0x3c2820)
 door.box(0,2.554,.104,3.56,.14,.18,chalk)
 door.box(0,2.647,.148,3.66,.044,.32,steel,0,.079)
 for(const s of sides){
  door.box(1.68*s,1.24,.091,.137,2.48,.158,chalk)
  door.box(.8*s,1.235,.111,1.575,2.41,.072,paint(s===1?0x782f25:0x83342a))
  for(const y of [.29,2.16]){
   const close=door.near(80)
   close.box(s*1.27,y,.16,.775,.064,.027,coal)
   close.rod([s*1.605,y-.097,.196],[s*1.605,y+.097,.196],.024,iron,8)
   for(const u of [.93,1.1,1.43,1.54])close.rod([s*u,y,.17],[s*u,y,.183],.013,steel,6)
  }
  const x=.099*s
  door.near(80).rod([x,1,.212],[x,1.26,.212],.016,coal,7)
  for(const y of [1,1.26])door.near(80).rod([x,y,.135],[x,y,.212],.018,iron,7)
 }
 // Glazed timber casements under a shallow projecting drip.
 for(const p of [front.local(a*.57,0,0),g.local(-a,0,.13,-Math.PI/2),g.local(a,0,-.28,Math.PI/2)]){
  p.box(0,1.61,.057,1.52,1.21,.087,chalk)
  p.box(0,1.61,.111,1.34,1.029,.031,glass(0x354953))
  p.box(0,1.61,.148,.067,1.059,.054,chalk)
  p.box(0,1.014,.134,1.602,.069,.293,0xcecabe,0,.105)
  p.near(180).box(0,2.24,.115,1.633,.052,.273,steel,0,.138)
  for(const y of [1.43,1.79])p.near(180).box(0,y,.143,1.35,.033,.032,chalk)
  for(const u of [-.337,.337])p.near(80).box(u,1.61,.133,.026,1.044,.025,chalk)
 }
 // A pair of louvred vents, high in the gable ends.
 for(const s of sides){
  mid.box(s*(a+.048),3.43,0,.09,.63,.769,chalk)
  mid.box(s*(a+.099),3.43,0,.023,.499,.64,coal)
  for(let k=0;k<6;k++)fine.box(s*(a+.135),3.237+.079*k,0,.104,.048,.632,0x9b9890,0,0,-s*.32)
 }
}

// A strip of compacted gravel from the bus stop down towards the
// gangway. The final cross section meets the quay at x=12, z=-13.
function path(g,h){
 const run=[
  [-13.4,3.96,-12.53,5.22],[-10.56,.98,-9.35,2.85],
  [-7.97,-2.64,-5.96,.26],[-5.15,-6.18,-2.64,-2.41],
  [-4.12,-7.46,-1.29,-3.18],[-3.68,-8.35,0,-3.43],
  [-2,-8.62,1.98,-3.94],[1,-9.28,4.03,-5.91],
  [3.99,-11.63,6.40,-9.34],[6.75,-13.48,8.22,-11.08],
  [9.32,-14.01,9.7,-11.95],[12,-14,12,-12]
 ]
 const gravel=g.finish(concrete,[1.3,0,0],[0,0,1.3])(0x938978)
 // Keep the gravel close to the slope and turn both margins into the turf.
 const n=10, north=h(12,-14), south=h(12,-12)
 let last,lastTone
 for(let i=1;i<run.length;i++){
  const prev=run[i-1],next=run[i]
  for(let j=i===1?0:1;j<=9;j++){
   const [x,z,u,v]=prev.map((a,k)=>a+(next[k]-a)*j/9)
   const row=[],tone=[]
   for(let k=0;k<=n;k++){
    const t=k/n,X=x+(u-x)*t,Z=z+(v-z)*t
    const level=X===12?north+(south-north)*t:h(X,Z)
    const p=[X,level+.04-(i===1?.052*Math.max(0,1-j/3):0),Z]
    row.push(p)
    const stain=.96+.065*Math.sin(X*1.76+Z*.83)*Math.sin(Z*4.17)
    tone.push(stain*(k===0||k===n?.66:k===1||k===n-1?.8:1))
    if(last&&k){
     g.quad(last[k-1],last[k],p,row[k-1],gravel,[lastTone[k-1],lastTone[k],tone[k],tone[k-1]])
    }
    if(last&&(k===0||k===n)){
     const [a,b,c]=last[k]
     g.quad([a,b-.138,c],last[k],p,[X,p[1]-.138,Z],0x625e51)
    }
   }
   last=row
   lastTone=tone
  }
 }
}

// Split stone edging at the foot of the bank. Stagger the two courses,
// batter the faces slightly, break the top corners individually.
function bank(g,h){
 const stones=[0x797972,0x716e65,0x6d716c,0x848279,0x8d897c]
 const points=[[-13.55,3.72],[-10.93,.61],[-8.32,-3.07],[-5.46,-6.64],[-4.44,-7.44]]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[X,Z]=points[i]
  const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L
  const stone=g.finish(concrete,[dx/L*1.64,0,dz/L*1.64],[0,1.4,0])
  const count=Math.round(L/.79)
  for(let j=0;j<2;j++){
   for(let k=0;k<count+j;k++){
    const a=Math.max(0,(k-j*.5)/count),b=Math.min(1,(k+1-j*.5)/count)
    const seed=k+3*i+j*7, offset=.155-j*.071+.025*Math.sin(seed)
    const p=(t,r,y)=>{
     const a=x+dx*t,b=z+dz*t
     return [a+r*nx,h(a,b)+y,b+r*nz]
    }
    const low=j?.246:-.28,high=j?.52+.034*Math.cos(seed):.26
    const l=a+.006/L,r=b-.006/L,f=offset
    const A=p(l,f,low),B=p(r,f,low),C=p(r,f-.034,high-.05),D=p(l,f-.034,high-.06)
    const E=p(l+.018/L,f-.095,high),F=p(r-.015/L,f-.094,high)
    const G=p(l,-.35,high),H=p(r,-.35,high)
    const c=stone(stones[seed%stones.length])
    g.quad(A,B,C,D,c,[.47,.44,.79,.91])
    g.quad(D,C,F,E,c,[.88,.94,1.05,1])
    g.quad(E,F,H,G,c)
    const U=p(l,-.35,low),V=p(r,-.35,low)
    g.quad(U,G,H,V,c)
    g.quad(A,D,G,U,c)
    g.quad(V,H,C,B,c)
    g.tri(D,E,G,c)
    g.tri(C,H,F,c)
   }
  }
 }
}

export function build(site){
 const {x,z,height}=site
 const h=(u,v)=>height(x+u,z+v), g=site.g.local(x,0,z)
 // OSM way 920045372 is absent from the simplified regional buildings.
 // Inset the south-east corner a little to clear the widened road shoulder.
 if(!site.buildings.some(b=>b.id===920045372)){
  const frame=g.local(-23.7,4.48,5.5,.117)
  shed(site,frame,12,6.4)
  const slab=frame.finish(concrete,[2,0,0],[0,0,2])
  frame.box(-.68,-.262,3.646,3.77,.47,1.09,slab(0x908979))
 }
 stop(g.local(-3.9,h(-3.9,-8.2),-8.2,-.75))
 path(g,h)
 bank(g,h)
}
