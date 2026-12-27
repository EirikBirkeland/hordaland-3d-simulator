import {concrete,glass,zinc} from '../../../village/finishes.js'

const steel=0xbcc5c4, dark=0x445257, rubber=0x282e30, pale=0xe0e3da

function louvres(g,x,y,w,n){
 g.box(x,y,.028,w+.12,n*.093+.1,.06,dark)
 g.box(x,y,.069,w,n*.093,.036,rubber)
 for(let i=0;i<n;i++)g.box(x,y+(i-(n-1)/2)*.093,.104,w,.042,.104,steel,0,.44)
}

// OSM 1537111041 is too small for the regional buildings pass. Align
// the kiosk to its own four corners rather than to the works behind it.
function distributionKiosk({x,z,g,height}){
 const X=x+42.55,Z=z-37.46
 const p=g.local(X,height(X,Z)+.26,Z,-.069),mid=p.near(180)
 const cast=p.finish(concrete,[1.3,0,0],[0,1,0])
 p.box(0,-.34,0,2.39,.68,2.14,cast(0x8a8980))
 p.box(0,1.09,0,2.3,2.18,2.05,0x57665d)
 p.box(0,2.205,0,2.51,.13,2.25,0x363e3e)
 mid.box(0,2.283,0,2.45,.048,2.19,0x818782)
 const door=mid.local(0,0,1.025)
 door.box(0,1.055,.018,2.09,2.01,.045,rubber)
 for(const s of [-1,1]){
  door.box(s*.512,1.055,.05,.991,1.95,.05,0x63746a)
  const side=mid.local(s*1.15,0,0,s*Math.PI/2)
  louvres(side,0,1.63,1.47,6)
  louvres(side,0,.39,1.47,4)
  for(const y of [.34,1.69])door.near(80).box(s*1.01,y,.091,.07,.16,.052,steel)
 }
 door.box(.099,1.03,.109,.055,.29,.078,rubber)
 const warning=door.local(-.48,1.48,.081)
 warning.tri([-.149,-.117,0],[.149,-.117,0],[0,.14,0],rubber)
 warning.tri([-.12,-.1,.007],[.12,-.1,.007],[0,.108,.007],0xf3c62c)
 warning.tri([.015,.067,.012],[-.043,-.024,.012],[.018,-.005,.012],rubber)
 warning.tri([-.012,-.077,.012],[.036,.01,.012],[-.015,-.007,.012],rubber)
}

// Wall-mounted air cooler. Shallow rings, swept vanes and guard bars
// make the three intakes readable from the opposite bank.
function cooler(g){
 g.box(0,0,.69,4.84,1.79,1.16,pale)
 g.box(0,-.902,.679,4.94,.12,1.29,dark)
 g.box(0,.923,.694,4.98,.115,1.32,steel)
 for(const x of [-1.97,0,1.97]){
  g.box(x,-1.011,.707,.119,.116,1.46,steel)
  g.box(x,-1.411,.06,.18,1.38,.14,dark)
  g.rod([x,-1.99,.083],[x,-1.06,1.201],.063,steel,6)
 }
 for(const x of [-1.56,0,1.56]){
  const f=g.local(x,0,1.27)
  f.rod([0,0,-.014],[0,0,.082],.715,dark,24)
  f.rod([0,0,.079],[0,0,.11],.638,rubber,24)
  const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a),.136]
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7
   f.quad(point(.091,a-.19),point(.571,a+.06),point(.611,a+.49),point(.091,a+.32),0x627078)
  }
  f.rod([0,0,.094],[0,0,.189],.129,steel,12)
  for(let i=-4;i<=4;i++){
   const y=i*.134,r=Math.sqrt(.65**2-y*y)
   f.rod([-r,y,.175],[r,y,.175],.013,0x919b9c,5)
  }
  for(const s of [-1,1])f.rod([s*.34,-.565,.18],[s*.34,.565,.18],.02,dark)
 }
}

function feedLines(g){
 for(let i=0;i<2;i++){
  const y=4.96+i*.43, x=-13.26+i*.87, r=.119-i*.03
  const path=[[x,4.07,.63],[x,y-.28,.63],[x+.28,y,.63],
              [-6.45,y,.63],[-6.2,y,.38],[-6.2,y,-.04]]
  for(let j=1;j<path.length;j++)g.rod(path[j-1],path[j],r,steel,10)
  for(const u of [-11.02,-8.09])g.rod([u-.082,y,.63],[u+.082,y,.63],r+.033,dark,10)
 }
 for(const u of [-11.02,-8.09]){
  g.box(u,5.18,.087,.145,1.13,.184,dark)
  for(const y of [4.79,5.571])g.box(u,y,.386,.102,.081,.76,steel)
 }
}

