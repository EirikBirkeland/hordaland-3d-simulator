// Knarvik idrettsanlegg. Pitch, hall and tribune axes from OpenStreetMap.
// Local X runs down the touchline, with the main spectator bank at -Z.
export function clear(x,z){
  return x>=-935&&x<=-683&&z>=28522&&z<=28857
}

const chalk=0xeeeade
function stripe(g,x,z,w,d){
  g.quad([x-w/2,.07,z+d/2],[x+w/2,.07,z+d/2],
         [x+w/2,.07,z-d/2],[x-w/2,.07,z-d/2],chalk)
}

function field(g,w,d,grass){
  g.box(0,-2,0,w,4,d,grass)
  const lines=g.near(550),a=w/2-1,b=d/2-1
  stripe(lines,0,0,.16,2*b)
  for(const s of [-1,1]){
    stripe(lines,0,s*b,2*a,.16)
    stripe(lines,s*a,0,.16,2*b)
    stripe(lines,s*(a-15),0,.16,36)
    for(const side of [-1,1]){
      stripe(lines,s*(a-7.5),side*18,15,.16)
      lines.box(s*a,1.22,side*3.66,.16,2.44,.16,chalk)
    }
    lines.box(s*a,2.44,0,.16,.16,7.48,chalk)
  }
}

function athletics(g){
  // Two semicircles connected by the straights. Continue the track
  // surface into the end sectors for the jump and throwing events.
  const red=0xb35846
  g.box(0,-2.02,0,84,4,88,red)
  for(const s of [-1,1]){
    const end=g.local(42*s,0,0,s===1?0:Math.PI)
    for(let i=0;i<16;i++){
      const t=i*Math.PI/16
      const p=a=>[44*Math.sin(a),-.02,44*Math.cos(a)]
      const a=p(t),b=p(t+Math.PI/16)
      end.tri([0,-.02,0],a,b,red)
      end.quad(a,[a[0],-4,a[2]],[b[0],-4,b[2]],b,0x767a65)
    }
    for(let lane=0;lane<=6;lane++)stripe(g.near(550),0,s*(36.5+lane*1.22),84,.105)
    g.box(s*64,.02,0,4,.12,10,0xd6be94)
    for(const side of [-1,1]){
      const light=g.local(s*45,0,side*46)
      light.rod([0,-3,0],[0,21,0],.21,0x9a9c97,5)
      light.box(0,21,0,4.6,1.6,.52,0x535b5d)
      light.box(0,21,-side*.28,4.34,1.32,.12,0xd6d9ca)
    }
  }
  field(g,101,65,0x588044)

  const stand=g.local(20,0,-57)
  stand.box(0,.1,0,64,6,13,0x878985)
  for(let i=0;i<7;i++)stand.box(0,3.28+.36*i,-.85*i,63,.36,12.8-1.7*i,0xb6b3aa)
  for(let i=-30;i<=30;i+=10)stand.box(i,6,-5.8,.3,5.8,.3,0x555c60)
  stand.box(0,9,0,65,.5,14,0x545c60,0,-.09)
}

export function build({g,height,road}){
  // Sample the middle and both ends to keep the playing surfaces level.
  function ground(x,z,degrees,half){
    const angle=degrees*Math.PI/180
    const dx=half*Math.cos(angle),dz=-half*Math.sin(angle)
    const y=Math.max(height(x,z),height(x+dx,z+dz),height(x-dx,z-dz))
    return g.near(1100).local(x,y+.25,z,angle)
  }
  athletics(ground(-821,28703,-62.7,70))
  field(ground(-872,28578,24.6,52),117,74,0x467955)
  field(ground(-724,28634,30.7,31),70,47,0x528760)

  // Nordhordlandshallen and its lower entrance wing.
  const hall=ground(-865,28811,-62.2,40)
  hall.box(-7,4,2,96,16,51,0xb8bab3)
  hall.box(-7,12,2,97,.65,52,0x666e70)
  hall.box(10,2,-28,80,10,10,0x919894)
  hall.box(46,2,-11,10,10,42,0xafb3ad)
  hall.box(46,7,-11,11,.45,43,0x5d6569)
  hall.box(51.2,3,-11,.5,4,20,0x405462)
  hall.box(53,5.3,-11,5,.42,21,0x737e81)
  for(const side of [-1,1])
    hall.box(-7,9.7,2+side*25.55,91,1.9,.18,0x475b65)
}
