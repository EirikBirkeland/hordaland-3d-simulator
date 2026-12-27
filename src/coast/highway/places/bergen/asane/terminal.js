// Åsane terminal. OSM service loops run north–south, with the main
// passenger island between the two eastern lanes (Skyss terminal map, 2025).
function bus(frame){
  const red=0xb52d31,glass=0x243740
  frame.box(0,1.06,0,2.54,1.33,12.2,red)
  frame.box(0,2.28,0,2.56,1.18,12.24,glass)
  frame.box(0,2.98,0,2.54,.23,12.2,red)
  frame.box(0,3.24,-.9,1.94,.31,5.8,0xc3c4bd)
  const trim=frame.near(390)
  for(const z of [-3.95,3.15]){
    trim.rod([-1.3,.51,z],[1.3,.51,z],.51,0x24282b,10)
    trim.rod([-1.32,.51,z],[1.32,.51,z],.26,0x929590,8)
  }
  for(const side of [-1,1]){
    for(let z=-5;z<=5;z+=2)trim.box(1.286*side,2.28,z,.026,1.2,.102,0x131f24)
    trim.box(.94*side,.85,6.11,.43,.2,.05,0xeee6ce)
    trim.box(.99*side,1.18,-6.11,.19,.44,.04,0xe75238)
  }
  trim.box(0,2.64,6.13,1.84,.37,.04,0x141b1c)
  trim.box(-.18,2.64,6.16,1.17,.093,.026,0xeab45a)
}

export function build({g,height}){
  const x=1040,z=38521
  const ground=(u,v)=>height(x+u,z+v)
  let y=ground(0,0)
  for(let u=-36;u<=18;u+=6)for(let v=-36;v<=36;v+=6)y=Math.max(y,ground(u,v))
  const site=g.near(850).local(x,y+.09,z)
  site.box(-9,-1.5,1,60,3,90,0x626666)
  // Raised islands and the low glazed waiting hall.
  for(const [u,w,d] of [[-28,5,54],[-16.5,4,56],[1,15,60]]){
    site.box(u,.09,0,w,.18,d,0xb6b5ab)
    for(const side of [-1,1])site.box(u+side*(w/2-.28),.19,0,.18,.025,d-.6,0xefe5c7)
  }
  site.box(1,1.8,3,7,3.3,23,0x50676e)
  site.box(1,1.92,8,7.1,3.48,8,0x967766)
  site.box(1,3.68,0,12,.48,48,0x58666b)
  site.box(1,3.97,0,6,.14,46,0x829296)
  const details=site.near(460)
  for(const u of [-28,-16.5,1]){
    const main=u===1
    if(!main)site.box(u,3.18,0,3.6,.25,37,0x78868a)
    for(const v of [-18,-9,0,9,18]){
      if(main){
        for(const side of [-1,1])site.box(u+side*4.7,1.82,v,.23,3.3,.23,0x414f53)
      }else site.box(u,1.66,v,.2,3,.2,0x414f53)
    }
    for(const v of [-14,14]){
      details.box(u,1.34,v,.15,2.32,6,0x738d91)
      details.box(u+.43,.65,v,.63,.21,4,0x876344)
      details.box(u+(main?5.8:1.75),2.79,v,.22,.67,1.16,0x235785)
    }
  }
  for(const [u,v,turn] of [[13,-16,Math.PI],[13,10,Math.PI],[-11,-8,0],[-22,15,Math.PI],[-35,4,0]]){
    bus(site.local(u,0,v,turn))
  }
  for(let u=-37;u<18;u+=1.1)details.box(u,.02,33,.5,.035,3,0xdbdacf)
}
