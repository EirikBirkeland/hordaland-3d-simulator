// Simplified OpenStreetMap footprints. Frontage faces local +Z.
// x, z, frontage, depth, yaw in degrees, storeys, wall, optional shop fascia
const plots=[
  // Kvassnesvegen, south side of E39
  [-489,29085,22,11,28,1,0xaaa99f,0x7b3433],
  [-615,29214,33,16,209,1,0xe3dfcf,0x475460],
  [-623,29281,20,40,209,1,0x565e57,0x75bc39], // Kiwi
  [-594,29317,16,42,209,3,0xbdbcb6],
  [-653,29364,30,24,209,2,0xbba88d],
  [-750,29233,39,16,209,2,0xdbd7c8,0x575d5b],
  [-728,29266,39,14,208,1,0xcccac4,0x29568d], // Fargerike
  [-796,29258,41,14,208,1,0x969b99,0xa0483e],
  [-777,29295,38,23,208,2,0xd6cbb8,0x445d65],
  [-832,29285,28,41,204,2,0xbebeb9,0x8f2728], // Fagmøbler
  [-862,29309,40,36,204,2,0xcbccc7,0x15559c], // Rema 1000
  [-920,29371,21,16,209,1,0xa99e8f,0x376441],
  [-939,29381,19,16,208,1,0x969b90,0x426049],
  [-959,29398,18,33,209,2,0xd5c6af,0x963d31],
  [-907,29392,59,13,208,2,0xd2d0cb],
  // Office wings on the hillside and towards the bridge
  [-447,29464,96,18,209,3,0xc9c6bc],
  [-990,29032,12,24,0,2,0xa3745f],
  [-984,28994,42,15,16,2,0xe2dfd5],
  [-909,28955,67,11,23,3,0xd8d8cf],
  [-1177,29097,12,19,1,2,0xa65d49],
  [-1290,29538,55,28,293,3,0xcfcfca],
  [-1252,29524,43,17,293,3,0x9a7865]
]

const sites=plots.map(([x,z,w,d,degrees,levels,wall,stripe])=>{
  const yaw=degrees*Math.PI/180
  return {x,z,w,d,yaw,levels,wall,stripe,c:Math.cos(yaw),s:Math.sin(yaw)}
})

export function clear(x,z){
  if(x< -1330||x> -380||z<28920||z>29590)return false
  for(const lot of sites){
    const dx=x-lot.x,dz=z-lot.z
    if(Math.abs(dx*lot.c-dz*lot.s)<lot.w/2+6 &&
       Math.abs(dx*lot.s+dz*lot.c)<lot.d/2+6)return true
  }
  return false
}

function windows(face,span,y,h,bay){
  const count=Math.max(2,Math.floor((span-2)/bay))
  const step=(span-2)/count
  for(let i=0;i<count;i++){
    const l=1+i*step-span/2,r=l+step-.23
    face.quad([l,y,0],[r,y,0],[r,y+h,0],[l,y+h,0],
      i%4===1?0x475c66:0x334753,[.78,.78,1.15,1.15])
  }
}

export function build({g,height,road}){
  const route=road.points.filter(([x,z])=>x> -1340&&x< -360&&z>28900&&z<29600)
  const district=g.near(1200)
  for(const {x,z,w,d,c,s,yaw,levels,wall,stripe} of sites){
    const a=w/2,b=d/2
    if(route.some(([u,v])=>Math.abs((u-x)*c-(v-z)*s)<a+12 &&
      Math.abs((u-x)*s+(v-z)*c)<b+12))continue

    const ground=height(x,z)
    let low=ground,high=ground
    for(const u of [-a,a])for(const v of [-b,b]){
      const y=height(x+u*c+v*s,z-u*s+v*c)
      low=Math.min(low,y)
      high=Math.max(high,y)
    }
    const floor=Math.max(ground,high-.6)+.18
    const f=district.local(x,floor,z,yaw)
    const base=floor-low+1,first=stripe?5.6:3.9,h=first+3.45*(levels-1)
    f.box(0,-base/2,0,w,base,d,0x858582)
    f.box(0,h/2,0,w,h,d,wall)
    f.box(0,h+.2,0,w+.45,.4,d+.45,0x494f51)
    const trim=f.near(550)
    for(let i=0;i<4;i++){
      const span=i%2?d:w
      const face=trim.local(0,0,0,i*Math.PI/2).local(0,0,(i%2?a:b)+.055)
      if(!stripe)windows(face,span,.95,1.98,3.3)
      else if(i===0){
        windows(face,span,.24,3.12,2.8)
        face.box(0,4.41,.08,w,1.24,.22,stripe)
        face.box(0,3.56,.97,7.5,.32,2.22,0x414748)
        face.box(0,1.55,.1,3.7,3.1,.17,0x24323b)
        for(const side of [-1,1]){
          face.box(side*.83,1.49,.23,1.53,2.89,.12,0x58717a)
          face.box(side*3.48,1.72,1.86,.14,3.45,.14,0x676c6d)
        }
      }else if(i!==2)face.box(0,4.41,0,span,1.24,.14,stripe)
      for(let level=1;level<levels;level++)
        windows(face,span,first+.78+3.45*(level-1),1.84,3.4)
    }
    if(w>25)trim.box(-w*.18,h+.93,-d*.15,5.4,1.1,3.1,0x929693)
  }
}
