// Ostereidet school grounds. Positions and orientations follow OpenStreetMap.
// The gym and pool stand at the west end of the older cinder field.
function wing(g,height,x,z,yaw,w,d,h,wall){
  const f=g.local(x,height(x,z),z,yaw)
  f.box(0,(h-5)/2,0,w,h+5,d,wall)
  f.box(0,h,0,w+.9,.6,d+.9,0x515758)
  const glass=f.near(900)
  for(const side of [-1,1]){
    for(let y=h-2;y>1;y-=3.5){
      glass.box(0,y,side*(d/2+.05),w-3,1.5,.12,0x425764)
      glass.box(side*(w/2+.05),y,0,.12,1.5,d-4,0x425764)
    }
  }
}

function pitch(g,height,x,z,yaw,w,d,turf){
  const f=g.near(900).local(x,0,z,yaw)
  const ground=(u,v)=>height(x+f.c*u+f.s*v,z-f.s*u+f.c*v)
  // Drape both surfaces over the shared terrain to avoid a floating slab.
  const point=(u,v)=>[u,ground(u,v)+.24,v]
  for(let i=-3;i<3;i++){
    for(let j=-5;j<5;j++){
      const a=i*w/6,b=(i+1)*w/6,c=j*d/10,e=(j+1)*d/10
      const color=turf?(j%2?0x477b4b:0x4d8051):0xb69d81
      f.quad(point(a,c),point(a,e),point(b,e),point(b,c),color)
    }
  }
  if(!turf)return
  for(const side of [-1,1]){
    const u=side*(w/2+1),v=side*(d/2-4)
    for(const along of [-35,0,35]){
      const mast=f.local(u,ground(u,along),along)
      mast.box(0,8,0,.26,16,.26,0x9b9fa0)
      mast.box(0,16,0,.65,1.1,2.8,0x52585b)
      mast.box(-side*.35,16,0,.1,.92,2.54,0xe1e3d8)
    }
    const goal=f.near(520).local(0,ground(0,v)+.26,v)
    for(const post of [-3.66,3.66])goal.box(post,1,0,.17,2.9,.17,0xe8e7dc)
    goal.box(0,2.44,0,7.5,.17,.17,0xe8e7dc)
  }
}

export function build({g,height}){
  const site=g.near(1200)
  wing(site,height,9848,19923,.05,29,31,7,0xd0c8ad)
  wing(site,height,9858,19942,.05,49,17,5,0xb29074)
  wing(site,height,9831,19995,.09,39,24,9,0xcbc2a9)
  wing(site,height,9913,20085,.055,51,15,8,0xd3c9b1)
  wing(site,height,9917,20064,.055,14,36,7,0xb78b70)
  pitch(site,height,9918,20006,-1.52,58,118,false)
  pitch(site,height,9862,20146,.645,69,106,true)
}
