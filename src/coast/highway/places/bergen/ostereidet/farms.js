import {wood,zinc,tiles,glass,concrete} from '../../../../village/finishes.js'

// Bjørsvik, north of the E39 turn. Centres and ridge directions from
// OpenStreetMap footprints. Siding colours and yard details are estimates.
const trim=0xe9e4d5, red=0x973d30, pane=glass(0x374b54)
const stone={layer:concrete,color:0x827e76}

function cottage(g,height,x,z,yaw,w,d,h,rise,paint){
  const site=g.local(x,0,z,yaw)
  const levels=[height(x,z)]
  for(const u of [-w/2,w/2])for(const v of [-d/2,d/2])
    levels.push(height(x+site.c*u+site.s*v,z-site.s*u+site.c*v))
  const floor=Math.max(...levels)+.18
  const depth=floor-Math.min(...levels)+1.4
  const f=site.local(0,floor,0)
  const siding=f.finish(wood,[2,0,0],[0,3,0])(paint)
  const side=f.finish(wood,[0,0,2],[0,3,0])(paint)
  f.box(0,-depth/2,0,w,depth,d,stone)
  for(const s of [-1,1]){
    const wall=f.local(s*w/2,0,0,s*Math.PI/2)
    wall.quad([-d/2,0,0],[d/2,0,0],[d/2,h,0],[-d/2,h,0],side)
  }
  const pitch=Math.atan2(rise,w/2),run=w/2+.37
  for(const s of [-1,1]){
    const end=f.local(0,0,s*d/2,s<0?Math.PI:0)
    end.quad([-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0],siding)
    end.tri([-w/2,h,0],[w/2,h,0],[0,h+rise,0],siding)
    const roofing=f.finish(paint===trim?tiles:zinc,[0,0,2],[s*2,-2*Math.tan(pitch),0])
    f.box(s*run/2,h+rise-run*Math.tan(pitch)/2,0,run/Math.cos(pitch)+.08,.17,d+.76,
      roofing(paint===trim?0x824735:0x46494a),0,0,-s*pitch)
    const detail=f.near(520)
    detail.box(s*run,h-.37*Math.tan(pitch),0,.11,.21,d+.78,trim)
    for(const t of [-1,1])detail.box(s*w/2,h/2,t*d/2,.14,h,.15,trim)
  }
  return f.near(520)
}

export function build({g,height}){
  const yard=g.near(1200)
  // House 1005322055 with its little projecting entrance.
  const home=cottage(yard,height,10152.5,18997,.565,6.2,19,4.95,2.35,trim)
  home.box(-.95,6.8,3.5,.73,2.7,.79,0x70483b)
  home.box(3.8,1.35,4,1.8,2.7,3.7,trim)
  home.box(3.8,2.81,4,2.25,.22,4,0x514d49,0,0,-.19)
  home.box(4.73,1.1,4,.12,2.2,1.1,0x4c594b)
  for(const s of [-1,1]){
    for(const y of [1.49,3.87]){
      for(const z of [-7.5,-3.7,0,3.8,7.5]){
        if(s>0 && y<2 && z===3.8)continue
        home.box(3.12*s,y,z,.08,1.28,1.56,0xbcb9af)
        for(const dz of [-.35,.35])home.box(3.17*s,y,z+dz,.045,1.07,.62,pane)
      }
      for(const x of [-1.48,1.48])home.box(x,y,9.55*s,1.3,1.17,.09,pane)
    }
  }

  // The farm store and adjoining garages share a ridge (1005322782/2634).
  const store=cottage(yard,height,10123,18983.3,.167,8.4,18.6,3.85,2.7,red)
  for(const z of [-2,2.35,6.7]){
    store.box(4.24,1.54,z,.11,3.16,3.91,trim)
    for(const s of [-1,1])store.box(4.33,1.47,z+s*.91,.11,2.98,1.77,0x662f29)
  }
  store.box(0,4.56,9.36,1.64,1.65,.1,trim)
  store.box(0,4.56,9.43,1.4,1.45,.1,0x532a22)
  const garage=cottage(yard,height,10173.8,19001.7,.52,4.6,7.1,2.7,1.27,red)
  garage.box(0,1.13,3.61,3.5,2.31,.09,trim)
  cottage(yard,height,10174,18975.3,.7,4.3,4.6,2.22,1.24,0x725342)

  const field=yard.near(300)
  for(let i=0;i<6;i++){
    const x=10131+i*1.52,z=18975-i*.21,y=height(x,z)
    field.rod([x,y-.2,z],[x,y+1.22,z],.71,i%2?0xdadbd1:0xe4e4db,10)
  }
  let last
  for(let i=0;i<=13;i++){
    const x=10143+3*i,z=19018-.39*i,y=height(x,z)
    field.box(x,y+.48,z,.14,1.36,.14,0x82715c)
    if(last)for(const h of [.45,.92])
      field.rod([last.x,last.y+h,last.z],[x,y+h,z],.069,0x99866b,4)
    last={x,y,z}
  }
}
