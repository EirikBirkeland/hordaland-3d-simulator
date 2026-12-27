import {concrete,glass} from '../../../village/finishes.js'
import {cars} from '../../../village/cars.js'

const tyre=0x222629, chassis=0x323a3e, steel=0x70797e, alloy=0xb3bab9
const blue=0x32617b, paint=0xdcded6, amber=0xe6932c, sides=[-1,1]

// A level standing bay with its edges feathered out to the crossfall of
// the old ferry approach. Local +Z looks back up the road to the west.
function hardstand(f,height){
 const finish=f.finish(concrete,[3,0,0],[0,0,3])
 const point=(x,z)=>{
  const p=f.local(x,0,z)
  const ground=height(p.x,p.z)-f.y
  const t=Math.min(1,Math.max(0,(-9-x)/4.5,(x-2.8)/5,(-13-z)/4,(z-6)/4))
  return [x,Math.max(ground+.042,(ground+.06)*t),z]
 }
 const sub=([x,y,z])=>[x,y-.21,z]
 const apron=finish(0x838481),bay=finish(0x969794)
 const xs=[-13.5,-12.75,-12,-10.5,-9,-6,-2.8,0,2.8,4.4,6,7,7.8]
 const zs=[-17,-15,-13,-9,-6,-3,0,3,6,7,8,9,10]
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const l=xs[i-1],r=xs[i],a=zs[j-1],b=zs[j]
  const p=point(l,a),q=point(l,b),u=point(r,b),v=point(r,a)
  f.quad(p,q,u,v,l>=-2.8&&r<=2.8&&a>=-6&&b<=6?bay:apron)
  if(i===1)f.quad(p,sub(p),sub(q),q,apron)
  if(i===xs.length-1)f.quad(v,u,sub(u),sub(v),apron)
  if(j===1)f.quad(v,sub(v),sub(p),p,apron)
  if(j===zs.length-1)f.quad(q,sub(q),sub(u),u,apron)
 }
 const fine=f.near(80)
 for(const z of [-5.98,0,5.98])fine.box(0,.004,z,5.56,.008,.024,0x5b5e5e)
 // Slotted drain on the traffic side.
 const mid=f.near(180)
 mid.box(2.54,.004,-.39,.28,.013,4.81,chassis)
 for(const x of [2.419,2.661])mid.box(x,.014,-.39,.023,.02,4.85,steel)
 for(let i=0;i<=60;i++)fine.box(2.54,.014,-2.79+i*.08,.22,.017,.034,steel)
}

function wheels(g){
 const mid=g.near(180),fine=g.near(80)
 for(const z of [-2.69,-1.34,2.56]){
  const front=z>0
  mid.rod([-1,.5,z],[1,.5,z],.109,chassis,8)
  for(const side of sides){
   const x=side*1.219
   g.rod([side*.91,.5,z],[x,.5,z],.51,tyre,20)
   if(!front)mid.rod([side*.575,.5,z],[side*.88,.5,z],.51,tyre,20)
   mid.shadow(side*1.06,.013,z,.56,.67,.73)
   mid.rod([x,.5,z],[side*1.239,.5,z],.301,alloy,20)
   mid.rod([side*1.239,.5,z],[side*1.245,.5,z],.246,steel,16)
   mid.rod([side*1.245,.5,z],[side*1.284,.5,z],.108,alloy,10)
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5,dy=Math.sin(a),dz=Math.cos(a)
    const y=.5+.206*dy,f=z+.206*dz
    fine.rod([side*1.245,y,f],[side*1.255,y,f],.032,chassis,5)
    fine.box(side*1.254,.5+.139*dy,z+.139*dz,.024,.023,.023,alloy)
   }
   // Rolled mudguards clear the crown of the tyres.
   for(let i=0;i<10;i++){
    const point=(x,k)=>{
     const a=(k-5)*.273
     return [side*x,.5+.59*Math.cos(a),z+.59*Math.sin(a)]
    }
    mid.quad(point(.87,i),point(.87,i+1),point(1.256,i+1),point(1.256,i),chassis)
    fine.rod(point(1.256,i),point(1.256,i+1),.024,chassis)
   }
   mid.box(side*1.052,.438,z-.579,.412,.46,.041,tyre)
  }
 }
}

