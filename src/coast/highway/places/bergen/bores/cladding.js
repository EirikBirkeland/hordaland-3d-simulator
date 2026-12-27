import {concrete} from '../../../../village/finishes.js'

const precast=[0xb9bab4,0xb3b6b2,0xbfc0b9,0xb8b9b3]
const weathered=[0x888981,0x93928a,0x8c8e85,0x84867f]

export function collar({p,half},modern){
 const g=p.near(210)
 const cast=g.finish(concrete,[3.6,0,0],[0,2.5,0])
 const tones=modern?precast:weathered
 // Follow the twenty chords of tunnels.js just outside its raised drip lip.
 // The recessed inner and outer edges return to the flat headwall.
 const depth=modern?-.105:-.075
 function section(i){
  const a=Math.PI*i/20
  const point=(offset,z)=>[(half+.58+offset)*Math.cos(a),2.15+(3.35+offset)*Math.sin(a),z]
  const outer=modern?.57:.47
  return [point(.2,0),point(.2,depth),point(outer,depth),point(outer,0)]
 }
 let a=section(0)
 g.quad(...a,0x646761)
 for(let i=1;i<=20;i++){
  const b=section(i)
  const panel=cast(tones[(i-1)%tones.length])
  g.quad(a[0],b[0],b[1],a[1],0x686c68)
  // Narrow formwork joints share the front plane with the panels.
  const seam=j=>b[j].map((v,k)=>v+.035*(a[j][k]-v))
  const l=i===20?b[1]:seam(1),r=i===20?b[2]:seam(2)
  g.quad(a[1],l,r,a[2],panel,[.82,.82,1,1])
  if(i<20)g.quad(l,b[1],b[2],r,0x595d59)
  g.quad(a[2],b[2],b[3],a[3],panel)
  a=b
 }
 g.quad(...a,0x646761)

 // Scuppers beneath the coping discharge clear of the striped jamb markers.
 for(const side of [-1,1]){
  const x=side*(half+1.14)
  g.box(x,6.09,-.1,.32,.17,.2,modern?0x777e7d:0x65655d)
  g.quad([x-.13,6.03,-.21],[x-.13,6.15,-.21],[x+.13,6.15,-.21],[x+.13,6.03,-.21],0x2c302f)
  g.box(x,6.01,-.14,.36,.03,.29,0x939792)
  if(!modern){
   g.quad([x-.14,6,-.016],[x+.14,6,-.016],[x+.08,5.03,-.016],[x-.03,4.72,-.016],
    cast(0x979691),[.45,.58,1,1])
  }
 }
}
