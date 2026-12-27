import {concrete,wood} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'
import {skiff} from '../trade/skiffs.js'

const weathered={layer:wood,color:0x968572},iron=0x323635,zinc=0x959d99
const stone=color=>({layer:concrete,color})

function jetty(g){
 // The floating fingers off the small point are set apart from the
 // commercial berths farther west. Leave the centre of the inlet open.
 const f=g.local(39,0,858,1.47),m=f.near(270)
 const deck=f.finish(wood,[0,0,3.1],[2.9,0,0])(0x9e927d)
 f.box(0,.94,2,1.38,.17,12,deck,0,.103)
 for(const s of [-1,1]){
  m.box(.602*s,.83,2,.108,.17,12.26,zinc,0,.103)
  f.box(3.75*s,.167,8.2,6.9,.37,1.54,iron)
  f.box(3.6*s,.417,8.2,7.2,.14,1.71,weathered)
  for(let i=0;i<3;i++){
   const x=s*(1.14+i*2.59)
   m.rod([x,.45,8.8],[x,.68,8.8],.046,zinc)
   m.box(x,.68,8.8,.26,.05,.056,zinc)
  }
 }
 for(const [x,z] of [[-2.1,9.62],[1.23,9.75],[4.64,9.61]]){
  const boat=f.local(x,0,z,.015*x)
  skiff(boat,4.41+x*.16,Math.ceil(x)+3)
  for(const s of [-1,1])m.rod([x+1.23*s,.5,8.94],[x+.65*s,.48,z+.24],.025,0x725648)
 }
}

function pier(g){
 // The service road narrows to a hard quay beyond the eastern queue.
 const d=g.local(166.54,0,883.1,Math.atan2(31,-24)),m=d.near(390),n=d.near(95)
 d.box(0,.687,18.92,5.08,2.58,38.72,stone(0x726d66))
 d.box(0,1.992,19,5.32,.21,38.68,stone(0x97968e))
 d.box(0,.037,18.92,5.123,.8,38.75,stone(0x4e5348))
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   const z=1.97+3.12*i
   // Stop the landward kerb short of the angled service-road apron.
   const cut=i===0&&s<0?1.86:0
   m.box(2.5*s,2.167,z+cut/2,.228,.17,3.08-cut,stone(0xb7b5a9))
   m.box(2.61*s,.819,z,.239,2.11,.28,0x5a4939)
   if(i%3!==1)continue
   m.rod([1.99*s,2.094,z],[1.99*s,2.51,z],.166,iron,10)
   m.rod([1.99*s,2.47,z],[1.99*s,2.56,z],.228,0xbd8834,10)
   for(const k of [-1,1])n.rod([1.99*s+k*.19,2.084,z],[1.99*s+k*.19,2.15,z],.034,zinc)
  }
  for(let i=0;i<4;i++){
   const x=2.815*s,z=7.3+i*8
   for(let j=0;j<14;j++){
    const point=(a,r)=>[x,1.17+Math.sin(a*Math.PI/7)*r,z+Math.cos(a*Math.PI/7)*r]
    m.quad(point(j,.489),point(j+1,.489),point(j+1,.264),point(j,.264),0x292927)
    m.quad(point(j,.489),point(j+1,.489),[x-s*.21,...point(j+1,.489).slice(1)],[x-s*.21,...point(j,.489).slice(1)],0x1c2022)
   }
  }
 }
}

// Short courses of loose stone reinforce the foot of the eastern quay.
function riprap(g){
 const r=random(71652)
 for(let i=0;i<114;i++){
  const t=r()*34,f=g.local(165+t,0,880-.77*t),u=r()*.85
  f.near(380).box(0,.06+u*.89,-u*.89,1+r()*2,1.04+r(),1.85,stone([0x787871,0x756d62,0x6c6a62,0x55534d][i%4]),.4+r(),.5*r(),.37*r())
 }
}

export function shore({g}){
 pier(g)
 riprap(g)
 jetty(g.near(620))
 // Masfjordnes light, Kystverket 214200, north of Sandnesneset.
 const f=g.local(-66.61,0,765.18)
 f.rod([0,-3,0],[0,.88,0],.68,stone(0x68675f),10)
 f.rod([0,.77,0],[0,5.37,0],.129,iron,10)
 f.rod([0,5.28,0],[0,5.69,0],.21,0x68ba89,10)
 f.rod([0,5.69,0],[0,5.77,0],.246,iron,10)
}
