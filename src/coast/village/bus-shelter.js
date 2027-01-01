import * as T from '../../../vendor/three/three.module.js'
import {concrete,wood} from './finishes.js'

const blue=0x337698,iron=0x43535a,trim=0xb9b6a9
const half=1.65,depth=1.05

// The closed three-bay back is visible from Fv570. The entrance faces the bus.
function shelterFrame(v,g){
  const clear=[],frost=[]
  function wall(w,r,posts){
    const a=w.local(-r,0,0),b=w.local(r,0,0)
    for(const [pane,l,h] of [[frost,.08,1.51],[clear,1.51,2.23]]){
      pane.push(a.x,l,a.z,b.x,l,b.z,b.x,h,b.z,a.x,l,a.z,b.x,h,b.z,a.x,h,a.z)
    }
    for(const y of [.08,.78,1.51,2.24])w.box(0,y,0,2*r,.065,.056,blue)
    for(const x of posts){
      w.box(x,1.145,0,.078,2.29,.078,blue)
      const n=w.near(90)
      n.box(x,.043,0,.122,.086,.122,iron)
      n.box(x,1.178,.058,.113,2.206,.049,n.finish(wood,[0,3,0],[1,0,0])(0xa8a9a1))
      for(const h of [.22,.78,1.51,2.14])n.rod([x,h,.079],[x,h,.093],.015,0xe3e2d7,6)
    }
    v.ctx.blocks.push({x:w.x,z:w.z,w:r*2+.08,d:.085,yaw:w.yaw,bottom:g.y,top:g.y+2.29})
  }
  wall(g.local(0,0,depth),half,[-half,-.34,.34,half])
  for(const side of [-1,1]){
    const end=g.local(side*half,0,0,side*Math.PI/2)
    wall(end,depth,[side*depth])
    end.tri([-depth,2.28,0],[depth,2.28,0],[0,3.16,0],0x655f54)
  }
  // Separate the hazy lower lights from the clear clerestory. No
  // overlapping planes, even looking through the corner of the shelter.
  for(const [points,color,opacity] of [[clear,0x889c9d,.24],[frost,0xbabbb1,.7]]){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.computeVertexNormals()
    const glass=new T.Mesh(geo,new T.MeshPhongMaterial({
      color,specular:0x758789,shininess:45,transparent:true,
      opacity,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
    }))
    glass.name='Duesund · bus shelter glazing'
    glass.position.y=g.y
    v.ctx.coast.add(glass)
  }
}

function roof(g){
  // Including the projecting bargeboards the roof measures 3.81 × 2.79 m.
  const run=1.285,rise=1.05,length=Math.hypot(run,rise)
  const y=3.23-rise/2
  for(const side of [-1,1]){
    const pitch=side*Math.atan2(rise,run)
    const timber=g.finish(wood,[3.7,0,0,.5],[0,-rise,side*run])
    g.box(0,y,side*run/2,3.7,.085,length,timber(0xa29d92),0,pitch)
    // Raised strips over the joints of the silvered roof boards.
    const n=g.near(125)
    const grey=[0x999a91,0xcccac2,0xaaa99d,0xbdbfbb,0x989992,0xb3bab9,0xd0cfc7]
    for(let i=0;i<24;i++){
      const u=(i-11.5)*3.7/24
      n.box(u,y+.045,side*(run/2+.036),.152,.034,length+.035,timber(grey[(i*5+side+1)%7]),0,pitch)
      n.box(u-.056,y+.061,side*(run/2+.049),.034,.027,length+.036,trim,0,pitch)
    }
    for(const x of [-1.87,1.87]){
      g.box(x,y-.012,side*run/2,.07,.165,length+.14,trim,0,pitch)
    }
    g.box(0,2.263,side*1.11,3.7,.174,.095,timber(0xa7a79f))
  }
  g.box(0,3.308,0,3.81,.086,.154,0xa9aba3)
}

function fittings(v,g){
  const n=g.near(115)
  // Ferry-side gable, small blue bus pictogram.
  const sign=g.local(half+.05,2.45,.06,Math.PI/2)
  sign.box(0,0,0,.412,.275,.038,0xe9e7db)
  sign.box(0,0,.022,.39,.255,.011,0x175697)
  const face=sign.near(90)
  face.box(0,0,.032,.292,.11,.015,0xf5f5ec)
  for(let i=0;i<5;i++)face.box(-.112+i*.056,.021,.041,.044,.047,.008,blue)
  for(const u of [-.092,.092])face.rod([u,-.054,.022],[u,-.054,.04],.021,0xf5f5ec,8)
  const seat=g.local(0,0,depth-.344)
  for(const x of [-.87,.87]){
    n.box(x,.22,depth-.35,.062,.44,.075,iron)
    n.box(x,.414,depth-.35,.062,.045,.47,iron)
  }
  for(let i=0;i<4;i++)seat.box(0,.456,-.158+i*.106,2.39,.045,.096,0xa67a53)
  v.ctx.blocks.push({x:seat.x,z:seat.z,w:2.39,d:.424,yaw:g.yaw,bottom:g.y,top:g.y+.48})
  const bin=g.local(-half-.30,0,depth-.09)
  bin.rod([0,.01,0],[0,.416,0],.175,0x801f26,12)
  bin.rod([0,.412,0],[0,.45,0],.184,0x4e2624,12)
  bin.disc(0,.453,0,.138,.138,0x1e2426)
}

