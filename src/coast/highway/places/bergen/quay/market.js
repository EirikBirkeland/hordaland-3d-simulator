// Mathallen, OSM relation 6213473. The upper storey tapers to a
// cantilever over the market square at the east end of Strandkaien.
const hall=[[0,0],[71,0],[68.4,-6.8],[29.8,-17.6],[4,-20.4]]
const timber=[0x803524,0xad5435,0x723c2d,0xc68c4e,0x9b4029,0x58372c]

function mathallen(g){
  const top=([x,z])=>[x,9.5,z]
  for(let i=2;i<hall.length;i++)g.tri(top(hall[0]),top(hall[i-1]),top(hall[i]),0x55565a)
  hall.forEach(([x,z],i)=>{
    const [u,v]=hall[(i+1)%hall.length]
    const w=Math.hypot(u-x,v-z),n=Math.round(w/.86)
    const f=g.local(x,0,z,Math.atan2(z-v,u-x))
    f.quad([0,0,0],[w,0,0],[w,4.1,0],[0,4.1,0],0x728893,[.44,.44,1,1])
    f.quad([0,4.1,0],[w,4.1,0],[w,9.5,0],[0,9.5,0],0x483434)
    f.box(w/2,4.25,0,w,.34,.3,0x623326)
    const detail=f.near(520)
    for(let j=0;j<n;j++){
      const a=j*w/n,b=a+.48
      detail.quad([a,4.2,.1],[b,4.2,.1],[b,9.52,.1],[a,9.52,.1],timber[(j+i)%timber.length])
      if(j%4===0)detail.box(a,2.04,0,.13,4.08,.14,0x363638)
    }
  })
}

function stall(g,c){
  const near=g.near(340)
  for(const s of [-1,1]){
    const face=g.local(0,0,0,s<0?Math.PI:0)
    face.quad([-4.54,2.6,3.28],[4.54,2.6,3.28],[4.54,3.62,0],[-4.54,3.62,0],c)
    face.quad([-4.54,2.32,3.28],[4.54,2.32,3.28],[4.54,2.6,3.28],[-4.54,2.6,3.28],c)
    face.tri([4.54,2.6,3.28],[4.54,2.6,-3.28],[4.54,3.62,0],c)
    for(const x of [-4.42,4.42])near.box(x,1.21,s*3.17,.1,2.42,.1,0xb9b9ac)
  }
  g.box(0,1.26,-2.6,8.83,2.52,.3,0x5e3732)
  near.box(0,.48,2.3,7.9,.96,1.32,0x964c37)
  near.box(0,1,2.3,8.06,.12,1.47,0xe9e1c7)
}

export function market({g}){
  const base=g.near(850)
  const h=base.local(1136.76,1.65,46155.07,-.4845)
  h.box(35,-1.08,-9.5,74,2.16,24,0x9d9991)
  mathallen(h)
  // Long aisle towards Zachariasbryggen, with the open counters facing in.
  const square=base.local(1211,1.65,46187,1.085)
  square.box(41,-1.09,0,87,2.18,27,0xa5a096)
  const canvas=[0xb82327,0xcf4032,0xa82026,0xeee2cc,0xc22c26,0xb21e25,0xc93228]
  for(let i=0;i<7;i++){
    const x=21.44+i*9.21
    stall(square.local(x,0,-5.66),canvas[i])
    stall(square.local(x+.27,0,7.03,Math.PI),canvas[(i+3)%7])
  }
}