// Restore the two southern returns omitted by the oriented rectangle
// for OSM 920046414. Heights and service openings are estimates.
function annex(g,left,right,d,h){
 const w=right-left,x=(left+right)/2
 const cast=g.finish(concrete,[2.6,0,0],[0,1.4,0])
 const panel=g.finish(zinc,[3.18,0,0],[0,3.35,0])
 g.box(x,-.19,d/2,w-.12,1.58,d,cast(0x93958c))
 g.box(x,(h+.6)/2,d/2-.014,w,h-.6,d+.028,panel(0xb1bcbb))
 g.box(x,h,d/2,w+.25,.194,d+.22,dark)
 g.box(x,h+.119,d/2,w+.19,.062,d+.18,steel)
 const front=g.local(0,0,d).near(180)
 front.box(x,h-.21,.039,w,.193,.112,0x7c9099)
 front.box(x,.638,.047,w,.082,.106,dark)
 for(const s of [-1,1])front.box(x+s*(w/2-.077),h/2+.19,.05,.155,h-.88,.14,pale)
 return front
}

function loadingDoor(g){
 g.box(0,1.987,.108,4.84,4.05,.192,dark)
 g.box(0,1.925,.211,4.5,3.785,.057,0x829da8)
 g.box(0,3.945,.286,5.008,.28,.59,steel)
 for(let i=1;i<=6;i++)g.box(0,i*.544,.256,4.46,.036,.041,0x56696f)
 for(const x of [-1.55,-.52,.52,1.55]){
  g.box(x,1.918,.271,.939,.425,.073,rubber)
  g.box(x,1.918,.314,.825,.33,.046,glass(0x2c424a))
 }
 for(const s of [-1,1]){
  g.box(s*2.36,.422,.301,.24,1.108,.264,rubber)
  for(const y of [.32,.67])g.box(s*2.36,y,.443,.215,.123,.027,0xcfa74e)
 }
}

// Keep the existing house openings and add depth to the strip glazing,
// lintels and loading bays only on the sides visible around the bend.
function trim(g,length,first,h){
 const n=Math.floor(length/10),pitch=length/n,mid=g.near(180)
 for(let j=first;j<n;j++){
  const x=pitch*(j+.5)-length/2
  for(const y of [h-2.1,h-.95])mid.box(x,y,.089,pitch-.46,.088,.206,dark)
  for(let k=0;k<=5;k++)mid.box(x+(pitch-.64)*(k/5-.5),h-1.525,.097,.085,1.16,.12,steel)
  mid.box(x+pitch/2-.12,(h-.065)/2,.036,.18,h-.065,.116,steel)
 }
}

function works({g},b){
 const p=g.local(b.x,b.y,b.z,b.yaw)
 const west=p.local(0,0,b.d/2)
 const south=p.local(b.w/2,0,0,Math.PI/2)
 const h=Math.min(11,5.5+b.w*.08)
 trim(west,b.w,2,h)
 trim(south,b.d,0,h)
 // Fold the coping round the road-facing corner. The north end of
 // the works falls outside the survey circle.
 west.box((b.w/2-9.1)/2,h-.033,.25,b.w/2+9.1,.213,.15,dark)
 south.box(0,h-.04,.275,b.d+.62,.228,.134,dark)
 const drain=south.near(180).local(-20.97,0,.165)
 drain.rod([0,-1.35,0],[0,h-.133,0],.096,steel,10)
 drain.box(0,h-.309,.03,.351,.361,.309,dark)
 for(const y of [.17,3.25,6.5,8.82]){
  drain.box(0,y,-.099,.144,.116,.164,dark)
  drain.rod([0,y-.049,0],[0,y+.049,0],.126,dark,10)
 }
 for(const x of [-1,1,3]){
  const bay=west.near(180).local(x*b.w/8,0,0)
  bay.box(0,4.49,.254,5.966,.16,.599,dark)
  for(let i=1;i<8;i++)bay.box(0,.089+i*.523,.12,5.16,.033,.06,0x737f82)
  for(const s of [-1,1]){
   bay.box(s*2.733,2.209,.111,.186,4.404,.227,steel)
   bay.box(s*2.722,.195,.267,.26,1.01,.209,rubber)
  }
 }
 cooler(south.near(180).local(-12.8,3.19,0))
 feedLines(south.near(180))
 const front=annex(south,-3.94,16.72,2.42,5.27)
 for(const x of [1.26,7.09]){
  front.box(x,.061,.379,5.32,1.019,.829,0x80837e)
  loadingDoor(front.local(x,.578,0))
 }
 front.box(13.22,1.735,.045,1.39,2.279,.11,dark)
 front.box(13.22,1.688,.117,1.18,2.136,.056,0x517483)
 front.box(13.22,2.077,.165,.834,.617,.058,glass(0x293b40))
 front.box(13.22,.369,.567,2.15,.48,1.174,0x8a8d85)
 front.box(13.22,3.055,.783,2.317,.137,1.629,steel,0,.056)
 for(const s of [-1,1])front.rod([13.22+s,2.399,.036],[13.22+s,2.977,1.163],.052,dark)
 const vent=annex(south,17.64,21.08,3.10,4.47)
 louvres(vent,19.36,2.83,2.16,18)
}

export function addInstefjordArchitecture(site){
 const hall=site.buildings.find(b=>b.id===920046414)
 if(hall)works(site,hall)
 if(!site.buildings.some(b=>b.id===1537111041))distributionKiosk(site)
}