function cab(g){
 const mid=g.near(180),fine=g.near(80)
 // Sections from wheel arches to the rolled edge of the roof. A narrow
 // front chamfer becomes the A pillar beside the sloped windscreen.
 function ring(y,w,nose,back){
  return [[-w+.147,y,nose],[w-.147,y,nose],[w,y,nose-.15],[w,y,back+.104],
   [w-.108,y,back],[-w+.108,y,back],[-w,y,back+.104],[-w,y,nose-.15]]
 }
 let lower=ring(1.115,1.21,3.783,1.39)
 g.box(0,1.115,2.58,2.16,.034,2.36,chassis)
 function band(upper,body,front=body,side=body){
  for(let j=0;j<8;j++){
   const k=(j+1)%8
   g.quad(lower[j],lower[k],upper[k],upper[j],j===0?front:j===2||j===6?side:body)
  }
  lower=upper
 }
 band(ring(1.67,1.226,3.81,1.39),paint)
 band(ring(1.76,1.226,3.81,1.39),blue)
 band(ring(1.89,1.205,3.776,1.39),paint,chassis)
 band(ring(2.81,1.164,3.612,1.41),paint,glass(0x344956),glass(0x31434d))
 band(ring(3.065,1.161,3.6,1.41),paint)
 band(ring(3.182,1.06,3.49,1.51),paint)
 for(let j=0;j<8;j++)g.tri(lower[j],lower[(j+1)%8],[0,3.206,2.5],paint)
 mid.box(0,3.218,2.326,.877,.09,.581,steel)
 mid.box(0,2.831,3.66,2.194,.095,.212,chassis,0,.13)
 // Bumper, intake and inset running boards.
 g.box(0,.735,3.46,2.392,.78,.628,blue)
 g.box(0,.754,3.797,1.359,.505,.062,tyre)
 g.box(0,1.366,3.811,1.678,.474,.059,chassis)
 for(let j=0;j<4;j++){
  mid.box(0,1.191+j*.114,3.849,1.615,.033,.023,steel)
  mid.box(0,.561+j*.112,3.834,1.336,.027,.019,steel)
 }
 mid.box(0,.414,3.788,2.321,.092,.056,chassis)
 mid.box(0,.493,3.839,.541,.123,.025,0xdedfd4)
 for(const s of sides){
  mid.box(s*.93,.778,3.791,.414,.26,.067,chassis)
  mid.box(s*.902,.779,3.835,.331,.167,.034,0xd6e0dc)
  fine.box(s*1.088,.779,3.838,.052,.174,.023,amber)
  mid.box(s*1.031,.786,1.663,.368,.672,.536,chassis)
  for(const y of [.461,.743,1.022])mid.box(s*1.14,y,1.669,.203,.041,.506,alloy)
  // The rear of the cab stays opaque, behind the door window.
  g.quad([s*1.209,1.89,1.494],[s*1.209,1.89,2.101],
   [s*1.168,2.81,2.101],[s*1.168,2.81,1.514],paint)
  mid.rod([s*1.209,1.89,2.1],[s*1.168,2.81,2.1],.031,chassis,5)
  mid.rod([s*1.209,1.89,2.1],[s*1.209,1.89,3.62],.034,chassis,5)
  mid.box(s*1.233,1.563,2.191,.045,.078,.236,chassis)
  fine.rod([s*1.219,1.127,2.001],[s*1.236,1.685,2.001],.009,steel,4)
  // Paired mirrors and a bent support arm.
  for(const y of [1.907,2.773]){
   mid.rod([s*1.16,y,3.443],[s*1.397,y,3.578],.034,chassis)
  }
  mid.rod([s*1.397,1.907,3.578],[s*1.397,2.773,3.578],.022,chassis)
  for(const [y,h] of [[2.116,.203],[2.471,.442]]){
   mid.box(s*1.404,y,3.553,.224,h,.138,chassis)
   fine.box(s*1.404,y,3.48,.19,h-.036,.019,glass(0x687c86))
  }
  mid.box(s*.951,2.983,3.643,.149,.068,.087,amber)
  fine.rod([s*.895,1.931,3.795],[s*.023,2.003,3.78],.017,tyre)
  fine.rod([s*.731,1.834,3.804],[s*.458,1.972,3.79],.018,chassis)
 }
}

