// Approximate two-storey retail wings around the pedestrian street.
// Local +Z faces the E39, +X runs toward the northern Obs end.
const slate=0x343a3d, silver=0xbfc2be, glazing=0x3e5964

function nameplate(f){
  const strokes={
    H:['06 00','03 43','46 40'], O:['10 00 06 46 40 10'],
    R:['00 06 46 43 03','23 40'], I:['20 26'],
    S:['46 06 03 43 40 00'], N:['00 06 40 46'], T:['06 46','26 20']
  }
  for(const [i,c] of [...'HORISONT'].entries()){
    for(const path of strokes[c]){
      const points=path.split(' ').map(p=>[i*3.2-12.2+Number(p[0])*.5,Number(p[1])*.5-1.5])
      for(let k=1;k<points.length;k++){
        const [x,y]=points[k-1],[u,v]=points[k]
        f.box((x+u)/2,(y+v)/2,.12,Math.hypot(u-x,v-y)+.29,.35,.18,0xfffdf1,0,0,Math.atan2(v-y,u-x))
      }
    }
  }
}

export function build({g,height}){
  const x=1115,z=37780
  const mall=g.near(1350).local(x,height(x,z),z,Math.PI/2+.13)
  const mid=mall.near(750)
  for(const [cx,cz,w,d,h,wall] of [
    [0,-35,192,53,12.5,0xb2ada0],
    [42,30,116,57,13.5,0x777877],
    [-57,27,82,51,12,0xa49b8e]
  ]){
    mall.box(cx,h/2-5,cz,w,h+10,d,wall)
    mall.box(cx,h+.24,cz,w+.7,.48,d+.7,slate)
    const front=mid.local(cx,0,cz+d/2)
    front.box(0,2.4,.2,w-.8,5,.5,glazing)
    front.box(0,5,.65,w,.48,2.2,silver)
    for(let i=3;i<w;i+=6)front.box(i-w/2,2.35,.52,.34,5,.36,silver)
    for(let i=12;i<w;i+=33)mid.box(cx+i-w/2,h+1.55,cz,12,2.4,8,0x949998)
  }
  // Raised entrance and glazed link across the central street.
  mall.box(-10,8,0,26,7,24,glazing)
  mall.box(-10,4,57,34,20,13,slate)
  mid.box(-10,4.6,63.7,30,9,.6,glazing)
  mid.box(-10,5.2,65,33,.65,5,silver)
  for(let i=-24;i<=4;i+=4)mid.box(i,4.7,64.1,.25,9,.27,silver)
  nameplate(mid.local(-10,11.7,63.5))
  for(let i=11;i<98;i+=5){
    mid.box(i,9.3,58.85,1.6,7.6,.75,[0xa77852,0xd0b08a,0x855f46][(i-11)/5%3])
  }
}
