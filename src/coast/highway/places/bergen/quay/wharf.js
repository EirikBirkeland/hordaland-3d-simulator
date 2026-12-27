import {concrete,wood} from '../../../../village/finishes.js'

// OSM Bryggen waterfront from north to south. Water is on the right.
export const edge=[[1030,45830],[1161.7,45952.1],[1232,46021.5]]

// Keep the quay level through shoreline cells interpolated over the sea.
export const quayY=1.65

const granite=[0xaaa69c,0x99978f,0xb1aea6,0xa3a39d]

function ladder(g,x){
  const paint=0xe2ac34
  for(const u of [x-.24,x+.24]){
    g.box(u,-.64,.2,.05,2.9,.05,paint)
    g.box(u,.79,.02,.05,.05,.36,paint)
    g.box(u,.43,-.16,.05,.72,.05,paint)
  }
  for(let i=0;i<8;i++)g.box(x,-.1-i*.27,.2,.48,.035,.04,0xb8b8ad)
}

function fittings(g,x,timber){
  // The cast-iron head overhangs its throat to catch a mooring loop.
  const iron=0x282d2f
  g.box(x,.13,-.41,.51,.09,.43,iron)
  g.rod([x,.16,-.41],[x,.46,-.41],.14,iron,8)
  g.box(x,.47,-.41,.47,.11,.34,iron)
  for(const u of [x-.32,x+.32]){
    g.box(u,-1,.17,.26,2.31,.28,timber)
    g.box(u,-.27,.17,.285,.12,.305,0x373837)
  }
}

export function wharf({g}){
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1], [ex,ez]=edge[i]
    const length=Math.hypot(ex-x,ez-z)
    const wall=g.near(800).local(x,quayY,z,Math.atan2(z-ez,ex-x))
    const stone=wall.finish(concrete,[2,0,0],[0,2,0])
    const timber=wall.finish(wood,[0,2,0],[.8,0,0])(0x514437)
    // Dark tide stain, then the upper masonry in the shade of the cap.
    wall.quad([0,-2.4,0],[length,-2.4,0],[length,-.17,0],[0,-.17,0],
      stone(0x888681),[.18,.18,.83,.83])
    wall.box(length/2,-.06,-.39,length,.22,.84,stone(0x696965))
    const near=wall.near(180)
    const blocks=Math.ceil(length/1.9), width=length/blocks
    for(let j=0;j<blocks;j++){
      near.box((j+.5)*width,0,-.39,width-.019,.18,.86,stone(granite[j%4]))
    }
    const count=Math.round(length/13), pitch=length/count
    for(let j=0;j<count;j++){
      fittings(near,(j+.5)*pitch,timber)
      if(j%3===1)ladder(near,j*pitch)
      else near.box((j+.04)*pitch,-1,.15,.29,2.12,.28,timber)
    }
  }
}
