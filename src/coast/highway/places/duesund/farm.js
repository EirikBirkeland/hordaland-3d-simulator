import {scrub} from '../../../village/duesund/shoulders.js'
import {random} from '../../../../sites.js'
import {wood,tiles,zinc,concrete,glass} from '../../../village/finishes.js'

// Duesund, end of the 60 zone. Footprints and drive alignments from
// OpenStreetMap. The roadside photograph guides the finishes and openings.
const white=0xe4e2d5, red=0x964233, charcoal=0x413e37
const pane=glass(0x263238)
const stone=[0x777163,0x615e51,0x8b897f,0x6e6e63,0x787870,0x68665b]

function roof(g,w,d,eave,rise,paint,trim,layer=tiles){
 const angle=Math.atan2(rise,d/2),z=d/2+.32,L=z/Math.cos(angle)
 const y=eave+rise+.065-L*Math.sin(angle)/2
 for(const s of [-1,1]){
  const cover=g.finish(layer,[3,0,0],[0,-3.6*Math.sin(angle),s*3.6*Math.cos(angle)])(paint)
  g.box(0,y,s*z/2,w+.62,.14,L,cover,0,s*angle)
  const n=g.near(340)
  for(const t of [-1,1])n.box(t*(w/2+.31),y,s*z/2,.085,.19,L+.05,trim,0,s*angle)
  n.box(0,eave-.27,s*z,w+.61,.12,.13,charcoal)
 }
 g.box(0,eave+rise+.126,0,w+.7,.135,.21,paint)
}

function masonry(face,w,bottom){
 const blocks=face.near(195),texture=blocks.finish(concrete,[1.95,0,0],[0,1.76,0])
 for(let j=0;-j*.35>bottom;j++){
  const y=-j*.35
  let a=-w/2
  for(let i=0;a<w/2;i++){
   const b=Math.min(w/2,a+.42+.09*((i*3+j*5)%7))
   const z=.015+.007*((i+j*3)%4)
   blocks.quad([a,y-.335,z],[b-.018,y-.335,z],[b-.025,y-.01,z],[a+.018,y-.01,z],
    texture(stone[(i*5+j)%stone.length]),[.66,.81,1,.95])
   a=b
  }
 }
}

function barn(g){
 // A separate timber wing projects from the back of the broad red loft.
 const w=18.7,d=10.55,h=3.1,rise=4.14
 g.box(0,-2.6,0,w,5.2,d,0x494943)
 g.box(0,h/2,0,w,h,d,g.finish(wood,[4.1,0,0],[0,4,0])(red))
 for(const s of [-1,1]){
  const end=g.local(s*w/2,0,0,s*Math.PI/2)
  const timber=end.finish(wood,[0,3.6,0],[3.8,0,0])
  end.tri([-d/2,h,0],[d/2,h,0],[0,h+rise,0],timber(0x844631),[1,.9,.55])
  end.box(0,h/2,.011,d,h,.024,end.finish(wood,[4.2,0,0],[0,3.5,0])(0x775238))
  if(s<0)masonry(end,d,-3.85)
 }
 roof(g,w,d,h,rise,0x86533e,0x674538)
 const front=g.local(0,0,d/2)
 masonry(front,w,-3.7)
 const boards=front.finish(wood,[3.86,0,0],[0,4,0])
 front.box(-6.3,1.49,.084,6.1,3.12,.14,boards(0x959184))
 front.box(-5.96,-1.48,.09,3.15,2.96,.07,0x141511)
 front.box(2.92,.48,.065,12.64,1.02,.072,0x57544c)
 masonry(front.local(2.92,1,.106),12.64,-1)
 for(const x of [-.86,2.47,5.8]){
  front.box(x,.08,.18,.92,1.47,.09,0xafa78f)
  front.box(x,.08,.24,.77,1.34,.05,pane)
  front.near(240).box(x,.08,.28,.05,1.34,.05,0x999687)
 }
 const wing=g.local(-5.55,0,-7.2)
 wing.box(0,-1.62,0,11.22,5.16,4.2,0x787365)
 wing.box(0,2.54,0,11.22,3.16,4.2,boards(0x7b483b))
 const side=wing.local(-5.61,0,0,-Math.PI/2)
 side.box(0,2.63,.03,4.2,3.36,.07,side.finish(wood,[3.6,0,0],[0,4,0])(0x857e68))
 for(const s of [-1,1]){
  const x=5.61*s
  wing.tri([x,4.1,-2.1],[x,4.1,2.1],[x,4.72,0],0x765747)
 }
 roof(wing,11.22,4.2,4.08,.64,0x706f68,0x494a42,zinc)
}

