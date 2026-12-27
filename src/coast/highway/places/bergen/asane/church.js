// Åsane kirke, 1993. Approximate profile from the parish's Kirketorget
// 4/2023 cover, with the lower parish rooms gathered around the rotunda.
export function build({g,height}){
  const x=1080,z=38104.5
  const hall=g.near(1450).local(x,height(x,z)+.3,z,1.18)
  const brick=0x995540, zinc=0x464c4b, trim=0x777b76, glass=0x374a52
  const step=Math.PI/10
  function ring(r,y,R,Y,color){
    const point=(a,r,h)=>[Math.sin(a)*r,h,Math.cos(a)*r]
    for(let i=0;i<20;i++){
      const a=i*step,b=a+step
      hall.quad(point(a,r,y),point(b,r,y),point(b,R,Y),point(a,R,Y),color)
    }
  }
  ring(14,-10,14,11.2,brick)
  ring(14.5,11,14.5,11.45,trim)
  ring(14.5,11.45,10,13.7,zinc)
  ring(10,13.7,5,14.9,zinc)
  ring(5,14.9,2.2,15.15,zinc)
  hall.rod([0,15,0],[0,17,0],2.3,glass,12)
  hall.rod([0,17,0],[0,17.45,0],2.55,zinc,12)
  const detail=hall.near(820)
  for(let i=0;i<20;i++){
    const bay=detail.local(0,0,0,(i+.5)*step)
    bay.box(0,9.3,13.85,1.05,2.3,.12,glass)
    bay.box(0,8.1,13.9,1.3,.15,.24,trim)
  }
  for(const side of [-1,1]){
    const wing=hall.local(side*16,0,-2,side*.24)
    wing.box(0,-2,0,13,14,31,brick)
    wing.box(0,5.2,0,13.8,.55,31.8,zinc)
    for(let i=-4;i<=4;i++) wing.near(820).box(side*6.5,2.65,i*3, .16,2.2,2,glass)
  }
  hall.box(0,-2,12,28,13,12,brick)
  hall.box(0,4.75,12,28.7,.5,12.6,zinc)
  hall.box(0,2,18,9,4,.25,glass)
  for(const side of [-1,1]){
    detail.box(side*4.7,2,19,.55,4,.55,brick)
    hall.box(side*2.6,4.9,17,5.6,.37,6,zinc,0,0,-side*.34)
  }
  // Open belfry and a shallow pyramidal cap.
  const tower=hall.local(-18,0,20)
  for(const dx of [-2,2])for(const dz of [-2,2])
    tower.box(dx,4,dz,1.15,26,1.15,brick)
  tower.box(0,10,0,5.1,4,5.1,brick)
  tower.box(0,14.35,0,3.4,3.7,3.4,0x383333)
  tower.box(0,17,0,5.8,.45,5.8,trim)
  for(let i=0;i<4;i++)
    tower.local(0,0,0,i*Math.PI/2).tri([-3,17.2,3],[3,17.2,3],[0,21,0],zinc)
  tower.box(0,22,0,.21,3,.21,0xc3b28b)
  tower.box(0,22.6,0,1.8,.21,.21,0xc3b28b)
}
