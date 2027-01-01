import {concrete,zinc,wood} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {moleRoad,southRamp} from './slip.js'

const steel=0x9eaaa9,iron=0x384445,paint=0xdedecb
const cast={layer:concrete,color:0x97968a}

// The cast plinth meets the highest corner of the sloping verge.
function pad(g,height,{x,z,yaw,w,d}){
 const p=g.near(650).local(x,0,z,yaw)
 let top=-Infinity
 for(const i of [-1,1])for(const k of [-1,1]){
  const corner=p.local(i*w/2,0,k*d/2)
  top=Math.max(top,height(corner.x,corner.z))
 }
 const f=p.local(0,top+.085,0)
 f.box(0,-.27,0,w+.17,.54,d+.17,cast)
 f.near(150).shadow(0,.01,0,w+.1,d+.1,.52)
 return f
}

// Red monopitch hut at the secondary landing, across the spur from
// the concrete quay. Keep the high side and access facing the road.
function pierHut(ctx,g,height){
 const site={x:174.23,z:897.13,yaw:Math.PI+.61,w:3.04,d:2.48}
 const f=pad(g,height,site),m=f.near(300),n=f.near(90)
 const {w,d}=site,a=w/2,b=d/2,rise=.21,h=2.7
 const red=0x904037,edge=0x672e27
 const boards=frame=>frame.finish(wood,[0,2.58,0],[3.1,0,0])(red)
 ctx?.blocks?.push({...site,bottom:f.y-.54,top:f.y+h+rise*b})
 for(const k of [-1,1]){
  const y=h+rise*k*b
  f.box(0,y/2,k*b,w,y,.087,boards(f))
  const end=f.local(k*a,0,0,k*Math.PI/2)
  const z=b*k
  end.quad([-b,0,0],[b,0,0],[b,h-rise*z,0],[-b,h+rise*z,0],boards(end))
  for(const side of [-1,1])m.box(side*a,y/2,k*b,.116,y,.116,edge)
  m.box(0,y-.058,k*(b+.056),w+.22,.119,.071,edge)
 }
 const pitch=-Math.atan(rise),depth=(d+.53)/Math.cos(pitch)
 const roof=f.finish(zinc,[2.86,0,0],[0,rise*2.7,2.7])(0x545551)
 f.box(0,h+.042,0,w+.47,.123,depth,roof,0,pitch)
 for(const k of [-1,1])m.box(k*(a+.234),h+.014,0,.058,.145,depth,0x827c6e,0,pitch)
 m.box(-.3,1.15,b+.065,1.24,2.3,.069,edge)
 m.box(-.3,1.13,b+.11,1.095,2.22,.03,boards(m))
 n.box(.13,1.05,b+.163,.13,.032,.088,steel)
 m.box(a+.028,1.68,.44,.04,.39,.54,paint)
}

export function service(ctx,g,height){
 pierHut(ctx,g,height)
 // BKK's mapped distribution cabinet and the bottle return on the east
 // side of the service road. Door details, finishes and bin form are inferred.
 // A short inferred gravel pull-in between the two mapped fixtures.
 const [[a,b],[u,v]]=moleRoad.slice(1).map(row=>row[1])
 const path=g.near(500),gravel={layer:concrete,color:0x9a917d}
 let prev
 for(let i=0;i<=10;i++){
  const t=i/10,row=[.25,.15].map((k,j)=>{
   const x=(a+k*(u-a))*(1-t)+(j?186.5:191.99)*t
   const z=(b+k*(v-b))*(1-t)+(j?900.24:895.67)*t
   return [x,i?height(x,z)+.046:southRamp.apron,z]
  })
  if(prev)path.quad(prev[0],prev[1],row[1],row[0],gravel,[.84,.94,.94,.84])
  prev=row
 }
 const site=parcel(1534773561),{x,z,yaw,w,d}=site
 const box=pad(g,height,{x,z,yaw:yaw+Math.PI,w,d})
 const m=box.near(225),n=box.near(90)
 ctx?.blocks?.push({x,z,yaw,w,d,bottom:box.y-.54,top:box.y+2.41})
 box.box(0,1.14,0,w,2.28,d,0x556456)
 box.box(0,2.31,0,w+.28,.13,d+.28,iron)
 for(const k of [-1,1]){
  const side=m.local(w*.5*k,0,0,k*Math.PI/2)
  side.box(0,1.22,.014,d-.09,1.99,.044,side.finish(zinc,[2.1,0,0],[0,2,0])(0x48574a))
  side.box(0,1.74,.042,1.52,.43,.067,iron)
  for(let j=0;j<5;j++)side.near(90).box(0,1.57+j*.08,.091,1.46,.04,.075,0x697367,0,.35)
  const door=m.local(w*.244*k,0,d/2)
  door.box(0,1.145,.017,w*.476,2.16,.04,iron)
  door.box(0,1.145,.054,w*.462,2.12,.045,0x63705f)
  door.box(-k*.59,1.075,.104,.055,.22,.075,steel)
  const sign=door.near(90).local(0,1.53,.083)
  sign.tri([-.142,-.11,0],[.142,-.11,0],[0,.137,0],0xe4bf37)
  sign.tri([-.045,-.008,.004],[.037,.093,.004],[.009,-.008,.004],iron)
  sign.tri([.045,.013,.005],[-.027,-.086,.005],[-.01,.013,.005],iron)
  for(const s of [-1,1])n.box(k*(w/2-.23),2.405,s*(d/2-.14),.13,.094,.11,steel)
 }

 // OSM node 5555205645, glass bottles. Sloping lid and hoisting eye.
 const bin=pad(g,height,{x:193.43,z:897.38,yaw:yaw+Math.PI,w:2.19,d:1.87})
 ctx?.blocks?.push({x:bin.x,z:bin.z,yaw,w:1.78,d:1.48,bottom:bin.y-.54,top:bin.y+1.77})
 bin.box(0,.62,0,1.78,1.24,1.48,0x28695f)
 bin.box(0,.093,0,1.82,.152,1.5,iron)
 bin.box(0,1.239,0,1.83,.081,1.53,0x4c8279)
 for(const s of [-1,1]){
  bin.box(0,1.44,s*.374,1.806,.072,.846,0x427f71,0,s*.433)
  const side=bin.near(155).local(s*.891,0,0,s*Math.PI/2)
  side.tri([-.751,1.25,0],[.751,1.25,0],[0,1.62,0],0x28695f)
  const face=bin.near(155).local(0,0,s*.741,s>0?0:Math.PI)
  face.rod([0,.989,0],[0,.989,.04],.165,paint,14)
  face.rod([0,.989,.041],[0,.989,.047],.132,iron,14)
  face.box(0,.565,.021,.42,.32,.043,paint)
  for(const u of [-.091,.091]){
   face.box(u,.54,.051,.081,.141,.02,0x386559)
   face.box(u,.644,.051,.039,.069,.02,0x386559)
  }
  bin.near(120).rod([s*.074,1.59,0],[s*.074,1.757,0],.026,steel)
 }
 bin.near(120).rod([-.074,1.757,0],[.074,1.757,0],.026,steel)
}
