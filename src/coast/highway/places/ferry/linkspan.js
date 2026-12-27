import {concrete} from '../../../village/finishes.js'

// The ramps, gates and fender quays belong to landings.js. These are
// fittings on its existing steelwork, viewed at handlebar height.
const iron=0x404c51, rubber=0x262c30, zinc=0xaab4b6, nickel=0xc4c9c7

function hoist(g,s){
 const mid=g.near(180),close=g.near(80)
 const ram=-s*.79
 // Trunnion through the head beam, with a washer and hexagonal end cap.
 mid.rod([ram,3.45,-.41],[ram,3.45,.41],.106,iron,12)
 for(const side of [-1,1]){
  const stud=(a,b,r,color,n)=>close.rod([ram,3.45,side*a],[ram,3.45,side*b],r,color,n)
  stud(.369,.394,.136,zinc,12)
  stud(.404,.434,.073,nickel,6)
  stud(.434,.448,.037,iron,8)
 }
 // Two rigid feed lines clamped to the column. A slack loop connects
 // each to a different end of the moving cylinder.
 for(const [depth,level] of [[-.18,1.73],[.055,3.06]]){
  const x=-s*.323,u=ram+s*.146
  mid.rod([x,.23,depth],[x,level,depth],.022,zinc,8)
  for(const y of [.53,1.18,2.12,2.65]){
   if(y>level)break
   close.box(-s*.302,y,depth,.125,.048,.075,iron)
   close.rod([x-s*.035,y,depth],[x-s*.056,y,depth],.016,nickel)
  }
  mid.rod([ram+s*.103,level,depth*.4],[u+s*.046,level,depth*.4],.046,iron,8)
  close.rod([u,level,depth*.4],[u+s*.037,level,depth*.4],.053,zinc)
  const path=[[x,level-.025,depth],[x,level+.098,depth],
   [x-s*.065,level+.155,depth],[u+s*.072,level+.155,depth*.58],
   [u+s*.026,level+.107,depth*.4],[u+s*.026,level,depth*.4]]
  for(let i=1;i<path.length;i++)mid.rod(path[i-1],path[i],.025,rubber,8)
  close.rod([x,level-.048,depth],[x,level+.019,depth],.034,iron)
 }
 // Sealed junction box below the diagonal warning panel. Its door and
 // latch face the queue, clear of the nearest handrail post.
 mid.box(0,.595,-.428,.41,.47,.176,iron)
 mid.box(0,.599,-.515,.383,.441,.034,0x829198)
 close.box(0,.841,-.453,.45,.036,.231,zinc,0,.055)
 close.box(.126,.589,-.549,.039,.107,.047,nickel)
 for(const y of [.46,.73])close.box(-.185,y,-.524,.039,.063,.046,iron)
 for(const x of [-.086,.032]){
  close.rod([x,.368,-.458],[x,.31,-.458],.032,rubber)
  close.rod([x,.324,-.458],[x,.245,-.392],.018,iron)
 }
 // The anchor heads sit on the horizontal flanges of the foot.
 for(const x of [-.315,.315])for(const z of [-.395,.395]){
  close.rod([x,.285,z],[x,.309,z],.045,iron,10)
  close.rod([x,.307,z],[x,.349,z],.034,nickel)
 }
}

const cast={layer:concrete,color:0x989891},damp={layer:concrete,color:0x777b77}

// A diagonal tie towards shore at Oppedal, two short crossheads at
// Sløvåg. Adapt their lengths to the existing shortened fender quays.
function brace(deck,x,z,dx,dz){
 const length=Math.hypot(dx,dz)
 const beam=deck.local(x,0,z,Math.atan2(dx,dz))
 beam.box(0,-.376,length*.5,1.17,.69,length,cast)
 beam.near(180).box(0,-.071,length*.5,1.21,.12,length+.024,0xb2afaa)
 const count=Math.ceil(length/8)
 for(let i=1;i<=count;i++){
  const end=beam.local(0,0,i*length/count)
  end.rod([0,-4.4,0],[0,-.62,0],.47,damp,12)
  end.rod([0,-1.93,0],[0,-1.3,0],.483,0x51594c,12)
  end.box(0,-.406,0,1.45,.849,1.26,cast)
  const n=end.near(80)
  for(const side of [-1,1]){
   n.box(side*.522,.03,0,.233,.027,.58,iron)
   for(const dz of [-.207,.207])
    n.rod([side*.522,.038,dz],[side*.522,.088,dz],.041,zinc)
  }
 }
}

export function fittings({g,x,z,roads,name}){
 // Adopt the same endpoint frame as the underlying linkspan, +Z to sea.
 const at=([u,v])=>Math.hypot(x-u,z-v)<.05
 for(const {points,ys,w,halfWidths} of roads){
  if(points.length<2)continue
  const start=at(points[0])
  if(!start&&!at(points.at(-1)))continue
  const i=start?0:-1,[u,v]=points.at(start?1:-2)
  const deck=g.local(x,ys.at(i),z,Math.atan2(x-u,z-v))
  const rail=(halfWidths?.at(i)??w/2)+.64
  // The three surveyed endpoints have the existing berth on local +X.
  const edge=rail+3.52
  if(name==='Ytre Oppedal')brace(deck,edge,29,7.6,-15)
  if(name==='Sløvåg'){
   brace(deck,edge,11,4.54,.08)
   brace(deck,edge,20,4.41,.12)
  }
  for(const s of [-1,1]){
   hoist(deck.local(s*(rail+.79),0,-1.89),s)
   for(let j=0;j<7;j++){
    const post=deck.near(80).local(s*rail,0,-2.44-j*1.57)
    post.box(0,.159,0,.193,.035,.208,iron)
    post.box(0,.203,0,.104,.062,.11,zinc)
    if(j%2===0)post.box(0,.982,0,.088,.108,.09,0xf0ecd9)
    for(const dx of [-.067,.067])for(const dz of [-.074,.074])
     post.rod([dx,.171,dz],[dx,.197,dz],.018,nickel)
   }
  }
  return
 }
}
