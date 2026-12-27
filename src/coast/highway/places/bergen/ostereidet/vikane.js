import {wood,tiles,zinc,concrete,glass} from '../../../../village/finishes.js'

const white=0xede9da, red=0x993829, slate=0x41454a
const pane=glass(0x324957), stone={layer:concrete,color:0x817e74}

// Kartverket Topo, Vikanesvegen and the old ferry landing. Approximate
// centres, ridge lengths, spans and bearings in game metres/radians.
// Heights and finishes are estimates. The main farm sits ABOVE the tunnel.
const buildings=[
  [14963,12173,7,5,-.29,3,0x634531],
  [14976,12178,14,10,-.09,5.1,white],
  [15003,12200,17,9,.45,5.3,red],
  [15010,12211,10,6,.46,3.2,0xb29159],
  [15105,12267,15,11,.17,4.7,0xddd9c9],
  [15382,12231,13,11,.03,5.4,white],
  [15405,12221,19,7,-.1,4.5,red],
  [15405,12208,9,6,.04,3,0x693a2b],
  [15424,12267,8,6,-.48,3.3,red],
  [15466,12272,15,10,.67,5.4,0xe3d6b6],
  [15441,12306,11,5,.69,3,red],
  [15423,12314,10,5,.79,3,0x694435],
  [15501,12247,14,7,.59,3.6,red],
  [15511,12235,15,9,.58,4.8,0xd7ded8],
  [15496,12217,10,7,.59,3.1,0x996d4c],
  [15651,12157,23,13,.17,5.1,0xa6acaa]
]

function pitched(f,w,d,h,rise,paint,roof){
  const siding=f.finish(wood,[0,3.3,0],[4,0,0])(paint)
  f.box(0,h/2,0,w,h,d,siding)
  const angle=Math.atan2(rise,d/2)
  for(const sign of [-1,1]){
    const x=sign*w/2
    f.tri([x,h,-sign*d/2],[x,h+rise,0],[x,h,sign*d/2],paint)
    f.box(0,h+rise/2,sign*d/4,w+.75,.19,Math.hypot(rise,d/2)+.76,roof,0,sign*angle)
  }
}

// High masonry on the downhill side, especially at the water's edge.
function foundation(g,height,x,z,yaw,w,d){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  let low=height(x,z),high=low
  for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
    const y=height(x+c*u+s*v,z-s*u+c*v)
    low=Math.min(low,y)
    high=Math.max(high,y)
  }
  const floor=Math.max(1.4,.5+height(x,z),high-.6)
  const f=g.local(x,floor,z,yaw)
  const depth=floor-low+1
  f.box(0,-depth/2,0,w+.08,depth,d+.08,stone)
  return f
}

function opening(f,x,y,w,h,color){
  const a=x-w/2,b=x+w/2
  f.quad([a,y,0],[b,y,0],[b,y+h,0],[a,y+h,0],color)
}

function farm(g,height,[x,z,w,d,yaw,h,paint]){
  const f=foundation(g,height,x,z,yaw,w,d)
  const home=h>4.6 && paint!==red && w<20
  const rise=d*(home ? .37 : .29)
  pitched(f,w,d,h,rise,paint,{layer:home?tiles:zinc,color:home&&x===15382?0x8b4833:slate})
  if(home)f.box(w*.23,h+rise,0,.76,1.85,.8,0x655b53)
  for(const side of [-1,1]){
    const face=f.near(520).local(0,0,side*(d/2+.045),side===1?0:Math.PI)
    const n=Math.floor(w/3)
    for(let i=0;i<n;i++){
      const u=w*((i+.5)/n-.5)
      if(!home && i===0){
        opening(face,-w/2+2.4,0,3.3,h-.36,0x483b32)
        face.box(-w/2+2.4,(h-.36)/2,.03,.085,h-.36,.06,white)
      }else if(home || i>=2){
        for(const y of home?[.76,3.19]:[h-1.3]){
          const a=home?1.5:1.05,b=home?1.2:.65
          opening(face,u,y,a+.18,b+.18,white)
          opening(face.local(0,0,.03),u,y+.09,a,b,pane)
          face.near(300).box(u,y+.09+b/2,.05,.075,b,.045,white)
        }
      }
    }
    const end=f.near(520).local(side*(w/2+.04),0,0,side*Math.PI/2)
    opening(end,0,h-.15,1.04,1,pane)
    if(home)for(const u of [-2,2])opening(end,u,.85,1.6,1.3,pane)
    else opening(end,0,0,3,h-.5,0x574539)
  }
}

// Vike kyrkje. Norges Kirker describes the NW entrance, four pairs of
// pointed lights and an octagonal lantern beneath a copper spire.
// https://norgeskirker.no/wiki/Vike_kirke
function chapel(g,height){
  const f=foundation(g,height,15406,12294,-.78,21.3,9)
  pitched(f,16,9,5.8,4,white,slate)
  pitched(f.local(-9.2,0,0),2.8,4,3,1.9,white,slate)
  pitched(f.local(9.2,0,0),2.8,5,4,2,white,slate)
  for(const side of [-1,1]){
    const wall=f.near(900).local(0,0,side*4.53,side===1?0:Math.PI)
    for(const x of [-5.4,-1.8,1.8,5.4]){
      opening(wall,x,1.6,1.45,2.8,pane)
      wall.tri([x-.725,4.4,0],[x+.725,4.4,0],[x,5.16,0],pane)
      for(const dx of [-.24,.24])wall.box(x+dx,3,.025,.07,2.8,.05,white)
    }
  }
  const tower=f.local(-6.4,0,0)
  tower.box(0,7.5,0,3.8,8,3.8,white)
  tower.box(0,11.53,0,4.2,.27,4.2,slate)
  for(let i=0;i<4;i++){
    const face=tower.near(900).local(0,0,0,i*Math.PI/2).local(0,0,1.93)
    opening(face,0,9.84,.91,1,0x333330)
    face.tri([-.455,10.84,0],[.455,10.84,0],[0,11.2,0],0x333330)
  }
  tower.rod([0,11.6,0],[0,13,0],1.65,slate,8)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=a+Math.PI/4
    tower.tri([1.57*Math.cos(a),13,1.57*Math.sin(a)],[0,19,0],
      [1.57*Math.cos(b),13,1.57*Math.sin(b)],0x47635d)
  }
  tower.box(0,19.34,0,.1,1.54,.1,0x423a30)
  tower.box(0,19.65,0,.11,.11,.82,0x423a30)
}

export function build({g,height}){
  const village=g.near(1200)
  for(const site of buildings)farm(village,height,site)
  chapel(g.near(1600),height)
}
