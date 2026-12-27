// The Havål plate and eels.js match MarLIN's photo description in the
// pointed pectorals and continuous fin. Only the description was available.
// The plate's head rises smoothly over the eye. Naturalis describes a
// shallow dip there, so lower the crown and upper orbital rims together.
export default {
  id:'conger', style:'eel', cruise:.23, burst:1.48, alert:1.82, turn:1.25,
  amplitude:.12, beat:.76, wavelength:.73, school:0, bottom:.31,
  current:.07, prey:['shore-crab','edible-crab','curled-octopus','dab'],
  predators:[], rare:1,
  observation:'Watch the conger pause low, lift its snout and look to either side before swimming on.',
  source:'https://fishes-fnam.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=108843',
  photo:'https://www.marlin.ac.uk/species/detail/2126',

  refine(root,level,T) {
    const geometry=root.children[0].geometry
    const p=geometry.getAttribute('position'), length=root.userData.size
    // The eye lies 5.2% of a body length back from the snout.
    const radius=.026*length
    for(let i=0;i<p.count;i++) {
      const dx=p.getX(i)-.448*length
      if(Math.abs(dx)>=radius || p.getY(i)<=0) continue
      const z=p.getZ(i)
      const weight=1-(dx*dx+z*z)/(radius*radius)
      if(weight>0) p.setY(i,p.getY(i)-.0025*length*weight*weight)
    }
    geometry.computeVertexNormals()
  },

  act(s,o) {
    // Let the body wave subside during the lookout. A stronger wave
    // starts just before the animal moves off along the bottom.
    const cycle=s.phase+s.t*(.31+.12*s.seed)
    const near=(1-s.fear)*(1-s.hunt)/(1+(s.alt/.82)**4)
    const pause=near*(.5+.5*Math.cos(cycle))**2
    const wave=near*(.5+.5*Math.cos(cycle-1.7))**8
    const push=near*(.5+.5*Math.cos(cycle-1.91))**8
    const sweep=Math.sin(3*cycle)
    o.speed*=1-.93*pause+.54*push
    o.beat*=1-.78*pause+.38*wave
    o.bend*=1-.75*pause+.49*wave
    o.fin*=1+.32*pause
    o.lift+=-.11*pause+.08*push
    o.pitch+=.19*pause-.04*push
    o.yaw+=.52*pause*sweep
  }
}
