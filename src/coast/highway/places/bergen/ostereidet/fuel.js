// Ostereidet Senter's self-service island. The small shelter covers the
// dispensers only, leaving the lanes on both sides open to the sky.
function island(f){
  const yellow=0xffc522,red=0xce2824,steel=0x52575a
  f.box(0,.075,0,6.4,.15,1.58,0xb3afa3)
  f.box(0,3.28,0,6.7,.35,2.45,steel)
  f.box(0,3.08,0,6.55,.06,2.32,0xd5d6cc)
  f.box(0,1.58,0,.47,2.96,.7,steel)
  const detail=f.near(210)
  for(const side of [-1,1]){
    const x=1.6*side
    f.box(x,1.14,0,1.42,2,.7,0xe2e0d7)
    f.box(x,.64,0,1.44,.93,.74,yellow)
    f.box(x,2.17,0,1.53,.24,.8,red)
    f.box(x,2.34,0,1.53,.14,.8,yellow)
    detail.box(x,1.53,0,.79,.58,.73,0x222d31)
    detail.box(x,1.64,0,.55,.17,.75,0x9eb7ad)
    for(const end of [-1,1]){
      const u=x+end*.74
      detail.rod([u,2,0],[u+.14*end,.52,0],.047,0x222427)
      detail.rod([u+.14*end,.52,0],[u,1.45,.28],.043,0x222427)
      detail.box(u,1.43,.28,.1,.34,.13,end===1?0x33814a:steel)
    }
    detail.box(2.91*side,.62,0,.16,.97,.16,yellow)
    detail.box(2.91*side,.97,0,.17,.15,.17,red)
  }
}

// Three charging cabinets at the fjord edge of the car park.
function charging(f){
  f.box(0,-.55,-1.9,12,1.1,7,0x777978)
  f.box(0,.28,1.15,12,.56,.39,0xbebbb0)
  const d=f.near(210)
  for(const x of [-4,0,4]){
    f.box(x,.09,0,1.72,.18,1.2,0xaaa99e)
    f.box(x,1.17,0,.93,2,.68,x===0?0xabb0ad:0x559541)
    f.box(x,2.21,0,1.02,.1,.78,0xe0ded3)
    d.box(x,1.47,-.36,.57,.67,.06,0x263032)
    d.box(x,1.56,-.4,.36,.24,.025,0x8faaa9)
    for(const s of [-1,1]){
      const u=x+s*.48
      d.rod([u,1.92,0],[u+s*.24,.4,-.09],.04,0x26292b)
      d.rod([u+s*.24,.4,-.09],[u,1.18,-.29],.04,0x26292b)
    }
  }
  for(const x of [-5.9,-2,2,5.9])d.box(x,.011,-2.9,.1,.022,4.65,0xe7e6de)
}

export function build({g,height}){
  // Shared datum with the shopping centre forecourt.
  const x=9285.5,z=20399.55
  island(g.local(x,height(x,z)+.16,z,.91).near(520))
  const cx=9339.45,cz=20410.25
  charging(g.local(cx,height(x,z)+.2,cz,.91).near(520))
}
