import {wood,zinc,glass,concrete} from '../../../village/finishes.js'
import {parcel} from './town.js'
import {cottage,sash} from './cottage.js'

const white=0xf0efe6,iron=0x41484a,sides=[-1,1]
const stone={layer:concrete,color:0x99998e}

// The two stepped footprints are split at their long walls. Offsets are
// measured in each building's frame, along and across its ridge.
function inset(id,u,v){
 const {x,z,c,s}=parcel(id)
 return {x:x+c*u+s*v,z:z-s*u+c*v}
}

function hood(b,width,run,pitch,roof){
 const angle=Math.atan(pitch),m=b.near(300),h=2.39
 const tin=b.finish(zinc,[3.2,0,0],[0,0,3.4])(roof)
 b.box(0,h+run*pitch/2,run/2,width,.13,run/Math.cos(angle)+.09,tin,0,angle)
 m.box(0,h-.035,run,width+.033,.156,.074,white)
 for(const s of sides)m.box(s*(width/2-.034),h+run*pitch/2-.045,run/2,.085,.15,run/Math.cos(angle),white,0,angle)
}

// The path and the garage ramp rise from the local shoulder to the sill.
function paving(b,height,w,run,apron=false){
 const m=b.near(300),n=Math.ceil(run/.43)
 const point=(u,i)=>{
  const z=run*i/n,x=u*(w/2+(apron?.21:0)*i/n)
  const y=height(b.x+b.c*x+b.s*z,b.z-b.s*x+b.c*z)-b.y
  return [x,apron?Math.max(y+.04,-.012-.102*z):y+.047,z]
 }
 for(let i=0;i<n;i++){
  for(const x of [-1,0]){
   const p=point(x,i),q=point(x+1,i),r=point(x+1,i+1),t=point(x,i+1)
   m.quad(p,t,r,q,stone,[.8,.95,.95,.8])
   const [a,d]=x<0?[p,t]:[q,r]
   const bottom=([x,y,z])=>[x,y-.31,z]
   m.quad(a,d,bottom(d),bottom(a),stone)
  }
 }
}

function lamp(b){
 const f=b.near(90)
 f.box(0,0,.048,.13,.29,.105,iron)
 f.box(0,.025,.183,.209,.26,.182,0xe8dfc1)
 for(const s of sides)f.box(0,.025+s*.143,.183,.246,.05,.236,iron)
}

function cabin(g,height){
 // A 1.50 m return occupies just the eastern 3.56 m of the south gable.
 const id=677827296,red=0x934537
 const b=cottage(g,height,id,{...inset(id,.75,0),w:8.48,wall:red,eave:3.04,pitch:.56,
  door:.56,windows:false,floor:parcel(id).level+.32})
 const north=b.local(4.24,0,0,Math.PI/2),east=b.local(0,0,4.345)
 for(const s of sides){
  sash(north,s*2.19,1.49,1.14,1.33)
  sash(east,s*2.83,1.46,1.43,1.26)
 }
 sash(north,0,3.78,.87,1.01)
 const end=b.local(-4.24,0,0,-Math.PI/2)
 sash(end,-2.23,1.42,1.74,1.26)
 sash(end,0,3.78,.87,1.01)
 const room=end.local(2.565,0,0),m=room.near(300)
 const paint=room.finish(wood,[0,3.79,0],[4,0,4])(red)
 room.box(0,-.63,.75,3.56,1.26,1.5,stone)
 room.box(0,1.24,.75,3.56,2.48,1.5,paint)
 hood(room,3.97,1.77,.21,iron)
 for(const s of sides){
  room.tri([s*1.78,2.47,0],[s*1.78,2.77,0],[s*1.78,2.47,1.5],paint)
  m.box(s*1.752,1.205,1.475,.122,2.41,.114,white)
 }
 const bay=room.local(0,0,1.5)
 for(const s of sides)sash(bay,s*.739,1.35,1.25,1.41)
 b.near(300).box(.56,-.27,4.8,1.76,.45,.92,stone)
 lamp(b.local(-.34,1.74,4.345))
 // Timber platform on the water side, with an opening to the garden.
 const west=b.local(.72,0,-4.345,Math.PI),deck=west.near(300)
 west.box(0,1.012,.034,1.96,2.072,.089,white)
 for(const s of sides){
  sash(west.local(0,0,.082),s*.453,1.144,.714,1.56)
  sash(west,s<0?-2.27:2.67,1.356,1.52,1.29)
  deck.near(90).box(s*.042,.91,.154,.038,.21,.047,iron)
 }
 deck.box(0,-.209,.901,6.56,.171,1.81,deck.finish(wood,[0,0,3.15],[3.5,0,0])(0xa58e73))
 for(let i=-2;i<=2;i++){
  const x=i*1.584
  deck.box(x,-.166,1.713,.132,1.96,.124,0x74614e)
  if(i<2)for(const y of [.195,.762])deck.box(x+.792,y,1.713,1.59,.096,.103,0xcab499)
 }
 for(const y of [.195,.762])deck.box(-3.168,y,.88,.106,.096,1.76,0xcab499)
}