// Southward cross sections between the existing lane edges. The middle
// two coordinates bound the kerbed passenger island. The remaining paving
// forms the Fv570 shoulder and the bus pull-in on the rock-cut side.
const sections=[
  // z     Fv570   kerb W  kerb E  loop
  [100,    340.5,  343.1,  343.85,345.62],
  [100.45, 340.8,  342.91, 344.66,346.29],
  [102,    341.52, 343.8,  347.03,348.59],
  [104,    342.85, 344.95, 349.5, 351.56],
  [106,    344.18, 346.05, 351.41,353.68],
  [108,    345.1,  346.94, 352.94,355.25],
  [110,    346,    347.73, 353.81,356.5],
  [112,    346.78, 348.39, 354.01,357.07],
  [114,    347.28, 348.94, 353.73,357.51],
  [116,    347.86, 349.43, 353.07,357.61],
  [118,    348.21, 349.96, 352.11,357.51],
  [118.86, 348.34, 350.26, 351.52,357.44],
  [119.14, 348.4,  350.56, 351.13,357.4],
]

function yieldSign(v,y){
  const x=350.93,z=118.38,yaw=Math.atan2(6.1,6.5)
  const g=v.g.local(x,y,z,yaw)
  g.rod([0,-.08,0],[0,2.35,0],.038,0x949994,10)
  g.rod([0,0,0],[0,.075,0],.09,iron,10)
  // Galvanised back towards the departing rider. Face the turn from parking.
  const panel=(r,f,c)=>g.tri([-r,2.18+.577*r,f],[0,2.18-1.155*r,f],[r,2.18+.577*r,f],c)
  panel(.455,.044,0x9d9f99)
  panel(.45,.059,0xbc2f26)
  panel(.316,.065,0xf5f3e3)
  for(const h of [2.09,2.34])g.near(90).box(0,h,.01,.163,.036,.058,0x686e6b)
  v.ctx.blocks.push({x,z,yaw,w:.09,d:.09,bottom:y,top:y+2.44})
}

function waitingIsland(v,level){
  const g=v.g,stone={layer:concrete,color:0xaaa89e}
  const grade=(x,z)=>v.height(x,z)+.07
  // Ease into the level shelter floor, then follow the falling approach.
  const top=(x,z)=>Math.min(level-.04+.065*Math.max(0,105-z),
    Math.max(grade(x,z)+.112,level-.08-.116*Math.max(0,z-110.8)-.11*Math.max(0,347.4-x)))
  const island=(x,z,l,r)=>Math.min(top(x,z),grade(x,z)+.112+.23*Math.min(x-l,r-x))
  const row=([z,a,l,r,b])=>{
    const ground=x=>[x,grade(x,z),z],high=x=>[x,island(x,z,l,r),z]
    return [[a,v.roadY(a,z)-.018,z],ground((a+l)/2),ground(l),
      high(l),high(l+.16),high(l*.75+r*.25),high((l+r)/2),high(l*.25+r*.75),
      high(r-.16),high(r),ground(r),ground(r*.67+b*.33),ground(r*.33+b*.67),ground(b)]
  }
  const rows=sections.map(row)
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i]
    for(let j=0;j<a.length-1;j++){
      const kerb=j===2||j===3||j===8||j===9
      g.quad(a[j],b[j],b[j+1],a[j+1],kerb?stone:j>3&&j<8?0x75736e:0x656762)
    }
  }
  for(const edge of [rows[0],rows.at(-1)]){
    g.quad(edge[2],edge[3],edge[9],edge[10],stone)
  }
  // Match foot support to the tapered edges, without a rectangular
  // collision barrier across either of the two adjacent traffic lanes.
  v.ctx.decks.push({x:349,z:109.57,y:level,w:18,d:19.14,yaw:0,
    height(x,z){
      const i=sections.findIndex(p=>p[0]>=z)
      if(i<0||z<sections[0][0])return NaN
      const a=sections[Math.max(0,i-1)],b=sections[i],t=i?(z-a[0])/(b[0]-a[0]):0
      const at=j=>a[j]+t*(b[j]-a[j])
      if(x<at(1)||x>at(4))return NaN
      return x>=at(2)&&x<=at(3)?island(x,z,at(2),at(3)):grade(x,z)
    }})
  yieldSign(v,top(350.93,118.38))
}

export function busShelter(v){
  // NVDB 25/82621177. Centre and mean long axis of the surveyed outline.
  const x=349.95,z=108.05,yaw=-Math.atan2(3.34,1.84)
  const footprint=v.g.local(x,0,z,yaw)
  // Keep a low step on the bus side and let the slab meet the falling verge.
  let low=Infinity,high=-Infinity
  for(const u of [-2.25,0,2.25])for(const f of [-1.725,0,1.725]){
    const p=footprint.local(u,0,f),h=v.height(p.x,p.z)
    low=Math.min(low,h)
    high=Math.max(high,h)
  }
  const y=high+.09,slab=y-low+.07
  waitingIsland(v,y)
  const g=v.g.local(x,y,z,yaw)
  g.box(0,-slab/2,0,4.47,slab,3.42,{layer:concrete,color:0x93918a})
  for(const s of [-1,1]){
    g.box(s*2.17,-.04,0,.16,.092,3.45,0xb2afa5)
    g.box(0,-.04,s*1.645,4.18,.092,.16,0xb2afa5)
  }
  v.ctx.decks.push({x,z,y,w:4.5,d:3.45,yaw})
  v.ctx.terrain.reserve?.(x,z,3)
  g.shadow(0,.012,0,3.93,2.75,.39)
  shelterFrame(v,g)
  roof(g)
  fittings(v,g)
}
