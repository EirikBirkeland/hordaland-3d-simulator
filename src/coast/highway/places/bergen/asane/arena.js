// Myrdal sports grounds. From the E39 the floodlights and the arched
// Vestlandshallen roof stand out above the lower sports halls.
export function build({g,height}){
  const site=g.near(1450)
  const charcoal=0x41474c, steel=0x899398, trim=0xd9dddb
  function hall(x,z,w,d,h,color){
    const f=site.local(x,height(x,z),z)
    f.box(0,h/2-5,0,w,h+10,d,color)
    f.box(0,h,0,w+1,.85,d+1,steel)
    f.near(950).box(w/2,h*.63,0,.3,2.7,d*.86,0x344754)
    return f
  }
  const main=hall(662,37786,118,64,15,charcoal)
  main.box(29,18,-8,49,7,44,0x565e61)
  main.box(29,21.6,-8,50,.65,45,trim)
  main.box(60,6,0,3,12,7,0xcd6837)
  hall(556,37706,49,64,11,0x777e82)
  hall(576,37780,48,78,13,0x545e63)

  const pitch=site.local(664,height(664,37691)+.4,37691)
  pitch.box(0,-3,0,81,6,116,0x52805a)
  const detail=pitch.near(960)
  for(const s of [-1,1]){
    detail.box(34*s,.04,0,.24,.08,105,trim)
    detail.box(0,.04,52.5*s,68,.08,.24,trim)
    const h=s>0?11:8
    pitch.box(45*s,h/2-3,0,11,h+6,100,charcoal)
    pitch.box(43*s,h+.45,0,17,.9,103,trim,0,0,-s*.07)
    detail.box(39.3*s,h*.38,0,1.2,h*.53,96,0xcd642e)
    for(const end of [-1,1]){
      const x=45*s,z=55*end
      pitch.rod([x,-6,z],[x,30,z],.42,steel,5)
      pitch.box(x,30,z,5,2.6,.8,charcoal,s*end*.65)
      detail.box(x-.3*s,30,z-.4*end,4.65,2.2,.3,trim,s*end*.65)
    }
  }
  detail.box(0,.04,0,68,.08,.23,trim)

  const dome=hall(778,37891,92,124,8,0x909a99)
  // Segmented barrel roof with closed ends.
  const rise=x=>8+14*(1-(x/46)**2)
  for(let i=0;i<8;i++){
    const a=-46+i*11.5,b=a+11.5
    dome.quad([a,rise(a),-62],[a,rise(a),62],[b,rise(b),62],[b,rise(b),-62],0xc8cece)
    for(const s of [-1,1]){
      const l=s>0?a:b,r=s>0?b:a,z=s*62
      dome.quad([l,8,z],[r,8,z],[r,rise(r),z],[l,rise(l),z],0xa8b1b1)
    }
  }
}
