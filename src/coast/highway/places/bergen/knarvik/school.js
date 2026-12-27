// Simplified wings from OSM school footprints, in the highway's metre grid.
// Each row gives centre, width, depth, yaw, storeys and facade colour.
const cream=0xd8d3c4, brick=0x985a47, timber=0xb08b64, slate=0x52585a
const wings=[
  // Kvernhusmyrane, including the two vocational wings facing E39.
  [-1022,29263,65,23,.49,2,cream],
  [-985,29232,24,29,.49,2,brick],
  [-1102,29280,29,55,.49,2,cream],
  [-1117,29309,17,12,.49,1,brick],
  [-1070,29215,55,10,-.16,1,cream],
  [-1081,29235,22,11,-.16,1,slate],
  [-1073,29178,103,14,-.16,2,cream],
  [-1062,29163,17,20,-.16,2,brick],
  // Stølen and the adjoining lower secondary school.
  [-1067,28822,55,22,0,3,brick],
  [-1041,28847,24,29,0,3,cream],
  [-1105,28840,11,54,0,2,cream],
  [-1062,28806,22,20,0,3,cream],
  [-958,28910,14,47,.61,1,brick],
  [-984,28753,68,27,.48,2,cream],
  [-950,28770,21,36,.48,2,brick],
  // Barneskule and its tall attached sports wing east of the church.
  [-633,28820,95,23,.54,2,timber],
  [-582,28845,43,64,.54,3,slate],
]

export function clear(x,z){
  if(x< -1150||x> -535||z<28710||z>29332)return false
  if(z>29135)return x< -945 && z<29325 && z<29282-(x+960)*.55
  if(x> -700)return z>28775&&z<28898
  return x< -915&&z<28945
}

// Windows are single faces, with the road-facing mullions in a shorter LOD.
function ribbon(f,w,y){
  const a=w/2-1.5
  f.quad([-a,y,0],[a,y,0],[a,y+1.8,0],[-a,y+1.8,0],0x38505a,[.76,.76,1,1])
  const trim=f.near(350)
  for(let x=-a+3;x<a;x+=3)
    trim.quad([x-.09,y,.025],[x+.09,y,.025],[x+.09,y+1.8,.025],[x-.09,y+1.8,.025],0xbcbdb5)
}

function wing(g,height,[x,z,w,d,yaw,levels,paint]){
  const site=g.local(x,0,z,yaw)
  const grades=[height(x,z)]
  for(const i of [-1,1])for(const j of [-1,1]){
    const p=site.local(i*w/2,0,j*d/2)
    grades.push(height(p.x,p.z))
  }
  const base=grades.sort((a,b)=>a-b)[2]+.4
  const bottom=grades[0]-base-1
  const f=site.local(0,base,0),h=levels*3.7+.6
  f.box(0,bottom/2,0,w,-bottom,d,0x888984)
  f.box(0,h/2,0,w,h,d,paint)
  f.box(0,h+.2,0,w+.65,.4,d+.65,0x44494a)
  const front=f.near(800).local(0,0,d/2+.05)
  const end=f.near(800).local(w/2+.05,0,0,Math.PI/2)
  for(let i=0;i<levels;i++){
    if(d>60 && i<2)continue
    ribbon(front,w,1+i*3.7)
    ribbon(end,d,1+i*3.7)
  }
  if(paint===timber){
    for(let u=-44;u<=44;u+=4)front.box(u,3.9,.24,.32,7.8,.55,0xccaa81)
  }
  if(z>29140&&levels>1){
    const door=front.near(300)
    door.box(0,1.52,.11,4,3.04,.25,0x293c40)
    door.box(0,3.16,1.15,6,.28,2.5,0x575e5f)
    for(const x of [-2.6,2.6])door.box(x,1.2,2,.16,3.8,.16,slate)
  }
}

export function build({g,height}){
  const campus=g.near(1250)
  for(const data of wings)wing(campus,height,data)
  // Low workshop along the highway, with sectional doors and clerestory.
  const shop=campus.local(-1024,height(-1024,29292),29292,.49)
  shop.box(0,.6,0,54,10,11,0xa39988)
  shop.box(0,5.8,0,55,.4,12,slate)
  const apron=shop.near(450)
  for(let i=-4;i<=4;i++){
    apron.box(i*5.8,1.6,5.57,4.7,4.8,.16,0x656f71)
    apron.box(i*5.8,2.7,5.68,4.3,.68,.09,0x344954)
    apron.box(i*5.8,4.67,5.56,4.8,.72,.15,0x405461)
  }
}