// Skipavika Terminal supplies fresh water by 12 m³ truck. The cylindrical
// body is a little under 2 m across with shallow, spun heads at either end.
function tank(g){
 const mid=g.near(180),fine=g.near(80)
 const profile=[[-3.59,.22],[-3.53,.624],[-3.459,.864],[-3.389,.96],
  [-3.292,1],[.788,1],[.885,.96],[.955,.864],[1.026,.624],[1.086,.22]]
 const tankPoint=(z,r,i)=>[1.023*r*Math.cos(i*Math.PI/16),2.135+.871*r*Math.sin(i*Math.PI/16),z]
 for(let k=0;k<32;k++){
  for(let i=1;i<profile.length;i++){
   const a=profile[i-1],b=profile[i]
   const stripe=k%16===0||k%16===15
   g.quad(tankPoint(...a,k),tankPoint(...a,k+1),tankPoint(...b,k+1),tankPoint(...b,k),
    stripe?blue:i===5?0xc3c9c8:alloy)
  }
  for(const end of [profile[0],profile.at(-1)]){
   g.tri(tankPoint(...end,k),tankPoint(...end,k+1),[0,2.135,end[0]],alloy)
  }
  for(const z of [-3.091,-1.276,.571]){
   mid.quad(tankPoint(z-.04,1.011,k),tankPoint(z+.04,1.011,k),
     tankPoint(z+.04,1.011,k+1),tankPoint(z-.04,1.011,k+1),steel)
  }
 }
 for(const z of [-3.091,-1.276,.571])g.box(0,1.244,z,1.632,.283,.206,chassis)
 mid.rod([0,2.969,-1.809],[0,3.128,-1.809],.324,steel,16)
 mid.rod([0,3.121,-1.809],[0,3.169,-1.809],.369,alloy,16)
 fine.box(0,3.203,-1.809,.81,.071,.085,steel)
 for(const s of sides){
  mid.box(s*.472,2.999,-1.749,.24,.05,3.216,steel)
  for(const z of [-3.142,-1.609,-.238]){
   mid.rod([s*.554,2.796,z],[s*.554,3.368,z],.025,alloy)
  }
  mid.rod([s*.554,3.368,-3.142],[s*.554,3.368,-.238],.026,alloy)
  // The side tube stows hose lengths, with a dark cap and clamps.
  mid.rod([s*1.045,1.387,-3.374],[s*1.045,1.387,.885],.113,steel,10)
  mid.rod([s*1.045,1.387,-3.42],[s*1.045,1.387,-3.346],.129,chassis,10)
  for(const z of [-3.091,-1.276,.571]){
   fine.rod([s*1.045,1.387,z-.036],[s*1.045,1.387,z+.036],.127,alloy,10)
   fine.box(s*.904,1.384,z,.315,.047,.072,steel)
  }
 }
 // Ladder with curved returns, delivery valve, tread and rear light bar.
 for(const x of [-.518,-.065]){
  mid.rod([x,.638,-3.752],[x,3.054,-3.752],.03,alloy)
  mid.rod([x,3.054,-3.752],[x,3.337,-3.418],.03,alloy)
  mid.rod([x,3.337,-3.418],[x,3.337,-3.091],.03,alloy)
  mid.rod([x,3.337,-3.091],[x,2.848,-3.091],.03,alloy)
 }
 for(let j=0;j<9;j++)mid.rod([-.518,.738+j*.275,-3.752],[-.065,.738+j*.275,-3.752],.021,steel)
 mid.rod([.528,1.804,-3.401],[.528,1.804,-3.73],.083,steel,10)
 mid.rod([.528,1.804,-3.702],[.528,1.804,-3.786],.108,0xb0986a,10)
 mid.rod([.528,1.865,-3.619],[.528,2.047,-3.619],.033,chassis)
 mid.box(.64,2.055,-3.619,.303,.042,.052,0xb53f31)
 g.box(0,.579,-3.619,2.345,.127,.39,steel)
 mid.box(0,.929,-3.5,2.37,.213,.102,chassis)
 mid.box(.337,.921,-3.562,.499,.119,.026,paint)
 for(const s of sides){
  mid.box(s*.921,.921,-3.568,.366,.137,.038,0xa9362b)
  mid.box(s*1.056,.921,-3.595,.102,.131,.021,amber)
 }
}

