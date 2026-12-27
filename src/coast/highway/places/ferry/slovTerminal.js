import {concrete,zinc} from '../../../village/finishes.js'

const cast={layer:concrete,color:0xa6a69e},damp={layer:concrete,color:0x85877e}
const rail=0x929fa2,steel=0x465458,shadow=0x303b40,trim=0x595951,white=0xe6e8dd

// The general building pass already supplies the walls, roof, glazing and
// threshold. Join its raised door to the sloping apron with a cast flight.
function steps(g,height){
 const mid=g.near(180),fine=g.near(80)
 const run=.315,landing=1.52,top=-.025,count=7
 const end=landing+count*run
 const toe=g.local(.95,0,end+.38)
 const rise=(g.y+top-height(toe.x,toe.z)-.075)/count
 for(let i=0;i<=count;i++){
  const front=landing+i*run,y=top-i*rise
  const depth=i===0?landing+.09:i===count?run+.59:run
  const center=front-depth*.5+(i===count?.59:0)
  const w=i===count?2.38:2.16
  // The core tucks just inside the house foundation and extends below
  // ground on the lower, fjord-facing side of the stairs.
  g.box(0,(y-1.76)*.5,center,w,y+1.68,depth,damp)
  mid.box(0,y-.05,center,w+.045,.1,depth+.018,cast)
  if(i===count)continue
  fine.box(0,y+.004,front-.048,1.79,.012,.045,steel)
 }
 for(const x of [-.97,.97]){
  for(const i of [-1,0,3,6]){
   const y=top-Math.max(0,i)*rise,z=i<0?.22:landing+i*run-.08
   mid.rod([x,y,z],[x,y+.96,z],.026,rail,8)
   fine.box(x,y+.019,z,.116,.033,.11,steel)
   for(const sign of [-1,1])fine.rod([x+sign*.041,y+.03,z],[x+sign*.041,y+.049,z],.009,rail)
  }
  for(const h of [.51,.96]){
   const a=[x,top+h,landing-.08],b=[x,top+h-6*rise,end-run-.08]
   const r=h>.6?.032:.02
   mid.rod([x,a[1],.19],a,r,rail,8)
   mid.rod(a,b,r,rail,8)
   mid.rod(b,[x,b[1],b[2]+.28],r,rail,8)
  }
  mid.rod([x,top+.51-6*rise,end-.115],[x,top+.96-6*rise,end-.115],.026,rail,8)
 }
}

// Small public information case and WC pictograms. The lettering, times
// and operator are deliberately omitted. The fittings are interpretations.
function information(g){
 const board=g.near(180).local(-1.27,1.53,0)
 board.box(0,0,.054,.93,.88,.114,steel)
 board.box(0,0,.115,.85,.8,.02,0x9ca7a2)
 board.box(0,.453,.094,.99,.044,.213,rail,0,.14)
 const close=board.near(80)
 for(const [x,y,h] of [[-.2,0,.64],[.184,.047,.55]]){
  close.box(x,y,.132,.341,h,.013,white)
  close.box(x,y+h*.5-.051,.143,.31,.057,.01,0x305574)
  for(let j=0;j<9;j++){
   const length=j%4===3?.182:.273
   close.box(x-.14+length*.5,y+h*.5-.128-j*.042,.143,length,.011,.009,0x72838b)
  }
 }
 const plaque=g.near(180).local(.976,1.69,.035)
 plaque.box(0,0,0,.43,.319,.08,0x295472)
 const n=plaque.near(80)
 n.box(0,0,.05,.01,.228,.012,white)
 for(const x of [-.099,.099]){
  n.rod([x,.082,.04],[x,.082,.058],.025,white,10)
  n.box(x,.009,.052,.071,.079,.014,white)
  if(x>0)n.tri([x-.057,-.056,.061],[x+.057,-.056,.061],[x,.062,.061],white)
  for(const s of [-1,1])n.box(x+s*.021,-.064,.051,.025,.083,.012,white)
 }
}

function waitingRoom({g,height},b){
 const frame=g.local(b.x,b.y,b.z,b.yaw)
 const face=frame.local(0,0,b.d/2)
 steps(face,height)
 information(face)
 const mid=face.near(180),fine=face.near(80)
 // Pull, kick plate and light tucked under the existing shallow canopy.
 fine.box(0,.157,.088,1.021,.182,.022,rail)
 for(const y of [.91,1.21])fine.rod([.414,y,.065],[.414,y,.177],.019,rail,8)
 fine.rod([.414,.89,.177],[.414,1.23,.177],.022,rail,8)
 mid.box(0,2.278,.152,.463,.086,.334,steel)
 mid.box(0,2.251,.238,.398,.071,.19,0xe9dfbf)
 // Extend the existing wooden window trim with flashings and sills.
 for(const panel of [face,frame.local(b.w/2,0,0,Math.PI/2),frame.local(-b.w/2,0,0,-Math.PI/2)]){
  const window=panel.near(180)
  for(const side of [-1,1]){
   const x=side*(panel===face?b.w/3:b.d/4)
   window.box(x,.812,.086,1.495,.088,.243,trim,0,.098)
   window.box(x,2.284,.061,1.503,.076,.19,trim)
   window.near(80).box(x,2.329,.096,1.545,.023,.235,rail,0,.088)
   for(const sign of [-1,1])window.box(x+sign*.657,1.553,.039,.088,1.395,.088,trim)
  }
 }
 // Gutter outlet doglegs back to a pipe strapped against the corner.
 const x=-b.w*.5+.206,p=face.local(x,0,.093)
 const bottom=height(p.x,p.z)-face.y+.15
 const path=[[x,2.64,.35],[x,2.46,.35],[x,2.23,.093],[x,bottom,.093],[x,bottom-.094,.246]]
 for(let j=1;j<path.length;j++)mid.rod(path[j-1],path[j],.052,steel,10)
 for(const y of [2.17,1.07,.04,bottom+.128]){
  fine.box(x,y,.026,.147,.049,.065,trim)
  fine.rod([x,y-.019,.093],[x,y+.019,.093],.062,rail,10)
 }
}

