import {tiles,wood,zinc,concrete} from '../../../village/finishes.js'

// Three adjoining frontages above the north verge of Byrknesvegen.
// Keep the different footprints, window grids and roof pitches from houses.js.
const rows=new Map([
  [920046664,{floors:2,trim:0xe6e1d0,paint:0x536663}],
  [920046665,{floors:1,trim:0xeee9d9,paint:0x773c33}],
  [920042062,{floors:2,trim:0xe2dfd0,paint:0x5e5852}]
])
const iron=0x343c40,lead=0x5a6263

function eaves(g,b,h,trim,grade){
  const {w,d}=b
  const rise=Math.min(4,d*.328),slope=Math.atan2(rise,d/2)
  const edge=h-.34*Math.tan(slope)+.065
  const mid=g.near(180),fine=g.near(80)
  // The middle roof is terracotta in the procedural palette. The whole
  // row reads as charcoal in the overhead view.
  if(b.id===920046665){
    for(const sign of [-1,1]){
      const z=(d/2+.34)/2
      const tile=g.finish(tiles,[2.3,0,0],[0,-2.6*Math.sin(slope),sign*2.6*Math.cos(slope)])
      g.box(0,h+rise+.21-z*Math.tan(slope),sign*z,w+.69,.083,2*z/Math.cos(slope),tile(0x47494a),0,sign*slope)
    }
  }
  mid.rod([-w/2-.36,h+rise+.17,0],[w/2+.36,h+rise+.17,0],.135,0x4b4f50,10)
  // Capping on the existing brick stack.
  mid.box(-w*.25,h+rise+.91,.31,.635,.085,.714,lead)
  mid.rod([-w*.25,h+rise+.95,.31],[-w*.25,h+rise+1.14,.31],.164,iron,10)
  fine.rod([-w*.25,h+rise+1.132,.31],[-w*.25,h+rise+1.176,.31],.204,lead,10)
  const front=mid.local(0,0,d/2)
  front.box(0,edge-.073,.305,w+.66,.19,.115,trim)
  front.rod([-w/2-.32,edge-.108,.424],[w/2+.32,edge-.108,.424],.085,iron,8)
  for(const s of [-1,1]){
    const x=s*(w/2-.25)
    const outlet=grade(x,.28)+.11
    front.rod([x,edge-.1,.42],[x,edge-.46,.114],.055,iron)
    front.rod([x,edge-.46,.114],[x,outlet+.14,.114],.054,iron)
    front.rod([x,outlet+.14,.114],[x,outlet,.28],.055,iron)
    for(let y=.16;y<edge-.5;y+=1.76)fine.box(x,y,d/2+.102,.136,.044,.154,lead)
  }
}

function surrounds(g,width,{floors,trim,paint},gable=false){
  const count=Math.floor(width/2.6),pitch=width/count
  const mid=g.near(180),fine=g.near(80)
  const casing=mid.finish(wood,[0,2.4,0],[2.4,0,0])(trim)
  if(gable){
    // The upper louvres and corner trim are visible end-on from the road.
    const y=floors*2.78+1.44
    mid.box(0,y,.046,.762,.694,.105,trim)
    mid.box(0,y,.108,.62,.548,.03,iron)
    for(let i=-3;i<=3;i++)fine.box(0,y+i*.071,.138,.617,.044,.081,paint,0,.31)
  }
  for(let j=0;j<count;j++){
    const x=pitch*(j+.5-count/2)
    for(let k=0;k<floors;k++){
      const door=!gable&&!k&&j===Math.floor(count/2),y=k*2.78+(door?0:.81)
      const w=door?1.07:1.22,h=door?2.15:1.36
      for(const s of [-1,1])mid.box(x+s*(w/2+.045),y+h/2+.052,.075,.105,h+.117,.127,trim)
      mid.box(x,y+h+.128,.087,w+.32,.116,.15,casing)
      if(!door){
        mid.box(x,y+.016,.122,w+.29,.078,.235,trim)
        fine.box(x,y+.057,.151,w+.306,.02,.219,lead,0,.13)
        fine.box(x,y+h+.209,.116,w+.35,.039,.228,paint,0,.1)
      }else{
        fine.box(x-.412,1.037,.122,.074,.244,.056,lead)
        fine.rod([x-.425,1.067,.165],[x-.255,1.067,.165],.021,0xb5b8ae)
      }
    }
  }
}

