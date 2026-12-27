// Local origins are on the deck centreline, at sea level.
function support(site,s){
  const f=site.frame(s)
  return f.local(-1.4,-f.y,0).near(1600)
}

function pair(f,base,deck,width,depth){
  const cap=deck-2.45
  for(const side of [-1,1]){
    const x=side*2.85
    f.box(x,(base+cap)/2,0,width,cap-base,depth,0xa3a39c)
    f.box(x,cap+.19,0,1.25,.38,1.55,0x50585a)
  }
  f.box(0,cap-.56,0,6.1+width,1.12,depth+.25,0x92948f)
}

// Klauvaskallen fixed caisson. The low steel girder ends against the
// north face while the high ramp and stayed deck meet on the pier head.
function anchorage(f,deck){
  const plan=[[-7,-6],[7,-6],[10,-3],[10,5],[7,8],[-7,8],[-10,5],[-10,-3]]
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i], [u,v]=plan[(i+1)%plan.length]
    f.quad([x,-1,z],[x,4,z],[u,4,v],[u,-1,v],0x858986,[.35,1,1,.35])
    f.tri([0,4,0],[u,4,v],[x,4,z],0xa8a89f)
  }
  f.box(0,7.5,2.4,12,7,5.8,0x969791)
  f.box(0,4.75,-2.7,13,1.5,4.6,0x727976)
  pair(f,10.9,deck,2.8,4)
}

export function piers(site){
  anchorage(support(site,1246),site.at(1246).y)
  for(let s=1446;s<=1586;s+=28){
    const f=support(site,s)
    const deck=site.at(s).y
    const ground=Math.max(0,Math.min(deck-4,site.height(f.x,f.z),
      site.height(f.x-4*f.c,f.z+4*f.s),site.height(f.x+4*f.c,f.z-4*f.s)))
    f.box(0,ground-.45,0,10,1.9,4.4,0x838681)
    pair(f,ground+.5,deck,1.65,2)
  }
}