function fence(b,height,length){
 const m=b.near(300),n=Math.ceil(length/1.87),span=length/n
 const grade=x=>height(b.x+x*b.c,b.z-x*b.s)-b.y
 for(let i=0;i<=n;i++){
  const x=span*i,y=grade(x)
  m.box(x,y+.472,0,.13,1.26,.13,white)
  if(i===n)break
  const dy=grade(x+span)-y,angle=Math.atan2(dy,span)
  for(let j=0;j<6;j++)m.box(x+span/2,y+.181+.165*j+dy/2,.079,Math.hypot(span,dy)+.01,.115,.05,white,0,0,angle)
 }
}

function whiteHouse(g,height){
 const pitch=.77,eave=3.61,peak=eave+pitch*4.1
 const b=cottage(g,height,677827297,{wall:0xe7e5de,roof:0x454a50,pitch,eave,flue:false,bays:5})
 const m=b.near(300),f=b.near(90)
 for(const s of sides){
  const x=3.32*s
  b.box(x,peak+.27,-.28,.63,1.64,.58,iron)
  m.box(x,peak+1.1,-.28,.77,.12,.71,0x303637)
  f.box(x,peak+1.18,-.28,.44,.07,.4,0x232928)
  // Raised flashing and panes lie parallel to the street-facing roof.
  const z=2.23,y=peak+.2-pitch*z,angle=Math.atan(pitch)
  m.box(1.52*s,y,z,1.06,.118,1.46,0x858781,0,angle)
  m.box(1.52*s,y+.08,z,.896,.053,1.254,glass(0x314653),0,angle)
 }
 const entry=b.local(0,0,4.1)
 hood(entry,2.4,1.14,.39,iron)
 m.box(0,-.26,4.7,2.17,.46,1.23,stone)
 for(const s of sides)m.box(s*.922,1.17,5.11,.116,2.44,.116,white)
 fence(b.local(-6.28,0,7.91,.107),height,5.3)
 const gate=b.local(1.03,0,7.125,.107)
 fence(gate,height,5.25)
 const box=gate.near(90).local(0,height(gate.x,gate.z)-gate.y+.88,.217)
 box.box(0,0,0,.38,.463,.189,0x965044)
 box.box(0,.24,0,.428,.058,.244,iron,0,.16)
 box.box(0,.112,.097,.197,.051,.017,white)
 paving(entry.local(0,0,1.22),height,1.375,4.29)
}

function gardenHouse(g,height){
 const id=677827298
 const b=cottage(g,height,id,{wall:0xd4b478,roof:0x994f3b,eave:3.23,pitch:.83,
  door:-2.96,floor:parcel(id).level+.465})
 const porch=b.local(-2.96,0,3.95),m=porch.near(300),f=porch.near(90)
 const oak=porch.finish(wood,[0,0,3.2],[4,0,0])(0xa48d71)
 hood(porch,2.86,1.69,.36,0x585c58)
 m.box(0,-.127,.83,2.59,.196,1.66,oak)
 for(const s of sides){
  const side=m.local(s*1.17,0,0)
  side.box(0,.98,1.46,.144,2.92,.144,white)
  side.box(0,.85,.73,.122,.082,1.46,white)
  side.box(0,.176,.73,.071,.084,1.46,white)
  for(let i=1;i<=8;i++)f.box(s*1.17,.514,.159*i,.064,.656,.082,white)
 }
 m.box(0,-.29,1.76,1.8,.202,.35,stone)
 lamp(porch.local(.89,1.69,0))
}