function porch(front,b,grade,{paint,trim}){
  // The exposed footings exceed a metre at the west end. Work
  // down from the existing threshold to the actual ground below each stair.
  const bays=Math.floor(b.w/2.6),x=bays%2?0:b.w/(2*bays)
  const g=front.near(180).local(x,0,0),fine=g.near(80)
  const top=.012,landing=1.31,tread=.278
  const steps=Math.max(2,Math.round((top-grade(x,2.3))/.166))
  const foot=landing+tread*(steps-1),rise=(top-grade(x,foot))/steps
  const cast=g.finish(concrete,[1.8,0,0],[0,2.3,0])(0x94938a)
  const zincRoof=g.finish(zinc,[1.8,0,0],[0,0,2.3])(0x464d4f)
  const planks=g.finish(wood,[0,0,2.4],[2.4,0,0])(0x9b8c76)
  g.box(0,-.637,landing/2-.04,1.93,1.17,landing+.08,cast)
  g.box(0,top-.042,landing/2,2.05,.084,landing,planks)
  g.box(0,2.50,.695,2.19,.195,1.53,paint)
  g.box(0,2.599,.71,2.29,.065,1.59,zincRoof,0,.031)
  fine.box(0,2.489,1.474,2.215,.108,.042,trim)
  for(let i=1;i<steps;i++){
    const y=top-i*rise,z=landing+(i-.5)*tread
    g.box(0,(y-1.24)/2,z,1.63,y+1.22,tread,cast)
    fine.box(0,y-.018,z+.01,1.68,.037,tread+.017,0xb4b3a9)
  }
  for(const sign of [-1,1]){
    const a=.899*sign
    g.box(a,1.211,1.202,.119,2.434,.119,trim)
    g.rod([a,1.913,1.202],[a-.48*sign,2.43,1.202],.048,paint,4)
    for(const y of [.104,2.302])fine.box(a,y,1.202,.147,.072,.147,paint)
    // Raking handrail with verticals at the front of every other tread.
    g.rod([a,.933,1.2],[a,.933,landing],.041,lead,8)
    g.rod([a,.933,landing],[a,.933-(steps-1)*rise,foot],.041,lead,8)
    for(let i=1;i<steps;i++){
      const y=top-i*rise,z=landing+i*tread
      if(i===steps-1 || i%2===1){
        g.rod([a,y-.126,z-.039],[a,y+.944,z-.039],.026,lead)
        g.box(.838*sign,y-.094,z-.052,.163,.092,.066,iron)
      }
    }
  }
  const screen=b.id===920046665?-1:1
  for(const side of [-1,1])g.box(side*.894,1.206,.036,.084,2.425,.097,trim)
  for(let i=0;i<14;i++)
    g.box(.895*screen,.138+i*.144,.61,.061,.117,1.142,paint)
  g.box(-.891*screen,.93,.635,.09,.087,1.18,trim)
  for(let i=1;i<8;i++)
    fine.box(-.89*screen,.448,.14*i,.048,.903,.05,paint)
  fine.box(0,2.369,.817,.328,.084,.272,lead)
  fine.box(0,2.312,.817,.24,.059,.202,0xe8d9af)
}

function planter(g,x,color){
  const box=g.near(80).local(x,.55,0)
  for(const side of [-1,1]){
    box.box(.453*side,.01,.184,.047,.26,.387,iron)
    box.rod([.453*side,-.201,.015],[.453*side,-.103,.339],.019,iron)
  }
  box.box(0,0,.263,1.313,.226,.253,color)
  box.box(0,.107,.263,1.371,.061,.297,0x675347)
  box.box(0,.141,.263,1.281,.024,.229,0x3e382d)
  for(let i=0;i<13;i++){
    const u=.098*(i-6),v=.25+.059*Math.cos(i*7.48+x)
    const y=.171+.041*Math.sin(i*2.51+x)
    box.box(u,y,v,.137,.139,.164,i%2?0x526037:0x62784c,i,0,.49)
    if(i%3!==1)box.box(u+.017,y+.075,v+.06,.083,.079,.091,i%2?0xc56155:0xcead95,i,0,.56)
  }
}

function shopContainer(g){
  // The existing apron falls 15 cm per metre in the outer parking bay.
  // Sit the bin on two runners on that grade and keep the doorway clear.
  const bin=g.near(180).local(16.42,-.48,2.4),fine=bin.near(80)
  const green=0x37634e,lip=0x29473f
  for(const s of [-1,1]){
    bin.box(s*.782,.068,0,.157,.171,1.21,iron,0,.149)
    bin.box(s*.782,.174,0,.13,.239,1.103,lip)
  }
  bin.box(0,.744,0,1.966,.987,1.153,green)
  bin.box(0,1.232,0,2.049,.09,1.221,lip)
  for(const s of [-1,1]){
    bin.box(.501*s,1.314,0,.985,.122,1.267,iron,0,.066)
    bin.box(.88*s,.73,0,.065,1.039,1.213,lip)
    fine.box(.491*s,1.255,.643,.319,.084,.061,lead)
  }
  for(let i=-3;i<=3;i++)fine.box(i*.251,.733,.577,.034,.857,.06,lip)
  fine.box(-.41,.848,.618,.404,.21,.012,0xe5dfca)
  fine.box(-.41,.867,.629,.318,.058,.012,0x537958)
}

export function build(site){
  for(const b of site.buildings){
    if(b.id===920046026){
      shopContainer(site.g.local(b.x,b.y,b.z,b.yaw).local(0,0,b.d/2))
      continue
    }
    const row=rows.get(b.id)
    if(!row||b.compact)continue
    const g=site.g.local(b.x,b.y,b.z,b.yaw)
    const front=g.local(0,0,b.d/2)
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
    const grade=(x,z)=>site.height(b.x+c*x+s*(b.d/2+z),b.z-s*x+c*(b.d/2+z))-b.y
    eaves(g,b,row.floors*2.78,row.trim,grade)
    surrounds(front,b.w,row)
    for(const s of [-1,1])surrounds(g.local(s*b.w/2,0,0,s*Math.PI/2),b.d,row,true)
    porch(front,b,grade,row)
    const pitch=b.w/Math.floor(b.w/2.6)
    if(b.id===920046664){
      for(const i of [-3.5,-2.5,2.5])planter(front,pitch*i,row.paint)
    }else if(b.id===920042062)planter(front,-pitch,0x815141)
  }
}
