import {concrete,wood} from '../../../village/finishes.js'
import {skiff} from '../trade/skiffs.js'

const weathered={layer:wood,color:0x968572},iron=0x323635,zinc=0x959d99
const stone=color=>({layer:concrete,color})

// Cross-sections through the two low rock outcrops. Each row describes
// a waterline, crest and opposite waterline on the 1 m NHM terrain grid.
function outcrop(g,rows){
 const rock=stone(0x8e877a),fringe=stone(0x5c6056)
 let prev
 for(const [z,left,x,y,right] of rows){
  const edge=Math.min(.13,y*.4)
  const row=[[left,-1.5,z],[left+.6,edge,z],[(left+x)/2,y*.68,z],
   [x,y,z],[(x+right)/2,y*.79,z],[right-.6,edge,z],[right,-1.5,z]]
  if(prev)for(let j=0;j<6;j++){
   const wet=j===0||j===5
   g.quad(prev[j],row[j],row[j+1],prev[j+1],wet?fringe:rock,
    wet?[.63,.71,.81,.84]:[.84,.88,.97,.95])
  }
  prev=row
 }
}

function jetty(g){
 // East of Storeskjeret. The pontoon runs NE from the outer tip of
 // the low spit, across the cove from the ferry queues.
 outcrop(g,[
  [864.5,30,38,-.2,42],[866,29,36,.77,44],[868,29,37,1.13,49],
  [870,29,39,1.23,52],[872,29,40,1.16,52.2],[874,29,36,.78,47],
  [876,29,33,.54,41],[877.5,29,33,-.25,38]
 ])
 const walk=g.local(45,0,869,Math.atan2(9.23,-6.07)),span=Math.hypot(9.23,6.07)
 const slope=Math.atan2(.74,span),length=Math.hypot(.74,span)
 const deck=walk.finish(wood,[0,0,3.1],[2.9,0,0])(0x9e927d)
 walk.box(0,.768,span/2,1.38,.17,length,deck,0,slope)
 walk.box(0,.247,.1,1.69,1.91,.83,stone(0x86857e))
 for(const s of [-1,1])walk.near(270).box(.602*s,.704,span/2,.108,.17,length,zinc,0,slope)
 const f=g.local(54.23,0,862.93,Math.atan2(14.39,-15.78)),m=f.near(270)
 const run=Math.hypot(14.39,15.78)
 f.box(0,.144,run/2,2.58,.439,run,iron)
 f.box(0,.41,run/2,2.86,.15,run,weathered)
 for(const s of [-1,1]){
  m.box(s*1.432,.37,run/2,.07,.15,run,zinc)
  for(let i=0;i<6;i++){
   const z=1.38+i*3.68
   m.rod([1.26*s,.48,z],[1.26*s,.61,z],.04,zinc)
   m.box(1.26*s,.62,z,.056,.05,.26,zinc)
  }
 }
 for(const [i,L,variant] of [[0,4.08,1],[2,4.61,5],[4,5.15,8]]){
  const z=3.22+i*3.68
  skiff(f.local(-2.14,0,z,-Math.PI/2),L,variant)
  for(const s of [-1,1])m.rod([-1.26,.62,z+1.84*s],[-2.22,.53,z+.14*L*s],.019,0x725648)
 }
}

// The shorter, angled head at the end of the slip road is distinct
// from the long deepwater face. Keep the paving above this foundation.
function apron(g){
 const outline=[[156.55,885.82],[161.97,879.53],[166.5,880.24],[171.53,884.12],
  [176.54,882.02],[182.44,887.43],[176.9,893.5],[162.3,891.16]]
 const top=stone(0x95928a),side=stone(0x817d73)
 for(let i=0;i<outline.length;i++){
  const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
  const a=[x,2.064,z],b=[u,2.064,v]
  g.tri([169,2.064,887],b,a,top)
  g.quad(a,b,[u,-2,v],[x,-2,z],side,[.97,.98,.48,.51])
 }
}

function pier(g){
 // Existing deepwater quay in Masfjorden plan 1266_20140002, fig. 4-10.
 // Local +X faces the water. The mole road sits inside the apron.
 const dx=199.8-176.54,dz=856.66-882.02,len=Math.hypot(dx,dz)
 const d=g.local(176.54,0,882.02,Math.atan2(dx,dz)),m=d.near(390),n=d.near(95)
 d.box(-4.02,.107,len/2,7.86,3.58,len,stone(0x726d66))
 d.box(-3.94,1.973,len/2,8.11,.21,len+.05,stone(0x97968e))
 d.box(-4.01,.037,len/2,7.925,.8,len+.04,stone(0x4e5348))
 const step=len/11
 for(let i=0;i<11;i++){
  const z=step*(i+.5)
  m.box(-.04,2.15,z,.228,.17,step-.04,stone(0xb7b5a9))
  m.box(.049,.819,z,.239,2.11,.28,0x5a4939)
  if(i%3!==1)continue
  m.rod([-.64,2.074,z],[-.64,2.49,z],.166,iron,10)
  m.rod([-.64,2.45,z],[-.64,2.54,z],.228,0xbd8834,10)
  for(const k of [-1,1])n.rod([-.64+k*.19,2.078,z],[-.64+k*.19,2.14,z],.034,zinc)
 }
 for(let i=0;i<4;i++){
  const z=(1.5+i*3)*step
  const point=(a,r,x=.304)=>[x,1.17+Math.sin(a*Math.PI/7)*r,z+Math.cos(a*Math.PI/7)*r]
  for(let j=0;j<14;j++){
   m.quad(point(j,.489),point(j+1,.489),point(j+1,.264),point(j,.264),0x292927)
   m.quad(point(j,.489),point(j+1,.489),point(j+1,.489,.096),point(j,.489,.096),0x1c2022)
  }
  for(const s of [-1,1])n.rod([.049,1.85,z+.18*s],[.21,1.5,z+.22*s],.025,iron,4)
 }
}

export function shore({g}){
 apron(g)
 pier(g)
 jetty(g.near(620))
 // The low skerry around Masfjordnes light (Kystverket 214200).
 // The lamp follows its published coordinates on the low north side.
 outcrop(g,[
  [762.8,-66.8,-64,-.23,-61],[765,-69.4,-64,.74,-59.6],
  [767.7,-70.5,-63,.98,-58.6],[769.5,-70,-62,1.06,-57.4],
  [771.6,-73.7,-60.5,1.47,-55.8],[773.2,-73.8,-60.2,1.53,-55.8],
  [775,-71.5,-63.5,1.15,-56.8],[777,-67.2,-62,.61,-56.7],
  [779,-65.6,-62,.16,-57.8],[780,-64,-62,-.19,-59]
 ])
 const f=g.local(-66.61,0,765.18)
 f.rod([0,-.5,0],[0,.88,0],.68,stone(0x68675f),10)
 f.rod([0,.77,0],[0,5.37,0],.129,iron,10)
 f.rod([0,5.28,0],[0,5.69,0],.21,0x68ba89,10)
 f.rod([0,5.69,0],[0,5.77,0],.246,iron,10)
}
