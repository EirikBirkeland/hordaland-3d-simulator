const iron=0x343331, canvas=0x97352e, linen=0xede2c9

function parasol(f,open){
  f.box(0,.04,0,.57,.08,.57,iron)
  f.box(0,1.53,0,.059,3.06,.059,iron)
  if(open){
    for(let i=0;i<4;i++){
      const face=f.local(0,0,0,i*Math.PI/2)
      face.tri([-1.42,2.39,1.42],[1.42,2.39,1.42],[0,2.99,0],canvas)
      face.quad([-1.42,2.23,1.42],[1.42,2.23,1.42],[1.42,2.39,1.42],[-1.42,2.39,1.42],canvas,[.7,.7,1,1])
    }
  }else{
    // Alternate deep and shallow pleats below the tie.
    const hem=i=>[Math.sin(i*Math.PI/4)*.23,1.03+(i%2)*.13,Math.cos(i*Math.PI/4)*.23]
    for(let i=0;i<8;i++){
      const a=hem(i),b=hem(i+1)
      const u=[a[0]*.48,1.71,a[2]*.48],v=[b[0]*.48,1.71,b[2]*.48]
      f.quad(a,b,v,u,linen,[1,.75,.6,.78])
      f.tri(u,v,[0,3,0],linen,[.78,.6,1])
    }
    f.rod([0,1.66,0],[0,1.76,0],.14,canvas)
  }
}

function table(f){
  f.shadow(0,.012,0,2.25,.94,.27)
  f.box(0,.75,0,.81,.066,.74,0xb48456)
  f.box(0,.36,0,.09,.72,.09,iron)
  f.box(0,.029,0,.43,.058,.43,iron)
  for(const side of [-1,1]){
    const chair=f.local(.71*side,0,0,side*Math.PI/2)
    chair.box(0,.44,0,.45,.06,.43,iron)
    chair.box(0,.66,.2,.45,.42,.052,0x644735,0,.15)
    for(const x of [-.18,.18]){
      chair.quad([x,0,-.2],[x,0,.2],[x,.43,.16],[x,.43,-.16],iron)
    }
  }
}

export function cafe({g}){
  // Raised plaza beside the northern end of the warehouses.
  const terrace=g.local(1096,2.43,45851,-.70).near(180)
  for(const i of [-1.5,-.5,.5,1.5]){
    const bay=terrace.local(i*3.08,0,0)
    parasol(bay,Math.abs(i)<1)
    for(const side of [-1,1])table(bay.near(90).local(0,0,side*1.05,.06*side))
  }
}
