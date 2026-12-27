// Ostereidet Senter. Red timber gables and covered shop walk facing E39.
// Reference for the frontage: https://www.ostereidetsenter.no/
const red=0x9c392e, trim=0xe4e0d2, slate=0x424543, glass=0x344851

function hall(f,depth,store){
  const eave=5.15, rise=2.75, pitch=Math.atan2(rise,8.4)
  f.box(0,2.05,-depth/2,16.8,6.2,depth,red)
  f.box(0,.28,-depth/2,16.88,.56,depth+.06,0x99968b)
  f.tri([-8.4,eave,0],[8.4,eave,0],[0,eave+rise,0],red)
  f.tri([8.4,eave,-depth],[-8.4,eave,-depth],[0,eave+rise,-depth],red)
  for(const s of [-1,1]){
    f.box(s*4.2,eave+rise/2,-depth/2,8.9,.24,depth+1,slate,0,0,-s*pitch)
    f.box(s*4.2,eave+rise/2,.53,8.92,.25,.14,trim,0,0,-s*pitch)
  }

  const d=f.near(520)
  d.box(0,1.89,.05,15.7,2.94,.14,glass)
  d.box(0,3.56,1.53,16.8,.25,3.32,slate,.08)
  d.box(0,3.34,3.2,16.8,.25,.15,trim)
  for(let i=-4;i<=4;i++){
    d.box(i*1.92,1.88,.17,.115,2.95,.11,trim)
    if(i%2===0)d.box(i*1.92,1.7,2.97,.19,3.38,.19,red)
  }
  d.box(0,2.68,.19,15.5,.1,.1,trim)
  if(store){
    // Two-tone grocery fascia above the entrance.
    d.box(0,4.83,.18,8.9,1.88,.29,0x164789)
    d.box(0,4.03,.34,8.9,.26,.05,0xcb342b)
    d.box(0,4.93,.35,5.25,.82,.06,trim)
    for(let i=0;i<4;i++)d.box(-1.7+1.11*i,4.93,.39,.15,.86,.035,0x164789)
  }else{
    for(const x of [-3.1,0,3.1]){
      d.box(x,4.91,.09,2.17,1.76,.15,trim)
      d.box(x,4.91,.19,1.91,1.52,.1,glass)
      d.box(x,4.91,.26,.09,1.54,.06,trim)
    }
  }
}

export function build({g,height}){
  // Fuel and charging share this level. Local +Z points toward the highway.
  const f=g.local(9299,height(9285.5,20399.55)+.16,20423,.91-Math.PI).near(1200)
  f.box(-3.5,-2,8,77,4,70,0x717373)
  f.box(0,.09,6.1,51,.18,6.9,0xb1ada1)
  for(const i of [-1,0,1]){
    const depth=i===1?25:30
    hall(f.local(i*16.8,0,depth-23),depth,i===0)
  }
  const d=f.near(300)
  for(let i=-9;i<=9;i++)d.box(i*2.7,.017,12.35,.1,.026,5,0xdeddd2)
  for(const [x,paint] of [[-20.25,0x345979],[6.75,0x913934],[9.45,0xd3d4cf],[20.25,0x484a4b]]){
    d.box(x,.58,12.35,1.87,.75,4.35,paint)
    d.box(x,1.16,12.22,1.69,.58,2.55,glass)
    d.box(x,1.48,12.22,1.71,.1,2.59,paint)
    for(const z of [11,13.7])d.box(x,.29,z,1.95,.58,.57,0x28292a)
  }
}