function tanker(g){
 g.shadow(0,.009,0,2.99,7.969,.6)
 g.near(180).shadow(0,.012,0,2.34,7.42,.33)
 g.box(0,.869,.038,1.188,.514,7.2,chassis)
 for(const s of sides){
  g.box(s*.89,.795,.324,.59,.68,1.728,steel)
  g.near(180).box(s*1.195,.811,.326,.035,.592,1.626,alloy)
  g.near(80).box(s*1.222,.97,.277,.019,.099,.196,chassis)
 }
 wheels(g)
 cab(g)
 tank(g)
}

function trailer(g){
 const mid=g.near(180),fine=g.near(80)
 g.shadow(0,.011,0,2.487,4.53,.51)
 g.box(0,.597,0,1.996,.18,4.117,steel)
 g.box(0,1.731,0,1.948,2.11,4.053,0xc6c7bb)
 g.box(0,2.803,0,2.004,.063,4.102,alloy)
 for(const s of sides){
  // Tandem axles and the galvanised A-frame.
  g.rod([s*.861,.493,1.602],[0,.442,3.345],.068,steel,4)
  mid.box(s*.975,1.716,0,.032,2.089,.052,alloy)
  for(const y of [.741,2.731]){
   mid.box(s*.981,y,0,.02,.055,3.959,alloy)
   for(let k=-6;k<=6;k++)fine.box(s*.995,y,k*.295,.011,.017,.017,steel)
  }
  for(const z of [-1.611,-.79,.811,1.636])fine.box(s*1.008,.579,z,.026,.055,.308,0xcbaf76)
  for(const z of [-2.02,2.02])mid.box(s*.956,1.716,z,.087,2.088,.084,alloy)
  for(const z of [-.535,.234]){
   g.rod([s*.951,.296,z],[s*1.157,.296,z],.305,tyre,16)
   mid.rod([s*1.155,.296,z],[s*1.183,.296,z],.174,alloy,12)
   fine.rod([s*1.183,.296,z],[s*1.195,.296,z],.084,steel,8)
   mid.shadow(s*1.052,.013,z,.382,.485,.69)
  }
  mid.box(s*1.091,.66,-.157,.235,.039,1.247,steel)
  for(const d of sides){
   mid.box(s*1.091,.535,-.157+d*.716,.235,.039,.359,steel,0,d*.857)
   mid.box(s*1.003,.598,d*1.84,.034,.061,.116,amber)
  }
  // Split back door, espagnolette rods and reflectors.
  mid.box(s*.473,1.73,-2.042,.922,2.049,.044,0xb7bcb7)
  mid.rod([s*.215,.769,-2.09],[s*.215,2.712,-2.09],.022,steel)
  fine.box(s*.363,1.299,-2.117,.336,.043,.037,chassis)
  for(const h of [.874,1.704,2.581])fine.box(s*.866,h,-2.086,.201,.063,.036,steel)
  mid.box(s*.756,.563,-2.087,.329,.102,.069,0xa5382a)
  fine.tri([s*.763,.886,-2.068],[s*.584,.886,-2.068],[s*.673,.743,-2.068],0xbc4336)
 }
 mid.rod([0,.461,3.144],[0,.461,3.537],.083,alloy,8)
 mid.rod([.148,.193,3.078],[.148,.637,3.078],.043,steel)
 mid.rod([.091,.102,3.078],[.213,.102,3.078],.111,tyre,10)
}

export function skRoad({x,z,g,height}){
 const lot=g.local(x-28,2.158,z-25,-1.92)
 hardstand(lot,height)
 tanker(lot.local(0,0,.87))
 trailer(lot.local(-.088,0,-9.813,.046))
 // Reuse the terminal's parked vehicle silhouettes. These are scenery,
 // so keep the parking colliders separate from the highway network.
 const parking=[[-6.1,-10.538,1.523],[-6.26,-5.783,-1.606],[-6.023,-2.249,1.615]]
  .map(([u,v,a])=>lot.local(u,0,v,a))
 cars({g,parking,ctx:{blocks:[]}})
}
