// Eikefet. General arrangement from Multiconsult's 2025 plan notice, fig. 1.
// Only the existing river-side works, with an approximate plant silhouette.
function stockpile(g,height,x,z,r,stone){
  const y=height(x,z)
  const top=[x+r*.11,y+r*.56,z-r*.05]
  const rim=[]
  for(let i=0;i<15;i++){
    const angle=i*2*Math.PI/15,rad=r*(1+.07*Math.cos(5*angle+x))
    const u=x+Math.cos(angle)*rad,v=z-Math.sin(angle)*rad*.81
    rim.push([u,Math.min(y,height(u,v))-1,v])
  }
  for(let i=0;i<15;i++) g.tri(rim[i],rim[(i+1)%15],top,stone,[.69,.69,1])
}
function conveyor(g,height,x0,y0,z0,x1,y1,z1){
  const dx=x1-x0, dz=z1-z0, len=Math.hypot(dx,dz)
  const f=g.local(x0,y0,z0,Math.atan2(dx,dz))
  const tip=y1-y0
  f.box(0,tip/2,len/2,2.4,1.4,Math.hypot(len,tip),0x898c87,0,-Math.atan2(tip,len))
  const detail=f.near(520)
  for(const s of [-1,1]){
    detail.rod([s*1.16,.82,0],[s*1.16,tip+.82,len],.1,0xd59c3c,4)
    for(let i=1;i<5;i++){
      const t=i/5,z=len*t,bottom=height(x0+dx*t,z0+dz*t)-y0-1
      if(bottom>=tip*t) continue
      f.rod([s*1.18,bottom,z],[s*.95,tip*t,z],.23,0x505456,4)
      detail.rod([s*1.18,bottom,z],[-s*.95,tip*t,z],.094,0x77695d,4)
    }
  }
}
export function build({g,height}){
  const works=g.near(900)
  for(const [x,z,r,color] of [
    [13445,11928,20,0x96918a],[13481,11905,16,0xada89c],
    [13512,11901,12,0x898881],[13438,11890,13,0xbcb5a9],
    [13517,11823,19,0x9d9c97],[13457,11810,16,0xaaaba7]
  ]) stockpile(works,height,x,z,r,color)
  for(const [x,z,w,d,h] of [
    [13456,11879,14,19,22],[13471,11863,22,12,12],
    [13492,11845,11,14,18],[13429,11906,12,25,6]
  ]){
    const hall=works.local(x,height(x,z),z,.25)
    hall.box(0,h/2-3,0,w,h+6,d,0x777b7c)
    hall.box(0,h,0,w+.7,.65,d+.9,0xaaa79f)
    hall.box(0,h-2,0,w+.1,1.1,d+.1,0x933e32)
    const close=hall.near(520)
    for(let i=1;i<w;i+=2.6) close.box(i-w/2,h-4,d/2+.03,1.85,1.39,.14,0x384550)
    close.box(0,2,d/2+.05,5,5,.16,0x535452)
  }
  const tower=height(13456,11879)+17,crusher=height(13492,11845)+14
  conveyor(works,height,13456,tower,11879,13492,crusher,11845)
  conveyor(works,height,13456,tower,11879,13445,height(13445,11928)+13,11928)
  conveyor(works,height,13492,crusher,11845,13481,height(13481,11905)+11,11905)
}
