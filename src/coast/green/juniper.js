import {canopy} from './boughs.js'

// A low spray of evergreen branches hugs the bank. Young upright fans
// rise from the ends of older limbs growing out along the ground.
export function juniper(g,seed,lod) {
  const r=g.rng(seed)
  const leaf=g.mix(0x435649,0x555c37,r())
  const phase=r()*Math.PI,lean=.12+.18*r(),height=.94+r()*.19
  const root=[0,-.24,0],knot=[.03,.095,0]
  if(!lod)g.stick(root,knot,.065,.052,0x392f25,4,0x584736)
  for(let i=0;i<7;i++){
    const central=i===6
    const angle=phase+i*Math.PI/3+.34*(r()-.5)
    const radius=central?.04:.51+.19*r()
    const h=(central?.58:.26+.13*r())*height
    const tip=[radius*Math.cos(angle)+lean*h,h,radius*Math.sin(angle)]
    const tint=g.tint(leaf,.92+.19*r())
    if(!lod)g.stick(knot,tip,.028,.01,0x453930,3,0x69523e)
    canopy(g,tip,angle,.45+.13*r(),h*1.07,tint,lod)
  }
}
