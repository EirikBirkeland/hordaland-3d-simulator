// Kvassnesvegen workshops and boat stores. Rounded OSM footprints,
// with frontage along local X and the water to the south.
const workshops=[
  // x,z,width,depth,yaw,eaves,cladding
  [-784,29372,118,44,28,10,0x9ca3a4],
  [-725,29386,29,36,28,8,0xacb1b0],
  [-668,29321,24,51,28,8,0xb7b6b0],
  [-579,29376,38,38,28,8,0xbcbeb8],
  [-507,29423,55,28,27,7,0x949fa2],
  [-479,29373,24,13,28,6,0xa4978c],
  [-505,29386,18,20,27,6,0xbac0c1],
  [-459,29405,16,40,29,7,0x949a99],
  [-694,29435,21,76,28,8,0xa2a9a6],
  [-738,29451,12,40,28,6,0x7e898c],
  [-624,29606,60,43,29,9,0xb2b8b3],
  [-431,29505,34,12,29,6,0xb3a89b],
  [-393,29483,37,10,29,6,0x8c9599],
  [-668,29510,13,12,28,5,0x954537]
]
const stores=[
  [-476,29691,12,6,82,0x934535],
  [-462,29687,9,5,-17,0xd4c9af],
  [-444,29692,8,6,-14,0x9d4939]
]

export function clear(x,z){
  if(z<29270||z>29780||x< -889||x> -360)return false
  if(z>29703&&x< -729)return true
  if(z>29670&&x> -490&&x< -430)return true
  return workshops.some(([u,v,w,d])=>Math.abs(u-x)<w*.6+5&&Math.abs(v-z)<d*.55+w*.24+4)
}

function store(f,w,d,paint){
  f.box(0,-1,0,w,9,d,paint)
  for(const sign of [-1,1]){
    f.box(0,4.2,sign*d*.25,w+.55,.24,Math.hypot(d/2,1.4)+.4,0x40474a,0,sign*Math.atan2(1.4,d/2))
    const x=sign*w/2
    f.tri([x,3.5,-sign*d/2],[x,4.9,0],[x,3.5,sign*d/2],paint)
    f.box(x,1.55,0,.14,3.1,d*.69,0x574a40)
  }
}

// A working boat alongside the landing, with a raised wheelhouse and
// a low open afterdeck. The bow points along +X.
function workboat(f,length,beam,color){
  const a=length/2,b=beam/2,h=beam*.29
  f.box(-a*.23,(h-1)/2,0,a*1.54,h+1,beam,color)
  const nose=[a,h,0],keel=[a*.82,-1,0]
  for(const side of [-1,1]){
    const x=a*.54,z=b*side
    f.tri([x,h,side===1?z:0],nose,[x,h,side===1?0:z],color)
    if(side===1)f.quad([x,-1,z],keel,nose,[x,h,z],color)
    else f.quad([x,h,z],nose,keel,[x,-1,z],color)
    f.box(-a*.23,h,side*b,a*1.54,.25,.19,0x20272a)
  }
  f.box(a*.13,h+.7,0,a*.7,1.4,b*1.68,0xe8e3d3)
  f.box(a*.13,h+1.9,0,a*.68,1,b*1.65,0x263e48)
  f.box(a*.13,h+2.5,0,a*.76,.26,b*1.8,0xe4e4db)
  f.box(0,h+4,0,.18,3,.18,0xc2c6be)
  f.box(0,h+5,0,1.5,.23,.26,0xf0ede6)
}

export function build({g,height,road}){
  const shore=g.near(1200)
  const approach=road.points.filter(([x,z])=>x> -950&&x< -300&&z>29200&&z<29700)
  for(const [x,z,w,d,angle,h,color] of workshops){
    const f=shore.local(x,height(x,z),z,angle*Math.PI/180)
    if(approach.some(([u,v])=>Math.abs((u-x)*f.c-(v-z)*f.s)<w/2+11&&
        Math.abs((u-x)*f.s+(v-z)*f.c)<d/2+11))continue
    const base=Math.min(-3,...[-1,1].flatMap(i=>[-1,1].map(j=>
      height(x+i*w*f.c/2+j*d*f.s/2,z-i*w*f.s/2+j*d*f.c/2)-f.y-1)))
    f.box(0,base/2,0,w,-base,d,0x767774)
    f.box(0,h/2,0,w,h,d,color)
    f.box(0,h,0,w+.6,.5,d+.6,0x50595d)
    f.box(0,h-1.6,-d/2,w*.89,1.2,.18,0x344c58)
    for(let i=4;i<w-2;i+=9)f.box(i-w/2,2,d/2,4.2,4,.22,0x5e696e)
  }
  for(const [x,z,w,d,angle,color] of stores)
    store(shore.local(x,Math.max(1.5,height(x,z)),z,angle*Math.PI/180),w,d,color)

  // The low shelf below Klubbadalen, estimated from Kartverket's DTM.
  const pier=shore.local(-789,0,29747)
  pier.box(0,.35,0,102,3.5,25,0x82857f)
  pier.box(0,2,12.4,102,.45,.7,0xb9b6a8)
  for(let i=-48;i<=48;i+=8){
    pier.box(i,.9,12.8,.9,2.7,.65,0x292e2e)
    pier.box(i,2.42,11.8,.69,.64,.69,0xc88a34)
  }
  pier.box(-27,4,0,24,3.8,4,0xe4e3d9)
  pier.box(-27,4.4,0,24.2,1.7,4.1,0x405965)
  pier.box(-27,6,0,26,.35,6,0x5b646a)
  workboat(pier.local(-19,0,17),24,6.4,0x993c2c)
  workboat(pier.local(28,0,16,Math.PI),13,4,0x2a525f)
}