function grille(g,w,h){
 g.box(0,0,.037,w,h,.091,steel)
 g.box(0,0,.085,w-.082,h-.072,.019,shadow)
 const n=g.near(180),rows=Math.round(h/.084)
 for(let i=0;i<rows;i++){
  const y=(h-.083)*((i+.5)/rows-.5)
  n.box(0,y,.117,w-.066,.026,.089,0x879597,0,.54)
 }
 n.box(0,0,.151,.027,h,.025,rail)
 n.box(0,h*.5,.078,w+.077,.045,.201,steel,0,.1)
}

function serviceDoors(g){
 const mid=g.near(180),fine=g.near(80)
 g.box(0,1.2,.037,2.56,2.384,.101,shadow)
 for(const s of [-1,1]){
  g.box(s*.607,1.185,.092,1.197,2.296,.047,0x68777c)
  grille(g.local(s*.609,.487,.106),.937,.606)
  for(const y of [.3,1.158,2.066]){
   mid.box(s*1.195,y,.13,.173,.075,.032,steel)
   fine.rod([s*1.22,y-.073,.153],[s*1.22,y+.073,.153],.022,rail,8)
  }
 }
 mid.box(0,2.421,.091,2.709,.06,.246,steel,0,.12)
 mid.box(0,1.185,.113,.044,2.313,.041,steel)
 mid.box(.11,1.099,.14,.091,.266,.066,steel)
 fine.rod([.11,1.145,.188],[.253,1.145,.188],.02,rail,8)
 fine.rod([.11,1.145,.143],[.11,1.145,.192],.023,rail,8)
 // Enamel electrical warning triangle, no operator mark.
 const sign=mid.local(-.551,1.63,.122)
 sign.tri([-.203,-.13,0],[.203,-.13,0],[0,.222,0],shadow)
 sign.tri([-.174,-.113,.009],[.174,-.113,.009],[0,.186,.009],0xeabd3d)
 const bolt=sign.near(80)
 bolt.tri([-.051,-.004,.016],[.014,.022,.016],[.04,.128,.016],shadow)
 bolt.tri([-.051,-.004,.016],[.052,.011,.016],[.018,.039,.016],shadow)
 bolt.tri([-.03,-.092,.016],[.052,.011,.016],[-.002,.014,.016],shadow)
}

// OSM 1534773647, the distribution building missing from the filtered
// houses. Preserve the footprint and bearing, with its back wall brought
// 7.6 m east to the foot of the modelled cut. Finishes are estimates.
function substation({g,x,z,height}){
 const X=x-40.6,Z=z-23,yaw=.107
 const base=height(X,Z)+.31
 const station=g.local(X,base,Z,yaw)
 const w=8.05,d=5.38,h=3.02
 station.box(0,-.37,0,w+.082,.74,d+.082,damp)
 station.box(0,h*.5,0,w,h,d,cast)
 const mid=station.near(180)
 const front=station.local(w/2,0,0,Math.PI*.5)
 front.box(.29,-.28,.55,3.142,.491,1.172,cast)
 front.box(.29,-.405,1.32,3.203,.334,.446,damp)
 serviceDoors(front.local(.29,0,0))
 grille(front.local(-1.824,1.865,0),.96,1.18)
 for(const side of [-1,1]){
  const wall=station.local(0,0,side*d*.5,side>0?0:Math.PI)
  for(const p of [-1,1]){
   grille(wall.local(p*w*.28,2.015,0),1.246,.865)
   wall.near(180).box(p*(w*.5-.036),h*.5,0,.111,h-.022,.063,rail)
  }
  for(let j=1;j<5;j++)wall.near(180).box(w*(j/5-.5),h*.5,.011,.019,h,.027,0x82847e)
 }
 // A low seamed roof with folded edges shelters the louvres.
 const pitch=.099,rise=d*.5*Math.tan(pitch),half=d*.5+.218
 for(const s of [-1,1]){
  const cap=station.local(s*w*.5,h,0,s*Math.PI*.5)
  cap.tri([-d*.5,0,0],[d*.5,0,0],[0,rise,0],cast)
  const roof=station.finish(zinc,[3.18,0,0],[0,-.26,s*2.64])(0x576569)
  const y=h+rise+.057-half*.5*Math.tan(pitch),length=half/Math.cos(pitch)
  station.box(0,y,s*half*.5,w+.49,.14,length,roof,0,s*pitch)
  for(const edge of [-1,1])
   mid.box(edge*(w*.5+.253),y,s*half*.5,.045,.192,length+.046,steel,0,s*pitch)
  mid.box(0,h-.018,s*half,w+.546,.16,.066,steel)
 }
 mid.box(0,h+rise+.137,0,w+.56,.064,.198,rail)
}

export function build(site){
 const building=site.buildings.find(b=>b.id===1534773648)
 if(building&&!building.compact)waitingRoom(site,building)
 if(!site.buildings.some(b=>b.id===1534773647))substation(site)
}
