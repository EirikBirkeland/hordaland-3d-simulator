// Slipformed concrete H-pylon at Klauvaneset. Elevations are metres above sea.
export function tower({at,frame}){
  const deck=at(1418).y
  const g=frame(1418).local(-1.4,-deck,0).near(1600)
  const detail=g.near(420)
  const concrete=0xc5c2b8

  // Chamfered corners catch the light as the road swings towards the tower.
  // The lower legs widen in the longitudinal direction towards the footings.
  for(const side of [-1,1]){
    const x=side*9.2
    const ring=(y,w,d)=>[
      [x-w+.22,y,-d],[x+w-.22,y,-d],[x+w,y,-d+.22],[x+w,y,d-.22],
      [x+w-.22,y,d],[x-w+.22,y,d],[x-w,y,d-.22],[x-w,y,-d+.22]
    ]
    const base=ring(2,1.9,3.1)
    const seat=ring(deck-1,1.5,1.85)
    const cap=ring(97.72,1.5,1.85)
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      g.quad(base[i],seat[i],seat[j],base[j],concrete,[.58,.81,.81,.58])
      g.quad(seat[i],cap[i],cap[j],seat[j],concrete,[.81,1,1,.81])
    }
    g.box(x,.55,0,6,3.7,8.8,0x827f77)
    g.box(x,2.55,0,5,.65,7.5,0xa29f94)
    g.box(x,97.86,0,3.04,.28,3.74,0xaca99e)
    detail.box(x,98.18,0,.54,.36,.54,0x555758)
    detail.rod([x,98.36,0],[x,98.72,0],.15,0xb44232)
  }

  // Tie beam set back from the stay anchor faces and a deep deck crosshead.
  g.box(0,90.5,0,15.5,3.1,2.5,concrete)
  g.box(0,deck-3,0,15.8,3.6,3.5,0xa7a59d)
}
