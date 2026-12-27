import {concrete,wood,zinc} from '../../../village/finishes.js'

const charcoal=0x292f32, flash=0x525c61, steel=0xabb4b4, rubber=0x191f22
const cast={layer:concrete,color:0x96968d}

// Road-facing side of the utility shed. The plug is parked on its rack.
function shorePower(g){
 const n=g.near(180),f=g.near(80)
 g.box(.52,1.28,.13,.54,.85,.26,flash)
 n.box(.52,1.28,.264,.5,.81,.036,steel)
 n.box(.52,1.73,.16,.59,.047,.37,0x6a757a,0,.08)
 n.box(.525,1.47,.286,.29,.14,.025,charcoal)
 f.box(.51,1.47,.302,.21,.088,.015,0x435858)
 for(const [x,c] of [[.42,0x468168],[.59,0xc34429]]){
  f.rod([x,1.24,.272],[x,1.24,.312],.046,charcoal,12)
  f.rod([x,1.24,.312],[x,1.24,.334],.032,c,12)
 }
 for(const x of [.36,.455]){
  n.rod([x,.02,.084],[x,.9,.084],.034,flash,8)
  for(const y of [.24,.66])f.box(x,y,.057,.1,.026,.149,steel)
 }
 n.box(1.156,1.39,.114,.28,.061,.25,flash)
 n.box(1.156,1.427,.236,.28,.09,.036,steel)
 // Two turns on the cleat, with a short tail returning to the socket.
 let prev=[.67,.87,.13]
 const link=p=>{n.rod(prev,p,.026,rubber,8);prev=p}
 link([.71,.58,.128])
 link([.823,.448,.127])
 for(let i=0;i<=51;i++){
  const a=2*Math.PI*i/24
  link([1.151+.285*Math.sin(a),.902-.532*Math.cos(a),.098+.116*i/51])
 }
 link([1.1,.356,.247])
 link([.84,.431,.247])
 link([.68,.679,.247])
 link([.65,.879,.374])
 n.rod([.65,1.03,.266],[.65,1.03,.413],.094,charcoal,12)
 n.rod([.65,1.03,.418],[.65,.864,.372],.068,0xc56132,12)
}

function door(g){
 const n=g.near(180),f=g.near(80)
 g.box(0,1.104,.024,1.12,2.178,.112,0x828888)
 n.box(0,1.088,.085,1.014,2.083,.034,rubber)
 n.box(0,1.087,.109,.984,2.053,.037,0x576468)
 n.box(0,.167,.132,.95,.183,.023,steel)
 n.box(0,.036,.102,1.107,.07,.22,flash)
 for(const y of [.31,1.12,1.919])f.rod([-.494,y,.135],[-.494,y+.135,.135],.018,steel)
 f.box(.396,1.068,.143,.079,.265,.036,steel)
 f.rod([.396,1.096,.149],[.396,1.096,.205],.023,charcoal)
 f.rod([.396,1.096,.205],[.262,1.096,.205],.021,steel)
 // Covered bulkhead light under the eave.
 n.box(0,2.292,.074,.382,.146,.12,charcoal)
 n.box(0,2.282,.135,.311,.091,.068,0xd2d1bd)
 for(const x of [-.13,0,.13])f.box(x,2.283,.17,.012,.113,.018,flash)
 // Enamel electrical warning plate.
 n.tri([-.154,1.433,.139],[.154,1.433,.139],[0,1.694,.139],rubber)
 n.tri([-.126,1.45,.145],[.126,1.45,.145],[0,1.66,.145],0xf0c339)
 f.tri([-.04,1.525,.15],[.007,1.525,.15],[.024,1.611,.15],rubber)
 f.tri([.039,1.541,.155],[-.024,1.541,.155],[-.01,1.467,.155],rubber)
}

