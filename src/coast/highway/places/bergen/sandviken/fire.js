// Sandviksveien 2. Local +z faces the lower street.
export function build({g,height}){
  const x=1189.68,z=44896.02
  const station=g.local(x,height(x-5,z+2)+.16,z,-1.13).near(800)
  const red=0xa33930, trim=0xeee5ce, slate=0x41474b, glass=0x344450
  station.box(0,-2.6,0,22.3,5.2,12.3,0x817e75)
  station.box(0,4,0,22,8,12,red)
  station.box(0,-1.5,8.6,21,3,5.4,0x858580)
  for(const s of [-1,1]){
    station.box(0,9.91,3.25*s,23,.29,7.62,slate,0,s*.54)
    station.local(11*s,0,0,s*Math.PI/2).tri([-6,8,0],[6,8,0],[0,11.8,0],red)
  }
  const front=station.near(400)
  front.box(0,4.55,6,22.2,.19,.34,trim)
  front.box(0,7.93,6,22.4,.24,.44,trim)
  function windowAt(f,u,y){
    f.box(u,y,0,1.34,1.9,.14,trim)
    f.box(u,y,.08,1.12,1.68,.05,glass)
    f.near(180).box(u,y+.25,.12,1.13,.08,.05,trim)
  }
  for(let i=-2;i<=2;i++){
    const u=i*4.25
    front.box(u,2.1,6,3.94,4.2,.21,trim)
    front.box(u,2,6.12,3.6,4,.08,0x862724)
    for(const dx of [-1.14,0,1.14])front.box(u+dx,2.67,6.18,1.02,1,.06,glass)
    for(const dx of [-.92,.92])windowAt(front.local(u,0,6),dx,6.27)
  }
  for(const s of [-1,1]){
    const end=front.local(11*s,0,0,s*Math.PI/2)
    for(const u of [-4,0,4])for(const y of [2.5,6.27])windowAt(end,u,y)
    windowAt(end,0,9.19)
  }
  const tower=station.local(-8.35,0,1)
  tower.box(0,11,0,4.5,10,4.5,red)
  tower.box(0,15.9,0,5.1,.32,5.1,trim)
  for(let i=0;i<4;i++){
    const face=tower.local(0,0,0,i*Math.PI/2)
    face.tri([-2.8,16,2.8],[2.8,16,2.8],[0,19.8,0],slate)
    for(const u of [-.83,.83])windowAt(face.near(400).local(0,0,2.25),u,14.27)
  }
}
