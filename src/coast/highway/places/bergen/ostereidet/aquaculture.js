// Fyllingsnes S, Akvakulturregisteret 13874. Approximate the two rows
// and west-side service floats in Vestland case 2024/57988-2.
export function build({g}){
  const farm=g.near(1600).local((5.401233-5.302267)*54440,0,(60.808954-60.5796)*111420)
  for(const x of [-120,-40,40,120]){
    for(const z of [-40,40]){
      const pen=farm.local(x,0,z)
      const rim=(i,r,y)=>[r*Math.cos(i*Math.PI/6),y,r*Math.sin(i*Math.PI/6)]
      for(let i=0;i<12;i++){
        const a=rim(i,25,1.15), b=rim(i+1,25,1.15)
        pen.quad(a,b,rim(i+1,25,-.25),rim(i,25,-.25),0x263635)
        pen.quad(b,a,rim(i,23.6,1.15),rim(i+1,23.6,1.15),0x526964)
      }
    }
  }
  for(const z of [-24,24]){
    farm.box(-185,.65,z,14,2,30,0x354347)
    farm.box(-185,4,z,11,5,22,0xe2e1d9)
    farm.box(-185,6.6,z,12,.5,23,0x875145)
    farm.box(-185,8,z+6,8,3,6,0xc4cbca)
  }
}
