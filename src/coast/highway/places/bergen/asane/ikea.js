// Nyborg, west of the E39 slip roads. The local +z face looks towards the road.
const blue=0x08559a, yellow=0xffcf15, glass=0x39586a

// Flat letter faces keep the store name legible at motorway distances.
function lettering(wall,x){
  const sign=wall.local(x-19,9,.22)
  function stroke(a,b,c,d,shift=0){
    sign.quad([a,b,0],[c,b,0],[c+shift,d,0],[a+shift,d,0],yellow)
  }
  stroke(0,0,4,8)
  stroke(5.5,0,9,8)
  stroke(8.5,3.5,12,8,3.8)
  stroke(12,0,16,4.5,-4)
  stroke(17,0,20.5,8)
  stroke(20.5,0,26,2)
  stroke(20.5,3,25,5)
  stroke(20.5,6,26,8)
  stroke(27,0,30.5,8,3)
  stroke(35,0,39,8,-3)
  stroke(30,1.5,36,3)
}

export function build({g,height}){
  const x=1545,z=37155
  const store=g.near(1600).local(x,height(x,z),z,Math.PI/2-.49)
  store.box(0,-5,0,184,10,122,0x868881)
  store.box(0,2,0,182,4,120,0x313b42)
  store.box(0,11.5,0,184,15,122,blue)
  store.box(0,19,0,184.4,.42,122.4,0x869198)
  const front=store.local(0,0,61)
  lettering(front,58)
  lettering(store.local(92,0,0,Math.PI/2),-25)

  const detail=front.near(650)
  for(let i=-88;i<=88;i+=8)detail.box(i,2,0,.8,4,.9,0xb3b7b8)
  detail.box(-41,10,.1,66,4,.34,glass)
  for(let i=-74;i<=-8;i+=3)detail.box(i,10,.33,.14,4,.15,0x899da6)
  const door=front.local(-12,0,3)
  door.box(0,7,0,21,14,6.2,yellow)
  door.box(0,6.2,3.2,18,12.4,.4,glass)
  door.box(0,4.4,5,25,.65,5,yellow)
  const entry=door.near(650)
  for(let i=-9;i<=9;i+=3)entry.box(i,6.2,3.5,.2,12.4,.2,0xb5c1bf)
  for(const i of [-11,11])entry.box(i,2,6,.4,4.2,.4,0xaab4b8)
}
