import {wood,zinc,concrete} from '../../../../village/finishes.js'

// Eide, Osterfjorden. OpenStreetMap boathouse centres and long axes,
// in metres with +Z pointing through the doors. Berths are illustrative.
const red=0x984537, white=0xdad6c7, tar=0x685145
const sheds=[
  [9658.5,20872.2,.77,6,7.8,red],
  [9680.3,20864.9,-.13,5.3,7.9,tar],
  [9715,20778,2.19,7,8.3,red],
  [9780.4,20717.6,.34,5.3,6.6,white],
  [9849.5,20751.7,-2.11,5.8,7.8,red],
  [9887.2,20720,.22,6.7,10.1,tar],
  [9912.1,20720.1,.27,7.4,10.1,red],
  [9929.8,20736.5,-.97,5.2,6.4,white]
]
const stone={layer:concrete,color:0x827e75}
const timber=0x957d62, pile=0x524a3e

export function clear(x,z){
  if(x<9636||x>9950||z<20695||z>20895)return false
  return sheds.some(([a,b])=>(a-x)**2+(b-z)**2<17**2)
}

function naust(f,w,d,color,height){
  const h=2.1+.23*w, pitch=.57, peak=h+w*.5*pitch
  const boards={layer:wood,color}
  const roof={layer:zinc,color:color===tar?0x797c7b:0x434549}
  const base=Math.max(2.8,f.y-height(f.x,f.z)+.5)
  f.box(0,-base/2,0,w+.25,base,d+.25,stone)
  f.box(0,h/2,0,w,h,d,boards)
  const near=f.near(900)
  for(const s of [-1,1]){
    const z=s*d/2
    f.tri([-s*w/2,h,z],[s*w/2,h,z],[0,peak,z],boards)
    const run=w/2+.32
    f.box(s*run/2,peak-run*pitch/2,0,run*Math.hypot(1,pitch),.18,d+.65,roof,0,0,-s*Math.atan(pitch))
    near.box(s*w/2,h/2,0,.14,h,d+.06,white)
    near.box(s*w*.19,h*.41,d/2+.05,w*.37,h*.82,.09,color===white?0x526364:0x64322b)
    near.box(s*w*.39,h*.42,d/2+.1,.14,h*.84,.09,white)
  }
  near.box(0,h*.84,d/2+.1,w*.82,.16,.1,white)
  near.box(0,h+.45,d/2+.05,.85,.55,.12,0x314146)
}

function landing(f,height){
  const deck=f.finish(wood,[0,0,3.5],[4,0,0])(timber)
  f.box(0,.9,5,2.2,.28,10,deck)
  f.box(0,.9,10.8,12,.28,1.6,deck)
  for(const x of [-5.6,-1,1,5.6]){
    const p=f.local(x,0,11.25)
    p.box(0,.33,0,.3,1.94,.3,pile)
    p.box(0,1.32,0,.32,.12,.32,white)
  }
  for(const [x,z] of [[-4,18],[5,21],[9,15]]){
    const p=f.local(x,0,z)
    if(height(p.x,p.z)>-.35)continue
    p.rod([0,-.08,0],[0,.36,0],.31,0xc75632)
    p.rod([0,.36,0],[0,.53,0],.15,white)
  }
}

export function build({g,height}){
  for(const [x,z,yaw,w,d,color] of sheds){
    // Resolve the seaward sill against the coarser elevation grid.
    const axis=g.near(1200).local(x,0,z,yaw)
    let sill=axis.local(0,0,d/2)
    for(let i=0;i<9&&height(sill.x,sill.z)>1.1;i++)sill=sill.local(0,0,1)
    naust(sill.local(0,1.16,-d/2),w,d,color,height)
    if(x===9715)landing(sill.near(900),height)
  }
}
