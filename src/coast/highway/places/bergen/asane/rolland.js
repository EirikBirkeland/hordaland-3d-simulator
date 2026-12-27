// Approximate residential terraces between the bends of Rollandslia.
// Each section has two bays and a west-facing balcony toward Åsaneveien.
const rows=[
  // x, z, yaw, sections, storeys, balcony cladding
  [1431,38747,-1.26,5,3,0x955243],
  [1435,38919,-1.42,4,4,0x80654c],
  [1441,38999,-1.69,5,3,0x955243],
  [1445,39071,-1.77,3,3,0x56696a],
  [1506,39019,-1.48,5,4,0xa07745],
  [1507,39103,-1.82,4,3,0x835045]
]

export function build({g,height}){
  const hill=g.near(1250)
  for(const [x,z,yaw,count,floors,cladding] of rows){
    const row=hill.local(x,0,z,yaw)
    for(let i=0;i<count;i++){
      const p=row.local((i-(count-1)/2)*12,0,i%2,0)
      const ground=(a,b)=>height(p.x+a*p.c+b*p.s,p.z-a*p.s+b*p.c)
      const grades=[ground(-6,-6),ground(-6,6),ground(6,-6),ground(6,6)]
      const base=Math.round(ground(0,0))+.6
      const footing=base-Math.min(...grades,base)+1
      const f=p.local(0,base,0)
      const h=3*floors
      f.box(0,-footing/2,0,12,footing,12,0x918e84)
      f.box(0,h/2,0,12,h,12,0xded9ca)
      f.box(0,h+.18,0,12.4,.36,12.5,0x434648)
      if(i%2===0)f.box(2,h+.8,-2,3,1.2,2,0x848482)
      const front=f.near(930)
      for(let j=0;j<floors;j++){
        const y=j*3
        for(const a of [-3,3]){
          front.quad([a-2.45,y+.3,6.04],[a+2.45,y+.3,6.04],
            [a+2.45,y+2.48,6.04],[a-2.45,y+2.48,6.04],0x374a51)
        }
        front.box(0,y+.06,6.75,11.8,.18,1.5,0xc8c7ba)
        front.quad([-5.9,y+.12,7.5],[5.9,y+.12,7.5],
          [5.9,y+1.12,7.5],[-5.9,y+1.12,7.5],cladding)
      }
    }
  }
}