function shell(g){
 const n=g.near(180),f=g.near(80)
 const siding=g.finish(wood,[0,0,3.2],[0,3,0])(0x524b44)
 g.box(0,.09,0,2.28,.18,3.15,cast)
 g.box(0,1.29,0,2.32,2.31,3.18,siding)
 n.box(0,.14,0,2.383,.048,3.24,charcoal)
 const slope=.4,angle=Math.atan(slope),width=1.42*Math.hypot(1,slope)
 for(const s of [-1,1]){
  const end=g.local(0,0,s*1.6,s===1?0:Math.PI)
  const boards=end.finish(wood,[3.18,0,0],[0,3,0])(0x574f48)
  end.box(0,1.29,0,2.33,2.32,.046,boards)
  end.tri([-1.165,2.45,.023],[1.165,2.45,.023],[0,2.916,.023],boards)
  // Vent slots and a projecting drip hood at each gable.
  const vent=end.near(180)
  vent.box(0,1.96,.044,.79,.535,.084,flash)
  vent.box(0,1.96,.094,.713,.475,.027,rubber)
  for(let i=0;i<7;i++)vent.box(0,1.762+i*.066,.119,.7,.028,.084,0x747d7e,0,.47)
  vent.box(0,2.249,.092,.845,.032,.195,steel,0,.165)
  for(let i=-6;i<=6;i++){
   const x=i*.173,top=2.883-Math.abs(x)*slope
   if(Math.abs(x)<.405){
    vent.box(x,.931,.026,.048,1.536,.04,0x48443e)
    vent.box(x,(2.26+top)/2,.026,.048,top-2.26,.04,0x48443e)
   }else vent.box(x,(.163+top)/2,.026,.048,top-.163,.04,0x48443e)
  }
  for(const t of [-1,1]){
   n.box(s*1.151,1.287,t*1.587,.107,2.316,.136,charcoal)
   n.box(s*.707,2.629,t*1.762,width,.134,.05,flash,0,0,-s*angle)
  }
  const tin=g.finish(zinc,[0,0,3.52,.5],[s*2,-2*slope,0])
  g.box(s*.71,2.677,0,width+.013,.112,3.517,tin(0x414b53),0,0,-s*angle)
  for(let i=-3;i<=3;i++)n.box(s*.732,2.729,i*.44,width-.035,.039,.028,flash,0,0,-s*angle)
  n.box(s*1.376,2.328,0,.066,.153,3.51,charcoal)
  n.rod([s*1.459,2.288,-1.766],[s*1.459,2.288,1.766],.057,flash,10)
  for(let i=-2;i<=2;i++)f.box(s*1.432,2.263,i*.684,.136,.082,.038,charcoal)
 }
 g.rod([0,2.99,-1.791],[0,2.99,1.791],.077,flash,8)
 for(let i=-8;i<=8;i++){
  n.box(1.17,1.283,i*.18,.035,2.25,.051,0x443f3a)
  if(i<=-7||i>=0)n.box(-1.17,1.283,i*.18,.035,2.25,.051,0x443f3a)
 }
 for(const s of [-1,1]){
  n.rod([s*1.459,2.3,-1.39],[s*1.229,2.014,-1.39],.048,flash,10)
  n.rod([s*1.229,2.02,-1.39],[s*1.229,.151,-1.39],.048,flash,10)
  n.rod([s*1.229,.153,-1.39],[s*1.433,.074,-1.39],.05,flash,10)
  for(const y of [.352,1.79])f.box(s*1.22,y,-1.39,.144,.037,.109,steel)
 }
}

export function mjHouse({g,x,z,roads}){
 // Small dark roof SE of the ferry link. Its use and fittings are inferred.
 // The apron meets the access gap in the rail beside the concrete slipway.
 const approach=roads.find(r=>r.id===632)
 if(!approach)return
 const [u,v]=approach.points[1]
 const shed=g.local(x,approach.ys[0]-.04,z,Math.atan2(x-u,z-v)).local(6.95,0,1)
 shed.box(-.46,-.866,0,3.92,1.434,3.689,{layer:concrete,color:0x777970})
 shed.box(-.43,-.109,0,4.01,.218,3.79,cast)
 shed.near(180).box(-2.45,.006,0,.097,.018,1.28,flash)
 shed.shadow(0,.004,0,2.89,3.755,.51)
 shell(shed)
 const front=shed.local(-1.16,0,0,-Math.PI/2)
 door(front.local(-.616,0,0))
 shorePower(front)
}