// The shallow bay looks out across the quay. A short transverse ridge
// dies into the main roof on two diagonal valleys.
function bay(b,wall,eave,pitch){
 const r=2.71,d=1.49,rise=1.84,span=r+.21
 const paint=b.finish(wood,[0,3.78,0],[4,0,4])(wall)
 b.box(0,-.62,d/2,2*r,1.24,d,stone)
 b.box(0,eave/2,d/2,2*r,eave,d,paint)
 const front=b.local(0,0,d),m=b.near(300)
 front.tri([-r,eave,0],[r,eave,0],[0,eave+rise,0],paint)
 const top=eave+rise+.18,length=rise/pitch
 const metal=b.finish(zinc,[0,0,3.25],[3.1,0,0])(iron)
 for(const s of sides){
  const foot=eave+.18-.21*rise/r
  b.quad([0,top,-length-.12],[0,top,d+.25],[s*span,foot,d+.25],[s*span,foot,-.08],metal)
  m.box(s*span,foot-.056,(d+.25)/2,.131,.141,d+.3,white)
  m.box(s*span/2,top-.08-.5*(top-foot),d+.244,Math.hypot(span,top-foot),.155,.12,white,0,0,-s*Math.atan(rise/r))
  m.box(s*(r-.018),eave/2,d,.137,eave,.13,white)
  for(const y of [1.45,4.1])sash(front,s*1.19,y,1.57,1.42)
 }
 m.box(0,top+.013,(d+.25-length)/2,.193,.093,d+.25+length,iron)
 sash(front,0,eave+.57,.66,.69)
}

function roadHouse(g,height){
 const id=677827299,wall=0xdeddd2,eave=5.53,pitch=.61
 const b=cottage(g,height,id,{...inset(id,0,.745),d:9.59,wall,roof:iron,pitch,eave,
  levels:2,windows:false,door:1.57})
 const front=b.local(0,0,4.795),back=b.local(0,0,-4.795,Math.PI)
 bay(back.local(-.29,0,0),wall,eave,pitch)
 for(const y of [1.44,4.07]){
  for(const x of [-4.95,-1.57,1.57,4.95]){
   if(y===1.44&&x===1.57)continue
   if(x>0)sash(front,x,y,1.43,1.35)
   else{
    // Wide fixed centre light flanked by narrow opening casements.
    const light=front.local(x,y,0),m=light.near(300),f=light.near(90)
    light.quad([-.99,-.675,.047],[.99,-.675,.047],[.99,.675,.047],[-.99,.675,.047],
     glass(0x374b55),[.61,.65,1.23,1.18])
    for(const v of sides){
     m.box(v*1.036,0,.062,.093,1.46,.113,white)
     m.box(0,v*.718,.072,2.228,.096,.146,white)
     m.box(v*.541,0,.072,.069,1.35,.073,white)
     f.box(v*.779,.222,.08,.419,.041,.04,white)
    }
    f.box(0,-.786,.11,2.29,.055,.229,0xbfc2b9,0,.11)
   }
  }
 }
 for(const s of sides){
  const end=b.local(6.9*s,0,0,s*Math.PI/2)
  for(const y of [1.44,4.07]){
   sash(back,s*4.77,y,1.67,1.29)
   if(y>2||s>0)for(const x of [-2.17,2.17])sash(end,x,y,1.42,1.27)
  }
  sash(end,0,6.34,1.02,1.14)
  const brace=front.near(90).local(1.57+s*.77,2.115,0)
  brace.box(0,0,.069,.088,.626,.124,white)
  brace.box(0,.061,.318,.082,.096,.708,white,0,-.83)
 }
 lamp(front.local(2.53,1.684,0))
 front.near(300).box(0,2.778,.05,13.81,.144,.109,white)
 hood(front.local(1.57,0,0),1.99,.72,.4,iron)
 front.near(300).box(1.57,-.2,.345,1.62,.32,.71,stone)
}

function garage(g,height){
 const b=cottage(g,height,920037740,{eave:2.47,pitch:.48,wall:0xdeddd2,roof:iron,flue:false,door:null,windows:false})
 const end=b.local(3.305,0,0,Math.PI/2),m=end.near(300),f=end.near(90)
 end.box(0,1.036,.033,2.92,2.112,.063,0x454b4c)
 for(const s of sides)m.box(s*1.484,1.09,.067,.122,2.18,.119,white)
 m.box(0,2.154,.069,3.15,.147,.12,white)
 for(let j=0;j<5;j++)m.box(0,.211+.416*j,.083,2.816,.397,.048,0xa9aaa4)
 for(const x of [-.945,0,.945]){
  m.box(x,1.872,.129,.779,.278,.048,iron)
  f.box(x,1.872,.157,.705,.217,.03,glass(0x33474f))
 }
 f.box(0,.861,.141,.278,.057,.087,iron)
 paving(end,height,2.99,2.76,true)
 sash(b.local(0,0,1.85),-.7,1.54,1.38,.61)
}

export function terrace({g,height}){
 cabin(g,height)
 whiteHouse(g,height)
 gardenHouse(g,height)
 roadHouse(g,height)
 garage(g,height)
}
