import {freeboard} from './floats.js'

const zinc=0xb1b9b7, iron=0x414c50

// Kystverket Vest, lights 166401 (small craft) and 166400 (main fairway).
// Put the white lenses on the outside of the girder, below the road slab.
function channel({frame,edge},s,level){
 const deck=frame(s)
 for(const side of [-1,1]){
  const f=deck.local(edge(s,side),0,0,side*Math.PI/2).near(600)
  const y=level-deck.y
  f.box(0,-.32,-.22,.32,.21,1.54,iron)
  f.rod([0,-.4,.42],[0,y-.25,.42],.068,zinc)
  f.box(0,y-.24,.67,.48,.09,.64,iron)
  f.rod([0,y-.195,.9],[0,y+.195,.9],.18,0xfffce2,8)
  f.rod([0,y+.195,.9],[0,y+.26,.9],.21,iron,8)
 }
}

function access(f,h){
 // Hook the two ladder rails over the lip of the concrete shell.
 for(const x of [-.29,.29]){
  f.rod([x,-.2,.19],[x,h+.85,.19],.035,zinc,4)
  f.rod([x,h+.85,.19],[x,h+.85,-.4],.035,zinc,4)
  f.rod([x,h+.85,-.4],[x,h-.08,-.4],.035,zinc,4)
 }
 for(let y=h-.14;y>0;y-=.31)
  f.rod([-.29,y,.19],[.29,y,.19],.027,zinc,4)

 // Rescue ring on a short stanchion next to the ladder.
 f.box(1.08,h+.57,-.58,.085,1.26,.085,iron)
 const rim=i=>[1.08+.335*Math.cos(i*Math.PI/6),h+.83+.335*Math.sin(i*Math.PI/6),-.46]
 for(let i=0;i<12;i++)
  f.rod(rim(i),rim(i+1),.081,i%3===0?0xfaf5e8:0xf45820,4)
}

export function hardware(site){
 channel(site,304,5)
 channel(site,1344,32)
 for(let i=1;i<=10;i++){
  const deck=site.frame(i*113.25)
  const raft=deck.local(-1.4,-deck.y,0).near(180)
  for(const side of [-1,1]){
   access(raft.local(9*side,0,10.25*side,side<0?Math.PI:0),freeboard(i))
  }
 }
}
