// Gullgruven, Liamyrane 1. Simplified OSM way 24577080 in facade axes.
// +x runs along the E39 towards Bergen, +z faces the motorway.
const rim=[[-48,-11],[-12,-47],[18,-47],[54,-11],[54,13],[33,34],
  [5,34],[5,35.7],[-37,35.7],[-37,24],[-48,13]]

const strokes={
  G:'460600404323',U:'06004046',L:'060040',R:'0006464303 2340',
  V:'062046',E:'46060040 0333',N:'00064046',
  K:'0600 460340',J:'46400002',Ø:'0006464000 0046',P:'0006464303'
}

function letters(frame,text,scale,color){
  for(let i=0;i<text.length;i++){
    const x=(i*6-3*text.length+1)*scale
    for(const path of strokes[text[i]].split(' ')){
      for(let j=2;j<path.length;j+=2){
        const a=x+scale*path[j-2],b=scale*path[j-1]
        const c=x+scale*path[j],d=scale*path[j+1]
        const r=.56*scale/Math.hypot(c-a,d-b),u=(c-a)*r,v=(d-b)*r
        frame.quad([a-u+v,b-v-u,0],[c+u+v,d+v-u,0],
          [c+u-v,d+v+u,0],[a-u-v,b-v+u,0],color)
      }
    }
  }
}

export function build({g,height}){
  const x=1661,z=37473,yaw=-2.154
  const base=height(1631,37453)
  const mall=g.near(1200).local(x,base,z,yaw)
  const close=mall.near(500)
  let bottom=-1
  for(const [u,v] of rim){
    bottom=Math.min(bottom,height(x+mall.c*u+mall.s*v,z-mall.s*u+mall.c*v)-base-1)
  }
  // Clipped corners and low parapet around the rooftop car park.
  rim.forEach(([a,b],i)=>{
    const [c,d]=rim[(i+1)%rim.length]
    const strip=(lo,hi,color)=>mall.quad([c,lo,d],[a,lo,b],[a,hi,b],[c,hi,d],color)
    strip(bottom,4.6,0x535859)
    strip(4.6,13.2,0xa4aaab)
    strip(13.2,13.6,0xd1d3ce)
    mall.tri([0,12.6,0],[c,12.6,d],[a,12.6,b],0x686d6e)
  })
  for(const u of [-29,-15,0,15,30]){
    close.box(u,13.2,-4,1.82,1.17,4.4,u===0?0x903a33:0xd0d2cb)
    close.box(u,13.98,-4,1.58,.54,2.52,0x45565e)
  }

  // North loading bays, aluminium screen and high Elkjøp lettering.
  for(let u=-36;u<=4;u+=4)close.box(u,8.9,35.76,.13,8.5,.12,0x828987)
  for(const u of [-31,-24,-17]){
    close.box(u,2,35.8,5.6,4,.25,0x313b40)
    close.box(u,1.83,36,5,3.65,.18,0x7e898b)
  }
  mall.box(-22,9,35.95,25,5,.35,0x263942)
  mall.tri([-33,7.1,36.2],[-28,9,36.2],[-33,10.9,36.2],0x89bf40)
  letters(mall.local(-18.4,7.55,36.25),'ELKJØP',.48,0xf6f5eb)
  mall.box(-23,4.7,37,29,.36,3,0xced1ca)

  // Tall glazed travelator hall with a projecting silver fascia.
  mall.box(18.5,5.2,35.5,27,10.4,3.4,0x375461)
  mall.box(18.5,12,35.5,27.6,3.8,4,0xc6c8c3)
  letters(mall.local(18.5,10.86,37.6),'GULLGRUVEN',.37,0x323735)
  close.box(18.5,4.9,37.24,25.7,.65,.08,0x91a5a6,0,0,.29)
  for(let i=0;i<=12;i++)close.box(5+2.25*i,5,37.35,.15,10.2,.19,0x98a4a6)
  for(const h of [3.4,6.8,10])close.box(18.5,h,37.35,27,.16,.22,0xb2bcbb)
  mall.box(21,3.5,38.7,14,.38,3.4,0x41494a)
  for(const u of [15,27])close.box(u,(bottom+3.4)/2,40,.24,3.4-bottom,.24,0xaeb5b2)
}