function house(g,site,home){
 const {w,d,base}=site,h=home?3.65:2.55,rise=d*(home ? .42 : .41)
 g.box(0,-base/2,0,w,base,d,0x807e76)
 for(let i=0;i<4;i++){
  const end=i%2,width=end?d:w
  const f=g.local(0,0,0,i*Math.PI/2).local(0,0,(end?w:d)/2)
  const wall=f.finish(wood,[0,3.5,0],[4,0,0])(home?white:red)
  f.quad([-width/2,0,0],[width/2,0,0],[width/2,h,0],[-width/2,h,0],wall)
  if(end)f.tri([-width/2,h,0],[width/2,h,0],[0,h+rise,0],wall)
  for(const s of [-1,1])f.box(s*(width/2-.055),h/2,.02,.14,h,.06,white)
  if(!home)continue
  const n=f.near(400)
  const light=(x,y)=>{
   n.box(x,y,.055,1.32,1.64,.13,0xc7c6ba)
   n.box(x,y,.132,1.1,1.38,.034,pane)
   n.box(x,y,.16,.067,1.43,.045,white)
   n.box(x,y+.22,.16,1.1,.06,.045,white)
  }
  for(const x of [-width*.31,width*.31])light(x,1.62)
  if(i===0){
   n.box(0,1.1,.065,1.17,2.2,.13,0xd2d3c9)
   n.box(0,1.04,.15,1.01,2.08,.07,0x4b483e)
   n.box(0,2.37,.57,1.88,.16,1.28,0x575952)
  }else light(0,1.62)
  if(end)for(const x of [-.93,.93])light(x,h+1.01)
 }
 roof(g,w,d,h,rise,home?0x696b62:0x4f5250,white)
 if(home)for(const x of [-2.7,1.8])g.box(x,h+rise+.07,0,.54,1.53,.6,0x45433d)
}

// OSM 1385449640 and 1385449775 meet at a flared entrance. Trace both
// tracks over the rendered terrain, letting turf show between the wheels.
function drives(g,height){
 const road=g.near(740),grit=road.finish(concrete,[2.35,0,0],[0,0,2.35])(0xaaa395)
 function strip(path){
  let prev
  for(let i=1;i<path.length;i++){
   const [x,z,w]=path[i-1],[X,Z,W]=path[i]
   const steps=Math.ceil(Math.hypot(X-x,Z-z)/.72)
   for(let j=i===1?0:1;j<=steps;j++){
    const t=j/steps,u=x+t*(X-x),v=z+t*(Z-z),r=w+t*(W-w)
    const row=[-1,-.66,-.23,.23,.66,1].map(k=>{
     const b=v+k*r
     return [u,height(u,b)+(Math.abs(k)===1?-.05:.067),b]
    })
    if(prev)for(let k=0;k<5;k++){
     const c=k===2&&u>255?0x8b885d:grit
     road.quad(prev[k],row[k],row[k+1],prev[k+1],c)
    }
    prev=row
   }
  }
 }
 strip([[232.1,-883.44,4.4],[237.1,-882.5,2.56],[242.6,-881.6,2.35],[249.4,-881.6,3.55]])
 strip([[249.4,-883.375,1.775],[258.7,-886.5,1.77],[268.2,-889.6,1.71],[298.4,-895.9,1.69],[316,-901.7,1.86],[326.7,-907.7,1.89]])
 strip([[249.4,-879.825,1.775],[273.2,-878.3,1.62],[278.7,-877.9,1.59],[290,-877.2,1.6],[310.3,-877.5,1.64],[320.5,-878.2,1.68],[330.6,-879.3,1.67],[335,-880.2,1.7],[342.6,-882.6,1.7],[352.7,-886.5,1.7]])
 const box=road.local(259,height(259,-893),-893,-1.4)
 box.box(0,.67,0,1.57,1.35,.73,0x342e25)
 roof(box,1.57,.73,1.34,.26,charcoal,charcoal)
}

export function duesundFarm(frame,site,height,g){
 switch(site.id){
  case 920037937:{
   const world=g.near(2400)
   barn(world.local(285.65,height(274.9,-909.8)+2.8,-908.98,site.yaw))
   drives(world,height)
   const rand=random(site.id)
   for(const [x,z,h] of [[252,-890,1.5],[256,-898,2.3],[271,-900,1.7],[286,-899,2.7],
      [295,-899,2.2],[263,-882,1.1],[276,-885,2.4],[290,-884,1.8],[304,-888,2.8]]){
    for(let i=0;i<4;i++){
     const u=x+2.2*rand()-1.1,v=z+1.4*rand()-.7
     scrub(world.local(u,height(u,v),v),rand,h*(.55+.7*rand()))
    }
   }
   break
  }
  case 920037936:
  case 920036701:
  case 920037942:
  case 920037938:
   house(frame,site,site.id===920037936)
   break
  default:return false
 }
 return true
}
